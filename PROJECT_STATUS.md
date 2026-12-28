# BriefReady — Project Status

Last updated: 2026-12-29

## Current Status

BriefReady is live on Vercel (`https://brief-ready-bay-one.vercel.app/`), backed by public GitHub repo `https://github.com/vanshkalkar20/BriefReady`.

This latest update fixes the recurring logic issues identified during 5 rounds of manual production testing (deliverable completeness, milestone false contradictions, section-level status propagation, conditional-cap budget classification, brief placement accuracy, and category-specific client questions). **Local changes are verified and ready to commit & push.**

---

## What Was Changed in This Update

### 1. Deliverable Generation (`src/utils/briefGenerator.js`)
- Now represents the full set of confirmed deliverables without turning every micro-feature into clutter or inventing deliverables on ultra-vague/exploratory requests:
  - Main concrete product/service when scope exists (e.g., `Portfolio website (to be built)`, `E-commerce website (to be built)`, `Android mobile application (to be built)` — prefixed with brand name when explicitly confirmed).
  - Confirmed functional modules & dashboards (e.g., contact form, shopping cart, restaurant-owner dashboard, delivery-partner functionality).
  - Confirmed content creation work (`valueState: 'needs_creation'`, e.g., product descriptions, size charts, categories, technical specs, UI/UX design & screens), explicitly tagged `(production required)` so confirmed work is never confused with completed work.
  - Setup, integration, and final handover work (hosting setup, domain registration, payment integration, Google Maps integration, push notifications, source code handover), explicitly tagged.
  - Distinct video versions (`9:16`, `16:9`) and output formats (`MP4`, `PNG`, `SVG`).
- Continues excluding bare project-type strings, specifications (`60–90 seconds`, `500 concurrent users`, `2,000 products`, `~18 minutes` raw footage), constraints (`3 revision rounds`, budgets, deadlines), and existing client assets from Confirmed deliverables.
- Optional/conditional/undecided deliverables (e.g., loyalty programme, optional teaser, ratings & reviews, editable project files, post-launch maintenance) stay strictly in `Conditional / unclear deliverables`.

### 2. Milestone-Aware Contradiction Detection (`src/utils/semanticClassifier.js`, `api/_lib/promptBuilder.js`)
- Added `classifyMilestoneKind()` distinguishing `first_draft`, `first_working_version`, `testing`, `final_delivery`, `complete_launch`, `preferred_deadline`, and `acceptable_deadline`.
- Separate milestones (`first working version in 30 days` vs `complete launch in 20 days`; `first edited draft in 7 days` vs `final delivery in 14 days`; `initial testing in 60 days` vs `public launch in 75 days`) are preserved separately as `Confirmed` and **never** falsely flagged `Contradictory`.
- If an earlier-stage milestone has a later day count than a later-stage milestone (e.g., 30 days vs 20 days), both stay `Confirmed` and a separate `Milestone sequence clarification` item generates a targeted question.
- Only competing deadlines for the **same** milestone kind are flagged `Contradictory`.
- Generalised colour contradiction detection across logo, website, app, and brand contexts (preserving NovaCart website colour conflicts while avoiding false positives on UI messages like `"red error messages"`).
- Fixed `preferred delivery date` + `can accept delivery by` regex to capture verbatim clauses cleanly.

### 3. Conditional-Cap Budgets & Optional Requirements (`src/utils/semanticClassifier.js`)
- Fixed bug where `"if necessary"` downgraded confirmed budgets like `"₹75,000 preferred, up to ₹90,000 if necessary"` to `Unclear`. Budgets with a preferred amount + conditional max cap now stay **`Confirmed`** with `relationship: 'base_vs_max'`, preserving both values and conditions.
- Added `OPTIONAL_PATTERNS` so optional features (`optional`, `later update`, `phase 2`, `may need`) never become `Confirmed` initial-scope deliverables.

### 4. Section-Level Status Propagation & Brief Placement (`src/utils/briefGenerator.js`, `src/components/BriefSection.jsx`)
- Added **`Partial`** (`"Confirmed + open items"`) section status so a confirmed requirement (e.g., Android, UPI/credit cards, MP4 output) is **never** downgraded to `"Needs clarification"` because another item in the same section is undecided or missing.
- Mixed sections print explicit per-line status tags (`[Confirmed]`, `[Not decided]`, `[Optional / conditional]`, etc.).
- Fixed `rawFootage` vs `desiredDuration` (raw/source footage never leaks into Desired Duration).
- Fixed `platform` matching `/form/` bug (`platFORM` no longer routes into Features!).
- Excluded authentication/login from `Capacity Requirements`.
- Routed every item to its best single primary field (via `consumed` tracking) so items like `Restaurant-owner dashboard` never duplicate across sections.
- Included brand/project names prominently in `Project Purpose & Brand`.

### 5. Context-Aware Client Questions (`src/utils/questionGenerator.js`)
- Fixed product count extraction (`findProductCount`) to read **only** from product description / product count items — preserves `"2,000 products"` instead of picking `"500 concurrent users"`.
- Distinguishes website colour conflicts (*"overall website design"*) from logo colour conflicts (*"main logo"*).
- Dedicated payment gateway question (*"Do you have a preferred payment gateway, or would you like us to recommend suitable options?"*) when payment methods are already confirmed.
- Dedicated voiceover ownership question (*"Would you prefer to record the voiceover yourself, or should we arrange a professional voiceover artist?"*).
- Dedicated questions for editable project files, optional ratings/reviews, loyalty programme, optional teaser, post-launch maintenance, iOS phase decision, and inverted milestone sequences.
- Skips generic `"additional features"` questions when a detailed feature list (`>= 5` confirmed features) is already supplied.

---

## Test & Build Results

- **Existing test suites (38 tests):**
  - `tests/quoteVerifier.test.js` — **13 passed**
  - `tests/vagueWordDetector.test.js` — **7 passed**
  - `tests/decisionChecklist.test.js` — **7 passed**
  - `tests/regression.test.js` — **11 passed**
- **New production regression suite (6 tests added):**
  - `tests/productionScenarios.test.js` — **6 passed** (LensCraft Studios, Urban Threads, NovaCart, WanderFrame, QuickBite, plus Milestone Examples A/B/C)
- **Total:** **`5 test files passed, 44 tests passed, 0 failed`** (`400ms`)
- **Production build (`npm run build`):** **Passed** in `773ms` (`dist/assets/index-DbjRXrjD.js`, `dist/assets/index-CWUs_GgP.css`)
- **Security audit (`dist/`):** Clean (zero `GEMINI_API_KEY`, `GEMINI_MODEL`, or `GoogleGenAI` references in browser bundle).

---

## Remaining Known Limitations

- **Serverless rate limiting:** In-memory `Map` in `api/_lib/rateLimiter.js` provides best-effort per-instance protection (not distributed across Vercel instances).
- **No persistence by design:** Browser memory only; refreshing clears all state.
- **Transient Gemini `503` spikes:** Handled automatically via up to 3 attempts with short backoff.
- **Heuristic safety net limits:** Deterministic milestone and colour conflict detectors handle common English patterns cleanly; highly unusual phrasing still depends on Gemini's structured extraction output.
- **Out-of-scope features unchanged:** Interactive click-to-highlight, client-reply ingestion, `.txt`/Markdown export, accounts, and databases remain intentionally out of scope.
- **Deployment pending:** Commit & push these latest local fixes to GitHub so Vercel auto-redeploys the updated production app.
