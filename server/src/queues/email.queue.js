import { Queue } from 'bullmq';
import { isRedisReady, createBullMqConnection } from '../config/redis.js';

let emailQueue = null;

function getEmailQueue() {
  if (emailQueue) return emailQueue;

  emailQueue = new Queue('email-notifications', {
    connection: createBullMqConnection(),
    defaultJobOptions: {
      attempts: 3, // retry up to 3 times if SMTP temporarily fails
      backoff: {
        type: 'exponential',
        delay: 2000, // wait 2s, then 4s, then 8s
      },
      removeOnComplete: 100,
      removeOnFail: 200,
    },
  });

  emailQueue.on('error', (err) => {
    console.warn(`Email queue error: ${err.message}`);
  });

  return emailQueue;
}

// Push a background job without blocking the HTTP response.
// If Redis is offline, skip safely so core API features keep working.
export async function enqueueEmailJob(jobName, payload) {
  if (!isRedisReady()) {
    return false;
  }

  try {
    await getEmailQueue().add(jobName, payload);
    return true;
  } catch (err) {
    console.warn(`Could not enqueue ${jobName}: ${err.message}`);
    return false;
  }
}
