import { PriorityQueue } from '../../utils/PriorityQueue.js';

function comesFirst(a, b) {
  if (a.amount !== b.amount) return a.amount > b.amount;
  return a.userId < b.userId;
}

export function simplifyDebts(netBalances) {
  const creditors = new PriorityQueue(comesFirst);
  const debtors = new PriorityQueue(comesFirst);

  for (const [userId, balance] of netBalances) {
    if (balance > 0) creditors.push({ userId, amount: balance });
    if (balance < 0) debtors.push({ userId, amount: -balance });
  }

  const transfers = [];

  while (creditors.size > 0 && debtors.size > 0) {
    const creditor = creditors.pop();
    const debtor = debtors.pop();
    const amount = Math.min(creditor.amount, debtor.amount);

    transfers.push({ from: debtor.userId, to: creditor.userId, amountPaise: amount });

    if (creditor.amount > amount) {
      creditors.push({ userId: creditor.userId, amount: creditor.amount - amount });
    }
    if (debtor.amount > amount) {
      debtors.push({ userId: debtor.userId, amount: debtor.amount - amount });
    }
  }

  if (creditors.size !== 0 || debtors.size !== 0) {
    throw new Error('Balances do not add up to zero');
  }

  return transfers;
}