import request from 'supertest';
import app from '../app.js';
import {
  authHeader,
  buildApplication,
  clearDatabase,
  registerAndLogin,
  startTestDatabase,
  stopTestDatabase,
} from './helpers.js';

const DAY_IN_MS = 24 * 60 * 60 * 1000;
const MISSING_ID = '64b000000000000000000000';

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

beforeAll(async () => {
  await startTestDatabase();
});

afterEach(async () => {
  await clearDatabase();
});

afterAll(async () => {
  await stopTestDatabase();
});

describe('authentication on application routes', () => {
  it('returns 401 for every endpoint when no token is sent', async () => {
    const id = MISSING_ID;
    const responses = await Promise.all([
      request(app).get('/api/applications'),
      request(app).post('/api/applications').send(buildApplication()),
      request(app).get(`/api/applications/${id}`),
      request(app).put(`/api/applications/${id}`).send({ status: 'Interview' }),
      request(app).delete(`/api/applications/${id}`),
    ]);

    for (const response of responses) {
      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    }
  });

  it('returns 401 for an invalid token', async () => {
    const response = await request(app).get('/api/applications').set(authHeader('garbage'));
    expect(response.status).toBe(401);
  });
});

describe('POST /api/applications', () => {
  it('creates an application owned by the authenticated user', async () => {
    const { token, user } = await registerAndLogin(app);

    const response = await request(app)
      .post('/api/applications')
      .set(authHeader(token))
      .send(buildApplication());

    expect(response.status).toBe(201);
    expect(response.body.data.application.company).toBe('Acme Corp');
    expect(response.body.data.application.userId).toBe(user._id);
  });

  it('ignores a userId supplied by the client', async () => {
    const owner = await registerAndLogin(app, { email: 'owner@example.com' });
    const other = await registerAndLogin(app, { email: 'other@example.com' });

    const response = await request(app)
      .post('/api/applications')
      .set(authHeader(owner.token))
      .send({ ...buildApplication(), userId: other.user._id });

    expect(response.status).toBe(201);
    expect(response.body.data.application.userId).toBe(owner.user._id);
  });

  it('applies defaults for optional fields', async () => {
    const { token } = await registerAndLogin(app);

    const response = await request(app)
      .post('/api/applications')
      .set(authHeader(token))
      .send({ company: 'Minimal Co', position: 'Analyst' });

    expect(response.status).toBe(201);
    const application = response.body.data.application;
    expect(application.status).toBe('Applied');
    expect(application.jobType).toBe('Full-time');
    expect(application.applicationDate).toEqual(expect.any(String));
    expect(application.interviewDate).toBeNull();
    expect(application).not.toHaveProperty('__v');
  });

  it('returns 400 with field errors for invalid input', async () => {
    const { token } = await registerAndLogin(app);

    const response = await request(app)
      .post('/api/applications')
      .set(authHeader(token))
      .send({
        position: '',
        status: 'Pending',
        jobType: 'Gig',
        jobUrl: 'ftp://example.com/job',
        salary: -5,
      });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe('VALIDATION_ERROR');
    const fields = response.body.errors.map((error) => error.field);
    expect(fields).toEqual(expect.arrayContaining(['company', 'position', 'status', 'jobType', 'jobUrl', 'salary']));
  });

  it('rejects an interview date earlier than the application date', async () => {
    const { token } = await registerAndLogin(app);
    const now = Date.now();

    const response = await request(app)
      .post('/api/applications')
      .set(authHeader(token))
      .send(
        buildApplication({
          applicationDate: new Date(now).toISOString(),
          interviewDate: new Date(now - DAY_IN_MS).toISOString(),
        })
      );

    expect(response.status).toBe(400);
    expect(response.body.errors.map((error) => error.field)).toContain('interviewDate');
  });
});

describe('GET /api/applications', () => {
  it('returns only the authenticated user\'s applications with pagination metadata', async () => {
    const alice = await registerAndLogin(app, { email: 'alice@example.com' });
    const bob = await registerAndLogin(app, { email: 'bob@example.com' });

    await createApp(alice.token, { company: 'Alpha' });
    await createApp(alice.token, { company: 'Beta' });
    await createApp(alice.token, { company: 'Gamma' });
    await createApp(bob.token, { company: 'Bob Only' });

    const response = await request(app).get('/api/applications').set(authHeader(alice.token));

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(3);
    expect(response.body.data.every((item) => item.userId === alice.user._id)).toBe(true);
    expect(response.body.meta).toEqual({ page: 1, limit: 10, total: 3, totalPages: 1 });
  });

  it('searches company and position case-insensitively', async () => {
    const { token } = await registerAndLogin(app);
    await createApp(token, { company: 'Northwind Traders', position: 'Data Engineer' });
    await createApp(token, { company: 'Globex', position: 'Frontend Developer' });

    const byCompany = await request(app).get('/api/applications?search=northwind').set(authHeader(token));
    const byPosition = await request(app).get('/api/applications?search=FRONTEND').set(authHeader(token));

    expect(byCompany.body.data.map((item) => item.company)).toEqual(['Northwind Traders']);
    expect(byPosition.body.data.map((item) => item.company)).toEqual(['Globex']);
  });

  it('treats search text literally, so regex characters do not match everything', async () => {
    const { token } = await registerAndLogin(app);
    await createApp(token, { company: 'C++ Labs' });
    await createApp(token, { company: 'Other Inc' });

    const literal = await request(app).get('/api/applications?search=c%2B%2B').set(authHeader(token));
    const wildcard = await request(app).get('/api/applications?search=.*').set(authHeader(token));

    expect(literal.body.data.map((item) => item.company)).toEqual(['C++ Labs']);
    expect(wildcard.body.data).toHaveLength(0);
  });

  it('filters by status and job type', async () => {
    const { token } = await registerAndLogin(app);
    await createApp(token, { status: 'Interview', jobType: 'Contract' });
    await createApp(token, { status: 'Interview', jobType: 'Full-time' });
    await createApp(token, { status: 'Offer', jobType: 'Contract' });

    const response = await request(app)
      .get('/api/applications?status=Interview&jobType=Contract')
      .set(authHeader(token));

    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0]).toMatchObject({ status: 'Interview', jobType: 'Contract' });
  });

  it('sorts by company ascending and descending', async () => {
    const { token } = await registerAndLogin(app);
    await createApp(token, { company: 'banana' });
    await createApp(token, { company: 'Apple' });
    await createApp(token, { company: 'cherry' });

    const ascending = await request(app)
      .get('/api/applications?sortBy=company&order=asc')
      .set(authHeader(token));
    const descending = await request(app)
      .get('/api/applications?sortBy=company&order=desc')
      .set(authHeader(token));

    expect(ascending.body.data.map((item) => item.company)).toEqual(['Apple', 'banana', 'cherry']);
    expect(descending.body.data.map((item) => item.company)).toEqual(['cherry', 'banana', 'Apple']);
  });

  it('paginates results', async () => {
    const { token } = await registerAndLogin(app);
    for (let index = 0; index < 5; index += 1) {
      await createApp(token, { company: `Company ${index}` });
    }

    const pageTwo = await request(app).get('/api/applications?page=2&limit=2').set(authHeader(token));

    expect(pageTwo.body.data).toHaveLength(2);
    expect(pageTwo.body.meta).toEqual({ page: 2, limit: 2, total: 5, totalPages: 3 });
  });

  it('returns 400 for invalid query parameters', async () => {
    const { token } = await registerAndLogin(app);

    const badPage = await request(app).get('/api/applications?page=0').set(authHeader(token));
    const badStatus = await request(app).get('/api/applications?status=Pending').set(authHeader(token));
    const badSort = await request(app).get('/api/applications?sortBy=salary').set(authHeader(token));

    expect(badPage.status).toBe(400);
    expect(badStatus.status).toBe(400);
    expect(badSort.status).toBe(400);
  });
});

describe('GET /api/applications/:id', () => {
  it('returns one of the user\'s applications', async () => {
    const { token } = await registerAndLogin(app);
    const created = await createApp(token);

    const response = await request(app)
      .get(`/api/applications/${created._id}`)
      .set(authHeader(token));

    expect(response.status).toBe(200);
    expect(response.body.data.application._id).toBe(created._id);
  });

  it('returns 400 for a malformed id', async () => {
    const { token } = await registerAndLogin(app);

    const response = await request(app).get('/api/applications/not-an-id').set(authHeader(token));

    expect(response.status).toBe(400);
    expect(response.body.code).toBe('VALIDATION_ERROR');
  });

  it('returns 404 for an id that does not exist', async () => {
    const { token } = await registerAndLogin(app);

    const response = await request(app).get(`/api/applications/${MISSING_ID}`).set(authHeader(token));

    expect(response.status).toBe(404);
    expect(response.body.code).toBe('NOT_FOUND');
  });
});

describe('PUT /api/applications/:id', () => {
  it('updates the provided fields and keeps the others', async () => {
    const { token } = await registerAndLogin(app);
    const created = await createApp(token, { company: 'Old Name', location: 'Pune' });

    const response = await request(app)
      .put(`/api/applications/${created._id}`)
      .set(authHeader(token))
      .send({ status: 'Interview', company: 'New Name' });

    expect(response.status).toBe(200);
    expect(response.body.data.application).toMatchObject({
      company: 'New Name',
      status: 'Interview',
      location: 'Pune',
    });
  });

  it('returns 400 when the body is empty', async () => {
    const { token } = await registerAndLogin(app);
    const created = await createApp(token);

    const response = await request(app)
      .put(`/api/applications/${created._id}`)
      .set(authHeader(token))
      .send({});

    expect(response.status).toBe(400);
  });

  it('returns 400 for an invalid status', async () => {
    const { token } = await registerAndLogin(app);
    const created = await createApp(token);

    const response = await request(app)
      .put(`/api/applications/${created._id}`)
      .set(authHeader(token))
      .send({ status: 'Ghosted' });

    expect(response.status).toBe(400);
    expect(response.body.errors.map((error) => error.field)).toContain('status');
  });

  it('rejects an update that makes the interview date earlier than the application date', async () => {
    const { token } = await registerAndLogin(app);
    const created = await createApp(token, {
      applicationDate: new Date(Date.now() - DAY_IN_MS).toISOString(),
    });

    const response = await request(app)
      .put(`/api/applications/${created._id}`)
      .set(authHeader(token))
      .send({ interviewDate: new Date(Date.now() - 3 * DAY_IN_MS).toISOString() });

    expect(response.status).toBe(400);
    expect(response.body.errors.map((error) => error.field)).toContain('interviewDate');
  });
});

describe('DELETE /api/applications/:id', () => {
  it('deletes the application so it can no longer be fetched', async () => {
    const { token } = await registerAndLogin(app);
    const created = await createApp(token);

    const deleteResponse = await request(app)
      .delete(`/api/applications/${created._id}`)
      .set(authHeader(token));
    const fetchResponse = await request(app)
      .get(`/api/applications/${created._id}`)
      .set(authHeader(token));

    expect(deleteResponse.status).toBe(200);
    expect(deleteResponse.body.data.id).toBe(created._id);
    expect(fetchResponse.status).toBe(404);
  });

  it('returns 404 when deleting a record twice', async () => {
    const { token } = await registerAndLogin(app);
    const created = await createApp(token);

    await request(app).delete(`/api/applications/${created._id}`).set(authHeader(token));
    const second = await request(app).delete(`/api/applications/${created._id}`).set(authHeader(token));

    expect(second.status).toBe(404);
  });
});

describe('cross-user data isolation', () => {
  it('prevents one user from reading, updating or deleting another user\'s application', async () => {
    const owner = await registerAndLogin(app, { email: 'owner@example.com' });
    const intruder = await registerAndLogin(app, { email: 'intruder@example.com' });
    const created = await createApp(owner.token, { company: 'Private Co', status: 'Applied' });
    const path = `/api/applications/${created._id}`;

    const readAttempt = await request(app).get(path).set(authHeader(intruder.token));
    const updateAttempt = await request(app)
      .put(path)
      .set(authHeader(intruder.token))
      .send({ status: 'Rejected', company: 'Hacked' });
    const deleteAttempt = await request(app).delete(path).set(authHeader(intruder.token));

    expect(readAttempt.status).toBe(404);
    expect(updateAttempt.status).toBe(404);
    expect(deleteAttempt.status).toBe(404);

    const ownerView = await request(app).get(path).set(authHeader(owner.token));
    expect(ownerView.status).toBe(200);
    expect(ownerView.body.data.application).toMatchObject({ company: 'Private Co', status: 'Applied' });
  });

  it('does not include other users\' applications in list results', async () => {
    const owner = await registerAndLogin(app, { email: 'owner@example.com' });
    const intruder = await registerAndLogin(app, { email: 'intruder@example.com' });
    await createApp(owner.token, { company: 'Owner Only' });

    const response = await request(app).get('/api/applications').set(authHeader(intruder.token));

    expect(response.body.data).toHaveLength(0);
  });
});
