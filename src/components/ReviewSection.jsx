import { useEffect, useMemo, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Check,
  CheckCircle2,
  Edit3,
  EyeOff,
  HelpCircle,
  ShieldAlert,
  X,
  XCircle,
} from 'lucide-react';

const STATUS_META = {
  Confirmed: {
    label: 'Confirmed',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    cardClass: 'border-emerald-200/80',
    Icon: CheckCircle2,
    iconClass: 'text-emerald-600',
    highlightClass: 'bg-emerald-100 text-emerald-950 decoration-emerald-500',
  },
  Unclear: {
    label: 'Unclear',
    badgeClass: 'bg-amber-50 text-amber-900 border-amber-300',
    cardClass: 'border-amber-200/90',
    Icon: AlertTriangle,
    iconClass: 'text-amber-600',
    highlightClass: 'bg-amber-100 text-amber-950 decoration-amber-500',
  },
  'Not decided': {
    label: 'Not decided',
    badgeClass: 'bg-slate-100 text-slate-800 border-slate-300',
    cardClass: 'border-slate-300',
    Icon: HelpCircle,
    iconClass: 'text-slate-600',
    highlightClass: 'bg-slate-200 text-slate-950 decoration-slate-500',
  },
  Contradictory: {
    label: 'Contradictory',
    badgeClass: 'bg-orange-50 text-orange-900 border-orange-300',
    cardClass: 'border-orange-300',
    Icon: AlertOctagon,
    iconClass: 'text-orange-600',
    highlightClass: 'bg-orange-100 text-orange-950 decoration-orange-500',
  },
  Missing: {
    label: 'Missing',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-200',
    cardClass: 'border-rose-200/80',
    Icon: XCircle,
    iconClass: 'text-rose-600',
    highlightClass: 'bg-rose-100 text-rose-950',
  },
};

const KIND_LABELS = {
  deliverable: 'Deliverable',
  specification: 'Specification',
  constraint: 'Constraint',
  preference: 'Preference',
  decision: 'Decision',
  feature: 'Feature',
  asset: 'Asset',
  output_format: 'Output format',
  context: 'Context',
};

/**
 * Finds all literal case-insensitive occurrences of a verified quote in the original text.
 * Handles flexible whitespace between words (matching quoteVerifier's normalisation rules).
 */
function findQuoteRanges(originalText, quote) {
  if (!originalText || !quote) return [];
  const trimmed = quote.trim();
  if (!trimmed) return [];

  const escapedWords = trimmed
    .split(/\s+/)
    .map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const pattern = new RegExp(escapedWords.join('\\s+'), 'gi');

  const ranges = [];
  let match;
  while ((match = pattern.exec(originalText)) !== null) {
    ranges.push({ start: match.index, end: match.index + match[0].length });
    if (match[0].length === 0) break;
  }
  return ranges;
}

/**
 * Builds non-overlapping highlighted segments from the original unmasked text.
 * If a Confirmed phrase and an Unclear word overlap (e.g. "Build a modern website"
 * and "modern"), Unclear takes visual priority on the overlapping word so vague
 * wording always stands out clearly.
 */
function buildHighlightedSegments(originalText, items) {
  if (!originalText) return [];
  const length = originalText.length;
  // 0 = plain, 1 = Confirmed, 2 = Unclear, 3 = Not decided, 4 = Contradictory
  const flags = new Uint8Array(length);

  for (const entry of items) {
    if (entry.status === 'Missing') continue;
    const priority =
      entry.status === 'Contradictory'
        ? 4
        : entry.status === 'Not decided'
          ? 3
          : entry.status === 'Unclear'
            ? 2
            : entry.status === 'Confirmed'
              ? 1
              : 0;
    if (!priority) continue;

    const quotesToHighlight = [entry.quote, entry.conflictingQuote].filter(Boolean);
    for (const q of quotesToHighlight) {
      const ranges = findQuoteRanges(originalText, q);
      for (const { start, end } of ranges) {
        for (let i = start; i < end && i < length; i++) {
          if (priority > flags[i]) {
            flags[i] = priority;
          }
        }
      }
    }
  }

  const flagToStatus = {
    4: 'Contradictory',
    3: 'Not decided',
    2: 'Unclear',
    1: 'Confirmed',
  };

  const segments = [];
  let segStart = 0;
  let currentFlag = flags[0] || 0;

  for (let i = 1; i <= length; i++) {
    const nextFlag = i < length ? flags[i] : -1;
    if (nextFlag !== currentFlag) {
      segments.push({
        text: originalText.slice(segStart, i),
        status: flagToStatus[currentFlag] || null,
      });
      segStart = i;
      currentFlag = nextFlag;
    }
  }

  return segments;
}

function getOriginBadge(entry) {
  if (entry.userEdited) {
    return { text: 'Edited manually', className: 'bg-indigo-50 text-indigo-700 border-indigo-200' };
  }
  if (entry.verificationExcluded) {
    return {
      text: 'Quote rejected — Missing',
      className: 'bg-rose-50 text-rose-700 border-rose-200',
    };
  }
  if (entry.origin === 'vague-detector') {
    return { text: 'Vague-word check', className: 'bg-amber-50 text-amber-800 border-amber-200' };
  }
  if (entry.origin === 'checklist') {
    return { text: 'Checklist gap', className: 'bg-slate-100 text-slate-700 border-slate-200' };
  }
  if (entry.quoteVerified) {
    return { text: 'Quote verified', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
  }
  return null;
}

export default function ReviewSection({
  originalText,
  projectType,
  items,
  securityNotices = [],
  validation,
  preparedMeta,
  onUpdateItem,
}) {
  const [editingId, setEditingId] = useState(null);
  const [draftName, setDraftName] = useState('');
  const [draftReason, setDraftReason] = useState('');

  useEffect(() => {
    setEditingId(null);
    setDraftName('');
    setDraftReason('');
  }, [originalText]);

  const segments = useMemo(
    () => buildHighlightedSegments(originalText, items),
    [originalText, items],
  );

  const contradictoryItems = items.filter((i) => i.status === 'Contradictory');
  const confirmedItems = items.filter((i) => i.status === 'Confirmed');
  const unclearItems = items.filter((i) => i.status === 'Unclear');
  const notDecidedItems = items.filter((i) => i.status === 'Not decided');
  const missingItems = items.filter((i) => i.status === 'Missing');
  const orderedItems = [
    ...contradictoryItems,
    ...confirmedItems,
    ...unclearItems,
    ...notDecidedItems,
    ...missingItems,
  ];

  function startEditing(entry) {
    setEditingId(entry.id);
    setDraftName(entry.item);
    setDraftReason(entry.reason);
  }

  function cancelEditing() {
    setEditingId(null);
    setDraftName('');
    setDraftReason('');
  }

  function saveEditing(entry) {
    const cleanName = draftName.trim();
    const cleanReason = draftReason.trim();
    if (!cleanName || !cleanReason) return;

    // Verification integrity: editing a requirement NEVER changes its status to Confirmed.
    // Its original verified/unverified status is preserved, and userEdited is set true.
    onUpdateItem(entry.id, {
      item: cleanName,
      reason: cleanReason,
      userEdited: true,
    });
    cancelEditing();
  }

  return (
    <section
      id="review-section"
      aria-labelledby="review-heading"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h2 id="review-heading" className="text-lg font-semibold text-slate-900">
            1. Request Review
          </h2>
          <p className="mt-0.5 text-sm text-slate-600">
            Every Confirmed, Unclear, Not decided, and Contradictory item is verified against an
            exact quote from your request.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
          <span className="rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-slate-700 capitalize">
            Type: {projectType}
          </span>
          {contradictoryItems.length > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full border border-orange-300 bg-orange-50 px-2.5 py-1 text-orange-900">
              <AlertOctagon className="h-3.5 w-3.5" aria-hidden="true" />
              {contradictoryItems.length} Contradictory
            </span>
          )}
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-emerald-800">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            {confirmedItems.length} Confirmed
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-amber-900">
            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
            {unclearItems.length} Unclear
          </span>
          {notDecidedItems.length > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-slate-100 px-2.5 py-1 text-slate-800">
              <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
              {notDecidedItems.length} Not decided
            </span>
          )}
          <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-rose-800">
            <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
            {missingItems.length} Missing
          </span>
        </div>
      </div>

      {/* Security notices: isolated prompt-injection instructions (never enter brief/questions) */}
      {securityNotices?.length > 0 && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-slate-400 bg-slate-100 px-4 py-3 text-sm text-slate-900"
        >
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-slate-700" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-semibold">Ignored embedded instruction (security notice)</p>
            {securityNotices.map((notice, idx) => (
              <p key={idx} className="text-xs text-slate-700">
                {notice.reason}{' '}
                <span className="font-medium text-slate-900">&ldquo;{notice.quote}&rdquo;</span>
              </p>
            ))}
          </div>
        </div>
      )}

      {/* Validation warning banner (shown whenever unsupported AI quotes were excluded) */}
      {validation?.warnings?.length > 0 && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-semibold">Validation warning</p>
            {validation.warnings.map((warning, idx) => (
              <p key={idx} className="text-amber-900">
                {warning}
              </p>
            ))}
          </div>
        </div>
      )}

      {/* Two-column Review layout */}
      <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Left side: Original unmasked request with static inline highlights */}
        <div className="flex flex-col gap-4">
          <div className="lg:sticky lg:top-6">
            <h3 className="text-sm font-semibold text-slate-800">
              Original Client Request
            </h3>
            <div className="mt-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed whitespace-pre-wrap break-words text-slate-900 sm:text-base">
              {segments.map((seg, idx) => {
                if (!seg.status) {
                  return <span key={idx}>{seg.text}</span>;
                }
                const meta = STATUS_META[seg.status];
                return (
                  <mark
                    key={idx}
                    title={`${seg.status} requirement`}
                    className={`rounded px-1 py-0.5 underline decoration-2 underline-offset-2 ${meta.highlightClass}`}
                  >
                    {seg.text}
                  </mark>
                );
              })}
            </div>

            {/* Highlight legend (never colour alone) */}
            <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-3 w-3 rounded bg-emerald-200 border border-emerald-400" aria-hidden="true" />
                Confirmed phrase
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-3 w-3 rounded bg-amber-200 border border-amber-400" aria-hidden="true" />
                Unclear / vague wording
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-3 w-3 rounded bg-slate-300 border border-slate-400" aria-hidden="true" />
                Not decided
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-3 w-3 rounded bg-orange-200 border border-orange-400" aria-hidden="true" />
                Contradictory
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-3 w-3 rounded bg-rose-200 border border-rose-400" aria-hidden="true" />
                Missing (listed below)
              </span>
            </div>

            {/* Missing items summary (since Missing items have no text inside the original request) */}
            {missingItems.length > 0 && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50/60 p-3.5">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-rose-800">
                  <XCircle className="h-3.5 w-3.5 text-rose-600" aria-hidden="true" />
                  Missing from request ({missingItems.length})
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {missingItems.map((entry) => (
                    <span
                      key={entry.id}
                      className="rounded-md border border-rose-200 bg-white px-2 py-0.5 text-xs font-medium text-rose-800"
                    >
                      {entry.item}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Privacy masking summary */}
            {(preparedMeta?.maskedEmails > 0 || preparedMeta?.maskedPhones > 0) && (
              <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-600">
                <EyeOff className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                Privacy check: masked{' '}
                {[
                  preparedMeta.maskedEmails > 0 &&
                    `${preparedMeta.maskedEmails} email${preparedMeta.maskedEmails === 1 ? '' : 's'}`,
                  preparedMeta.maskedPhones > 0 &&
                    `${preparedMeta.maskedPhones} phone number${preparedMeta.maskedPhones === 1 ? '' : 's'}`,
                ]
                  .filter(Boolean)
                  .join(' and ')}{' '}
                before sending to Gemini.
              </p>
            )}
          </div>
        </div>

        {/* Right side: Verified requirement cards */}
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-slate-800">
            Identified Requirements ({orderedItems.length})
          </h3>

          <ul className="space-y-3">
            {orderedItems.map((entry) => {
              const meta = STATUS_META[entry.status] || STATUS_META.Missing;
              const StatusIcon = meta.Icon;
              const originBadge = getOriginBadge(entry);
              const isEditing = editingId === entry.id;

              return (
                <li
                  key={entry.id}
                  className={`rounded-xl border bg-white p-4 transition ${meta.cardClass}`}
                >
                  {isEditing ? (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badgeClass}`}
                        >
                          <StatusIcon className={`h-3.5 w-3.5 ${meta.iconClass}`} aria-hidden="true" />
                          {meta.label}
                        </span>
                        <span className="text-xs text-slate-500">
                          Editing keeps status as &ldquo;{meta.label}&rdquo;
                        </span>
                      </div>

                      <div>
                        <label
                          htmlFor={`edit-name-${entry.id}`}
                          className="mb-1 block text-xs font-medium text-slate-700"
                        >
                          Requirement name
                        </label>
                        <input
                          id={`edit-name-${entry.id}`}
                          type="text"
                          value={draftName}
                          onChange={(e) => setDraftName(e.target.value)}
                          className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus:border-blue-600"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`edit-reason-${entry.id}`}
                          className="mb-1 block text-xs font-medium text-slate-700"
                        >
                          Explanation / note
                        </label>
                        <textarea
                          id={`edit-reason-${entry.id}`}
                          rows={2}
                          value={draftReason}
                          onChange={(e) => setDraftReason(e.target.value)}
                          className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus:border-blue-600"
                        />
                      </div>

                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={cancelEditing}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => saveEditing(entry)}
                          disabled={!draftName.trim() || !draftReason.trim()}
                          className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-300"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          Save note
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="text-sm font-semibold text-slate-900">{entry.item}</h4>
                            <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                              {entry.category}
                            </span>
                            {entry.kind && KIND_LABELS[entry.kind] && (
                              <span className="rounded border border-blue-100 bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700">
                                {KIND_LABELS[entry.kind]}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badgeClass}`}
                          >
                            <StatusIcon className={`h-3.5 w-3.5 ${meta.iconClass}`} aria-hidden="true" />
                            {meta.label}
                          </span>
                          <button
                            type="button"
                            onClick={() => startEditing(entry)}
                            aria-label={`Edit note for ${entry.item}`}
                            className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                            title="Edit label or note (does not alter verification status)"
                          >
                            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      {/* Quote or Missing indicator */}
                      {entry.status === 'Missing' ? (
                        <p className="mt-2 rounded-lg bg-rose-50 px-3 py-1.5 text-xs italic text-rose-800">
                          No supporting information found in the request.
                        </p>
                      ) : (
                        <div className="mt-2 space-y-1.5">
                          <blockquote className="rounded-lg border-l-2 border-slate-300 bg-slate-50 px-3 py-1.5 text-xs break-words text-slate-800">
                            <span className="font-medium text-slate-500">Quote: </span>
                            &ldquo;{entry.quote}&rdquo;
                          </blockquote>
                          {entry.conflictingQuote && (
                            <blockquote
                              className={`rounded-lg border-l-2 px-3 py-1.5 text-xs break-words ${
                                entry.status === 'Contradictory'
                                  ? 'border-orange-400 bg-orange-50 text-orange-950'
                                  : 'border-blue-300 bg-blue-50/60 text-slate-800'
                              }`}
                            >
                              <span className="font-medium text-slate-600">
                                {entry.status === 'Contradictory' ? 'Conflicting quote: ' : 'Paired quote: '}
                              </span>
                              &ldquo;{entry.conflictingQuote}&rdquo;
                            </blockquote>
                          )}
                          {entry.details && (
                            <p className="text-xs font-medium text-slate-700">
                              Detail: {entry.details}
                            </p>
                          )}
                        </div>
                      )}

                      <div className="mt-2 flex flex-wrap items-end justify-between gap-2">
                        <p className="flex-1 text-xs leading-relaxed text-slate-600">
                          {entry.reason}
                        </p>
                        {originBadge && (
                          <span
                            className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-medium ${originBadge.className}`}
                          >
                            {originBadge.text}
                          </span>
                        )}
                      </div>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
