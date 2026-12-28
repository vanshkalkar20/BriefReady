import { useState } from 'react';
import { Check, Copy, MessageSquareText, Plus, Trash2 } from 'lucide-react';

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
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h2
            id="questions-heading"
            className="flex items-center gap-2 text-lg font-semibold text-slate-900"
          >
            <MessageSquareText className="h-5 w-5 text-blue-600" aria-hidden="true" />
            4. Client Questions
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Prioritised by project impact (scope and features first, style preferences last) so
            your client can reply quickly. Edit, add, or remove any question before sending.
          </p>
        </div>

        <button
          type="button"
          onClick={onCopyQuestions}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs transition hover:border-blue-400 hover:bg-blue-50 hover:text-blue-800"
        >
          {copiedKey === 'questions' ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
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
        <p className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-500">
          No questions yet. Add one below if you need to clarify something with the client.
        </p>
      ) : (
        <ol className="mt-4 space-y-3">
          {questions.map((question, idx) => (
            <li
              key={question.id}
              className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5"
            >
              <span
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white"
                aria-hidden="true"
              >
                {idx + 1}
              </span>

              <div className="min-w-0 flex-1">
                <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                  <span className="rounded bg-slate-200/70 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                    {question.topic || 'General'}
                  </span>
                  {question.source === 'manual' && (
                    <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                      Added manually
                    </span>
                  )}
                  {question.source !== 'manual' && question.userEdited && (
                    <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                      Edited manually
                    </span>
                  )}
                </div>

                <label htmlFor={`question-input-${question.id}`} className="sr-only">
                  Client question {idx + 1}
                </label>
                <textarea
                  id={`question-input-${question.id}`}
                  rows={2}
                  value={question.text}
                  onChange={(e) => onChangeQuestion(question.id, e.target.value)}
                  className="w-full resize-y rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600"
                />
              </div>

              <button
                type="button"
                onClick={() => onRemoveQuestion(question.id)}
                aria-label={`Remove question ${idx + 1}`}
                className="mt-1 shrink-0 rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ol>
      )}

      {/* Add custom question */}
      <form onSubmit={handleAdd} className="mt-4 flex flex-wrap gap-2 sm:flex-nowrap">
        <label htmlFor="new-question-input" className="sr-only">
          Add a custom question for the client
        </label>
        <input
          id="new-question-input"
          type="text"
          value={newQuestion}
          onChange={(e) => setNewQuestion(e.target.value)}
          placeholder="Add another question for your client…"
          className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600"
        />
        <button
          type="submit"
          disabled={!newQuestion.trim()}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Question
        </button>
      </form>
    </section>
  );
}
