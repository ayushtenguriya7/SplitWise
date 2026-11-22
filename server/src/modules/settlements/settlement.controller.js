import * as settlementService from './settlement.service.js';

export async function addSettlement(req, res) {
  const idempotencyKey = req.headers['idempotency-key'];
  const { settlement, isDuplicate } = await settlementService.createSettlement(
    req.params.groupId,
    req.user.id,
    req.body,
    idempotencyKey
  );

  res.status(isDuplicate ? 200 : 201).json({ settlement });
}

export async function getSettlements(req, res) {
  const settlements = await settlementService.listSettlements(req.params.groupId);
  res.json({ settlements });
}
