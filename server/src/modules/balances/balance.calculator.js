export function computeNetBalances(memberIds, expenses, settlements) {
    const net = new Map(memberIds.map((id) => [id, 0]));
  
    function add(userId, amount) {
      net.set(userId, (net.get(userId) ?? 0) + amount);
    }
  
    for (const expense of expenses) {
      add(expense.paidBy, expense.amountPaise);
      for (const share of expense.splits) {
        add(share.userId, -share.sharePaise);
      }
    }
  
    for (const settlement of settlements) {
      add(settlement.from, settlement.amountPaise);
      add(settlement.to, -settlement.amountPaise);
    }
  
    const total = [...net.values()].reduce((sum, value) => sum + value, 0);
    if (total !== 0) {
      throw new Error(`Ledger bug: balances add up to ${total}, expected 0`);
    }
  
    return net;
  }