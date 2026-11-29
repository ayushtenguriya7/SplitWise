import { useMemo, useState } from 'react';
import { api, getErrorMessage } from '../../lib/api';
import { formatRupees, parseRupeesToPaise } from '../../utils/money';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';

const SPLIT_TYPES = [
  { id: 'equal', label: 'Equal' },
  { id: 'exact', label: 'Exact (₹)' },
  { id: 'percent', label: 'Percent (%)' },
];

export function AddExpenseModal({
  open,
  onClose,
  groupId,
  members,
  currentUserId,
  onCreated,
}) {
  const [description, setDescription] = useState('');
  const [amountText, setAmountText] = useState('');
  const [paidBy, setPaidBy] = useState(currentUserId || members[0]?.id || '');
  const [splitType, setSplitType] = useState('equal');
  const [selectedIds, setSelectedIds] = useState(() => members.map((m) => m.id));
  const [customValues, setCustomValues] = useState({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const totalPaise = useMemo(() => parseRupeesToPaise(amountText), [amountText]);

  // Live feedback for Exact and Percent splits
  const splitSummary = useMemo(() => {
    if (splitType === 'equal') {
      if (!totalPaise || selectedIds.length === 0) return null;
      const perPerson = Math.floor(totalPaise / selectedIds.length);
      return `~${formatRupees(perPerson)} per person`;
    }

    if (splitType === 'exact') {
      let enteredPaise = 0;
      for (const id of selectedIds) {
        const parsed = parseRupeesToPaise(customValues[id] || '');
        if (parsed) enteredPaise += parsed;
      }
      if (!totalPaise) return null;
      const diff = totalPaise - enteredPaise;
      if (diff === 0) return { ok: true, text: 'Amounts match total ✓' };
      return {
        ok: false,
        text:
          diff > 0
            ? `${formatRupees(diff)} left to assign`
            : `${formatRupees(-diff)} over total`,
      };
    }

    if (splitType === 'percent') {
      let totalPct = 0;
      for (const id of selectedIds) {
        const num = Number(customValues[id] || 0);
        if (Number.isFinite(num) && num > 0) totalPct += num;
      }
      const rounded = Math.round(totalPct * 100) / 100;
      if (Math.abs(rounded - 100) < 0.001) {
        return { ok: true, text: 'Total is 100% ✓' };
      }
      return {
        ok: false,
        text: `Current total: ${rounded}% (must equal 100%)`,
      };
    }

    return null;
  }, [splitType, totalPaise, selectedIds, customValues]);

  function toggleMember(memberId) {
    setSelectedIds((prev) =>
      prev.includes(memberId) ? prev.filter((id) => id !== memberId) : [...prev, memberId]
    );
  }

  function updateCustomValue(memberId, val) {
    setCustomValues((prev) => ({ ...prev, [memberId]: val }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!totalPaise) {
      return setError('Enter a valid amount like 250 or 250.50');
    }
    if (selectedIds.length === 0) {
      return setError('Select at least one person to split with');
    }

    let participants = [];
    if (splitType === 'equal') {
      participants = selectedIds.map((userId) => ({ userId }));
    } else if (splitType === 'exact') {
      for (const userId of selectedIds) {
        const share = parseRupeesToPaise(customValues[userId] || '');
        if (!share) {
          return setError('Enter a valid positive amount for every selected person');
        }
        participants.push({ userId, amountPaise: share });
      }
    } else if (splitType === 'percent') {
      for (const userId of selectedIds) {
        const pct = Number(customValues[userId]);
        if (!Number.isFinite(pct) || pct <= 0) {
          return setError('Enter a valid percentage above 0 for every selected person');
        }
        participants.push({ userId, percent: pct });
      }
    }

    setSubmitting(true);
    try {
      await api.post(`/groups/${groupId}/expenses`, {
        description: description.trim(),
        amountPaise: totalPaise,
        splitType,
        paidBy,
        participants,
      });
      onCreated();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Add an expense">
      {error && (
        <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="exp-desc" className="block text-sm font-medium text-slate-700">
            Description
          </label>
          <input
            id="exp-desc"
            type="text"
            required
            maxLength={100}
            autoFocus
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Dinner at Beach Shack"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="exp-amt" className="block text-sm font-medium text-slate-700">
              Amount (₹)
            </label>
            <input
              id="exp-amt"
              type="text"
              inputMode="decimal"
              required
              value={amountText}
              onChange={(e) => setAmountText(e.target.value)}
              placeholder="500.00"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            />
          </div>

          <div>
            <label htmlFor="exp-payer" className="block text-sm font-medium text-slate-700">
              Paid by
            </label>
            <select
              id="exp-payer"
              value={paidBy}
              onChange={(e) => setPaidBy(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            >
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.id === currentUserId ? `${m.name} (You)` : m.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <span className="block text-sm font-medium text-slate-700">Split method</span>
          <div className="mt-1.5 grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1">
            {SPLIT_TYPES.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSplitType(tab.id)}
                className={`rounded-lg py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  splitType === tab.id
                    ? 'bg-white text-teal-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-700">Split between</span>
            {splitType === 'equal' && splitSummary && (
              <span className="text-xs font-medium text-teal-700">{splitSummary}</span>
            )}
          </div>

          <div className="mt-2 max-h-48 space-y-2 overflow-y-auto pr-1">
            {members.map((member) => {
              const checked = selectedIds.includes(member.id);
              return (
                <div
                  key={member.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-3 py-2"
                >
                  <label className="flex flex-1 items-center gap-2.5 text-sm text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleMember(member.id)}
                      className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                    />
                    <span className="truncate font-medium">
                      {member.id === currentUserId ? `${member.name} (You)` : member.name}
                    </span>
                  </label>

                  {checked && splitType !== 'equal' && (
                    <div className="flex items-center gap-1">
                      <span className="text-xs text-slate-400">
                        {splitType === 'exact' ? '₹' : '%'}
                      </span>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={customValues[member.id] ?? ''}
                        onChange={(e) => updateCustomValue(member.id, e.target.value)}
                        placeholder={splitType === 'exact' ? '0.00' : '50'}
                        className="w-20 rounded-md border border-slate-300 px-2 py-1 text-right text-sm focus:border-teal-600 focus:outline-none"
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {splitType !== 'equal' && splitSummary && (
            <p
              className={`mt-2 text-xs font-medium ${
                splitSummary.ok ? 'text-emerald-700' : 'text-rose-600'
              }`}
            >
              {splitSummary.text}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            Save expense
          </Button>
        </div>
      </form>
    </Modal>
  );
}
