import { ShieldCheck } from 'lucide-react';

export default function Header({ hasResults }) {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <div className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-xs"
            aria-hidden="true"
          >
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-slate-900">BriefReady</h1>
              <span className="hidden rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700 sm:inline-block">
                Nothing invented
              </span>
            </div>
            <p className="text-xs text-slate-600 sm:text-sm">
              Turn vague client requests into verified, editable briefs before quoting or starting work.
            </p>
          </div>
        </div>

        {hasResults && (
          <nav aria-label="Result sections" className="flex flex-wrap items-center gap-1 text-sm">
            <a
              href="#review-section"
              className="rounded-lg px-2.5 py-1.5 font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            >
              Review
            </a>
            <a
              href="#brief-section"
              className="rounded-lg px-2.5 py-1.5 font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            >
              Brief
            </a>
            <a
              href="#deliverables-section"
              className="rounded-lg px-2.5 py-1.5 font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            >
              Deliverables
            </a>
            <a
              href="#questions-section"
              className="rounded-lg px-2.5 py-1.5 font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            >
              Questions
            </a>
          </nav>
        )}
      </div>
    </header>
  );
}
