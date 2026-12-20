import mongoose from 'mongoose';
import JobApplication from '../models/JobApplication.js';
import {
  ACTIVITY_WEEKS,
  APPLICATION_STATUSES,
  ACTIVE_STATUSES,
  DASHBOARD_LIST_SIZE,
  DAY_IN_MS,
  REMINDER_EXCLUDED_STATUSES,
  REMINDER_WINDOW_DAYS,
} from './constants.js';

const emptyStatusCounts = () =>
  Object.fromEntries(APPLICATION_STATUSES.map((status) => [status, 0]));

// Week boundaries are Sunday 00:00 UTC, matching the $dateTrunc calls below.
const startOfWeekUtc = (date) => {
  const start = new Date(date);
  start.setUTCHours(0, 0, 0, 0);
  start.setUTCDate(start.getUTCDate() - start.getUTCDay());
  return start;
};

// Returns one entry per week for the last ACTIVITY_WEEKS weeks, oldest first, with zeros for quiet weeks.
// Counting happens in MongoDB over every application, not over a sample of recent ones.
const buildWeeklyActivity = (groups, windowStart) => {
  const countsByWeek = new Map(groups.map((group) => [new Date(group._id).getTime(), group.count]));

  return Array.from({ length: ACTIVITY_WEEKS }, (_, index) => {
    const weekStart = new Date(windowStart.getTime() + index * 7 * DAY_IN_MS);
    return { weekStart: weekStart.toISOString(), count: countsByWeek.get(weekStart.getTime()) || 0 };
  });
};

// Returns dashboard figures for one user only.
export const getUserDashboardStats = async (userId) => {
  const ownerId = new mongoose.Types.ObjectId(userId);
  const now = new Date();
  const windowEnd = new Date(now.getTime() + REMINDER_WINDOW_DAYS * DAY_IN_MS);
  const windowStart = new Date(startOfWeekUtc(now).getTime() - (ACTIVITY_WEEKS - 1) * 7 * DAY_IN_MS);

  const [statusGroups, weekGroups, upcomingInterviews, recentApplications] = await Promise.all([
    JobApplication.aggregate([
      { $match: { userId: ownerId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    JobApplication.aggregate([
      { $match: { userId: ownerId, applicationDate: { $gte: windowStart } } },
      {
        $group: {
          _id: { $dateTrunc: { date: '$applicationDate', unit: 'week', startOfWeek: 'sunday' } },
          count: { $sum: 1 },
        },
      },
    ]),
    JobApplication.find({
      userId: ownerId,
      interviewDate: { $gte: now, $lte: windowEnd },
      status: { $nin: REMINDER_EXCLUDED_STATUSES },
    })
      .sort({ interviewDate: 1, _id: 1 })
      .limit(DASHBOARD_LIST_SIZE),
    JobApplication.find({ userId: ownerId })
      .sort({ applicationDate: -1, _id: -1 })
      .limit(DASHBOARD_LIST_SIZE),
  ]);

  const counts = emptyStatusCounts();
  for (const group of statusGroups) {
    if (Object.prototype.hasOwnProperty.call(counts, group._id)) {
      counts[group._id] = group.count;
    }
  }

  const total = Object.values(counts).reduce((sum, value) => sum + value, 0);
  const active = ACTIVE_STATUSES.reduce((sum, status) => sum + counts[status], 0);

  return {
    total,
    active,
    applied: counts.Applied,
    assessment: counts.Assessment,
    interview: counts.Interview,
    offer: counts.Offer,
    rejected: counts.Rejected,
    withdrawn: counts.Withdrawn,
    weeklyActivity: buildWeeklyActivity(weekGroups, windowStart),
    upcomingInterviews,
    recentApplications,
  };
};
