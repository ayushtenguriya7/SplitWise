import express from 'express';
import { notFound, errorHandler } from './middleware/errorHandler.js';
import { AppError } from './utils/AppError.js';

export function createApp() {
  const app = express();

  app.use(express.json());

  app.get('/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  app.get('/boom', (req, res) => {
    throw new AppError(400, 'This is a test error', 'TEST_ERROR');
  });

  app.use(notFound);
  app.use(errorHandler);

  return app;
}