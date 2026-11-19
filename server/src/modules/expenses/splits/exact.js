import { AppError } from '../../../utils/AppError.js';

export function exactSplit(totalPaise, participants) {
  let sum = 0;

  const shares = participants.map((person) => {
    if (!Number.isSafeInteger(person.amountPaise) || person.amountPaise <= 0) {
      throw new AppError(400, 'Each amount must be above zero', 'INVALID_SHARE');
    }
    sum += person.amountPaise;
    return { userId: person.userId, sharePaise: person.amountPaise };
  });

  if (sum !== totalPaise) {
    throw new AppError(400, 'The amounts must add up to the total', 'SPLIT_MISMATCH');
  }

  return shares;
}