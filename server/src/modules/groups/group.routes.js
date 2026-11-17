import { Router } from 'express';
import { requireAuth } from '../../middleware/requireAuth.js';
import { validate } from '../../middleware/validate.js';
import { requireGroupMember, requireGroupAdmin } from './groupAccess.js';
import { createGroupSchema, addMemberSchema } from './group.validation.js';
import * as groupController from './group.controller.js';

// Sub-controllers
import { createExpenseSchema } from '../expenses/expense.validation.js';
import * as expenseController from '../expenses/expense.controller.js';
import * as balanceController from '../balances/balance.controller.js';
import { createSettlementSchema } from '../settlements/settlement.validation.js';
import * as settlementController from '../settlements/settlement.controller.js';
import * as activityController from '../activity/activity.controller.js';

const router = Router();

// All routes require authentication
router.use(requireAuth);

// Group invites (placed before /:groupId so "invites" isn't treated as a groupId)
router.get('/invites', groupController.listMyInvites);
router.post('/invites/:groupId/accept', groupController.acceptInvite);
router.post('/invites/:groupId/decline', groupController.declineInvite);

// Group management
router.post('/', validate(createGroupSchema), groupController.createGroup);
router.get('/', groupController.listMyGroups);
router.get('/:groupId', requireGroupMember, groupController.getGroupDetails);
router.post('/:groupId/members', requireGroupMember, requireGroupAdmin, validate(addMemberSchema), groupController.addMember);

// Expenses
router.post('/:groupId/expenses', requireGroupMember, validate(createExpenseSchema), expenseController.addExpense);
router.get('/:groupId/expenses', requireGroupMember, expenseController.getExpenses);
router.delete('/:groupId/expenses/:expenseId', requireGroupMember, expenseController.deleteExpense);

// Balances & Settle-up Suggestions
router.get('/:groupId/balances', requireGroupMember, balanceController.getBalances);
router.get('/:groupId/balances/suggestions', requireGroupMember, balanceController.getSuggestions);

// Settlements (Payments)
router.post('/:groupId/settlements', requireGroupMember, validate(createSettlementSchema), settlementController.addSettlement);
router.get('/:groupId/settlements', requireGroupMember, settlementController.getSettlements);

// Activity feed
router.get('/:groupId/activities', requireGroupMember, activityController.getActivities);

export default router;
