import http from 'http';
import { createApp } from './app.js';
import { connectDatabase } from './config/database.js';
import { env } from './config/environment.js';
import { logger } from './config/logger.js';
import { attachSocketServer } from './realtime/socket.js';

async function bootstrap() {
  try {
    // Connect to MongoDB
    await connectDatabase();

    // Create Express app + HTTP/Socket.IO server
    const app = createApp();
    const httpServer = http.createServer(app);
    const io = attachSocketServer(httpServer, { corsOrigin: env.CORS_ORIGIN });
    app.set('io', io);

    // Start server
    const server = httpServer.listen(env.PORT, () => {
      logger.info(`🚀 Capacity Connect server running on port ${env.PORT}`);
      logger.info(`📋 Environment: ${env.NODE_ENV}`);
      logger.info(`🔗 API: http://localhost:${env.PORT}/api/v1`);
    });

    // Graceful shutdown
    const shutdown = async (signal) => {
      logger.info(`${signal} received. Starting graceful shutdown...`);
      server.close(async () => {
        const mongoose = await import('mongoose');
        await mongoose.default.disconnect();
        logger.info('Server shut down gracefully');
        process.exit(0);
      });

      // Force shutdown after 10 seconds
      setTimeout(() => {
        logger.error('Forced shutdown after timeout');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));

  } catch (error) {
    logger.error(`Failed to start server: ${error?.message || 'Unknown error'}`);
    process.exit(1);
  }
}

bootstrap();

