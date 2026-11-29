import { Activity, HandCoins, Receipt, Trash2, UserPlus, Users } from 'lucide-react';
import { formatDateTime } from '../../utils/date';
import { EmptyState } from '../ui/EmptyState';

const TYPE_META = {
  GROUP_CREATED: { icon: Users, color: 'bg-teal-50 text-teal-700' },
  MEMBER_INVITED: { icon: UserPlus, color: 'bg-indigo-50 text-indigo-700' },
  MEMBER_ADDED: { icon: UserPlus, color: 'bg-sky-50 text-sky-700' },
  EXPENSE_ADDED: { icon: Receipt, color: 'bg-emerald-50 text-emerald-700' },
  EXPENSE_DELETED: { icon: Trash2, color: 'bg-rose-50 text-rose-600' },
  SETTLEMENT_RECORDED: { icon: HandCoins, color: 'bg-amber-50 text-amber-700' },
};

export function ActivityTab({ activities, currentUserId }) {
  if (activities.length === 0) {
    return (
      <EmptyState
        icon={Activity}
        title="No activity yet"
        description="Every expense, deletion, new member, and settlement is logged here."
      />
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      <div className="divide-y divide-slate-100">
        {activities.map((item) => {
          const meta = TYPE_META[item.type] || {
            icon: Activity,
            color: 'bg-slate-100 text-slate-600',
          };
          const Icon = meta.icon;
          const actorName =
            item.actor?.id === currentUserId ? 'You' : item.actor?.name || 'Someone';
          const when = formatDateTime(item.createdAt);

          return (
            <div key={item.id} className="flex items-start gap-3.5 py-3.5 first:pt-0 last:pb-0">
              <div
                className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${meta.color}`}
              >
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm text-slate-700">
                  <span className="font-semibold text-slate-900">{actorName}</span>{' '}
                  {item.message}
                </p>
                <p className="mt-0.5 text-xs text-slate-400">{when}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
