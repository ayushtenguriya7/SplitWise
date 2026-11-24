import Redis from 'ioredis';
import { env } from './env.js';

let redisClient = null;
let warnedOffline = false;

// Create a single shared Redis client.
// If Redis is offline, commands fail fast (enableOfflineQueue: false)
// so the API safely falls back to MongoDB instead of hanging.
export function getRedisClient() {
  if (redisClient) return redisClient;

  redisClient = new Redis(env.redisUrl, {
    maxRetriesPerRequest: null, // required by BullMQ too
    enableOfflineQueue: false,
    retryStrategy(times) {
      // Back off slowly up to 10 seconds between reconnect attempts
      return Math.min(times * 500, 10000);
    },
  });

  redisClient.on('connect', () => {
    warnedOffline = false;
    console.log('Redis connected');
  });

  redisClient.on('error', (err) => {
    if (!warnedOffline) {
      warnedOffline = true;
      console.warn(`Redis unavailable (${err.message}). Falling back to MongoDB without cache.`);
    }
  });

  return redisClient;
}

export function isRedisReady() {
  return redisClient?.status === 'ready';
}

// BullMQ needs its own ioredis connections with maxRetriesPerRequest: null
export function createBullMqConnection() {
  const conn = new Redis(env.redisUrl, { maxRetriesPerRequest: null });
  conn.on('error', () => {
    // Connection errors are already reported by the shared Redis client
  });
  return conn;
}

// Read JSON value from Redis; returns null on cache miss or if Redis is down
export async function getCache(key) {
  const client = getRedisClient();
  if (client.status !== 'ready') return null;

  try {
    const raw = await client.get(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

// Save JSON value to Redis with an expiration time (TTL in seconds)
export async function setCache(key, value, ttlSeconds = 300) {
  const client = getRedisClient();
  if (client.status !== 'ready') return;

  try {
    await client.set(key, JSON.stringify(value), 'EX', ttlSeconds);
  } catch {
    // Cache write errors should never break the main API flow
  }
}

// Delete one or more cache keys (used for cache invalidation)
export async function deleteCache(...keys) {
  const client = getRedisClient();
  if (client.status !== 'ready' || keys.length === 0) return;

  try {
    await client.del(...keys);
  } catch {
    // Ignore cache delete failures
  }
}

export async function closeRedis() {
  if (redisClient) {
    await redisClient.quit().catch(() => {});
    redisClient = null;
  }
}
