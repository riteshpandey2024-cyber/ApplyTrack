import request from 'supertest';
import app from '../app.js';
import { authHeader, clearDatabase, registerAndLogin, startTestDatabase, stopTestDatabase } from './helpers.js';

const base64url = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');

beforeAll(async () => {
  await startTestDatabase();
});

beforeEach(async () => {
  await clearDatabase();
});

afterAll(async () => {
  await stopTestDatabase();
});

describe('CORS', () => {
  it('allows the configured client origin with credentials', async () => {
    const response = await request(app).get('/api/health').set('Origin', 'http://localhost:5173');

    expect(response.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    expect(response.headers['access-control-allow-credentials']).toBe('true');
  });

  it('never grants a different origin access with credentials', async () => {
    const response = await request(app).get('/api/health').set('Origin', 'https://evil.example');

    expect(response.headers['access-control-allow-origin']).not.toBe('https://evil.example');
    expect(response.headers['access-control-allow-origin']).not.toBe('*');
  });
});

describe('security headers', () => {
  it('sends Helmet defaults such as nosniff and no X-Powered-By', async () => {
    const response = await request(app).get('/api/health');

    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['x-powered-by']).toBeUndefined();
  });
});

describe('NoSQL operator injection', () => {
  it('rejects an operator object in the login email', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: { $ne: null }, password: 'Password123' });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe('VALIDATION_ERROR');
  });

  it('rejects an operator object as the password', async () => {
    await registerAndLogin(app, { email: 'victim@example.com' });

    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'victim@example.com', password: { $gt: '' } });

    expect(response.status).toBe(400);
  });

  it('rejects an operator object in the application status filter', async () => {
    const { token } = await registerAndLogin(app);

    const response = await request(app)
      .get('/api/applications?status[$ne]=Applied')
      .set(authHeader(token));

    expect(response.status).toBe(400);
  });

  it('rejects an operator object in the update body', async () => {
    const { token } = await registerAndLogin(app);
    const created = await request(app)
      .post('/api/applications')
      .set(authHeader(token))
      .send({ company: 'Acme', position: 'Engineer', applicationDate: new Date().toISOString() });

    const response = await request(app)
      .put(`/api/applications/${created.body.data.application._id}`)
      .set(authHeader(token))
      .send({ userId: '000000000000000000000000', company: { $set: 'x' } });

    expect(response.status).toBe(400);
  });
});

describe('JWT hardening', () => {
  it('rejects an unsigned token that claims alg "none"', async () => {
    const { user } = await registerAndLogin(app, { email: 'none@example.com' });
    const forged = `${base64url({ alg: 'none', typ: 'JWT' })}.${base64url({ sub: user._id })}.`;

    const response = await request(app).get('/api/auth/me').set(authHeader(forged));

    expect(response.status).toBe(401);
    expect(response.body.code).toBe('INVALID_TOKEN');
  });

  it('rejects a validly signed token whose subject is not a valid ObjectId', async () => {
    const jwt = (await import('jsonwebtoken')).default;
    const token = jwt.sign({ sub: 'not-an-object-id' }, process.env.JWT_SECRET, { algorithm: 'HS256' });

    const response = await request(app).get('/api/auth/me').set(authHeader(token));

    expect(response.status).toBe(401);
  });
});

describe('request limits and error exposure', () => {
  it('rejects a body over the 100 kB limit with 413', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send(JSON.stringify({ email: 'a@example.com', password: 'x'.repeat(150 * 1024) }));

    expect(response.status).toBe(413);
    expect(response.body.code).toBe('PAYLOAD_TOO_LARGE');
  });

  it('never includes a stack trace or internal details in error responses', async () => {
    const response = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{bad json');

    expect(response.status).toBe(400);
    expect(JSON.stringify(response.body)).not.toMatch(/at .*\.js|stack|node_modules/);
  });

  it('returns the same generic 404 shape for unknown routes', async () => {
    const response = await request(app).get('/api/does-not-exist');

    expect(response.status).toBe(404);
    expect(response.body).toEqual(expect.objectContaining({ success: false, code: 'NOT_FOUND' }));
    expect(JSON.stringify(response.body)).not.toMatch(/stack/);
  });
});

describe('password handling', () => {
  it('never returns the password hash from any endpoint', async () => {
    const { token } = await registerAndLogin(app, { email: 'hash@example.com' });

    const response = await request(app).get('/api/auth/me').set(authHeader(token));

    expect(JSON.stringify(response.body)).not.toMatch(/\$2[aby]\$/);
    expect(response.body.data.user).not.toHaveProperty('password');
  });

  it('rejects a password over 72 bytes even when it is under 72 characters (bcrypt truncates at 72 bytes)', async () => {
    // 40 characters, 80 bytes in UTF-8. bcrypt would silently ignore the last 8 bytes.
    const response = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Byte Limit', email: 'bytes@example.com', password: `a1${'ñ'.repeat(40)}` });

    expect(response.status).toBe(400);
    expect(response.body.errors[0].field).toBe('password');
  });

  it('rejects passwords longer than 72 bytes, the bcrypt limit', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Long Pass', email: 'long@example.com', password: `Aa1${'x'.repeat(80)}` });

    expect(response.status).toBe(400);
  });
});
