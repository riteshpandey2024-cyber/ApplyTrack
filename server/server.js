import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { env } from './config/env.js';

const SHUTDOWN_TIMEOUT_MS = 10000;

let server;
let shuttingDown = false;

const shutdown = (reason, exitCode = 0) => {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`[server] ${reason} received. Shutting down gracefully...`);

  // Stop waiting for open connections after the timeout.
  const forceExit = setTimeout(() => {
    console.error('[server] Shutdown timed out. Forcing exit.');
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS);
  forceExit.unref();

  server.close(async () => {
    try {
      await disconnectDB();
      console.log('[server] Shutdown complete');
      process.exit(exitCode);
    } catch (error) {
      console.error(`[server] Error while closing the database: ${error.message}`);
      process.exit(1);
    }
  });
};

const start = async () => {
  await connectDB(env.MONGODB_URI);

  server = app.listen(env.PORT, () => {
    console.log(`[server] Listening on http://localhost:${env.PORT} (${env.NODE_ENV})`);
  });

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('unhandledRejection', (reason) => {
    console.error('[server] Unhandled promise rejection:', reason);
    shutdown('Unhandled rejection', 1);
  });
};

start().catch((error) => {
  console.error(`[server] Startup failed: ${error.message}`);
  process.exit(1);
});
