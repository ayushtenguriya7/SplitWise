import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { env } from './src/config/env.js';
import { notFound, errorHandler } from './src/middleware/errorHandler.js';
import authRoutes from './src/modules/auth/auth.routes.js';
import groupRoutes from './src/modules/groups/group.routes.js';

export function createApp() {
  const app = express();

  // Security headers (prevents clickjacking, MIME sniffing, etc.)
  app.use(helmet());
  app.use(cors({ origin: env.clientUrl, credentials: true, exposedHeaders: ['X-Cache'] }));
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());

  app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/groups', groupRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
