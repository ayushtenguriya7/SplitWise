import http from 'http';
import { createApp } from './app.js';
import { connectDb } from './src/config/db.js';
import { getRedisClient } from './src/config/redis.js';
import { initSocket } from './src/config/socket.js';
import { startNotificationWorker } from './src/workers/notification.worker.js';
import { env } from './src/config/env.js';

async function start() {
  await connectDb();

  const redis = getRedisClient();
  redis.once('ready', () => {
    startNotificationWorker();
  });

  const app = createApp();
  const httpServer = http.createServer(app);
  initSocket(httpServer);

  httpServer.listen(env.port, () => {
    console.log(`Server running on port ${env.port}`);
  });
}


start().catch((error) => {
  console.error('Could not start the server:', error.message);
  process.exit(1);
});