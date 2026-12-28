# BriefReady

**Nothing goes into the brief without a quote.**

BriefReady helps freelancers and small teams turn vague client project requests (from WhatsApp, email, or chat) into structured, editable, and quote-verified project briefs — in under a minute, with zero invented assumptions.

---

## 1. Project Overview

Clients often send brief messages like:

> *"Build a modern website quickly."*

Without clarifying scope, features, content ownership, deadlines, and definition of done, projects run into misunderstandings and unpaid revisions. BriefReady focuses strictly on the first five minutes after a request arrives — before you quote or start work.

**Core principle:** *Never present an assumption as a fact.* Anything not explicitly supported by an exact quote from the client's message is classified as **Unclear** or **Missing**, and unresolved fields in the draft brief display **"To be confirmed."**

---

## 2. Main Features

- **Single-page input + 5 clickable sample requests** (no login, no database, no accounts).
- **Privacy-first preprocessing:** Email addresses and phone numbers are masked as `[email]` and `[phone]` in the browser **before** sending to `/api/analyze`, and re-masked on the server as a safety net. The original unmasked text stays in browser memory only.
- **Prompt-injection guard:** Client messages are wrapped as untrusted quoted data inside `<CLIENT_REQUEST_DATA>` tags and the AI is restricted to a fixed JSON schema.
- **Strict Zod validation:** Rejects malformed AI JSON and retries once with the validation error before showing a friendly error.
- **Deterministic quote verifier:** Checks every `Confirmed` and `Unclear` quote exists literally in the masked text (normalising only letter case and whitespace). Invalid quotes trigger one retry; items that still fail are downgraded to `Missing` with a visible warning.
- **Independent vague-word detector:** Catches subjective terms (`modern`, `simple`, `ASAP`, `quickly`, `user-friendly`, `etc.`, `clean`, `nice`, `professional`, `soon`, `good`, `attractive`, `fast`, `easy`, `high-quality`) even if the AI misses them.
- **Project-type decision checklist:** Ensures critical decisions for `website`, `logo design`, `video editing`, `mobile app`, `branding`, `content writing`, and `unknown` are never silently skipped.
- **Two-column Review screen:** Highlighted original request (green = Confirmed, amber = Unclear, missing summary bar in red) alongside labelled cards using colour + icon + text.
- **Deterministic Draft Brief:** Generated purely by JavaScript from verified items only, labelled **DRAFT – REVIEW BEFORE SENDING**.
- **Deliverables Checklist:** Tickable, editable, addable, and removable items; manually added items stay clearly separated from quote-verified items.
- **5–7 Prioritised Client Questions:** Ordered by project impact (scope and features first, design preferences last), fully editable.
- **One-click plain-text copy:** Copy Brief, Copy Questions, and Copy All formatted for WhatsApp and email.
- **Verification integrity:** Editing any requirement, brief field, or deliverable marks it as **Edited manually** and never automatically changes a `Missing` item to `Confirmed`.

---

## 3. Technology Stack

- **Frontend:** React 19, Vite, Tailwind CSS, `lucide-react` (JavaScript)
- **Backend:** One Node.js serverless API function on Vercel (`/api/analyze`)
- **AI:** Google Gemini API (`@google/genai`), reading `GEMINI_API_KEY` and `GEMINI_MODEL` from server environment variables behind a modular provider interface (Groq or another provider can be added later)
- **Validation:** Zod
- **Deterministic checks:** Plain JavaScript modules independent of Gemini
- **Testing:** Vitest
- **Hosting:** GitHub (public repository) + Vercel

---

## 4. Folder Structure

```text
briefready/
├── api/
│   ├── analyze.js                  # Single Vercel serverless endpoint (POST /api/analyze)
│   └── _lib/                       # Server-only helpers (not exposed as API routes)
│       ├── geminiService.js        # Modular Gemini provider wrapper
│       ├── promptBuilder.js        # Prompt-injection-safe instructions & wrapper
│       └── rateLimiter.js          # Basic best-effort in-memory rate limiter
├── src/
│   ├── components/
│   │   ├── Header.jsx
│   │   ├── RequestInput.jsx
│   │   ├── ReviewSection.jsx
│   │   ├── BriefSection.jsx
│   │   ├── DeliverablesSection.jsx
│   │   └── QuestionsSection.jsx
│   ├── data/
│   │   └── sampleRequests.js
│   ├── schemas/
│   │   └── analysisSchema.js       # Zod schema + Gemini JSON schema
│   ├── utils/
│   │   ├── requestPreparer.js      # PII masking, sentence numbering, length checks
│   │   ├── quoteVerifier.js        # Exact quote check (case + whitespace only)
│   │   ├── vagueWordDetector.js    # Extendable vague-word list & detector
│   │   ├── decisionChecklist.js    # Common + 7 project-type checklists
│   │   ├── analysisPipeline.js     # Combines deterministic safety checks
│   │   ├── briefGenerator.js       # Draft brief + deliverables builder
│   │   ├── questionGenerator.js    # 5–7 prioritised questions builder
│   │   └── copyFormatter.js        # WhatsApp/email plain-text formatters
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
├── tests/
│   ├── quoteVerifier.test.js
│   ├── vagueWordDetector.test.js
│   └── decisionChecklist.test.js
├── .env.example
├── .gitignore
├── index.html
├── package.json
├── vercel.json
├── vite.config.js
└── README.md
```

---

## 5. Application Architecture

1. The user pastes one client request into the browser and clicks **Review Request**.
2. `requestPreparer.js` masks emails and phone numbers locally and checks input length. The original unmasked message remains strictly in React memory.
3. The masked text is sent to `POST /api/analyze` (Vercel serverless function).
4. The serverless function applies basic rate limiting, re-masks PII as a safety net, splits the text into numbered sentences, and wraps it as `<CLIENT_REQUEST_DATA>`.
5. Gemini extracts structured JSON only — never a free-form brief.
6. Zod validates the JSON (retrying once with validation errors if invalid).
7. `quoteVerifier.js` checks every `Confirmed` and `Unclear` quote against the masked text (retrying once if any quote fails; still-invalid items become `Missing` with a warning).
8. `vagueWordDetector.js` and `decisionChecklist.js` run deterministically in JavaScript.
9. The browser displays the Review screen and generates the Draft Brief, Deliverables Checklist, and 5–7 Client Questions purely in JavaScript.

---

## 6. Local Installation

Prerequisites: **Node.js (LTS)** and **Git**.

```bash
git clone <your-public-repo-url>
cd briefready
npm install
```

---

## 7. Environment Variable Configuration

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

(On Windows PowerShell: `Copy-Item .env.example .env`)

Then fill in both values in `.env`:

```env
GEMINI_API_KEY=your_actual_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
```

> **Security:** Never commit `.env` or put real API keys in frontend code. `.gitignore` excludes `.env`, `.env.*`, and `*.pdf`, while explicitly allowing `.env.example`.

---

## 8. How to Obtain a Gemini API Key

1. Open [Google AI Studio](https://aistudio.google.com/apikey) and sign in with your Google account.
2. Click **Create API key**.
3. Copy the key and paste it into `GEMINI_API_KEY` in your local `.env` (and later in Vercel Environment Variables).
4. Choose a currently supported Gemini Flash model (for example `gemini-3.5-flash-lite` or `gemini-3.6-flash`) for `GEMINI_MODEL`.

---

## 9. Running Locally

Because BriefReady uses a Vercel serverless function (`/api/analyze`), running `npm run dev` alone only serves the React frontend. To test both the frontend and `/api/analyze` locally, use the **Vercel CLI**:

```bash
npm install -g vercel
vercel dev
```

Open the local URL shown in your terminal (usually `http://localhost:3000`).

---

## 10. Running Unit Tests

```bash
npm test
```

Vitest runs unit tests for all three deterministic modules:
- `tests/quoteVerifier.test.js`
- `tests/vagueWordDetector.test.js`
- `tests/decisionChecklist.test.js`

---

## 11. Building for Production

```bash
npm run build
```

Production assets are emitted to `dist/`. None of the server code (`api/`) or environment variables (`GEMINI_API_KEY`, `GEMINI_MODEL`) are included in the browser bundle.

---

## 12. Deploying to Vercel

1. Push this repository to a **public GitHub repository** (confirm `.env` and any PDFs are not committed).
2. Log in to [Vercel](https://vercel.com) and click **Add New → Project**.
3. Import your `briefready` GitHub repository.
4. Keep the detected **Vite** settings (`npm run build`, output directory `dist`).
5. Under **Environment Variables**, add:
   - `GEMINI_API_KEY` — your Google Gemini API key
   - `GEMINI_MODEL` — your supported Gemini Flash model name (e.g., `gemini-3.5-flash-lite`)
6. Click **Deploy**.
7. Open the deployed URL, run a sample request, and confirm `/api/analyze` returns verified JSON and refreshing the page loads cleanly.

---

## 13. Known Limitations

- **Serverless rate limiting is best-effort only:** `api/_lib/rateLimiter.js` uses an in-memory `Map`. On Vercel, multiple serverless instances may run concurrently and cold starts reset memory, so this does **not** provide reliable distributed rate limiting across instances. For production scale, use a shared store such as Upstash Redis.
- **No persistence by design:** There is no database, login, or `localStorage`. Refreshing the browser clears all results and edits.
- **Static quote highlighting only:** Interactive click-to-highlight, pasting client replies into the brief, and `.txt`/Markdown file export are intentionally out of scope for this version.
- **External AI processing:** Masked request text is sent to Google Gemini for extraction; its data-handling and retention policies apply.
- **English-first vague-word list:** The default vague-word list covers common English terms (though the list is extendable in `src/utils/vagueWordDetector.js`).
