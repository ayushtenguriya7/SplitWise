import { AppError } from '../../../utils/AppError.js';

function toBasisPoints(percent) {
  const basisPoints = Math.round(percent * 100);
  const isClean = Math.abs(basisPoints - percent * 100) < 1e-6;

  if (typeof percent !== 'number' || !isClean || basisPoints <= 0) {
    throw new AppError(400, 'Each percentage must be above 0 with at most 2 decimals', 'INVALID_PERCENT');
  }
  return basisPoints;
}

export function percentSplit(totalPaise, participants, seed) {
  const count = participants.length;
  const start = seed % count;

  const rows = participants.map((person, index) => ({
    userId: person.userId,
    basisPoints: toBasisPoints(person.percent),
    turn: (index - start + count) % count,
  }));

  const totalBasisPoints = rows.reduce((sum, row) => sum + row.basisPoints, 0);
  if (totalBasisPoints !== 10000) {
    throw new AppError(400, 'Percentages must add up to 100', 'SPLIT_MISMATCH');
  }

  for (const row of rows) {
    const product = totalPaise * row.basisPoints;
    row.sharePaise = Math.floor(product / 10000);
    row.remainder = product % 10000;
  }

  const given = rows.reduce((sum, row) => sum + row.sharePaise, 0);
  let leftover = totalPaise - given;

  const neediestFirst = [...rows].sort((a, b) => b.remainder - a.remainder || a.turn - b.turn);
  for (const row of neediestFirst) {
    if (leftover === 0) break;
    row.sharePaise += 1;
    leftover -= 1;
  }

  return rows.map((row) => ({ userId: row.userId, sharePaise: row.sharePaise }));
}