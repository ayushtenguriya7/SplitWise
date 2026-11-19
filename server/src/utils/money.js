import { AppError } from './AppError.js';

export const MAX_PAISE = 10_000_000_000;

export function parseRupeesToPaise(text) {
  const clean = String(text).trim();

  if (!/^\d+(\.\d{1,2})?$/.test(clean)) {
    throw new AppError(400, 'Enter an amount like 250 or 250.50', 'INVALID_AMOUNT');
  }

  const [whole, fraction = ''] = clean.split('.');
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
}

export function formatRupees(paise) {
  const sign = paise < 0 ? '-' : '';
  const abs = Math.abs(paise);
  return `${sign}₹${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}

export function assertPositivePaise(amount) {
  if (!Number.isSafeInteger(amount) || amount <= 0 || amount > MAX_PAISE) {
    throw new AppError(400, 'Amount must be more than zero and at most ₹10 crore', 'INVALID_AMOUNT');
  }
}