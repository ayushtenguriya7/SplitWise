import { AppError } from '../../../utils/AppError.js';
import { assertPositivePaise } from '../../../utils/money.js';
import { equalSplit } from './equal.js';
import { exactSplit } from './exact.js';
import { percentSplit } from './percent.js';

const strategies = {
  equal: equalSplit,
  exact: exactSplit,
  percent: percentSplit,
};

function byUserId(a, b) {
  if (a.userId < b.userId) return -1;
  if (a.userId > b.userId) return 1;
  return 0;
}

export function calculateSplits({ type, totalPaise, participants, seed = 0 }) {
  if (!Object.hasOwn(strategies, type)) {
    throw new AppError(400, 'Unknown split type', 'INVALID_SPLIT_TYPE');
  }

  assertPositivePaise(totalPaise);

  if (!Array.isArray(participants) || participants.length === 0) {
    throw new AppError(400, 'Choose at least one person to split with', 'NO_PARTICIPANTS');
  }

  const sorted = [...participants].sort(byUserId);
  if (new Set(sorted.map((p) => p.userId)).size !== sorted.length) {
    throw new AppError(400, 'The same person is listed twice', 'DUPLICATE_PARTICIPANTS');
  }

  if (!Number.isInteger(seed) || seed < 0) {
    throw new Error('seed must be a non-negative whole number');
  }

  const shares = strategies[type](totalPaise, sorted, seed);

  const sum = shares.reduce((total, share) => total + share.sharePaise, 0);
  if (sum !== totalPaise) {
    throw new Error(`Split bug: shares add up to ${sum}, expected ${totalPaise}`);
  }

  return shares;
}