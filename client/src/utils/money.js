// Format integer paise as ₹125.50 (never uses floating-point arithmetic)
export function formatRupees(paise) {
  const safe = Number.isFinite(paise) ? Math.trunc(paise) : 0;
  const sign = safe < 0 ? '-' : '';
  const abs = Math.abs(safe);
  const whole = Math.floor(abs / 100);
  const fraction = String(abs % 100).padStart(2, '0');
  return `${sign}₹${whole.toLocaleString('en-IN')}.${fraction}`;
}

// Convert text like "250.50" into integer paise (25050). Returns null if invalid.
export function parseRupeesToPaise(text) {
  const clean = String(text ?? '').trim();
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) return null;
  const [whole, fraction = ''] = clean.split('.');
  const paise = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  return paise > 0 ? paise : null;
}
