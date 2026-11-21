import * as balanceService from './balance.service.js';

export async function getBalances(req, res) {
  const { balances, cacheStatus } = await balanceService.getGroupBalances(req.params.groupId);
  res.set('X-Cache', cacheStatus);
  res.json({ balances });
}

export async function getSuggestions(req, res) {
  const { suggestions, cacheStatus } = await balanceService.getSettlementSuggestions(
    req.params.groupId
  );
  res.set('X-Cache', cacheStatus);
  res.json({ suggestions });
}
