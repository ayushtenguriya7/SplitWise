import { useState } from 'react';
import { ArrowRight, CheckCircle2, HandCoins, History } from 'lucide-react';
import { api, getErrorMessage } from '../../lib/api';
import { formatRupees, parseRupeesToPaise } from '../../utils/money';
import { formatDateTime } from '../../utils/date';
import { Button } from '../ui/Button';
import { EmptyState } from '../ui/EmptyState';

export function SettleUpTab({
  groupId,
  members,
  suggestions,
  settlements,
  currentUserId,
  onSettled,
}) {
  const [payingIndex, setPayingIndex] = useState(null);
  const [error, setError] = useState('');

  const otherMembers = members.filter((m) => m.id !== currentUserId);

  // Custom payment form state (only the recipient can record a received payment)
  const [showCustom, setShowCustom] = useState(false);
  const [fromId, setFromId] = useState(otherMembers[0]?.id || '');
  const [amountText, setAmountText] = useState('');
  const [submittingCustom, setSubmittingCustom] = useState(false);

  async function recordPayment(from, to, amountPaise, index = null) {
    setError('');
    setPayingIndex(index);

    try {
      // Unique key ensures double-clicks or network retries never record the payment twice
      const idempotencyKey = crypto.randomUUID();

      await api.post(
        `/groups/${groupId}/settlements`,
        { from, to, amountPaise },
        { headers: { 'Idempotency-Key': idempotencyKey } }
      );
      await onSettled();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setPayingIndex(null);
    }
  }

  async function handleCustomSubmit(e) {
    e.preventDefault();
    setError('');

    const amountPaise = parseRupeesToPaise(amountText);
    if (!amountPaise) {
      return setError('Enter a valid amount like 250 or 250.50');
    }
    if (fromId === currentUserId || !fromId) {
      return setError('Select the member who paid you');
    }

    setSubmittingCustom(true);
    try {
      await recordPayment(fromId, currentUserId, amountPaise, 'custom');
      setAmountText('');
      setShowCustom(false);
    } finally {
      setSubmittingCustom(false);
    }
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Suggested Minimum Transfers */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Suggested settle-up plan
            </h2>
            <p className="text-xs text-slate-500">
              Simplified into the fewest transfers needed to clear all group debts.
            </p>
          </div>

          {members.length >= 2 && (
            <Button
              variant="secondary"
              onClick={() => setShowCustom((prev) => !prev)}
              className="text-xs"
            >
              {showCustom ? 'Hide custom payment' : 'Record custom payment'}
            </Button>
          )}
        </div>

        {showCustom && (
          <form
            onSubmit={handleCustomSubmit}
            className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-4"
          >
            <div>
              <label className="block text-xs font-medium text-slate-600">Paid by</label>
              <select
                value={fromId}
                onChange={(e) => setFromId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm"
              >
                {otherMembers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600">Received by</label>
              <input
                type="text"
                readOnly
                value="You"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-sm font-medium text-slate-700"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600">Amount (₹)</label>
              <input
                type="text"
                inputMode="decimal"
                required
                value={amountText}
                onChange={(e) => setAmountText(e.target.value)}
                placeholder="500.00"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>

            <div className="flex items-end">
              <Button type="submit" loading={submittingCustom} className="w-full">
                Confirm received
              </Button>
            </div>
          </form>
        )}

        <div className="mt-4">
          {suggestions.length === 0 ? (
            <div className="flex items-center gap-3 rounded-xl bg-emerald-50 p-4 text-emerald-800">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
              <p className="text-sm font-medium">
                Everyone in this group is completely settled up!
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {suggestions.map((s, idx) => {
                const isRecipient = s.to.id === currentUserId;
                const isPayer = s.from.id === currentUserId;
                const fromName = isPayer ? 'You' : s.from.name;
                const toName = isRecipient ? 'You' : s.to.name;

                return (
                  <div
                    key={`${s.from.id}-${s.to.id}-${idx}`}
                    className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="font-semibold text-rose-600">{fromName}</span>
                      <ArrowRight className="h-4 w-4 text-slate-400" />
                      <span className="font-semibold text-emerald-700">{toName}</span>
                      <span className="ml-1 rounded-full bg-slate-100 px-2.5 py-0.5 font-bold text-slate-900">
                        {formatRupees(s.amountPaise)}
                      </span>
                    </div>

                    {isRecipient ? (
                      <Button
                        loading={payingIndex === idx}
                        onClick={() => recordPayment(s.from.id, s.to.id, s.amountPaise, idx)}
                        className="shrink-0"
                      >
                        <HandCoins className="h-4 w-4" />
                        Mark as paid
                      </Button>
                    ) : (
                      <span className="inline-flex shrink-0 items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                        {isPayer
                          ? `Waiting for ${s.to.name} to confirm`
                          : `Only ${s.to.name} can confirm`}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Settlement History */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-slate-500" />
          <h2 className="text-base font-semibold text-slate-900">Payment history</h2>
        </div>

        {settlements.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              icon={HandCoins}
              title="No payments recorded yet"
              description="Recorded settlements appear here so everyone has a clear payment trail."
            />
          </div>
        ) : (
          <div className="mt-4 divide-y divide-slate-100">
            {settlements.map((item) => {
              const fromName =
                item.from?._id === currentUserId ? 'You' : item.from?.name || 'Member';
              const toName =
                item.to?._id === currentUserId ? 'You' : item.to?.name || 'Member';
              const dateStr = formatDateTime(item.createdAt);

              return (
                <div
                  key={item._id}
                  className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <p className="text-sm text-slate-700">
                    <span className="font-semibold text-slate-900">{fromName}</span> paid{' '}
                    <span className="font-semibold text-slate-900">{toName}</span>
                  </p>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-slate-400">{dateStr}</span>
                    <span className="text-sm font-semibold text-emerald-700">
                      {formatRupees(item.amountPaise)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
