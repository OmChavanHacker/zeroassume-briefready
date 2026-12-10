# BriefReady

BriefReady turns one client website request into a traceable, editable project brief without inventing requirements. Its core promise is **Cite or Stay Silent**: every evidence quote is checked against the canonical request before it can appear as evidence.

Built for Team ZeroAssume — Om Ramdas Chavan and Abhinav Dipak Kadam.

## Live demo

<<PASTE_LIVE_URL>>

The application has not been deployed from this repository yet. Replace the line above only after a working deployment is available.

## Architecture

```mermaid
flowchart LR
  User["User request in browser"] --> Sanitize["Shared input sanitizer"]
  Sanitize --> Mode{"Local Mode enabled?"}
  Mode -->|Yes| LocalRules["Local deterministic detectors"]
  Mode -->|No| Route["POST /api/analyze"]
  Route --> Limit["In-memory per-instance rate limiter"]
  Route --> Gemini["Gemini structured extraction"]
  LocalRules --> Verify["Shared quote verifier and conflict checks"]
  Gemini --> Verify
  Verify --> Generate["Deterministic score, brief, checklist and questions"]
  Generate --> UI["Evidence-pinned editable workspace"]
  Route -->|Provider or request failure| BrowserFallback["Browser fallback"]
  BrowserFallback --> LocalRules
```

The server does not persist requests. AI review sends the sanitized request text to Google’s Gemini API; Local Mode performs the review in the browser and makes no application API call.

## Welcome and workspace

The app opens directly into a full-height, dark-first workspace with glassy bento panels and independently scrolling request and results panes. Space Grotesk and Inter are bundled locally, alongside JetBrains Mono for evidence. A compact header exposes review source, Local Mode, the phone/desktop layout switch, and a **How it Works / Welcome** dialog. Smaller screens use a stacked layout.

The welcome dialog explains the workflow and eight verification layers. Optional Freelancer, Agency, and Student Builder selections are presentation-only, held in page memory, and never affect analysis or persist. No sign-in is required.

The **18/100 Walkthrough** sample runs the golden request through the deterministic local engine without sending it to the API. The phone/desktop switch is page-only state; Phone constrains the workspace to a stacked phone-width view.

## The eight-layer defense

1. **Sanitize:** NFC normalization, control-character cleanup, empty/gibberish checks, a hard 4,000-character limit with exact excess, and non-blocking language or instruction-like notices.
2. **Contain instructions:** Client text is wrapped in a neutralized `<untrusted_client_request>` block and the system instruction treats it only as data.
3. **Validate model output:** Gemini is asked for schema-constrained JSON; Zod validates the response. Invalid output is not repaired or trusted.
4. **Pin exact evidence:** Candidate quotes must be found in the canonical text. Curly quotes and whitespace are normalized only for matching; stored offsets point into the displayed original. Model suggestions without a deterministic basis are rejected.
5. **Check labels and conflicts:** Vague-only evidence is demoted. Conflicting numeric page counts, dates/durations, or currency amounts make a decision Unclear when distinct verified statements disagree.
6. **Run an independent vague-term radar:** 65 curated whole-word patterns across visual style, timeline, scope/usability, quantity, open scope, and quality add source-pinned Unclear evidence with fixed risk language.
7. **Complete the taxonomy:** All 11 decisions are always returned; unresolved decisions are Missing and cannot contain quotes.
8. **Generate deterministically:** Brief fields and checklist entries use only Confirmed evidence; unresolved fields read “To be confirmed”. Questions follow P1 → P2 → P3. The score is `round(100 × C / 11)`; Unclear earns zero credit and the P1 gate caps high verdicts at “Needs clarification”.

The deterministic local fallback shares the same sanitizer, taxonomy, lexicon, verifier, and generators. Local rules cover the supplied examples and common website-request patterns; they are intentionally conservative and may leave valid details Missing.

## Run locally

Requirements: Node.js 18.18 or newer and npm.

```bash
npm ci
Copy-Item .env.example .env.local
# Add a Google Gen AI API key to .env.local for AI review.
npm run dev
```

Open `http://localhost:3000`. If `GEMINI_API_KEY` is absent, AI review returns a safe service-unavailable response and the browser provides a clearly labeled local review.

The app keeps the request, edits, and theme in page memory only. It does not use cookies, local storage, accounts, or saved history. The four sample chips include the golden vague request, a sales report, a student AI request, and an instruction-injection sample. Selecting a sample populates the request editor; review requests are posted to `/api/review`, validated against the shared `ReviewResponse` contract, and fall back to a local review only when Local Mode is enabled or the API fails.

Environment variables:

| Variable                  | Purpose                                      | Default            |
| ------------------------- | -------------------------------------------- | ------------------ |
| `GEMINI_API_KEY`          | Server-only Google Gen AI API key            | Not set            |
| `GEMINI_MODEL`            | Gemini Flash-class model ID                  | `gemini-2.5-flash` |
| `GEMINI_DISABLE_THINKING` | Request zero thinking budget where supported | `true`             |
| `RATE_LIMIT_PER_MINUTE`   | Per-IP request limit                         | `20`               |
| `DAILY_CAP`               | Daily request cap for this server instance   | `400`              |
| Available scripts:        |

```bash
npm run dev
npm run lint
npm run typecheck
npm test
npm run build
npm start
```

## Test results

The suite uses deterministic fixtures and does not call Gemini or require an API key.

- `npm test` — 8 test files, 34 tests passed.
- `npm run typecheck` — passed.
- `npm run lint` — passed with no warnings or errors.
- `npm run build` — passed on Next.js 14.2.35.
- Production smoke check — `GET /` returned 200 with the configured security headers. With no Gemini key, `POST /api/analyze` returned a typed 502 response for the client-side local fallback.
- `npm audit --omit=dev` — reports 3 production dependency findings (1 critical, 2 high), involving Next.js 14.2.35 and its PostCSS/Zod dependency tree. npm offers fixes that require major-version upgrades to Next.js 16 and Zod 4; those upgrades were not applied because this build targets the specified Next.js 14 stack. Review and resolve these findings before public deployment.

## Round 1 promise versus shipped

No Round 1 source document was provided. The table below describes the current implementation against the supplied product scope; it does not claim to reconstruct historical Round 1 promises.

| Category | Current product requirement                                                | Shipped status | Notes                                                                                          |
| -------- | -------------------------------------------------------------------------- | -------------- | ---------------------------------------------------------------------------------------------- |
| Must     | Exact-source quotes, 11 decisions, deterministic score and P1 gate         | Working        | Covered by verifier tests and the golden sample.                                               |
| Must     | Local Mode and visible AI failure fallback                                 | Working        | Browser path uses the shared deterministic engine.                                             |
| Must     | Editable brief, checklist, prioritized questions, and share actions        | Working        | Edits are session-memory-only and visually labeled.                                            |
| Should   | Gemini JSON extraction with server-only credentials and rate limiting      | Working        | Requires a valid deployment key; provider latency/model availability are external.             |
| Should   | Responsive layout, keyboard access, evidence pinning, and security headers | Working        | Production build and source checks are included; cross-device manual review remains advisable. |
| Could    | Persistent accounts or saved briefs                                        | Not built      | Deliberately excluded to preserve zero-storage behavior.                                       |

## Structured user feedback (n=5)

No user sessions have been collected in this repository yet (`n=0`). Five consented sessions are pending; do not treat the table below as completed research.

| Session | Request clarity observed  | Participant feedback      | Follow-up change          |
| ------- | ------------------------- | ------------------------- | ------------------------- |
| 1       | pending real session data | pending real session data | pending real session data |
| 2       | pending real session data | pending real session data | pending real session data |
| 3       | pending real session data | pending real session data | pending real session data |
| 4       | pending real session data | pending real session data | pending real session data |
| 5       | pending real session data | pending real session data | pending real session data |

Suggested protocol: ask five consenting people to paste a non-confidential website request, complete one review, and describe whether they can identify evidence, uncertainty, missing decisions, and the next action. Record anonymized notes only with permission; do not paste confidential client requests into the AI demo.

## Known limitations

- Local fallback is rule-based and less capable than Gemini; it may miss valid evidence. It does not claim AI review.
- Language detection is heuristic and the experience is English-first. Hinglish and other languages are not validated for reliable classifications.
- Conflict detection covers explicit numeric page counts, dates/durations, and currency amounts; it does not understand every semantic contradiction.
- The fixed taxonomy is for website projects, not general software proposals.
- The rate limiter is in memory and best-effort per server instance. It is not a globally coordinated quota on serverless hosts.
- AI mode sends the request to Google’s Gemini API. Do not submit confidential information.
- Zero storage means refreshing the page clears the request, analysis, and edits.
- Gemini model availability, key configuration, and provider latency depend on the deployment environment.
- The production dependency audit findings above remain unresolved; the required Next.js 14 version is outside the versions npm currently reports as patched.
- No production deployment URL or screenshots are available yet.

## Decisions

- Deterministic local rules are authoritative for which model suggestions are eligible to become evidence. Gemini can suggest wording only when a local detector or the vague-term radar supplies a matching basis; unsupported suggestions are rejected. This sacrifices some recall to reduce false evidence and prompt-injection risk.
- AI responses use the official Google Gen AI SDK and are not retried or repaired when their JSON is invalid.
- The client timeout is eight seconds. Provider failures lead to local review with a visible source banner.
- Rate limiting trusts the first `x-forwarded-for` value supplied by the hosting proxy, follows the deployment’s proxy configuration, and remains per-instance/best-effort.
- The baseline CSP permits `unsafe-inline` scripts for Next.js bootstrap compatibility, but does not permit `unsafe-eval`. Nonce-based CSP is not configured.
- The product deliberately has no persistence, user accounts, cookies, or analytics.

## Team ZeroAssume contributions

The following responsibility split was supplied for the project:

- **Om Ramdas Chavan:** strategy and scope, architecture, API route, Gemini prompt and schema, verifier, lexicon and taxonomy, fallback, security, and deployment.
- **Abhinav Dipak Kadam:** split-screen interface, evidence pinning, editable brief and checklist, score display and exports, research and evaluation, QA, accessibility, and documentation.

The code in this repository does not establish individual commit-level attribution; the team should verify this role summary before publication.

## AI and tool disclosure

- `create-next-app` generated the initial Next.js 14 App Router, TypeScript, Tailwind, and ESLint scaffold.
- Google Gemini is an optional runtime provider for structured extraction; no Gemini request was made while building or testing this repository.
- Claude was not used in this implementation session. Do not attribute code, tests, or documentation to Claude unless the team independently verifies that use.
- GitHub Copilot assisted with implementation and repository changes in this session.
- Runtime and test dependencies include Next.js, React, `@google/genai`, Zod, Vitest, Tailwind CSS, and ESLint.
