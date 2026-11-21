import { Membership } from '../groups/membership.model.js';
import { Expense } from '../expenses/expense.model.js';
import { Settlement } from '../settlements/settlement.model.js';
import { computeNetBalances } from './balance.calculator.js';
import { simplifyDebts } from './simplifyDebts.js';
import { getCache, setCache, deleteCache } from '../../config/redis.js';

const BALANCE_CACHE_TTL_SECONDS = 300; // 5 minutes

function balancesCacheKey(groupId) {
  return `group:${groupId}:balances`;
}

function suggestionsCacheKey(groupId) {
  return `group:${groupId}:suggestions`;
}

// Clear cached balances & suggestions whenever group data changes
export async function invalidateGroupBalanceCache(groupId) {
  await deleteCache(balancesCacheKey(groupId), suggestionsCacheKey(groupId));
}

async function computeGroupBalanceData(groupId) {
  // 1. Fetch all active members in this group
  const memberships = await Membership.find({
    group: groupId,
    status: { $ne: 'pending' },
  }).populate('user', 'name email');
  const memberMap = new Map();
  for (const m of memberships) {
    memberMap.set(m.user._id.toString(), {
      id: m.user._id.toString(),
      name: m.user.name,
      email: m.user.email,
    });
  }
  const memberIds = Array.from(memberMap.keys());

  // 2. Fetch all active (non-deleted) expenses
  const expenses = await Expense.find({ group: groupId, deletedAt: null }).lean();
  const normalizedExpenses = expenses.map((e) => ({
    paidBy: e.paidBy.toString(),
    amountPaise: e.amountPaise,
    splits: e.splits.map((s) => ({
      userId: s.userId.toString(),
      sharePaise: s.sharePaise,
    })),
  }));

  // 3. Fetch all settlements
  const settlements = await Settlement.find({ group: groupId }).lean();
  const normalizedSettlements = settlements.map((s) => ({
    from: s.from.toString(),
    to: s.to.toString(),
    amountPaise: s.amountPaise,
  }));

  // 4. Compute net balances dynamically (never stored in MongoDB)
  const netMap = computeNetBalances(memberIds, normalizedExpenses, normalizedSettlements);

  const balances = [];
  for (const [userId, balancePaise] of netMap.entries()) {
    const member = memberMap.get(userId);
    balances.push({
      userId,
      name: member?.name ?? 'Unknown',
      email: member?.email ?? '',
      balancePaise, // > 0 means owed money (green), < 0 means owes money (red)
    });
  }

  return { balances, netMap, memberMap };
}

export async function getGroupBalances(groupId) {
  // Cache-Aside Step 1: Check Redis first
  const cached = await getCache(balancesCacheKey(groupId));
  if (cached) {
    return { balances: cached, cacheStatus: 'HIT' };
  }

  // Cache-Aside Step 2: Cache miss -> compute from MongoDB
  const { balances } = await computeGroupBalanceData(groupId);

  // Cache-Aside Step 3: Save result in Redis for next read
  await setCache(balancesCacheKey(groupId), balances, BALANCE_CACHE_TTL_SECONDS);

  return { balances, cacheStatus: 'MISS' };
}

export async function getSettlementSuggestions(groupId) {
  // Check Redis first
  const cached = await getCache(suggestionsCacheKey(groupId));
  if (cached) {
    return { suggestions: cached, cacheStatus: 'HIT' };
  }

  // Compute fresh net balances and run O(N log N) greedy max-heap algorithm
  const { netMap, memberMap } = await computeGroupBalanceData(groupId);
  const transfers = simplifyDebts(netMap);

  const enrichedTransfers = transfers.map((t) => ({
    from: {
      id: t.from,
      name: memberMap.get(t.from)?.name ?? 'Unknown',
      email: memberMap.get(t.from)?.email ?? '',
    },
    to: {
      id: t.to,
      name: memberMap.get(t.to)?.name ?? 'Unknown',
      email: memberMap.get(t.to)?.email ?? '',
    },
    amountPaise: t.amountPaise,
  }));

  await setCache(suggestionsCacheKey(groupId), enrichedTransfers, BALANCE_CACHE_TTL_SECONDS);

  return { suggestions: enrichedTransfers, cacheStatus: 'MISS' };
}
