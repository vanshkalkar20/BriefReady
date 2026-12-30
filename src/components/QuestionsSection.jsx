import { useState } from 'react';
import { Check, Copy, MessageSquareText, Plus, Trash2 } from 'lucide-react';
import AutoTextarea from './AutoTextarea.jsx';

export default function QuestionsSection({
  questions,
  onChangeQuestion,
  onAddQuestion,
  onRemoveQuestion,
  onCopyQuestions,
  copiedKey,
}) {
  const [newQuestion, setNewQuestion] = useState('');

  function handleAdd(event) {
    event.preventDefault();
    const trimmed = newQuestion.trim();
    if (!trimmed) return;
    onAddQuestion(trimmed);
    setNewQuestion('');
  }

  return (
    <section
      id="questions-section"
      aria-labelledby="questions-heading"
      className="br-card rounded-2xl p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--color-divider)] pb-4">
        <div>
          <h2
            id="questions-heading"
            className="flex items-center gap-2 text-lg font-semibold text-[var(--color-text-primary)]"
          >
            <MessageSquareText className="h-5 w-5 text-[var(--color-primary)]" aria-hidden="true" />
            4. Client Questions
          </h2>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
            Prioritised by project impact (scope and features first, style preferences last) so
            your client can reply quickly. Edit, add, or remove any question before sending.
          </p>
        </div>

        <button
          type="button"
          onClick={onCopyQuestions}
          className="br-btn-secondary inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition"
        >
          {copiedKey === 'questions' ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              Questions copied
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              Copy Questions
            </>
          )}
        </button>
      </div>

      {questions.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-[var(--color-border-strong)] bg-[var(--color-bg-card-soft)] px-4 py-3 text-sm text-[var(--color-text-muted)]">
          No questions yet. Add one below if you need to clarify something with the client.
        </p>
      ) : (
        <ol className="mt-4 space-y-3">
          {questions.map((question, idx) => (
            <li
              key={question.id}
              className="br-panel-soft flex items-start gap-3 rounded-xl p-3.5"
            >
              <span
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)] text-xs font-bold text-white"
                aria-hidden="true"
              >
                {idx + 1}
              </span>

              <div className="min-w-0 flex-1">
                <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                  <span className="rounded bg-[var(--color-bg-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--color-text-secondary)]">
                    {question.topic || 'General'}
                  </span>
                  {question.source === 'manual' && (
                    <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700 dark:border-indigo-800/80 dark:bg-indigo-950/60 dark:text-indigo-300">
                      Added manually
                    </span>
                  )}
                  {question.source !== 'manual' && question.userEdited && (
                    <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700 dark:border-indigo-800/80 dark:bg-indigo-950/60 dark:text-indigo-300">
                      Edited manually
                    </span>
                  )}
                </div>

                <label htmlFor={`question-input-${question.id}`} className="sr-only">
                  Client question {idx + 1}
                </label>
                <AutoTextarea
                  id={`question-input-${question.id}`}
                  rows={2}
                  value={question.text}
                  onChange={(e) => onChangeQuestion(question.id, e.target.value)}
                  className="br-input w-full rounded-lg px-3 py-2 text-sm leading-relaxed"
                />
              </div>

              <button
                type="button"
                onClick={() => onRemoveQuestion(question.id)}
                aria-label={`Remove question ${idx + 1}`}
                className="mt-1 shrink-0 rounded-lg p-1.5 text-[var(--color-text-muted)] transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ol>
      )}

      {/* Add custom question */}
      <form onSubmit={handleAdd} className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <label htmlFor="new-question-input" className="sr-only">
          Add a custom question for the client
        </label>
        <input
          id="new-question-input"
          type="text"
          value={newQuestion}
          onChange={(e) => setNewQuestion(e.target.value)}
          placeholder="Add another question for your client…"
          className="br-input min-w-0 flex-1 rounded-lg px-3 py-2 text-sm"
        />
        <button
          type="submit"
          disabled={!newQuestion.trim()}
          className="br-btn-primary inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition sm:w-auto"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Question
        </button>
      </form>
    </section>
  );
}
