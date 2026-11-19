import * as expenseService from './expense.service.js';

export async function addExpense(req, res) {
  const expense = await expenseService.createExpense(req.params.groupId, req.user.id, req.body);
  res.status(201).json({ expense });
}

export async function getExpenses(req, res) {
  const expenses = await expenseService.listExpenses(req.params.groupId);
  res.json({ expenses });
}

export async function deleteExpense(req, res) {
  const result = await expenseService.softDeleteExpense(
    req.params.groupId,
    req.params.expenseId,
    req.user.id,
    req.membership.role
  );
  res.json(result);
}
