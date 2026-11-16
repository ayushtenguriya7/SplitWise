import rateLimit from 'express-rate-limit';

// Protect login/register from brute-force password guessing
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // max 20 attempts per IP in 15 minutes
  standardHeaders: true, // sends standard RateLimit-* headers
  legacyHeaders: false,
  message: {
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many attempts. Please wait 15 minutes and try again.',
    },
  },
});
