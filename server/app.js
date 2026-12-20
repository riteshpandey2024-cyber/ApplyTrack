import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { errorHandler, notFound } from './middleware/error.middleware.js';
import apiRoutes from './routes/index.js';
import { sendSuccess } from './utils/apiResponse.js';

const app = express();

app.use(helmet());
// Credentials are allowed only for the single configured client origin, so the session cookie is sent cross-origin.
app.use(cors({ origin: env.CLIENT_URL, credentials: true }));
app.use(cookieParser());
app.use(express.json({ limit: '100kb' }));

if (env.NODE_ENV !== 'test') {
  app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));
}

app.get('/api/health', (_req, res) =>
  sendSuccess(res, 200, 'Service is healthy', { status: 'ok', uptime: process.uptime() })
);

app.use('/api', apiRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
