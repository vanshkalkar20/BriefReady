# BriefReady — Project Status

Last updated: 2026-12-31

## Current Status

BriefReady is live on Vercel (`https://brief-ready-bay-one.vercel.app/`), backed by public GitHub repo `https://github.com/vanshkalkar20/BriefReady` (latest pushed commit: `c318a55`).

Recent pushed commits on `main`:
- `f3dd756` — Complete BriefReady audit and reliability improvements (`ErrorBoundary.jsx`, `tests/edgeCases.test.js`, prompt-injection stripping, `conflictingQuote` deduplication, 32 KB API payload guard).
- `636f8ab` — Add Light, Dark, and System theme support and visual QA fixes (`ThemeContext.jsx`, `ThemeSelector.jsx`, `src/utils/theme.js`, `tests/theme.test.js`, `AutoTextarea.jsx`, dark-mode disabled button contrast, responsive deliverable rows, stacked mobile add forms, mobile toast positioning).
- `c318a55` — Add official BR logo and refine header branding (`public/brand/briefready-logo.png`, `Header.jsx`, `ThemeSelector.jsx`).

---

## Theme System, Branding & Visual QA

- **Modes supported:** `Light`, `Dark`, and `System` (default on first visit).
- **Persistence:** Saves `'light'` or `'dark'` under `localStorage` key `briefready-theme` (client requests are never stored). Selecting `System` removes the key so the app follows OS changes automatically. Gracefully handles unavailable or throwing `localStorage`.
- **No flash of incorrect theme:** `<meta name="color-scheme" content="light dark">` plus a minimal synchronous inline `<script>` in `index.html` applies the saved/system theme to `<html>` before React mounts.
- **Centralised tokens & architecture:**
  - `src/index.css` — semantic CSS custom properties, `@custom-variant dark`, native `color-scheme`/`accent-color`/`scrollbar-color`, and reusable `.br-*` surface/input/button/toast classes.
  - `src/utils/theme.js` — pure, testable theme controller handling normalisation, persistence, OS `matchMedia` listeners, cross-tab sync, and DOM updates.
  - `src/components/ThemeContext.jsx` — React context wrapping the controller.
  - `src/components/ThemeSelector.jsx` — accessible `radiogroup` segmented control (`Sun` / `Moon` / `Monitor`) with keyboard arrow navigation, active blue accent icon, and compact mobile layout in `Header.jsx`.
  - `src/components/AutoTextarea.jsx` — auto-sizing textarea (`useLayoutEffect` + guarded `ResizeObserver`) used by `BriefSection.jsx`, `DeliverablesSection.jsx`, and `QuestionsSection.jsx` to eliminate clipped text and scrollbars.
- **Official BR logo (`public/brand/briefready-logo.png`):** Transparent 256×256 PNG (13.5 KB) trimmed from the supplied official BR emblem preserving exact shape, proportions, typography, and `#355CA8` blue. Displayed at `48×48` on tablet/desktop and `40×40` on mobile (`object-contain`, no wrapper box), with `dark:brightness-[1.45]` for crisp legibility on dark headers (`#4D85F4` on `#111827`).
- **Contrast fixes applied during visual QA:**
  - Dark-mode primary button tokens set to `#2563eb` / hover `#1d4ed8` for strong WCAG AA white-text contrast.
  - Dark-mode disabled primary button tokens set to neutral slate `#1e293b` with `#94a3b8` text and subtle `#334155` inset ring so disabled controls are clearly distinguishable.
- **Coverage:** `index.html`, `src/index.css`, `src/main.jsx`, `src/App.jsx`, `Header.jsx`, `ThemeSelector.jsx`, `RequestInput.jsx`, `ReviewSection.jsx`, `BriefSection.jsx`, `DeliverablesSection.jsx`, `QuestionsSection.jsx`, `AutoTextarea.jsx`, and `ErrorBoundary.jsx`.

---

## Verification Results

- **Test suite (`npm test`):** `7 test files passed, 61 passed, 0 failed` (`tests/theme.test.js` adds 8 focused theme tests).
  - `tests/quoteVerifier.test.js` — 13 passed
  - `tests/vagueWordDetector.test.js` — 7 passed
  - `tests/decisionChecklist.test.js` — 7 passed
  - `tests/regression.test.js` — 11 passed
  - `tests/productionScenarios.test.js` — 6 passed
  - `tests/edgeCases.test.js` — 9 passed
  - `tests/theme.test.js` — 8 passed
- **Production build (`npm run build`):** Verified cleanly (`dist/brand/briefready-logo.png` included at 13,466 bytes; latest run: `1.32s`).
- **Hardcoded light-only JSX scan:** 0 hits remaining across `src/`.
- **Visual QA:** Verified Desktop (`1280×800`), Tablet (`768×1024`), and Mobile (`390×844`) in Light, Dark, and System modes with zero horizontal overflow.

---

## Remaining Limitations & Notes

- **In-memory rate limiting:** Best-effort per warm Vercel instance (not distributed across instances).
- **No persistence of client requests:** Browser memory only; refreshing clears all analysis results (only `briefready-theme` persists in `localStorage`).
- **Static quote highlighting only:** Interactive click-to-highlight, client-reply ingestion, and `.txt`/Markdown export remain out of scope.
- **No repository screenshots yet:** `README.md` links to the live deployment instead of fabricating screenshots.
- **Social preview tags:** `index.html` includes the BR logo favicon (`<link rel="icon" href="/brand/briefready-logo.png">`), but does not yet include Open Graph / Twitter share preview tags.
- **No automated CI workflow yet:** Tests run locally via `npm test`; Vercel builds on pushes to `main`.
