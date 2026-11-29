import { Scale } from 'lucide-react';
import { formatRupees } from '../../utils/money';
import { EmptyState } from '../ui/EmptyState';

export function BalanceList({ balances, currentUserId }) {
  if (balances.length === 0) {
    return (
      <EmptyState
        icon={Scale}
        title="No balances yet"
        description="Add an expense to see who owes whom in this group."
      />
    );
  }

  return (
    <div className="space-y-3">
      {balances.map((item) => {
        const isMe = item.userId === currentUserId;
        const positive = item.balancePaise > 0;
        const negative = item.balancePaise < 0;

        return (
          <div
            key={item.userId}
            className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:p-5"
          >
            <div className="flex items-center gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-semibold text-slate-700">
                {item.name?.charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  {item.name} {isMe && <span className="text-teal-700">(You)</span>}
                </p>
                <p className="text-xs text-slate-500">{item.email}</p>
              </div>
            </div>

            <div className="sm:text-right">
              {positive ? (
                <>
                  <span className="inline-flex rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-700 ring-1 ring-emerald-600/15">
                    +{formatRupees(item.balancePaise)}
                  </span>
                  <p className="mt-1 text-xs text-emerald-700">is owed</p>
                </>
              ) : negative ? (
                <>
                  <span className="inline-flex rounded-full bg-rose-50 px-3 py-1 text-sm font-semibold text-rose-600 ring-1 ring-rose-600/15">
                    {formatRupees(item.balancePaise)}
                  </span>
                  <p className="mt-1 text-xs text-rose-600">owes</p>
                </>
              ) : (
                <span className="inline-flex rounded-full bg-slate-100 px-3 py-1 text-sm font-medium text-slate-600">
                  Settled up
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
