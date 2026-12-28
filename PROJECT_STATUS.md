# BriefReady — Project Status

Last updated: 2026-12-28

## Current Status

All core MVP features are implemented, deployed on Vercel (`https://brief-ready-bay-one.vercel.app/`), and upgraded with the post-testing accuracy and semantic-classification improvements requested after 10 manual test rounds.

---

## What Was Changed in This Upgrade

### 1. Requirement Data Model (`src/schemas/analysisSchema.js`, `api/_lib/promptBuilder.js`)
- Extended allowed statuses from 3 to 5 distinct states:
  - `Confirmed` — explicitly established by the client
  - `Unclear` — mentioned, vague, or conditional (`if possible`, `maybe`, `might need`)
  - `Missing` — not discussed (`quote: null`)
  - `Not decided` — client explicitly stated they have not decided yet (must carry exact quote)
  - `Contradictory` — two statements genuinely conflict (preserves both `quote` and `conflictingQuote`)
- Added semantic metadata fields (backward-compatible with existing 5-field items):
  - `kind`: `deliverable`, `specification`, `constraint`, `preference`, `decision`, `feature`, `asset`, `output_format`, `context`
  - `valueState`: `explicit`, `undecided`, `unclear`, `conditional`, `contradictory`, `absent`, `existing_asset`, `needs_creation`, `not_available`
  - `details`: preserves exact numbers, ranges, and alternatives
  - `conflictingQuote`: preserves the second quote for contradictions and compatible pairs
  - `relationship`: `none`, `contradiction`, `preferred_vs_acceptable`, `base_vs_max`, `draft_vs_final`, `conditional`
- Added separate `securityNotices` array so embedded prompt-injection instructions never pollute requirement cards, brief fields, deliverables, or client questions.

### 2. Quote Verification & Semantic Safeguards (`src/utils/quoteVerifier.js`, `src/utils/semanticClassifier.js`, `src/utils/analysisPipeline.js`)
- `quoteVerifier.js` now verifies quotes for all non-`Missing` statuses (`Confirmed`, `Unclear`, `Not decided`, `Contradictory`) and verifies `conflictingQuote` independently (stripping any unverifiable secondary quote and downgrading `Contradictory` → `Unclear`).
- Added `src/utils/semanticClassifier.js` for deterministic JavaScript handling of:
  - Prompt-injection separation into `securityNotices`
  - Explicit `Not decided` states (budget, deadline, undecided direction)
  - Conditional wording protection (`if possible`, `may need` cannot stay `Confirmed`)
  - Colour contradictions and competing deadline detection
  - Compatible preferred vs. acceptable deadline preservation
  - Payment capability (`UPI`, `cash on delivery`) vs. `Payment gateway / provider` staying `Missing`
  - Preventing project types and revision rounds from being typed as deliverables

### 3. Checklist Intelligence (`src/utils/decisionChecklist.js`)
- When concrete features are already `Confirmed`, emits **"Additional features beyond those listed"** instead of falsely claiming all required features are missing.
- Avoids duplicate generic `"Content: Missing"` items when existing client assets (`existing_asset`) and/or required content creation (`needs_creation`) are already extracted.
- Respects `Not decided` and `Contradictory` entries as already addressed.

### 4. Draft Brief & Deliverables (`src/utils/briefGenerator.js`, `src/utils/copyFormatter.js`)
- Replaced the 6-field generic brief with extensible **project-specific templates** (`website`, `logo design`, `video editing`, `mobile app`, `branding`, `content writing`) plus an **exploratory / discovery-stage brief** for `unknown` project types.
- Enforces strict budget ↔ timeline separation so budget never leaks into deadlines or vice versa.
- Guarantees zero dropped verified facts via an automatic `Additional Verified Details` catch-all field if any non-`Missing` item does not match a named field.
- Preserves ranges, base-vs-max budgets, preferred-vs-acceptable deadlines, draft-vs-final timelines, existing-asset vs. needs-creation labels, negative statements, `Not decided`, and both quotes for `Contradictory` items.
- Deliverables checklist now cleanly separates:
  - **Confirmed deliverables** (excludes project types like `Website`/`Logo Design`/`Video Editing`, specifications like `60–90 seconds`, constraints like `3 revision rounds`, and existing client assets)
  - **Conditional / unclear deliverables**
  - **Items to be discussed** (unresolved project decisions, not deliverables)
  - **Manually added by you** (kept separate and not quote-verified)
- Exploratory (`unknown`) projects never invent confirmed deliverables.

### 5. Context-Aware Client Questions (`src/utils/questionGenerator.js`)
- Prioritises contradictions first (quoting both conflicting values).
- Never re-asks confirmed topics (e.g., platforms when Android/iOS are confirmed, content ownership when photos are already supplied).
- Generates targeted follow-ups (e.g., ~100 product descriptions, domain not purchased + hosting wanted, payment gateway when UPI/COD are confirmed, undecided subtitles/delivery partner app, additional features beyond confirmed ones).
- Switches to **discovery-stage questions** when `projectType === 'unknown'` (avoiding premature revision/sign-off questions).

### 6. UI Display Updates (`src/components/ReviewSection.jsx`, `BriefSection.jsx`, `DeliverablesSection.jsx`, `src/App.jsx`)
- Preserved the existing visual identity and accessibility patterns while adding:
  - `Not decided` and `Contradictory` status badges (colour + icon + text)
  - `kind` pills on Review cards (`Deliverable`, `Specification`, `Constraint`, etc.)
  - Dedicated **Ignored embedded instruction (security notice)** banner
  - Paired/conflicting quote display and `Detail:` line on Review cards
  - Three-group Deliverables Checklist layout

---

## Tests Added & Results

- `tests/quoteVerifier.test.js` — **13 passed**
- `tests/vagueWordDetector.test.js` — **7 passed**
- `tests/decisionChecklist.test.js` — **7 passed**
- `tests/regression.test.js` — **11 passed** (covers all 10 manual test scenarios + 1 guard test ensuring a delivery deadline + post-launch support window is not falsely flagged contradictory)

**Total:** `4 test files passed, 38 tests passed (38)`  
**Build (`npm run build`):** Passed cleanly in `705ms` (`dist/assets/index-CENl6y8p.js`, `dist/assets/index-nkfntXcM.css`).

---

## Remaining Limitations

- **Serverless rate limiting:** `api/_lib/rateLimiter.js` uses an in-memory `Map`, which is best-effort per warm Vercel instance (not distributed across instances).
- **No persistence by design:** Results live only in browser memory and clear on refresh.
- **Deterministic contradiction net is conservative:** Catches explicit colour conflicts, competing day/week/month deadlines, and preferred/acceptable deadline pairs deterministically; subtle domain-specific conflicts still rely partly on Gemini extraction.
- **AI provider spikes:** Occasional temporary Gemini `503` high-demand spikes are retried automatically (up to 3 attempts) before showing a friendly error message.
- **Static quote highlighting only:** Interactive click-to-highlight, client-reply ingestion, and `.txt`/Markdown export remain out of scope.

---

## Manual Testing Still Required

1. **Commit & push this upgrade to GitHub** so Vercel auto-redeploys the updated backend schema, prompt, deterministic modules, and UI.
2. **Re-run all 10 real requests through the live Vercel UI** to visually confirm:
   - The new `Not decided` and `Contradictory` badges, `kind` pills, and security-notice banner render cleanly on desktop and mobile.
   - Copy Brief / Copy Questions / Copy All output reads cleanly in WhatsApp/email.
   - Gemini returns all new schema fields reliably without excessive retries.
3. **Spot-check inline editing integrity:** Confirm editing any `Missing` or `Not decided` field adds `"Edited manually"` and keeps its original verification status.
