import { useState } from 'react';
import { api, getErrorMessage } from '../../lib/api';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';

export function AddMemberModal({ open, onClose, groupId, onAdded }) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function handleClose() {
    setEmail('');
    setError('');
    onClose();
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await api.post(`/groups/${groupId}/members`, { email });
      await onAdded();
      handleClose();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open={open} onClose={handleClose} title="Invite member to group">
      {error && (
        <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="member-email" className="block text-sm font-medium text-slate-700">
            Friend&apos;s registered email
          </label>
          <input
            id="member-email"
            type="email"
            required
            autoFocus
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="friend@example.com"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
          />
          <p className="mt-1.5 text-xs text-slate-500">
            They will receive an invite on their Dashboard and join once they accept.
          </p>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={handleClose}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            Send invite
          </Button>
        </div>
      </form>
    </Modal>
  );
}
