import { memo, useState } from 'react';
import { Receipt, Trash2 } from 'lucide-react';
import { formatRupees } from '../../utils/money';
import { formatDateTime } from '../../utils/date';

export const ExpenseItem = memo(function ExpenseItem({
  expense,
  currentUserId,
  isGroupAdmin,
  onDelete,
}) {
  const [deleting, setDeleting] = useState(false);

  const paidById = expense.paidBy?._id || expense.paidBy;
  const paidByName = expense.paidBy?.name || 'Someone';
  const iPaid = paidById === currentUserId;

  const mySplit = expense.splits?.find((s) => (s.userId?._id || s.userId) === currentUserId);
  const mySharePaise = mySplit?.sharePaise ?? 0;

  // How much the logged-in user lent or owes on this specific expense
  let personalLabel = 'not involved';
  let personalClass = 'text-slate-400';

  if (iPaid) {
    const lentPaise = expense.amountPaise - mySharePaise;
    if (lentPaise > 0) {
      personalLabel = `you lent ${formatRupees(lentPaise)}`;
      personalClass = 'text-emerald-700 font-semibold';
    } else {
      personalLabel = 'paid for yourself';
      personalClass = 'text-slate-500';
    }
  } else if (mySharePaise > 0) {
    personalLabel = `you owe ${formatRupees(mySharePaise)}`;
    personalClass = 'text-rose-600 font-semibold';
  }

  const canDelete = isGroupAdmin || expense.createdBy === currentUserId;

  async function handleDelete() {
    setDeleting(true);
    try {
      await onDelete(expense._id);
    } finally {
      setDeleting(false);
    }
  }

  const formattedDate = formatDateTime(expense.createdAt);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition-colors hover:border-slate-300 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <Receipt className="h-5 w-5" />
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="truncate text-base font-semibold text-slate-900">
                {expense.description}
              </h3>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium capitalize text-slate-600">
                {expense.splitType}
              </span>
            </div>

            <p className="mt-0.5 text-sm text-slate-500">
              <span className="font-medium text-slate-700">
                {iPaid ? 'You' : paidByName}
              </span>{' '}
              paid {formatRupees(expense.amountPaise)} • {formattedDate}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-2.5 sm:border-t-0 sm:pt-0">
          <div className="text-left sm:text-right">
            <p className={`text-sm ${personalClass}`}>{personalLabel}</p>
            <p className="text-xs text-slate-400">
              {expense.splits?.length ?? 0} participants
            </p>
          </div>

          {canDelete && (
            <button
              type="button"
              disabled={deleting}
              onClick={handleDelete}
              title="Delete expense"
              className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50 cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {expense.splits?.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3">
          {expense.splits.map((split) => {
            const memberId = split.userId?._id || split.userId;
            const memberName =
              memberId === currentUserId ? 'You' : split.userId?.name || 'Member';
            return (
              <span
                key={memberId}
                className="rounded-lg bg-slate-50 px-2.5 py-1 text-xs text-slate-600 ring-1 ring-slate-200/70"
              >
                {memberName}: <strong className="text-slate-800">{formatRupees(split.sharePaise)}</strong>
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
});
