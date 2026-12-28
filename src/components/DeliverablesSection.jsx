import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ListChecks,
  Plus,
  Trash2,
  UserPen,
  XCircle,
} from 'lucide-react';

const STATUS_BADGE = {
  Confirmed: {
    label: 'Confirmed',
    className: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    Icon: CheckCircle2,
  },
  Unclear: {
    label: 'Unclear',
    className: 'bg-amber-50 text-amber-900 border-amber-300',
    Icon: AlertTriangle,
  },
  Missing: {
    label: 'To be confirmed',
    className: 'bg-rose-50 text-rose-800 border-rose-200',
    Icon: XCircle,
  },
  Manual: {
    label: 'Added manually',
    className: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    Icon: UserPen,
  },
};

function DeliverableRow({ item, onToggle, onRename, onRemove }) {
  const badge =
    item.source === 'manual'
      ? STATUS_BADGE.Manual
      : STATUS_BADGE[item.status] || STATUS_BADGE.Missing;
  const BadgeIcon = badge.Icon;

  return (
    <li className="flex flex-wrap items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 sm:flex-nowrap">
      <input
        id={`del-check-${item.id}`}
        type="checkbox"
        checked={item.checked}
        onChange={() => onToggle(item.id)}
        aria-label={`Mark ${item.name} as included`}
        className="h-4 w-4 shrink-0 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
      />

      <input
        type="text"
        value={item.name}
        onChange={(e) => onRename(item.id, e.target.value)}
        aria-label={`Deliverable name for ${item.name}`}
        className={`min-w-0 flex-1 rounded-md border border-transparent bg-transparent px-1.5 py-0.5 text-sm transition hover:border-slate-200 focus:border-blue-500 focus:bg-white ${
          item.checked ? 'text-slate-900 font-medium' : 'text-slate-700'
        }`}
      />

      <div className="flex shrink-0 items-center gap-1.5">
        <span
          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${badge.className}`}
        >
          <BadgeIcon className="h-3 w-3" aria-hidden="true" />
          {badge.label}
        </span>

        {item.source === 'verified' && item.userEdited && (
          <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
            Edited manually
          </span>
        )}

        <button
          type="button"
          onClick={() => onRemove(item.id)}
          aria-label={`Remove deliverable ${item.name}`}
          className="rounded-lg p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </li>
  );
}

export default function DeliverablesSection({
  deliverables,
  onToggle,
  onRename,
  onAdd,
  onRemove,
}) {
  const [newItemText, setNewItemText] = useState('');

  const verifiedItems = deliverables.filter((d) => d.source !== 'manual');
  const manualItems = deliverables.filter((d) => d.source === 'manual');

  function handleAddSubmit(event) {
    event.preventDefault();
    const trimmed = newItemText.trim();
    if (!trimmed) return;
    onAdd(trimmed);
    setNewItemText('');
  }

  return (
    <section
      id="deliverables-section"
      aria-labelledby="deliverables-heading"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="border-b border-slate-200 pb-4">
        <h2
          id="deliverables-heading"
          className="flex items-center gap-2 text-lg font-semibold text-slate-900"
        >
          <ListChecks className="h-5 w-5 text-blue-600" aria-hidden="true" />
          3. Deliverables Checklist
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Tick items to confirm what you plan to include, edit names inline, or add your own
          items below. Manually added items stay separated from quote-verified items.
        </p>
      </div>

      {/* Verified & To Be Confirmed items */}
      <div className="mt-4">
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
          From verified review ({verifiedItems.length})
        </h3>
        {verifiedItems.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-500">
            All generated items were removed. Add manual deliverables below if needed.
          </p>
        ) : (
          <ul className="space-y-2">
            {verifiedItems.map((item) => (
              <DeliverableRow
                key={item.id}
                item={item}
                onToggle={onToggle}
                onRename={onRename}
                onRemove={onRemove}
              />
            ))}
          </ul>
        )}
      </div>

      {/* Manually added items kept separate */}
      <div className="mt-6 rounded-xl border border-indigo-100 bg-indigo-50/40 p-4">
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-indigo-800">
          Manually added by you ({manualItems.length}) — not quote-verified
        </h3>

        {manualItems.length > 0 && (
          <ul className="mb-3 space-y-2">
            {manualItems.map((item) => (
              <DeliverableRow
                key={item.id}
                item={item}
                onToggle={onToggle}
                onRename={onRename}
                onRemove={onRemove}
              />
            ))}
          </ul>
        )}

        <form onSubmit={handleAddSubmit} className="flex flex-wrap gap-2 sm:flex-nowrap">
          <label htmlFor="new-deliverable-input" className="sr-only">
            Add a manual deliverable
          </label>
          <input
            id="new-deliverable-input"
            type="text"
            value={newItemText}
            onChange={(e) => setNewItemText(e.target.value)}
            placeholder="Add another deliverable (e.g., handover walkthrough call)…"
            className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600"
          />
          <button
            type="submit"
            disabled={!newItemText.trim()}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Item
          </button>
        </form>
      </div>
    </section>
  );
}
