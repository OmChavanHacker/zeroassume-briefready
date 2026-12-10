# BriefReady

**Cite or Stay Silent.**  
BriefReady turns a raw client website request into a traceable, editable project brief without inventing requirements. Every evidence quote is deterministically verified against the original request before it can appear in the brief.

Built by **Team ZeroAssume** — Om Ramdas Chavan & Abhinav Dipak Kadam.

---

## Live Demo

🔗 **[Live Application]zeroassume-briefready-plpf6l6pg-team-brand-sentinel.vercel.app


---

## Key Features

- **Traceable Evidence Pinning:** Every confirmed requirement is linked to an exact quote and character offset from the original client request.
- **Zero-Storage Privacy:** Requests, edits, and preferences live strictly in browser memory—no cookies, accounts, local storage, or server-side persistence.
- **Dual Review Modes:**
  - **AI Review:** Sends sanitized text to Google’s Gemini API for structured JSON extraction, then validates every suggestion through local deterministic rules.
  - **Local Mode:** Runs 100% in the browser using the deterministic engine with zero external API calls. Automatic fallback kicks in with a clear source banner if the API is unavailable.
- **Interactive Workspace:** Full-height, dark-first split-screen layout with independently scrolling request and results panes, editable brief & checklist, prioritized follow-up questions (`P1 → P2 → P3`), export actions, and a phone/desktop preview switch.
- **Built-in Sample Presets:** Includes 4 ready-to-test requests (vague website brief, sales report, student AI project, and a prompt-injection test case).

---

## The Eight-Layer Verification Pipeline

1. **Sanitize:** NFC normalization, control-character cleanup, empty/gibberish checks, a strict 4,000-character limit, and non-blocking language or instruction-like notices.
2. **Contain Instructions:** Wraps untrusted client text in a neutralized `<untrusted_client_request>` block so the model treats it strictly as data.
3. **Validate Model Output:** Requests schema-constrained JSON from Gemini and validates it with Zod. Malformed outputs are rejected—never repaired or guessed.
4. **Pin Exact Evidence:** Matches candidate quotes against the canonical text (normalizing curly quotes and whitespace only for matching) and stores exact offsets into the original text.
5. **Check Labels & Conflicts:** Demotes vague-only evidence and flags conflicting numeric page counts, timelines, or budgets as `Unclear`.
6. **Independent Vague-Term Radar:** Scans 65 curated whole-word patterns across visual style, timeline, scope, quantity, open scope, and quality to surface source-pinned risks.
7. **Complete Taxonomy:** Always evaluates all 11 website-project decisions; unresolved items remain `Missing` with zero fabricated quotes.
8. **Deterministic Generation:** Populates brief fields and checklists exclusively from `Confirmed` evidence (unresolved fields display *"To be confirmed"*). Readiness score is calculated as `round(100 × Confirmed / 11)`, with a P1 gate capping high verdicts at *"Needs clarification"*.

---

## Tech Stack

- **Framework:** Next.js 14 (App Router), React, TypeScript
- **Styling & Fonts:** Tailwind CSS, Space Grotesk, Inter, JetBrains Mono (bundled locally)
- **AI & Validation:** `@google/genai` (Gemini 2.5 Flash), Zod
- **Testing & Tooling:** Vitest, ESLint, Prettier, Husky, Docker, GitHub Actions

---

## Run Locally

### Prerequisites
- Node.js `18.18+` and `npm`

### Setup

```bash
# 1. Install dependencies
npm ci

# 2. Create local environment file
cp .env.example .env.local
# (On PowerShell: Copy-Item .env.example .env.local)

# 3. Start the development server
npm run dev
