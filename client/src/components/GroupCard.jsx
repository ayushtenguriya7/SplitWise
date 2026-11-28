import { memo } from 'react';
import { Link } from 'react-router-dom';
import { Users, ChevronRight, ShieldCheck } from 'lucide-react';

export const GroupCard = memo(function GroupCard({ group }) {
  const isAdmin = group.role === 'admin';

  return (
    <Link
      to={`/groups/${group.id}`}
      className="group flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:border-teal-300 hover:shadow-md"
    >
      <div className="flex items-center gap-4 min-w-0">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 group-hover:bg-teal-700 group-hover:text-white transition-colors">
          <Users className="h-5 w-5" />
        </div>

        <div className="min-w-0">
          <h3 className="truncate text-base font-semibold text-slate-900 group-hover:text-teal-700">
            {group.name}
          </h3>
          <div className="mt-1 flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                isAdmin
                  ? 'bg-teal-50 text-teal-700 ring-1 ring-teal-600/15'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {isAdmin && <ShieldCheck className="h-3 w-3" />}
              {isAdmin ? 'Admin' : 'Member'}
            </span>
          </div>
        </div>
      </div>

      <ChevronRight className="h-5 w-5 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-teal-700" />
    </Link>
  );
});
