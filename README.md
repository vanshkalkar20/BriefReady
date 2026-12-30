# BriefReady

**Nothing goes into the brief without a quote.**

BriefReady is a single-page web application that turns vague client project requests into structured, evidence-backed, editable project briefs, deliverables checklists, and prioritised client questions.

- **Live Deployment:** https://brief-ready-bay-one.vercel.app/
- **Repository:** https://github.com/vanshkalkar20/BriefReady
- **Built for:** Freelancers, solo developers, designers, and small agencies handling unstructured client messages from WhatsApp, email, or chat.

---

## 1. The Problem

Clients rarely send complete specifications. They write short, ambiguous messages such as:

> *"Build a modern website quickly."*

When freelancers start work or quote a price without resolving missing scope, features, content ownership, deadlines, or definitions of done, both sides form different expectations. The result is scope creep, disputes, and unpaid revisions.

AI assistants often make this worse by "helpfully" inventing five-page sites, contact forms, budgets, or timelines that the client never asked for.

---

## 2. The Solution

BriefReady focuses on the **first five minutes after a client request arrives** — before quoting a price or writing code.

Instead of letting an AI write a free-form project brief, BriefReady separates **extraction** from **verification and assembly**:

1. **Google Gemini** extracts structured JSON requirement candidates only.
2. **Deterministic JavaScript checks** verify every quote literally exists in the request, detect vague wording, isolate prompt-injection attempts, classify explicit states (`Confirmed`, `Unclear`, `Missing`, `Not decided`, `Contradictory`), preserve distinct milestones, and apply project-type decision checklists.
3. **Deterministic generators** assemble the Draft Project Brief, Deliverables Checklist, and Client Questions strictly from verified evidence. Unresolved details always read **"To be confirmed."**

---

## 3. Core Features

- **Structured requirement extraction** across `website`, `logo design`, `video editing`, `mobile app`, `branding`, `content writing`, and `unknown` (exploratory) requests.
- **Five distinct requirement states** (always displayed with colour, icon, and text label):
  - `Confirmed` — explicitly established with a verbatim quote
  - `Unclear` — vague, subjective, or conditional (`"modern"`, `"quickly"`, `"if possible"`, optional features)
  - `Missing` — not discussed (`quote: null`)
  - `Not decided` — client explicitly states they have not decided yet (with verbatim quote)
  - `Contradictory` — genuinely conflicting statements (preserving **both** verbatim quotes)
- **Deterministic quote verification:** Normalises only letter case and whitespace (no fuzzy matching). Invalid quotes trigger one retry; items that still fail are downgraded to `Missing` with a visible warning.
- **Independent vague-word detector:** Flags subjective terms (`modern`, `simple`, `ASAP`, `quickly`, `user-friendly`, `etc.`, `clean`, `nice`, `professional`, `soon`, `good`, `attractive`, `fast`, `easy`, `high-quality`) even if Gemini misses them.
- **Semantic classification & milestone handling:**
  - Keeps distinct milestones (`first draft` vs. `final delivery`, `testing` vs. `public launch`, `first working version` vs. `complete launch`) separate without flagging false contradictions.
  - Preserves preferred + conditional maximum budgets (e.g., *"₹75,000 preferred, up to ₹90,000 if necessary"*) as `Confirmed`.
  - Distinguishes existing client assets (e.g., photos, logo, written voiceover script) from content creation work (production required) and unresolved production ownership (e.g., unrecorded voiceover).
  - Separates payment methods/capability from unresolved payment gateway selection.
- **Prompt-injection isolation:** Client text is wrapped inside `<CLIENT_REQUEST_DATA>` tags, and embedded override instructions are isolated into a separate **security notice** banner — never entering the brief, deliverables, or questions.
- **Project-type decision checklists:** Ensures critical decisions for each project type are never silently skipped, while avoiding redundant flags when pages, user roles, features, or milestones are already confirmed.
- **Project-specific Draft Project Brief:** Tailored fields per project category (plus an exploratory/discovery brief for `unknown` requests) with **`Partial`** (`Confirmed + open items`) section status so confirmed facts are never downgraded. Marked **`DRAFT – REVIEW BEFORE SENDING`**.
- **Three-group Deliverables Checklist:** Separates **Confirmed deliverables** (products, modules, `(production required)` content creation, `(setup / integration)` work, output formats, `(final handover)` items), **Conditional / unclear deliverables**, and **Items to be discussed (not deliverables)** — plus a separate **Manually added by you** section.
- **Context-aware Client Questions:** 5–7 prioritised, editable questions targeting genuine conflicts, unresolved decisions, and missing details without repeating already-confirmed facts.
- **Verification integrity & one-click copy:** Editing any field, note, or deliverable labels it **`Edited manually`** without changing its verification status to `Confirmed`. Copy Brief, Copy Questions, and Copy All output clean plain text for WhatsApp and email.
- **Branded responsive header & Light, Dark & System themes:** Official BR logo (`public/brand/briefready-logo.png`, transparent 256×256 PNG with subtle dark-mode contrast lift) paired with a refined `ThemeSelector` (`Light`, `Dark`, `System`, defaulting to `System`). Includes FOUC-free early initialization via `<meta name="color-scheme">` and inline head script, live OS preference tracking, cross-tab sync, and persistent `localStorage` storage (`briefready-theme`).
- **Auto-sizing editable fields:** `AutoTextarea` grows smoothly with text length and viewport resizing so multi-line brief fields, client questions, and long deliverable names wrap cleanly on desktop and mobile without clipping or cramped scrollbars.
- **Privacy-first by design:** No accounts, no database, and no persistent storage of client requests. Email addresses and phone numbers are masked as `[email]` and `[phone]` in the browser before sending to `/api/analyze` (and re-masked on the server as a safety net).

---

## 4. How BriefReady Works

```text
Client request (paste or sample)
        ↓
Browser PII masking ([email] / [phone]) & length check
        ↓
POST /api/analyze (Vercel serverless function)
        ↓
Rate limit · Re-mask PII · Number sentences · Wrap as <CLIENT_REQUEST_DATA>
        ↓
Google Gemini structured JSON extraction (+ 1 schema retry if invalid)
        ↓
Quote verifier (+ 1 retry; invalid quotes downgraded to Missing with warning)
        ↓
Prompt-injection isolator · Vague-word detector · Semantic classifier · Checklist
        ↓
Two-column Review · Draft Project Brief · Deliverables Checklist · Client Questions
        ↓
Edit in browser (status integrity preserved) · Copy plain text
```

---

## 5. Application Screenshots

No static screenshots are committed to the repository yet. You can try the live application directly at **https://brief-ready-bay-one.vercel.app/** using any of the five built-in sample requests.

---

## 6. Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React `19.3.1`, Vite `8.4.6`, Tailwind CSS `4.3.5`, `lucide-react` `1.96.0` (JavaScript) |
| Backend | One Node.js serverless function on Vercel (`api/analyze.js`) |
| AI Provider | Google Gemini API via `@google/genai` `3.12.0` (`GEMINI_API_KEY` & `GEMINI_MODEL` server-side only) |
| Schema Validation | Zod `4.6.7` |
| Deterministic Logic | Plain ES modules (quote verifier, vague-word detector, semantic classifier, checklist, generators) |
| Testing | Vitest `5.1.2` |
| Hosting | GitHub (public repository) + Vercel |

---

## 7. Architecture

```text
briefready/
├── api/
│   ├── analyze.js                  # Single Vercel serverless endpoint (POST /api/analyze)
│   └── _lib/                       # Server-only helpers (not exposed as routes)
│       ├── geminiService.js        # Modular AI provider wrapper with transient 503/429 retries
│       ├── promptBuilder.js        # Prompt-injection-safe instructions & data wrapper
│       └── rateLimiter.js          # Best-effort in-memory MVP rate limiter
├── public/
│   └── brand/
│       └── briefready-logo.png     # Official transparent 256×256 BR logo mark
├── src/
│   ├── components/
│   │   ├── AutoTextarea.jsx        # Auto-sizing textarea for clean wrapping on desktop/mobile
│   │   ├── ErrorBoundary.jsx       # Runtime UI recovery card
│   │   ├── Header.jsx              # Official BR logo, branding, section nav & ThemeSelector
│   │   ├── ThemeContext.jsx        # React theme context & cross-tab storage sync
│   │   ├── ThemeSelector.jsx       # Accessible Light / Dark / System segmented control
│   │   ├── RequestInput.jsx        # Textarea, sample requests, privacy notice, error banner
│   │   ├── ReviewSection.jsx       # Highlighted request + requirement cards + security banner
│   │   ├── BriefSection.jsx        # Project-specific editable draft brief
│   │   ├── DeliverablesSection.jsx # Confirmed / Conditional / To discuss / Manual checklist
│   │   └── QuestionsSection.jsx    # Prioritised editable client questions
│   ├── data/
│   │   └── sampleRequests.js       # 5 clickable sample requests
│   ├── schemas/
│   │   └── analysisSchema.js       # Zod schema + Gemini responseJsonSchema
│   ├── utils/
│   │   ├── theme.js                # Theme state, localStorage, matchMedia & DOM sync
│   │   ├── requestPreparer.js      # PII masking, abbreviation-safe sentence splitter, limits
│   │   ├── quoteVerifier.js        # Case/whitespace-only exact quote verification
│   │   ├── vagueWordDetector.js    # Extendable vague-word list & detector
│   │   ├── semanticClassifier.js   # Injection isolation, Not decided, milestones, contradictions
│   │   ├── decisionChecklist.js    # Common + 7 project-type checklists
│   │   ├── analysisPipeline.js     # Orchestrates all deterministic checks
│   │   ├── briefGenerator.js       # Project-specific brief + 3-group deliverables builder
│   │   ├── questionGenerator.js    # Context-aware prioritised question builder
│   │   └── copyFormatter.js        # WhatsApp/email plain-text formatters
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
├── tests/
│   ├── quoteVerifier.test.js
│   ├── vagueWordDetector.test.js
│   ├── decisionChecklist.test.js
│   ├── regression.test.js          # 10-scenario core regression suite + guard check
│   ├── productionScenarios.test.js # 5 manual production scenarios + milestone examples A/B/C
│   ├── edgeCases.test.js           # Abbreviations, special chars, limits, duplicates, security
│   └── theme.test.js               # Light / Dark / System, persistence, overrides & fallback
├── .env.example
├── .gitignore                      # Blocks .env, .env.*, *.pdf; allows .env.example
├── PROJECT_STATUS.md
├── vercel.json
└── vite.config.js
```

---

## 8. Getting Started

**Prerequisites:** Node.js (LTS) and Git.

```bash
git clone https://github.com/vanshkalkar20/BriefReady.git
cd BriefReady
npm install
```

Copy `.env.example` to `.env` and fill in your values (see Section 9).

To run **both** the React frontend and `/api/analyze` serverless function locally:

```bash
npm install -g vercel
vercel dev
```

*(Note: `npm run dev` runs Vite only and does not serve `/api/analyze`.)*

To create a production build:

```bash
npm run build
```

---

## 9. Environment Configuration

Copy `.env.example` to `.env`:

```env
GEMINI_API_KEY=your_api_key_here
GEMINI_MODEL=your_supported_flash_model
```

- **`GEMINI_API_KEY`:** Create a key at [Google AI Studio](https://aistudio.google.com/apikey). Stored strictly on the server — never exposed in browser JavaScript.
- **`GEMINI_MODEL`:** A currently supported Gemini Flash model (for example `gemini-3.5-flash-lite` or `gemini-3.6-flash`).

Never commit `.env`. `.gitignore` excludes `.env`, `.env.*`, and `*.pdf`, while explicitly allowing `.env.example`.

---

## 10. Testing

```bash
npm test
```

Vitest runs unit, integration, regression, and edge-case tests across **7 test files**:

- `tests/quoteVerifier.test.js` — exact quote matching, case/whitespace normalisation, null checks, masked quotes, fallback downgrading
- `tests/vagueWordDetector.test.js` — default list, casing preservation, word boundaries, deduplication, downgrading lone vague words
- `tests/decisionChecklist.test.js` — common & project-type checklists, deduplication, non-assumption rules
- `tests/regression.test.js` — 10 real-world scenarios (vague website, photography portfolio, e-commerce, Brew Haven logo, fitness video, grocery app, bakery prompt injection, LearnBridge, NovaTech, exploratory clothing store) + support-window guard
- `tests/productionScenarios.test.js` — LensCraft Studios, Urban Threads, NovaCart, WanderFrame, QuickBite, and Milestone Examples A/B/C
- `tests/edgeCases.test.js` — `Rs.`/`No.` sentence splitting, special chars/emojis, length limits, duplicate AI items, repeated prompt injections, blank questions, oversized `413` payload guard, `conflictingQuote` deduplication
- `tests/theme.test.js` — default System mode, Light/Dark restoration, OS change detection, manual override protection, invalid/unavailable `localStorage` handling

---

## 11. Deployment

BriefReady is configured for **Vercel** via [vercel.json](vercel.json) (`framework: "vite"`, `buildCommand: "npm run build"`, `outputDirectory: "dist"`, SPA rewrite excluding `/api/*`).

1. Import the GitHub repository into [Vercel](https://vercel.com/new).
2. Add `GEMINI_API_KEY` (locked/sensitive) and `GEMINI_MODEL` in **Environment Variables** (`Production & preview`).
3. Deploy — pushes to `main` redeploy automatically.

---

## 12. Limitations

- **Best-effort rate limiting:** `api/_lib/rateLimiter.js` uses an in-memory `Map`, which only limits requests per warm Vercel instance (not distributed across multiple instances).
- **No persistence of client requests:** There is no login, database, or storage of submitted project messages; refreshing clears all analysis results and edits. Only the user's theme preference (`briefready-theme`) is saved in `localStorage`.
- **English-first heuristics:** The vague-word list and deterministic milestone/colour checks target common English phrasing.
- **Transient AI provider spikes:** Occasional Gemini `503` high-demand errors are retried automatically (up to 3 attempts) before showing a friendly error.
- **Static quote highlighting:** Highlighting is static inline text (no interactive click-to-highlight yet).

---

## 13. Future Improvements

Potential next-phase enhancements (not currently implemented):

- Interactive click-to-highlight linking between requirement cards and original text.
- Pasting client replies to turn `Missing` / `Not decided` items into quote-verified updates.
- Downloading briefs as `.txt` / Markdown or print-friendly PDF view.
- Distributed rate limiting (e.g., Upstash Redis) for production-scale traffic.
- Support for Hinglish, Hindi, and Gujarati client requests.
