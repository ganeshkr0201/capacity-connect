import mongoose from 'mongoose';
import { env } from './environment.js';
import { logger } from './logger.js';

function formatDatabaseError(error) {
  const message = error?.message || 'Unknown MongoDB connection error';
  const name = error?.name || 'Error';
  const isAtlasOrSelection =
    name === 'MongooseServerSelectionError' ||
    /atlas|whitelist|ReplicaSetNoPrimary|server selection/i.test(message);

  if (isAtlasOrSelection) {
    return {
      summary: 'MongoDB Atlas connection failed (server selection timed out)',
      meta: {
        name,
        message,
        hint:
          'Check MongoDB Atlas Network Access IP whitelist (add your current IP or 0.0.0.0/0 for dev), verify cluster status, and confirm MONGODB_URI in server/.env.',
      },
    };
  }

  return {
    summary: 'MongoDB connection failed',
    meta: {
      name,
      message,
      hint: 'Verify MONGODB_URI in server/.env and ensure the MongoDB server is reachable on the network.',
    },
  };
}

export async function connectDatabase() {
  const uri = env.NODE_ENV === 'test' && env.MONGODB_TEST_URI
    ? env.MONGODB_TEST_URI
    : env.MONGODB_URI;

  try {
    const connection = await mongoose.connect(uri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });

    logger.info(`MongoDB connected: ${connection.connection.host}`);
    return connection;
  } catch (error) {
    const { summary, meta } = formatDatabaseError(error);
    logger.error(summary, meta);
    throw error;
  }
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
  logger.info('MongoDB disconnected');
}

