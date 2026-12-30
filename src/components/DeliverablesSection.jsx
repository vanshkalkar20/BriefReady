import { useState } from 'react';
import AutoTextarea from './AutoTextarea.jsx';
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  ListChecks,
  Plus,
  Trash2,
  UserPen,
  XCircle,
} from 'lucide-react';

const STATUS_BADGE = {
  Confirmed: {
    label: 'Confirmed',
    className:
      'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/80',
    Icon: CheckCircle2,
  },
  Unclear: {
    label: 'Unclear',
    className:
      'bg-amber-50 text-amber-900 border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-700/80',
    Icon: AlertTriangle,
  },
  'Not decided': {
    label: 'Not decided',
    className:
      'bg-slate-100 text-slate-800 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-600',
    Icon: HelpCircle,
  },
  Contradictory: {
    label: 'Conflict',
    className:
      'bg-orange-50 text-orange-900 border-orange-300 dark:bg-orange-950/60 dark:text-orange-200 dark:border-orange-700/80',
    Icon: AlertOctagon,
  },
  Missing: {
    label: 'To discuss',
    className:
      'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-800/80',
    Icon: XCircle,
  },
  Manual: {
    label: 'Added manually',
    className:
      'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/80',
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
    <li className="flex flex-col gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-3.5 py-2.5 sm:flex-row sm:items-start sm:gap-2.5">
      <div className="flex min-w-0 flex-1 items-start gap-2.5">
        <input
          id={`del-check-${item.id}`}
          type="checkbox"
          checked={item.checked}
          onChange={() => onToggle(item.id)}
          aria-label={`Mark ${item.name} as included`}
          className="mt-1 h-4 w-4 shrink-0 rounded border-[var(--color-border-strong)] accent-[var(--color-primary)]"
        />

        <AutoTextarea
          rows={1}
          singleLine
          value={item.name}
          placeholder="Deliverable name"
          onChange={(e) => onRename(item.id, e.target.value.replace(/\r?\n/g, ' '))}
          aria-label={item.name ? `Edit deliverable: ${item.name}` : 'Edit deliverable name'}
          className={`min-w-0 flex-1 rounded-md border border-transparent bg-transparent px-1.5 py-0.5 text-sm leading-snug placeholder:text-[var(--color-text-placeholder)] transition hover:border-[var(--color-border)] focus:border-[var(--color-focus)] focus:bg-[var(--color-bg-input)] ${
            item.checked
              ? 'font-medium text-[var(--color-text-primary)]'
              : 'text-[var(--color-text-secondary)]'
          }`}
        />
      </div>

      <div className="flex shrink-0 items-center justify-end gap-1.5 pl-6 sm:pl-0">
        <span
          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${badge.className}`}
        >
          <BadgeIcon className="h-3 w-3" aria-hidden="true" />
          {badge.label}
        </span>

        {item.source === 'verified' && item.userEdited && (
          <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700 dark:border-indigo-800/80 dark:bg-indigo-950/60 dark:text-indigo-300">
            Edited manually
          </span>
        )}

        <button
          type="button"
          onClick={() => onRemove(item.id)}
          aria-label={`Remove deliverable ${item.name}`}
          className="rounded-lg p-1 text-[var(--color-text-muted)] transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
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

  const confirmedItems = deliverables.filter(
    (d) => d.source !== 'manual' && d.group === 'confirmed',
  );
  const conditionalItems = deliverables.filter(
    (d) => d.source !== 'manual' && d.group === 'conditional',
  );
  const discussItems = deliverables.filter(
    (d) =>
      d.source !== 'manual' &&
      (d.group === 'discuss' || (!d.group && d.status !== 'Confirmed')),
  );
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
      className="br-card rounded-2xl p-5 sm:p-6"
    >
      <div className="border-b border-[var(--color-divider)] pb-4">
        <h2
          id="deliverables-heading"
          className="flex items-center gap-2 text-lg font-semibold text-[var(--color-text-primary)]"
        >
          <ListChecks className="h-5 w-5 text-[var(--color-primary)]" aria-hidden="true" />
          3. Deliverables Checklist
        </h2>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          Separates confirmed deliverables from conditional deliverables and open decisions to
          discuss. Project types, specs, and revision limits are not listed as deliverables.
        </p>
      </div>

      {/* A. Confirmed deliverables */}
      <div className="mt-4">
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-emerald-800 dark:text-emerald-300">
          Confirmed deliverables ({confirmedItems.length})
        </h3>
        {confirmedItems.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[var(--color-border-strong)] bg-[var(--color-bg-card-soft)] px-4 py-3 text-xs text-[var(--color-text-secondary)]">
            No specific deliverables are explicitly confirmed yet.
          </p>
        ) : (
          <ul className="space-y-2">
            {confirmedItems.map((item) => (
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

      {/* B. Conditional / unclear deliverables */}
      {conditionalItems.length > 0 && (
        <div className="mt-5">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-amber-800 dark:text-amber-300">
            Conditional / unclear deliverables ({conditionalItems.length})
          </h3>
          <ul className="space-y-2">
            {conditionalItems.map((item) => (
              <DeliverableRow
                key={item.id}
                item={item}
                onToggle={onToggle}
                onRename={onRename}
                onRemove={onRemove}
              />
            ))}
          </ul>
        </div>
      )}

      {/* C. Items to be discussed (unresolved project decisions, NOT deliverables) */}
      {discussItems.length > 0 && (
        <div className="mt-5">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
            Items to be discussed — not deliverables ({discussItems.length})
          </h3>
          <ul className="space-y-2">
            {discussItems.map((item) => (
              <DeliverableRow
                key={item.id}
                item={item}
                onToggle={onToggle}
                onRename={onRename}
                onRemove={onRemove}
              />
            ))}
          </ul>
        </div>
      )}

      {/* Manually added items kept separate */}
      <div className="mt-6 rounded-xl border border-indigo-200/80 bg-indigo-50/40 p-4 dark:border-indigo-900/70 dark:bg-indigo-950/25">
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-indigo-800 dark:text-indigo-300">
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

        <form onSubmit={handleAddSubmit} className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <label htmlFor="new-deliverable-input" className="sr-only">
            Add a manual deliverable
          </label>
          <input
            id="new-deliverable-input"
            type="text"
            value={newItemText}
            onChange={(e) => setNewItemText(e.target.value)}
            placeholder="Add another deliverable (e.g., handover walkthrough call)…"
            className="br-input min-w-0 flex-1 rounded-lg px-3 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={!newItemText.trim()}
            className="br-btn-primary inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition sm:w-auto"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Item
          </button>
        </form>
      </div>
    </section>
  );
}
