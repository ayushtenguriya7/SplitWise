import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

let transporterPromise = null;

async function getTransporter() {
  if (transporterPromise) return transporterPromise;

  transporterPromise = (async () => {
    // 1. Use real SMTP if configured in .env (e.g. Gmail, Resend, Mailtrap)
    if (env.smtpHost && env.smtpUser && env.smtpPass) {
      return nodemailer.createTransport({
        host: env.smtpHost,
        port: env.smtpPort,
        secure: env.smtpPort === 465,
        auth: { user: env.smtpUser, pass: env.smtpPass },
      });
    }

    // 2. Otherwise in dev, create a free Ethereal test inbox (prints clickable preview URLs)
    try {
      const testAccount = await nodemailer.createTestAccount();
      console.log(`Ethereal test email ready: ${testAccount.user}`);
      return nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false,
        auth: { user: testAccount.user, pass: testAccount.pass },
      });
    } catch {
      // 3. Offline fallback: log email JSON without failing
      return nodemailer.createTransport({ jsonTransport: true });
    }
  })();

  return transporterPromise;
}

export async function sendMail({ to, subject, text, html }) {
  const transporter = await getTransporter();
  const info = await transporter.sendMail({
    from: env.mailFrom,
    to,
    subject,
    text,
    html,
  });

  const previewUrl = nodemailer.getTestMessageUrl(info);
  if (previewUrl) {
    console.log(`[Email Preview] ${subject} -> ${to}: ${previewUrl}`);
  }

  return info;
}
