import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Plus, Receipt, UserPlus, Users } from 'lucide-react';
import { api, getErrorMessage } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useGroupSocket } from '../hooks/useGroupSocket';
import { formatRupees } from '../utils/money';
import { Navbar } from '../components/Navbar';
import { ExpenseItem } from '../components/group/ExpenseItem';
import { AddExpenseModal } from '../components/group/AddExpenseModal';
import { AddMemberModal } from '../components/group/AddMemberModal';
import { BalanceList } from '../components/group/BalanceList';
import { SettleUpTab } from '../components/group/SettleUpTab';
import { MembersTab } from '../components/group/MembersTab';
import { ActivityTab } from '../components/group/ActivityTab';
import { Button } from '../components/ui/Button';
import { Spinner } from '../components/ui/Spinner';
import { EmptyState } from '../components/ui/EmptyState';

const TABS = [
  { id: 'expenses', label: 'Expenses' },
  { id: 'balances', label: 'Balances' },
  { id: 'settle', label: 'Settle up' },
  { id: 'members', label: 'Members' },
  { id: 'activity', label: 'Activity' },
];

export default function GroupPage() {
  const { groupId } = useParams();
  const { user } = useAuth();

  const [group, setGroup] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [balances, setBalances] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [settlements, setSettlements] = useState([]);
  const [activities, setActivities] = useState([]);
  const [activeTab, setActiveTab] = useState('expenses');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [memberModalOpen, setMemberModalOpen] = useState(false);

  const loadGroupData = useCallback(async () => {
    setError('');
    try {
      const [groupRes, expensesRes, balancesRes, suggestionsRes, settlementsRes, activitiesRes] =
        await Promise.all([
          api.get(`/groups/${groupId}`),
          api.get(`/groups/${groupId}/expenses`),
          api.get(`/groups/${groupId}/balances`),
          api.get(`/groups/${groupId}/balances/suggestions`),
          api.get(`/groups/${groupId}/settlements`),
          api.get(`/groups/${groupId}/activities`),
        ]);

      setGroup(groupRes.data.group);
      setExpenses(expensesRes.data.expenses ?? []);
      setBalances(balancesRes.data.balances ?? []);
      setSuggestions(suggestionsRes.data.suggestions ?? []);
      setSettlements(settlementsRes.data.settlements ?? []);
      setActivities(activitiesRes.data.activities ?? []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [groupId]);

  useEffect(() => {
    let active = true;
    async function init() {
      if (active) await loadGroupData();
    }
    init();
    return () => {
      active = false;
    };
  }, [loadGroupData]);

  // Real-time live refresh when another member changes the group
  const { live } = useGroupSocket(groupId, loadGroupData);

  const myMembership = useMemo(
    () => group?.members?.find((m) => m.id === user?.id),
    [group, user]
  );
  const isGroupAdmin = myMembership?.role === 'admin';

  const myBalancePaise = useMemo(() => {
    const mine = balances.find((b) => b.userId === user?.id);
    return mine?.balancePaise ?? 0;
  }, [balances, user]);

  // Optimistic soft-delete: remove from UI immediately, then refresh balances & history
  const handleDeleteExpense = useCallback(
    async (expenseId) => {
      const previous = expenses;
      setExpenses((curr) => curr.filter((e) => e._id !== expenseId));
      try {
        await api.delete(`/groups/${groupId}/expenses/${expenseId}`);
        await loadGroupData();
      } catch (err) {
        setExpenses(previous);
        setError(getErrorMessage(err));
      }
    },
    [expenses, groupId, loadGroupData]
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-teal-700 hover:text-teal-800"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to groups
        </Link>

        {loading ? (
          <Spinner label="Loading group..." />
        ) : error && !group ? (
          <div className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center">
            <p className="text-sm font-medium text-rose-800">{error}</p>
            <Button variant="secondary" onClick={loadGroupData} className="mt-3">
              Retry
            </Button>
          </div>
        ) : (
          <>
            {/* Group Header Card */}
            <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2.5">
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                      {group?.name}
                    </h1>
                    {live && (
                      <span
                        title="Real-time updates active"
                        className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-emerald-600/15"
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        Live
                      </span>
                    )}
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-3 text-sm text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="h-4 w-4 text-slate-400" />
                      {group?.members?.length ?? 0} members
                    </span>
                    <span>•</span>
                    {myBalancePaise > 0 ? (
                      <span className="font-semibold text-emerald-700">
                        You are owed {formatRupees(myBalancePaise)}
                      </span>
                    ) : myBalancePaise < 0 ? (
                      <span className="font-semibold text-rose-600">
                        You owe {formatRupees(-myBalancePaise)}
                      </span>
                    ) : (
                      <span className="font-medium text-slate-600">All settled up</span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {isGroupAdmin && (
                    <Button variant="secondary" onClick={() => setMemberModalOpen(true)}>
                      <UserPlus className="h-4 w-4" />
                      Invite member
                    </Button>
                  )}
                  <Button onClick={() => setExpenseModalOpen(true)}>
                    <Plus className="h-4 w-4" />
                    Add expense
                  </Button>
                </div>
              </div>

              {/* Responsive Tabs */}
              <nav className="mt-6 flex gap-1 overflow-x-auto border-t border-slate-100 pt-3">
                {TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`shrink-0 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors cursor-pointer ${
                      activeTab === tab.id
                        ? 'bg-teal-50 text-teal-800'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                    {tab.id === 'settle' && suggestions.length > 0 && (
                      <span className="ml-1.5 rounded-full bg-teal-700 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                        {suggestions.length}
                      </span>
                    )}
                  </button>
                ))}
              </nav>
            </div>

            {error && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {error}
              </div>
            )}

            {/* Tab Content */}
            <div className="mt-6">
              {activeTab === 'expenses' &&
                (expenses.length === 0 ? (
                  <EmptyState
                    icon={Receipt}
                    title="No expenses yet"
                    description="Add your first shared expense and split it equally, by exact amounts, or by percentage."
                    action={
                      <Button onClick={() => setExpenseModalOpen(true)}>
                        <Plus className="h-4 w-4" />
                        Add first expense
                      </Button>
                    }
                  />
                ) : (
                  <div className="space-y-3">
                    {expenses.map((expense) => (
                      <ExpenseItem
                        key={expense._id}
                        expense={expense}
                        currentUserId={user?.id}
                        isGroupAdmin={isGroupAdmin}
                        onDelete={handleDeleteExpense}
                      />
                    ))}
                  </div>
                ))}

              {activeTab === 'balances' && (
                <BalanceList balances={balances} currentUserId={user?.id} />
              )}

              {activeTab === 'settle' && group && (
                <SettleUpTab
                  groupId={groupId}
                  members={group.members}
                  suggestions={suggestions}
                  settlements={settlements}
                  currentUserId={user?.id}
                  onSettled={loadGroupData}
                />
              )}

              {activeTab === 'members' && group && (
                <MembersTab
                  groupId={groupId}
                  members={group.members}
                  pendingInvites={group.pendingInvites ?? []}
                  currentUserId={user?.id}
                  isGroupAdmin={isGroupAdmin}
                  onMemberAdded={loadGroupData}
                />
              )}

              {activeTab === 'activity' && (
                <ActivityTab activities={activities} currentUserId={user?.id} />
              )}
            </div>
          </>
        )}
      </main>

      {group && expenseModalOpen && (
        <AddExpenseModal
          open={expenseModalOpen}
          onClose={() => setExpenseModalOpen(false)}
          groupId={groupId}
          members={group.members}
          currentUserId={user?.id}
          onCreated={loadGroupData}
        />
      )}

      {group && memberModalOpen && (
        <AddMemberModal
          open={memberModalOpen}
          onClose={() => setMemberModalOpen(false)}
          groupId={groupId}
          onAdded={loadGroupData}
        />
      )}
    </div>
  );
}
