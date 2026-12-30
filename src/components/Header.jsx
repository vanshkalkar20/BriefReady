import ThemeSelector from './ThemeSelector.jsx';

export default function Header({ hasResults }) {
  return (
    <header className="border-b border-[var(--color-border)] bg-[var(--color-bg-surface)]">
      <div className="mx-auto max-w-6xl px-4 py-3.5 sm:px-6 sm:py-4">
        <div className="flex items-start justify-between gap-3 sm:items-center sm:gap-6">
          {/* Left: Official BR Logo + Brand Name + Badge + Tagline */}
          <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-3.5">
            <img
              src="/brand/briefready-logo.png"
              alt="BriefReady logo"
              width={48}
              height={48}
              className="h-10 w-10 shrink-0 object-contain sm:h-12 sm:w-12 dark:brightness-[1.45]"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <h1 className="text-[20px] leading-tight font-bold tracking-[-0.02em] text-[var(--color-text-primary)] sm:text-[22px]">
                  BriefReady
                </h1>
                <span className="inline-flex items-center rounded-full border border-blue-200/90 bg-blue-50/90 px-2.5 py-0.5 text-[11px] font-medium leading-tight tracking-wide text-blue-700 dark:border-blue-800/70 dark:bg-blue-950/60 dark:text-blue-300">
                  Nothing invented
                </span>
              </div>
              <p className="mt-0.5 hidden text-[13px] leading-snug text-[var(--color-text-secondary)] sm:block">
                Turn vague client requests into verified, editable briefs before quoting or starting work.
              </p>
            </div>
          </div>

          {/* Right: Section navigation (when results exist) + Theme selector */}
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 sm:gap-3">
            {hasResults && (
              <nav
                aria-label="Result sections"
                className="hidden items-center gap-0.5 text-[13px] lg:flex"
              >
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

        {/* Mobile tagline — clean full-width row below brand & theme selector */}
        <p className="mt-2 text-xs leading-snug text-[var(--color-text-secondary)] sm:hidden">
          Turn vague client requests into verified, editable briefs before quoting or starting work.
        </p>

        {/* Compact wrapped section nav for tablet/mobile when results exist */}
        {hasResults && (
          <nav
            aria-label="Result sections"
            className="mt-2.5 flex flex-wrap items-center gap-1 border-t border-[var(--color-divider)] pt-2.5 text-xs sm:text-[13px] lg:hidden"
          >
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
      </div>
    </header>
  );
}
