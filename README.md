                                                    # BriefReady — Cite or Stay Silent

> **Turn one vague client project request into an editable, verifiable project brief without inventing a single detail.**

**Event:** CodeElitePune (HackWithPune) — Round 3: Final Product Submission (Organised by We Code Coders)  
**Team:** **ZeroAssume** — Om Ramdas Chavan (Team Leader) & Abhinav Dipak Kadam (Team Member)  
**Live Deployed Application:** [https://zeroassume-briefready.vercel.app](https://zeroassume-briefready.vercel.app)  
**Public Source Repository:** [https://github.com/OmChavanHacker/zeroassume-briefready](https://github.com/OmChavanHacker/zeroassume-briefready)  
**Latest Verified Commit:** `3ec794e`  

---

## 1. Problem & Core Solution

Freelancers, student developers, and small agencies routinely receive project inquiries as a single unstructured message on WhatsApp or email—often omitting target pages, core features, content ownership, timelines, and acceptance criteria. When both sides fill those gaps with unspoken assumptions, misunderstandings surface later as unpaid rework or scope disputes.

**BriefReady** converts a single client message into a structured, editable project brief while enforcing three strict rules:

1. **Cite or Stay Silent:** Every item marked `Confirmed` or `Unclear` must be backed by a verbatim substring quote verified word-for-word in the client's original text. Anything not explicitly stated is marked `Missing`, and unresolved brief fields strictly read `To be confirmed`.
2. **Zero-Assumption Verification:** Even when AI extraction is active, the model only proposes candidate quotes; a deterministic TypeScript pipeline verifies every quote, enforces label consistency, scans for vague language and contradictions, and generates all brief, checklist, and question templates.
3. **Zero-Storage Privacy:** No database, no user accounts, no cookies, and no request logging. A built-in **Local Mode** runs the complete deterministic review directly in the browser in under a second whenever an API key is omitted, rate-limited, or offline.

---

## 2. Three-Minute Judge Walkthrough

Open [https://zeroassume-briefready.vercel.app](https://zeroassume-briefready.vercel.app) in an Incognito/Private window (no login required) and run these checks:

| Step | Action / Exact Input | Expected Result |
| :--- | :--- | :--- |
| **1. Golden Baseline** | Click **`Build a modern website quickly`** → **Analyse** | `Confirmed: 2` (`"Build"`, `"website"`), `Unclear: 2` (`"modern"`, `"quickly"`), `Missing: 7`. Score **`18/100`** (*Not ready to quote*), deterministic across repeated runs. |
| **2. Evidence Pinning** | Hover or focus **`"modern"`** in the Review tab | Highlights the exact character span in the left source pane; clicking the highlight focuses its decision card. |
| **3. Score Breakdown** | Click **Why this score** | Displays the formula `round(100 × C / (C + U + M))`, P1 gate status, and every decision grouped under `C`, `U`, and `M`. |
| **4. Inline Brief Editing** | Open **Brief & Checklist** and edit a field | Only `Confirmed` quotes populate fields; unresolved items say `To be confirmed`. Edited lines show an `(edited)` marker. |
| **5. Prioritised Questions** | Open **Questions** → **Copy** / **WhatsApp** | Orders questions by `P1` (quote blockers) → `P2` → `P3` and opens a formatted `wa.me` draft. |
| **6. Hinglish Radar** | Paste: `Bhai ek simple sa website chahiye jaldi, thoda sa modern bhi` | Flags `"simple sa"`, `"jaldi"`, `"thoda sa"`, and `"modern"` with plain-language scope risk explanations. |
| **7. Semantic Conflict** | Paste: `No login needed. Users see a personalised dashboard after login.` | Pins **both** verbatim quotes and marks the authentication decision `Unclear` as a conflict. |
| **8. Multi-Domain Switch** | Paste: `We need an Android and iOS app for food delivery` | Shows detected domain badge (**Mobile App**) and updates required decisions; the 4-button switcher allows 1-click overrides. |
| **9. Stateless Share & Tamper** | Click **Share Link**, open in a new private tab, then alter one character after `#brief=` | Valid link rebuilds the review locally with an edit badge; altered/tampered fragments are rejected with a warning. |
| **10. Prompt Injection** | Click **`Try to break it`** → **Analyse** | Treats pasted instructions as untrusted text, flags internal contradictions, and shows only substring-verified quotes. |
| **11. Exports** | Click **Export Markdown** and **Export PDF** | Downloads an HTML/table-escaped `.md` file and opens a clean light-theme `@media print` brief layout. |

---

## 3. Round 3 Improvements Delivered (Post-Round 2 Commitments)

| Round 2 Commitment | Status | Round 3 Implementation Summary |
| :--- | :--- | :--- |
| **1. Multi-Domain Project Taxonomies** | **Completed** | Extended the 11-decision `Website` taxonomy (`src/lib/taxonomy.ts`) with full decision schemas, P1–P3 questions, and brief mappings for **Mobile App**, **Web App / SaaS**, and **AI / Automation**. Added deterministic signal scoring (`detectProjectDomain()` in `src/lib/domainDetector.ts`) with a visible fallback to `Website` on low confidence, a detected-domain badge, domain sample chips, and a wrapped 4-button switcher. |
| **2. Hinglish Support & Semantic Conflict Detection** | **Completed** | Expanded the regex radar (`src/lib/lexicon.ts`) with curated romanised Hindi + English vague phrases (`"jaldi"`, `"simple sa"`, `"thoda sa"`, `"kuch aisa"`, `"baad mein dekh lenge"`, `"accha sa"`, `"fatafat"`) paired with fixed risk notes. Added deterministic contradiction rules (`src/lib/conflicts.ts`, `src/lib/verifier.ts`) covering pairs such as `no login` vs. `personalised dashboard`, `no database` vs. `save customer history`, `offline` vs. `real-time sync`, and `zero budget` vs. `paid API/SMS`, pinning both quotes as `Unclear`. |
| **3. Stateless Shareable Links & Client-Ready Exports** | **Completed** | Implemented zero-storage URL-fragment sharing (`#brief=...` in `src/lib/shareLink.ts`) carrying request text, domain, and user edits without touching any server. Opening a shared link re-runs the deterministic engine and exact substring quote verifier locally, rejecting oversized, wrong-version, or forged payloads. Added privacy/length warnings, escaped Markdown export (`src/lib/exportDoc.ts`),
