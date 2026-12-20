import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { connectDB, disconnectDB } from '../config/db.js';

const DAY_IN_MS = 24 * 60 * 60 * 1000;

let mongod;

// Starts an in-memory MongoDB instance that is separate from any development database.
export const startTestDatabase = async () => {
  mongod = await MongoMemoryServer.create({ instance: { dbName: 'applytrack_test' } });
  await connectDB(mongod.getUri());
};

export const clearDatabase = async () => {
  const collections = Object.values(mongoose.connection.collections);
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
};

export const stopTestDatabase = async () => {
  await disconnectDB();
  if (mongod) {
    await mongod.stop();
    mongod = undefined;
  }
};

export const registerAndLogin = async (app, overrides = {}) => {
  const payload = {
    name: 'Test User',
    email: 'test.user@example.com',
    password: 'Password123',
    ...overrides,
  };

  const response = await request(app).post('/api/auth/register').send(payload);

  if (response.status !== 201) {
    throw new Error(`Test setup failed to register user: ${response.status} ${JSON.stringify(response.body)}`);
  }

  // The token is delivered only in the HttpOnly session cookie, so read it from Set-Cookie.
  const cookie = (response.headers['set-cookie'] || []).find((value) => value.startsWith('applytrack_session='));
  const token = cookie ? decodeURIComponent(cookie.split(';')[0].split('=').slice(1).join('=')) : null;

  return { token, user: response.body.data.user, cookie };
};

export const authHeader = (token) => ({ Authorization: `Bearer ${token}` });

export const buildApplication = (overrides = {}) => ({
  company: 'Acme Corp',
  position: 'Backend Engineer',
  location: 'Remote',
  jobType: 'Full-time',
  salary: 120000,
  status: 'Applied',
  applicationDate: new Date(Date.now() - DAY_IN_MS).toISOString(),
  jobUrl: 'https://acme.example.com/jobs/42',
  description: 'Build and maintain REST APIs',
  notes: 'Referred by a former colleague',
  ...overrides,
});

export const daysFromNow = (days) => new Date(Date.now() + days * DAY_IN_MS).toISOString();
