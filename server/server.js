import './config/env.js';
import app from './app.js';
import connectDB, { disconnectDB } from './config/db.js';

const PORT = Number(process.env.PORT) || 5000;
let server;

const shutdown = async (signal) => {
  console.log(`${signal} received. Closing HTTP server...`);

  const closeResources = async (exitCode = 0) => {
    try {
      await disconnectDB();
      console.log('MongoDB connection closed.');
    } catch (error) {
      console.error('Error closing MongoDB connection:', error.message);
      exitCode = 1;
    } finally {
      process.exit(exitCode);
    }
  };

  if (server) {
    server.close(() => {
      console.log('HTTP server closed.');
      void closeResources(0);
    });
  } else {
    await closeResources(0);
  }
};

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));

process.on('unhandledRejection', (reason) => {
  const message = reason instanceof Error ? reason.message : String(reason);
  console.error('Unhandled Promise Rejection:', message);
  if (server) {
    server.close(() => {
      void disconnectDB().finally(() => process.exit(1));
    });
  } else {
    void disconnectDB().finally(() => process.exit(1));
  }
});

const startServer = async () => {
  try {
    await connectDB();

    server = app.listen(PORT, () => {
      console.log(
        `CampusFix server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`
      );
    });
  } catch (error) {
    console.error('Server startup aborted:', error.message);
    process.exit(1);
  }
};

startServer();
