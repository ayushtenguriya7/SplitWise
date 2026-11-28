import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Mail, Plus, Search, Users, X } from 'lucide-react';
import { api, getErrorMessage } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useDebounce } from '../hooks/useDebounce';
import { Navbar } from '../components/Navbar';
import { GroupCard } from '../components/GroupCard';
import { CreateGroupModal } from '../components/CreateGroupModal';
import { Button } from '../components/ui/Button';
import { Spinner } from '../components/ui/Spinner';
import { EmptyState } from '../components/ui/EmptyState';

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [groups, setGroups] = useState([]);
  const [invites, setInvites] = useState([]);
  const [actingInviteId, setActingInviteId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const debouncedSearch = useDebounce(search, 200);

  const fetchGroups = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      const [groupsRes, invitesRes] = await Promise.all([
        api.get('/groups'),
        api.get('/groups/invites'),
      ]);
      setGroups(groupsRes.data.groups ?? []);
      setInvites(invitesRes.data.invites ?? []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const [groupsRes, invitesRes] = await Promise.all([
          api.get('/groups'),
          api.get('/groups/invites'),
        ]);
        if (active) {
          setGroups(groupsRes.data.groups ?? []);
          setInvites(invitesRes.data.invites ?? []);
        }
      } catch (err) {
        if (active) setError(getErrorMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, []);

  const handleAcceptInvite = useCallback(async (groupId) => {
    setActingInviteId(groupId);
    setError('');
    try {
      const res = await api.post(`/groups/invites/${groupId}/accept`);
      setInvites((prev) => prev.filter((i) => i.groupId !== groupId));
      setGroups((prev) => [res.data.group, ...prev]);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setActingInviteId(null);
    }
  }, []);

  const handleDeclineInvite = useCallback(async (groupId) => {
    setActingInviteId(groupId);
    setError('');
    try {
      await api.post(`/groups/invites/${groupId}/decline`);
      setInvites((prev) => prev.filter((i) => i.groupId !== groupId));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setActingInviteId(null);
    }
  }, []);

  const filteredGroups = useMemo(() => {
    const query = debouncedSearch.trim().toLowerCase();
    if (!query) return groups;
    return groups.filter((g) => g.name.toLowerCase().includes(query));
  }, [groups, debouncedSearch]);

  const handleGroupCreated = useCallback(
    (newGroup) => {
      setGroups((prev) => [newGroup, ...prev]);
      navigate(`/groups/${newGroup.id}`);
    },
    [navigate]
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Welcome, {user?.name}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Select a group to view expenses, balances, and settle-up suggestions.
            </p>
          </div>

          <Button onClick={() => setModalOpen(true)} className="shrink-0">
            <Plus className="h-4 w-4" />
            New group
          </Button>
        </div>

        {invites.length > 0 && (
          <section className="mt-6 rounded-2xl border border-teal-200 bg-teal-50/70 p-4 sm:p-5">
            <div className="flex items-center gap-2 text-teal-900">
              <Mail className="h-4 w-4 text-teal-700" />
              <h2 className="text-sm font-semibold">
                Pending group invitations ({invites.length})
              </h2>
            </div>

            <div className="mt-3 space-y-2.5">
              {invites.map((invite) => (
                <div
                  key={invite.groupId}
                  className="flex flex-col gap-3 rounded-xl border border-teal-200/80 bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{invite.groupName}</p>
                    <p className="text-xs text-slate-500">
                      Invited by {invite.invitedBy?.name || 'a group admin'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="secondary"
                      disabled={actingInviteId === invite.groupId}
                      onClick={() => handleDeclineInvite(invite.groupId)}
                      className="px-3 py-1.5 text-xs"
                    >
                      <X className="h-3.5 w-3.5" />
                      Decline
                    </Button>
                    <Button
                      loading={actingInviteId === invite.groupId}
                      onClick={() => handleAcceptInvite(invite.groupId)}
                      className="px-3 py-1.5 text-xs"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Accept
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {groups.length > 0 && (
          <div className="relative mt-6">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter your groups..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 shadow-xs focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20 sm:max-w-sm"
            />
          </div>
        )}

        <div className="mt-6">
          {loading ? (
            <Spinner label="Loading your groups..." />
          ) : error ? (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center">
              <p className="text-sm font-medium text-rose-800">{error}</p>
              <Button variant="secondary" onClick={fetchGroups} className="mt-3">
                Try again
              </Button>
            </div>
          ) : groups.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No groups yet"
              description="Create your first group for a trip, shared flat, or dinner with friends."
              action={
                <Button onClick={() => setModalOpen(true)}>
                  <Plus className="h-4 w-4" />
                  Create your first group
                </Button>
              }
            />
          ) : filteredGroups.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No matching groups"
              description={`No groups matched "${debouncedSearch}".`}
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredGroups.map((group) => (
                <GroupCard key={group.id} group={group} />
              ))}
            </div>
          )}
        </div>
      </main>

      <CreateGroupModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreated={handleGroupCreated}
      />
    </div>
  );
}
