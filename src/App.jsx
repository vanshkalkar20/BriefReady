import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Loader2 } from 'lucide-react';
import Header from './components/Header.jsx';
import RequestInput from './components/RequestInput.jsx';
import ReviewSection from './components/ReviewSection.jsx';
import BriefSection from './components/BriefSection.jsx';
import DeliverablesSection from './components/DeliverablesSection.jsx';
import QuestionsSection from './components/QuestionsSection.jsx';
import { prepareRequest } from './utils/requestPreparer.js';
import { generateDraftBrief, generateDeliverables } from './utils/briefGenerator.js';
import { generateClientQuestions } from './utils/questionGenerator.js';
import {
  formatAllForCopy,
  formatBriefForCopy,
  formatQuestionsForCopy,
} from './utils/copyFormatter.js';

/**
 * Copies text to clipboard using the modern Clipboard API with a safe textarea fallback.
 */
async function copyPlainText(text) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const helper = document.createElement('textarea');
  helper.value = text;
  helper.setAttribute('readonly', '');
  helper.style.position = 'absolute';
  helper.style.left = '-9999px';
  document.body.appendChild(helper);
  helper.select();
  document.execCommand('copy');
  document.body.removeChild(helper);
}

export default function App() {
  // All state lives strictly in browser memory — zero persistence (no localStorage or DB).
  const [requestInput, setRequestInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const [analysis, setAnalysis] = useState(null);
  const [originalRequest, setOriginalRequest] = useState('');
  const [briefFields, setBriefFields] = useState([]);
  const [deliverables, setDeliverables] = useState([]);
  const [questions, setQuestions] = useState([]);

  const [copiedKey, setCopiedKey] = useState(null);
  const [copyMessage, setCopyMessage] = useState('');
  const copyTimerRef = useRef(null);
  const reviewTopRef = useRef(null);
  const requestSeqRef = useRef(0);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  function announceCopy(key, message) {
    setCopiedKey(key);
    setCopyMessage(message);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => {
      setCopiedKey(null);
      setCopyMessage('');
    }, 2500);
  }

  async function handleCopy(key, text, successLabel) {
    try {
      await copyPlainText(text);
      announceCopy(key, successLabel);
    } catch {
      setError('Could not copy automatically. Please select the text and press Ctrl+C / Cmd+C.');
    }
  }

  function handleClear() {
    requestSeqRef.current++;
    setIsLoading(false);
    setRequestInput('');
    setError(null);
    setAnalysis(null);
    setOriginalRequest('');
    setBriefFields([]);
    setDeliverables([]);
    setQuestions([]);
  }

  async function handleReviewRequest() {
    setError(null);

    // Prepare & mask emails/phones in the browser BEFORE sending to /api/analyze.
    // The original unmasked request stays strictly in browser memory for display.
    const prepared = prepareRequest(requestInput);
    if (!prepared.ok) {
      setError(prepared.error);
      return;
    }

    const seq = ++requestSeqRef.current;
    setIsLoading(true);
    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requestText: prepared.maskedText }),
      });

      if (seq !== requestSeqRef.current) return;

      let data = null;
      try {
        data = await response.json();
      } catch {
        data = null;
      }

      if (seq !== requestSeqRef.current) return;

      if (!response.ok) {
        const message =
          data?.error ||
          (response.status === 429
            ? 'Too many requests. Please wait a minute and try again.'
            : 'We could not review your request right now. Please try again.');
        setError(message);
        return;
      }

      if (!data || !Array.isArray(data.items)) {
        setError('Received an unexpected response from the server. Please try again.');
        return;
      }

      const verifiedItems = data.items;
      const detectedType = data.projectType || 'unknown';

      setOriginalRequest(requestInput.trim());
      setAnalysis({
        projectType: detectedType,
        items: verifiedItems,
        securityNotices: Array.isArray(data.securityNotices) ? data.securityNotices : [],
        validation: data.validation || { warnings: [], excludedItems: [] },
        preparedMeta: {
          maskedEmails: prepared.emailCount,
          maskedPhones: prepared.phoneCount,
        },
      });

      // Deterministically build Brief, Deliverables, and Questions in JavaScript
      setBriefFields(generateDraftBrief(detectedType, verifiedItems));
      setDeliverables(generateDeliverables(detectedType, verifiedItems));
      setQuestions(generateClientQuestions(detectedType, verifiedItems));

      // Smoothly scroll results into view after rendering
      setTimeout(() => {
        reviewTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    } catch {
      if (seq !== requestSeqRef.current) return;
      setError(
        'Network error: could not reach the BriefReady API. Check your connection and try again.',
      );
    } finally {
      if (seq === requestSeqRef.current) {
        setIsLoading(false);
      }
    }
  }

  // Requirement card note edits (never alters verification status!)
  function handleUpdateRequirement(id, patch) {
    setAnalysis((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        items: prev.items.map((item) =>
          item.id === id
            ? {
                ...item,
                item: patch.item,
                reason: patch.reason,
                // Preserve status & quote strictly so manual edits never become Confirmed
                status: item.status,
                quote: item.quote,
                userEdited: true,
              }
            : item,
        ),
      };
    });
  }

  // Draft Brief inline edits (never alters verificationStatus!)
  function handleChangeBriefField(key, nextValue) {
    setBriefFields((prev) =>
      prev.map((field) =>
        field.key === key
          ? {
              ...field,
              value: nextValue,
              userEdited: true,
            }
          : field,
      ),
    );
  }

  // Deliverables Checklist handlers
  function handleToggleDeliverable(id) {
    setDeliverables((prev) =>
      prev.map((item) => (item.id === id ? { ...item, checked: !item.checked } : item)),
    );
  }

  function handleRenameDeliverable(id, nextName) {
    setDeliverables((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              name: nextName,
              userEdited: item.source === 'verified' ? true : item.userEdited,
            }
          : item,
      ),
    );
  }

  function handleAddDeliverable(name) {
    setDeliverables((prev) => [
      ...prev,
      {
        id: `del-manual-${Date.now()}`,
        name,
        checked: false,
        status: 'Manual',
        group: 'manual',
        quote: null,
        source: 'manual',
        userEdited: false,
      },
    ]);
  }

  function handleRemoveDeliverable(id) {
    setDeliverables((prev) => prev.filter((item) => item.id !== id));
  }

  // Client Questions handlers
  function handleChangeQuestion(id, nextText) {
    setQuestions((prev) =>
      prev.map((q) =>
        q.id === id
          ? {
              ...q,
              text: nextText,
              userEdited: q.source !== 'manual' ? true : q.userEdited,
            }
          : q,
      ),
    );
  }

  function handleAddQuestion(text) {
    setQuestions((prev) => [
      ...prev,
      {
        id: `q-manual-${Date.now()}`,
        text,
        topic: 'Custom',
        priority: 99,
        source: 'manual',
        userEdited: false,
      },
    ]);
  }

  function handleRemoveQuestion(id) {
    setQuestions((prev) => prev.filter((q) => q.id !== id));
  }

  const hasResults = Boolean(analysis);

  return (
    <div className="min-h-screen bg-[var(--color-bg-app)] text-[var(--color-text-primary)]">
      <Header hasResults={hasResults} />

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        <RequestInput
          value={requestInput}
          onChange={(nextVal) => {
            setRequestInput(nextVal);
            if (error) setError(null);
          }}
          onSubmit={handleReviewRequest}
          onClear={handleClear}
          isLoading={isLoading}
          error={error}
        />

        {/* Accessible loading indicator */}
        {isLoading && (
          <div
            role="status"
            aria-live="polite"
            className="br-card flex flex-col items-center justify-center rounded-2xl px-6 py-12 text-center"
          >
            <Loader2 className="h-8 w-8 animate-spin text-[var(--color-primary)]" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-[var(--color-text-primary)]">
              Checking your request against verified evidence…
            </p>
            <p className="mt-1 text-xs text-[var(--color-text-muted)]">
              Masking personal info, extracting JSON, verifying exact quotes, and running safety
              checks.
            </p>
          </div>
        )}

        {/* Analysis results */}
        {hasResults && !isLoading && (
          <div ref={reviewTopRef} className="space-y-6">
            <ReviewSection
              originalText={originalRequest}
              projectType={analysis.projectType}
              items={analysis.items}
              securityNotices={analysis.securityNotices}
              validation={analysis.validation}
              preparedMeta={analysis.preparedMeta}
              onUpdateItem={handleUpdateRequirement}
            />

            <BriefSection
              fields={briefFields}
              onChangeField={handleChangeBriefField}
              onCopyBrief={() =>
                handleCopy(
                  'brief',
                  formatBriefForCopy(briefFields, deliverables),
                  'Draft brief copied to clipboard.',
                )
              }
              copiedKey={copiedKey}
            />

            <DeliverablesSection
              deliverables={deliverables}
              onToggle={handleToggleDeliverable}
              onRename={handleRenameDeliverable}
              onAdd={handleAddDeliverable}
              onRemove={handleRemoveDeliverable}
            />

            <QuestionsSection
              questions={questions}
              onChangeQuestion={handleChangeQuestion}
              onAddQuestion={handleAddQuestion}
              onRemoveQuestion={handleRemoveQuestion}
              onCopyQuestions={() =>
                handleCopy(
                  'questions',
                  formatQuestionsForCopy(questions),
                  'Client questions copied to clipboard.',
                )
              }
              copiedKey={copiedKey}
            />

            {/* Sticky-feeling summary copy bar */}
            <section
              aria-label="Copy options"
              className="br-card flex flex-wrap items-center justify-between gap-4 rounded-2xl px-5 py-4"
            >
              <div>
                <p className="text-sm font-semibold text-[var(--color-text-primary)]">
                  Ready to reply?
                </p>
                <p className="text-xs text-[var(--color-text-secondary)]">
                  Copies as clean plain text ready for WhatsApp or email.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      'brief',
                      formatBriefForCopy(briefFields, deliverables),
                      'Draft brief copied to clipboard.',
                    )
                  }
                  className="br-btn-secondary inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition"
                >
                  {copiedKey === 'brief' ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  Copy Brief
                </button>

                <button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      'questions',
                      formatQuestionsForCopy(questions),
                      'Client questions copied to clipboard.',
                    )
                  }
                  className="br-btn-secondary inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition"
                >
                  {copiedKey === 'questions' ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  Copy Questions
                </button>

                <button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      'all',
                      formatAllForCopy(briefFields, deliverables, questions),
                      'Brief, deliverables, and questions copied to clipboard.',
                    )
                  }
                  className="br-btn-primary inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition"
                >
                  {copiedKey === 'all' ? (
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  Copy All
                </button>
              </div>
            </section>
          </div>
        )}
      </main>

      {/* Accessible copy success toast */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex justify-center sm:inset-x-auto sm:right-4 sm:justify-end"
      >
        {copyMessage && (
          <div className="br-toast flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-medium">
            <Check className="h-4 w-4 text-emerald-400 dark:text-emerald-600" aria-hidden="true" />
            {copyMessage}
          </div>
        )}
      </div>

      <footer className="mt-8 border-t border-[var(--color-border)] bg-[var(--color-bg-surface)]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs text-[var(--color-text-muted)] sm:px-6">
          <p>BriefReady — Nothing goes into the brief without a quote.</p>
          <p>No accounts · No database · Requests cleared on refresh</p>
        </div>
      </footer>
    </div>
  );
}
