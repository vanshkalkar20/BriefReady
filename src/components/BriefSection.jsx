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

const STATUS_BADGES = {
  Confirmed: {
    label: 'Confirmed',
    className: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    Icon: CheckCircle2,
  },
  Partial: {
    label: 'Confirmed + open items',
    className: 'bg-sky-50 text-sky-900 border-sky-200',
    Icon: Info,
  },
  Unclear: {
    label: 'Needs clarification',
    className: 'bg-amber-50 text-amber-900 border-amber-300',
    Icon: AlertTriangle,
  },
  'Not decided': {
    label: 'Not decided',
    className: 'bg-slate-100 text-slate-800 border-slate-300',
    Icon: HelpCircle,
  },
  Contradictory: {
    label: 'Conflict — resolve',
    className: 'bg-orange-50 text-orange-900 border-orange-300',
    Icon: AlertOctagon,
  },
  Missing: {
    label: 'To be confirmed',
    className: 'bg-rose-50 text-rose-800 border-rose-200',
    Icon: XCircle,
  },
};

export default function BriefSection({ fields, onChangeField, onCopyBrief, copiedKey }) {
  return (
    <section
      id="brief-section"
      aria-labelledby="brief-heading"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 id="brief-heading" className="text-lg font-semibold text-slate-900">
              2. Draft Project Brief
            </h2>
            <span className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-xs font-bold tracking-wide text-amber-900 uppercase">
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              DRAFT – REVIEW BEFORE SENDING
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Generated deterministically from verified items only. Edit any field freely — manual
            edits stay clearly labelled and do not alter verification status.
          </p>
        </div>

        <button
          type="button"
          onClick={onCopyBrief}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs transition hover:border-blue-400 hover:bg-blue-50 hover:text-blue-800"
        >
          {copiedKey === 'brief' ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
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
            <div
              key={field.key}
              className="rounded-xl border border-slate-200 bg-slate-50/50 p-4"
            >
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor={`brief-field-${field.key}`}
                  className="text-sm font-semibold text-slate-800"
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
                    <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                      Edited manually
                    </span>
                  )}
                </div>
              </div>

              <textarea
                id={`brief-field-${field.key}`}
                rows={field.value.includes('\n') ? 3 : 2}
                value={field.value}
                onChange={(e) => onChangeField(field.key, e.target.value)}
                className="w-full resize-y rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm leading-relaxed text-slate-900 focus:border-blue-600"
              />

              {field.userEdited &&
                field.verificationStatus !== 'Confirmed' &&
                field.verificationStatus !== 'Partial' && (
                  <p className="mt-1.5 text-[11px] text-slate-500">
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
