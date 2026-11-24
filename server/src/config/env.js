import dotenv from 'dotenv';

dotenv.config();

const port = Number(process.env.PORT ?? 4000);

if (!Number.isInteger(port) || port <= 0) {
  console.error('PORT must be a positive whole number');
  process.exit(1);
}

if (!process.env.MONGO_URI) {
  console.error('MONGO_URI is missing in your .env file');
  process.exit(1);
}

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    console.error('JWT_SECRET must be set in .env and be at least 32 characters');
    process.exit(1);
}
  
export const env = {
    port,
    nodeEnv: process.env.NODE_ENV ?? 'development',
    mongoUri: process.env.MONGO_URI,
    jwtSecret: process.env.JWT_SECRET,
    jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '1d',
    clientUrl: process.env.CLIENT_URL ?? 'http://localhost:5173',
    redisUrl: process.env.REDIS_URL ?? 'redis://localhost:6379',
    smtpHost: process.env.SMTP_HOST ?? '',
    smtpPort: Number(process.env.SMTP_PORT ?? 587),
    smtpUser: process.env.SMTP_USER ?? '',
    smtpPass: process.env.SMTP_PASS ?? '',
    mailFrom: process.env.MAIL_FROM ?? 'Splitwise Clone <no-reply@splitwise.local>',
};