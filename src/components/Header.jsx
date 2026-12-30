import { ShieldCheck } from 'lucide-react';
import ThemeSelector from './ThemeSelector.jsx';

export default function Header({ hasResults }) {
  return (
    <header className="border-b border-[var(--color-border)] bg-[var(--color-bg-surface)]">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-xs dark:bg-blue-500"
            aria-hidden="true"
          >
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-[var(--color-text-primary)]">
                BriefReady
              </h1>
              <span className="hidden rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700 sm:inline-block dark:bg-blue-950/70 dark:text-blue-300 dark:ring-1 dark:ring-blue-800/70">
                Nothing invented
              </span>
            </div>
            <p className="text-xs text-[var(--color-text-secondary)] sm:text-sm">
              Turn vague client requests into verified, editable briefs before quoting or starting work.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {hasResults && (
            <nav aria-label="Result sections" className="flex flex-wrap items-center gap-1 text-sm">
              <a
                href="#review-section"
                className="rounded-lg px-2.5 py-1.5 font-medium text-[var(--color-text-secondary)] transition hover:bg-[var(--color-bg-subtle)] hover:text-[var(--color-text-primary)]"
              >
                Review
              </a>
              <a
                href="#brief-section"
                className="rounded-lg px-2.5 py-1.5 font-medium text-[var(--color-text-secondary)] transition hover:bg-[var(--color-bg-subtle)] hover:text-[var(--color-text-primary)]"
              >
                Brief
              </a>
              <a
                href="#deliverables-section"
                className="rounded-lg px-2.5 py-1.5 font-medium text-[var(--color-text-secondary)] transition hover:bg-[var(--color-bg-subtle)] hover:text-[var(--color-text-primary)]"
              >
                Deliverables
              </a>
              <a
                href="#questions-section"
                className="rounded-lg px-2.5 py-1.5 font-medium text-[var(--color-text-secondary)] transition hover:bg-[var(--color-bg-subtle)] hover:text-[var(--color-text-primary)]"
              >
                Questions
              </a>
            </nav>
          )}
          <ThemeSelector />
        </div>
      </div>
    </header>
  );
}
