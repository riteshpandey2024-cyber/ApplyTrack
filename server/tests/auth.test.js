import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import app from '../app.js';
import User from '../models/User.js';
import { authHeader, clearDatabase, registerAndLogin, startTestDatabase, stopTestDatabase } from './helpers.js';

const validUser = {
  name: 'Jane Doe',
  email: 'Jane@Example.com',
  password: 'Password123',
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

describe('POST /api/auth/register', () => {
  it('creates a user, sets an HttpOnly session cookie and never returns the password', async () => {
    const response = await request(app).post('/api/auth/register').send(validUser);

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data).not.toHaveProperty('token');
    expect(response.headers['set-cookie'][0]).toMatch(/^applytrack_session=.+;.*HttpOnly/);
    expect(response.body.data.user.email).toBe('jane@example.com');
    expect(response.body.data.user).not.toHaveProperty('password');
  });

  it('stores the password as a bcrypt hash', async () => {
    await request(app).post('/api/auth/register').send(validUser);

    const stored = await User.findOne({ email: 'jane@example.com' }).select('+password');
    expect(stored.password).not.toBe(validUser.password);
    expect(await bcrypt.compare(validUser.password, stored.password)).toBe(true);
  });

  it('rejects a duplicate email with 409, ignoring letter case', async () => {
    await request(app).post('/api/auth/register').send(validUser);

    const response = await request(app)
      .post('/api/auth/register')
      .send({ ...validUser, email: 'JANE@example.com' });

    expect(response.status).toBe(409);
    expect(response.body.success).toBe(false);
    expect(response.body.code).toBe('CONFLICT');
  });

  it('returns 400 with field-level errors for invalid input', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({ name: 'J', email: 'not-an-email', password: 'short' });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe('VALIDATION_ERROR');
    const fields = response.body.errors.map((error) => error.field);
    expect(fields).toEqual(expect.arrayContaining(['name', 'email', 'password']));
  });

  it('returns 400 when the JSON body is malformed', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .set('Content-Type', 'application/json')
      .send('{"name": "broken"');

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(async () => {
    await request(app).post('/api/auth/register').send(validUser);
  });

  it('sets an HttpOnly session cookie and returns the user for valid credentials', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'jane@example.com', password: 'Password123' });

    expect(response.status).toBe(200);
    expect(response.body.data).not.toHaveProperty('token');
    expect(response.headers['set-cookie'][0]).toMatch(/^applytrack_session=.+;.*HttpOnly/);
    expect(response.body.data.user).not.toHaveProperty('password');
  });

  it('returns 401 for a wrong password', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'jane@example.com', password: 'WrongPassword1' });

    expect(response.status).toBe(401);
    expect(response.body.message).toBe('Invalid email or password');
  });

  it('returns the same 401 message for an unknown email', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'Password123' });

    expect(response.status).toBe(401);
    expect(response.body.message).toBe('Invalid email or password');
  });

  it('returns 400 when fields are missing', async () => {
    const response = await request(app).post('/api/auth/login').send({});

    expect(response.status).toBe(400);
    expect(response.body.code).toBe('VALIDATION_ERROR');
  });
});

describe('GET /api/auth/me', () => {
  it('returns 401 when no token is sent', async () => {
    const response = await request(app).get('/api/auth/me');

    expect(response.status).toBe(401);
    expect(response.body.code).toBe('UNAUTHORIZED');
  });

  it('returns 401 for a malformed token', async () => {
    const response = await request(app).get('/api/auth/me').set(authHeader('not-a-jwt'));

    expect(response.status).toBe(401);
    expect(response.body.code).toBe('INVALID_TOKEN');
  });

  it('returns 401 for a token signed with another secret', async () => {
    const forged = jwt.sign({ sub: '64b000000000000000000001' }, 'a-different-secret-that-is-long-enough-1234');

    const response = await request(app).get('/api/auth/me').set(authHeader(forged));

    expect(response.status).toBe(401);
    expect(response.body.code).toBe('INVALID_TOKEN');
  });

  it('returns 401 with TOKEN_EXPIRED for an expired token', async () => {
    const { user } = await registerAndLogin(app);
    const expired = jwt.sign(
      { sub: user._id, exp: Math.floor(Date.now() / 1000) - 60 },
      process.env.JWT_SECRET
    );

    const response = await request(app).get('/api/auth/me').set(authHeader(expired));

    expect(response.status).toBe(401);
    expect(response.body.code).toBe('TOKEN_EXPIRED');
  });

  it('returns the current user for a valid token', async () => {
    const { token } = await registerAndLogin(app, { email: 'me@example.com' });

    const response = await request(app).get('/api/auth/me').set(authHeader(token));

    expect(response.status).toBe(200);
    expect(response.body.data.user.email).toBe('me@example.com');
    expect(response.body.data.user).not.toHaveProperty('password');
  });
});

describe('unknown routes', () => {
  it('returns 404 with the standard error shape', async () => {
    const response = await request(app).get('/api/does-not-exist');

    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({ success: false, code: 'NOT_FOUND' });
  });
});

describe('session cookie', () => {
  it('authenticates a request that sends only the session cookie', async () => {
    const { cookie } = await registerAndLogin(app, { email: 'cookie@example.com' });

    const response = await request(app).get('/api/auth/me').set('Cookie', cookie);

    expect(response.status).toBe(200);
    expect(response.body.data.user.email).toBe('cookie@example.com');
  });

  it('clears the session cookie on logout and the cookie no longer authenticates', async () => {
    const { cookie } = await registerAndLogin(app, { email: 'logout@example.com' });

    const logoutResponse = await request(app).post('/api/auth/logout').set('Cookie', cookie);
    expect(logoutResponse.status).toBe(200);
    expect(logoutResponse.headers['set-cookie'][0]).toMatch(/^applytrack_session=;/);

    const meResponse = await request(app).get('/api/auth/me');
    expect(meResponse.status).toBe(401);
  });

  it('logs out even when the session token has already expired', async () => {
    const response = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', 'applytrack_session=expired.token.value');

    expect(response.status).toBe(200);
  });
});
