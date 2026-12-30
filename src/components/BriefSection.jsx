import {
  AlertOctagon,
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  HelpCircle,
  Info,
  XCircle,
} from 'lucide-react';

import AutoTextarea from './AutoTextarea.jsx';

const STATUS_BADGES = {
  Confirmed: {
    label: 'Confirmed',
    className:
      'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/80',
    Icon: CheckCircle2,
  },
  Partial: {
    label: 'Confirmed + open items',
    className:
      'bg-sky-50 text-sky-900 border-sky-200 dark:bg-sky-950/60 dark:text-sky-200 dark:border-sky-800/80',
    Icon: Info,
  },
  Unclear: {
    label: 'Needs clarification',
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
    label: 'Conflict — resolve',
    className:
      'bg-orange-50 text-orange-900 border-orange-300 dark:bg-orange-950/60 dark:text-orange-200 dark:border-orange-700/80',
    Icon: AlertOctagon,
  },
  Missing: {
    label: 'To be confirmed',
    className:
      'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-800/80',
    Icon: XCircle,
  },
};

export default function BriefSection({ fields, onChangeField, onCopyBrief, copiedKey }) {
  return (
    <section
      id="brief-section"
      aria-labelledby="brief-heading"
      className="br-card rounded-2xl p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--color-divider)] pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 id="brief-heading" className="text-lg font-semibold text-[var(--color-text-primary)]">
              2. Draft Project Brief
            </h2>
            <span className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-xs font-bold tracking-wide text-amber-900 uppercase dark:border-amber-700/80 dark:bg-amber-950/60 dark:text-amber-200">
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              DRAFT – REVIEW BEFORE SENDING
            </span>
          </div>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
            Generated deterministically from verified items only. Edit any field freely — manual
            edits stay clearly labelled and do not alter verification status.
          </p>
        </div>

        <button
          type="button"
          onClick={onCopyBrief}
          className="br-btn-secondary inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition"
        >
          {copiedKey === 'brief' ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              Brief copied
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              Copy Brief
            </>
          )}
        </button>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
        {fields.map((field) => {
          const badge = STATUS_BADGES[field.verificationStatus] || STATUS_BADGES.Missing;
          const BadgeIcon = badge.Icon;

          return (
            <div key={field.key} className="br-panel-soft rounded-xl p-4">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor={`brief-field-${field.key}`}
                  className="text-sm font-semibold text-[var(--color-text-primary)]"
                >
                  {field.label}
                </label>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${badge.className}`}
                  >
                    <BadgeIcon className="h-3 w-3" aria-hidden="true" />
                    {badge.label}
                  </span>

                  {field.userEdited && (
                    <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700 dark:border-indigo-800/80 dark:bg-indigo-950/60 dark:text-indigo-300">
                      Edited manually
                    </span>
                  )}
                </div>
              </div>

              <AutoTextarea
                id={`brief-field-${field.key}`}
                rows={field.value.includes('\n') ? 3 : 2}
                value={field.value}
                onChange={(e) => onChangeField(field.key, e.target.value)}
                className="br-input w-full rounded-lg px-3 py-2 text-sm leading-relaxed"
              />

              {field.userEdited &&
                field.verificationStatus !== 'Confirmed' &&
                field.verificationStatus !== 'Partial' && (
                  <p className="mt-1.5 text-[11px] text-[var(--color-text-muted)]">
                    Original status remains {field.verificationStatus} (manual text is not
                    quote-verified).
                  </p>
                )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
