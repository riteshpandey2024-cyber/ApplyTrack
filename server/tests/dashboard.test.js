import request from 'supertest';
import app from '../app.js';
import {
  authHeader,
  buildApplication,
  clearDatabase,
  daysFromNow,
  registerAndLogin,
  startTestDatabase,
  stopTestDatabase,
} from './helpers.js';

const DAY_IN_MS = 24 * 60 * 60 * 1000;

const createApp = async (token, overrides = {}) => {
  const response = await request(app)
    .post('/api/applications')
    .set(authHeader(token))
    .send(buildApplication(overrides));

  if (response.status !== 201) {
    throw new Error(`Setup failed to create application: ${response.status} ${JSON.stringify(response.body)}`);
  }
  return response.body.data.application;
};

const fetchStats = async (token) => {
  const response = await request(app).get('/api/dashboard/stats').set(authHeader(token));
  return { response, stats: response.body.data?.stats };
};

beforeAll(async () => {
  await startTestDatabase();
});

afterEach(async () => {
  await clearDatabase();
});

afterAll(async () => {
  await stopTestDatabase();
});

describe('GET /api/dashboard/stats', () => {
  it('returns 401 without a token', async () => {
    const response = await request(app).get('/api/dashboard/stats');
    expect(response.status).toBe(401);
  });

  it('counts applications per status for the authenticated user only', async () => {
    const me = await registerAndLogin(app, { email: 'me@example.com' });
    const other = await registerAndLogin(app, { email: 'other@example.com' });

    await createApp(me.token, { status: 'Applied' });
    await createApp(me.token, { status: 'Applied' });
    await createApp(me.token, { status: 'Assessment' });
    await createApp(me.token, { status: 'Interview' });
    await createApp(me.token, { status: 'Offer' });
    await createApp(me.token, { status: 'Rejected' });
    await createApp(me.token, { status: 'Withdrawn' });
    await createApp(other.token, { status: 'Applied' });

    const { response, stats } = await fetchStats(me.token);

    expect(response.status).toBe(200);
    expect(stats).toMatchObject({
      total: 7,
      active: 4,
      applied: 2,
      assessment: 1,
      interview: 1,
      offer: 1,
      rejected: 1,
      withdrawn: 1,
    });
  });

  it('returns zero counts for a user with no applications', async () => {
    const { token } = await registerAndLogin(app);

    const { stats } = await fetchStats(token);

    expect(stats).toMatchObject({ total: 0, active: 0, applied: 0, interview: 0, offer: 0 });
    expect(stats.upcomingInterviews).toEqual([]);
    expect(stats.recentApplications).toEqual([]);
  });

  it('lists only interviews within the next 7 days that are not rejected or withdrawn', async () => {
    const { token } = await registerAndLogin(app);
    const pastApplication = new Date(Date.now() - 5 * DAY_IN_MS).toISOString();
    const recentApplication = new Date(Date.now() - DAY_IN_MS).toISOString();

    await createApp(token, {
      company: 'Upcoming Co',
      status: 'Interview',
      applicationDate: recentApplication,
      interviewDate: daysFromNow(2),
    });
    await createApp(token, {
      company: 'Rejected Co',
      status: 'Rejected',
      applicationDate: recentApplication,
      interviewDate: daysFromNow(2),
    });
    await createApp(token, {
      company: 'Too Late Co',
      status: 'Interview',
      applicationDate: recentApplication,
      interviewDate: daysFromNow(10),
    });
    await createApp(token, {
      company: 'Past Co',
      status: 'Assessment',
      applicationDate: pastApplication,
      interviewDate: daysFromNow(-2),
    });

    const { stats } = await fetchStats(token);

    expect(stats.upcomingInterviews.map((item) => item.company)).toEqual(['Upcoming Co']);
  });

  it('returns the five most recent applications, newest first', async () => {
    const { token } = await registerAndLogin(app);

    for (let index = 0; index < 6; index += 1) {
      await createApp(token, {
        company: `Company ${index}`,
        applicationDate: new Date(Date.now() - index * DAY_IN_MS).toISOString(),
      });
    }

    const { stats } = await fetchStats(token);

    expect(stats.recentApplications).toHaveLength(5);
    expect(stats.recentApplications[0].company).toBe('Company 0');
    expect(stats.recentApplications.map((item) => item.company)).not.toContain('Company 5');
  });

  it('counts every application in the last 8 weeks, not only a sample of recent ones', async () => {
    const { token } = await registerAndLogin(app, { email: 'activity@example.com' });
    const thisWeek = new Date().toISOString();
    await Promise.all(
      Array.from({ length: 55 }, (_, index) => createApp(token, { company: `Bulk ${index}`, applicationDate: thisWeek }))
    );

    const { response, stats } = await fetchStats(token);

    expect(response.status).toBe(200);
    expect(stats.weeklyActivity).toHaveLength(8);
    const total = stats.weeklyActivity.reduce((sum, week) => sum + week.count, 0);
    expect(total).toBe(55);
    expect(stats.weeklyActivity[7].count).toBe(55);
  });

  it('excludes applications older than the 8-week window from weekly activity', async () => {
    const { token } = await registerAndLogin(app, { email: 'oldweeks@example.com' });
    await createApp(token, { applicationDate: daysFromNow(-400) });

    const { stats } = await fetchStats(token);

    expect(stats.weeklyActivity.reduce((sum, week) => sum + week.count, 0)).toBe(0);
    expect(stats.total).toBe(1);
  });
});
