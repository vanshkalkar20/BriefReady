import { AlertCircle, ArrowRight, Loader2, Lock, RotateCcw, Sparkles } from 'lucide-react';
import { SAMPLE_REQUESTS } from '../data/sampleRequests.js';
import { MAX_REQUEST_LENGTH } from '../utils/requestPreparer.js';

export default function RequestInput({
  value,
  onChange,
  onSubmit,
  onClear,
  isLoading,
  error,
}) {
  const charCount = value.length;
  const isOverLimit = charCount > MAX_REQUEST_LENGTH;

  function handleFormSubmit(event) {
    event.preventDefault();
    onSubmit();
  }

  return (
    <section
      aria-labelledby="request-input-heading"
      className="br-card rounded-2xl p-5 sm:p-6"
    >
      <div className="mb-4">
        <h2
          id="request-input-heading"
          className="text-lg font-semibold text-[var(--color-text-primary)]"
        >
          Paste a client request
        </h2>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          Paste one message from WhatsApp, email, or chat. BriefReady checks what is explicitly
          confirmed, flags vague wording, and lists what is missing.
        </p>
      </div>

      {/* Privacy Notice */}
      <div
        role="note"
        className="br-panel-soft mb-4 flex items-start gap-2.5 rounded-xl px-3.5 py-2.5 text-xs text-[var(--color-text-secondary)] sm:text-sm"
      >
        <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-text-muted)]" aria-hidden="true" />
        <p>
          Do not paste confidential information. Your request is sent to an AI provider (Google
          Gemini) for analysis; we do not store it. Email addresses and phone numbers are masked
          before sending.{' '}
          <a
            href="https://ai.google.dev/gemini-api/terms"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-[var(--color-link)] underline underline-offset-2 hover:text-[var(--color-link-hover)]"
          >
            Gemini API terms
          </a>
        </p>
      </div>

      <form onSubmit={handleFormSubmit} noValidate>
        <label htmlFor="client-request-input" className="sr-only">
          Client project request
        </label>
        <textarea
          id="client-request-input"
          name="clientRequest"
          rows={5}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={isLoading}
          placeholder="Example: Build a modern website quickly."
          aria-describedby="request-char-count"
          aria-invalid={isOverLimit || Boolean(error)}
          className={`br-input w-full resize-y rounded-xl px-4 py-3 text-sm leading-relaxed transition sm:text-base ${
            isOverLimit
              ? '!border-rose-400 bg-rose-50/40 dark:!border-rose-500/80 dark:!bg-rose-950/30'
              : ''
          }`}
        />

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <p
            id="request-char-count"
            className={`text-xs font-medium ${
              isOverLimit
                ? 'text-rose-700 dark:text-rose-400'
                : 'text-[var(--color-text-muted)]'
            }`}
          >
            {charCount.toLocaleString()} / {MAX_REQUEST_LENGTH.toLocaleString()} characters
            {isOverLimit && ' — too long, please shorten before reviewing'}
          </p>

          {value.length > 0 && !isLoading && (
            <button
              type="button"
              onClick={onClear}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[var(--color-text-secondary)] transition hover:bg-[var(--color-bg-subtle)] hover:text-[var(--color-text-primary)]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Clear
            </button>
          )}
        </div>

        {/* Sample requests */}
        <div className="mt-4">
          <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-[var(--color-text-secondary)]">
            <Sparkles className="h-3.5 w-3.5 text-[var(--color-primary)]" aria-hidden="true" />
            Try a sample request:
          </p>
          <div className="flex flex-wrap gap-2">
            {SAMPLE_REQUESTS.map((sample) => (
              <button
                key={sample.id}
                type="button"
                disabled={isLoading}
                onClick={() => onChange(sample.text)}
                className="br-btn-subtle rounded-lg px-3 py-1.5 text-left text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-50"
                title={sample.text}
              >
                {sample.label}
              </button>
            ))}
          </div>
        </div>

        {/* Friendly error banner */}
        {error && (
          <div
            role="alert"
            aria-live="assertive"
            className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-800/80 dark:bg-rose-950/50 dark:text-rose-200"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold">Unable to review request</p>
              <p className="mt-0.5 text-rose-700 dark:text-rose-300">{error}</p>
            </div>
          </div>
        )}

        {/* Primary CTA */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-[var(--color-text-muted)]">
            Results stay in this browser tab only — refreshing clears everything.
          </p>
          <button
            type="submit"
            disabled={isLoading}
            className="br-btn-primary inline-flex min-w-[170px] items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Reviewing request…
              </>
            ) : (
              <>
                Review Request
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
