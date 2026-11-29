import { useState } from 'react';
import { Clock, ShieldCheck, UserPlus } from 'lucide-react';
import { Button } from '../ui/Button';
import { AddMemberModal } from './AddMemberModal';

export function MembersTab({
  groupId,
  members,
  pendingInvites = [],
  currentUserId,
  isGroupAdmin,
  onMemberAdded,
}) {
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Active members ({members.length})
            </h2>
            <p className="text-xs text-slate-500">
              {isGroupAdmin
                ? 'Invite registered users by email. They join once they accept.'
                : 'Only group admins can invite new members.'}
            </p>
          </div>

          {isGroupAdmin && (
            <Button onClick={() => setModalOpen(true)}>
              <UserPlus className="h-4 w-4" />
              Invite member
            </Button>
          )}
        </div>

        <div className="mt-4 divide-y divide-slate-100">
          {members.map((member) => {
            const isMe = member.id === currentUserId;
            const isAdmin = member.role === 'admin';

            return (
              <div
                key={member.id}
                className="flex items-center justify-between gap-3 py-3.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-50 text-sm font-semibold text-teal-700">
                    {member.name?.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {member.name} {isMe && <span className="text-teal-700">(You)</span>}
                    </p>
                    <p className="truncate text-xs text-slate-500">{member.email}</p>
                  </div>
                </div>

                <span
                  className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    isAdmin
                      ? 'bg-teal-50 text-teal-700 ring-1 ring-teal-600/15'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {isAdmin && <ShieldCheck className="h-3 w-3" />}
                  {isAdmin ? 'Admin' : 'Member'}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {pendingInvites.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
          <h3 className="text-sm font-semibold text-slate-900">
            Pending invites ({pendingInvites.length})
          </h3>
          <div className="mt-3 divide-y divide-slate-100">
            {pendingInvites.map((invite) => (
              <div
                key={invite.id}
                className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">{invite.name}</p>
                  <p className="truncate text-xs text-slate-500">{invite.email}</p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700 ring-1 ring-amber-600/15">
                  <Clock className="h-3 w-3" />
                  Pending
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <AddMemberModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        groupId={groupId}
        onAdded={onMemberAdded}
      />
    </div>
  );
}
