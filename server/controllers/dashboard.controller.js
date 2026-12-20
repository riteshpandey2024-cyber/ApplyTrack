import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { getUserDashboardStats } from '../utils/dashboardStats.js';

export const getDashboardStats = asyncHandler(async (req, res) => {
  const stats = await getUserDashboardStats(req.user._id);
  return sendSuccess(res, 200, 'Dashboard statistics fetched successfully', { stats });
});
