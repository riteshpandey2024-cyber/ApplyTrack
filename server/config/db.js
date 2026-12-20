import mongoose from 'mongoose';
import { env } from './env.js';

const log = (message) => {
  if (env.NODE_ENV !== 'test') {
    console.log(message);
  }
};

const logError = (message) => {
  if (env.NODE_ENV !== 'test') {
    console.error(message);
  }
};

// Hides credentials before a URI is written to the logs.
const maskUri = (uri) => uri.replace(/\/\/([^@/]+)@/, '//***:***@');

let listenersAttached = false;

const attachConnectionListeners = () => {
  if (listenersAttached) return;
  listenersAttached = true;

  mongoose.connection.on('disconnected', () => log('[db] MongoDB disconnected'));
  mongoose.connection.on('reconnected', () => log('[db] MongoDB reconnected'));
  mongoose.connection.on('error', (error) => logError(`[db] MongoDB error: ${error.message}`));
};

export const connectDB = async (uri = env.MONGODB_URI) => {
  attachConnectionListeners();
  log(`[db] Connecting to ${maskUri(uri)} ...`);

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
    log(`[db] Connected to database "${mongoose.connection.name}" on ${mongoose.connection.host}`);
    return mongoose.connection;
  } catch (error) {
    logError(`[db] Connection failed: ${error.message}`);
    throw error;
  }
};

export const disconnectDB = async () => {
  await mongoose.connection.close();
  log('[db] MongoDB connection closed');
};
