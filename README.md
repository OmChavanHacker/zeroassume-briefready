<div align="center">

# 🛡️ BriefReady — Cite or Stay Silent

**Turn one vague client project request into an editable, verifiable project brief without inventing a single detail.**

*CodeElitePune (HackWithPune) — Round 3: Final Product Submission • Organised by We Code Coders*  
Built by **Team ZeroAssume** (**Om Ramdas Chavan** & **Abhinav Dipak Kadam**)

<p>
  <a href="https://zeroassume-briefready.vercel.app">
    <img src="https://img.shields.io/badge/Live_Demo-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white" alt="Live Demo on Vercel" />
  </a>
  <a href="https://github.com/OmChavanHacker/zeroassume-briefready">
    <img src="https://img.shields.io/badge/Commit-3ec794e-181717?style=for-the-badge&logo=github&logoColor=white" alt="Verified Commit 3ec794e" />
  </a>
  <img src="https://img.shields.io/badge/Tests-42%2F42_Passing-16A34A?style=for-the-badge&logo=vitest&logoColor=white" alt="42/42 Vitest Tests Passing" />
  <img src="https://img.shields.io/badge/Storage-Zero_Persistence-0284C7?style=for-the-badge" alt="Zero Storage" />
</p>

<p>
  <img src="https://img.shields.io/badge/Next.js_14.2-000000?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js 14.2" />
  <img src="https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=61DAFB" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Zod-3E67B1?style=flat-square&logo=zod&logoColor=white" alt="Zod" />
  <img src="https://img.shields.io/badge/Vitest-6E9F18?style=flat-square&logo=vitest&logoColor=white" alt="Vitest" />
  <img src="https://img.shields.io/badge/Gemini_2.5_Flash-4285F4?style=flat-square&logo=googlegemini&logoColor=white" alt="Gemini 2.5 Flash" />
</p>

**[🌐 Live Product](https://zeroassume-briefready.vercel.app)** • **[⚡ 3-Min Judge Tour](#-three-minute-judge-walkthrough)** • **[🚀 Round 3 Improvements](#-round-3-improvements-delivered)** • **[🏗️ Architecture](#%EF%B8%8F-technical-architecture--8-layer-pipeline)** • **[🔒 Security & Tests](#-security-hardening--test-suite)**

</div>

---

## 🎯 1. Problem & Core Solution

Freelancers, student developers, and small agencies routinely receive project inquiries as a single unstructured message on WhatsApp or email—often omitting target pages, core features, content ownership, timelines, and acceptance criteria. When both sides fill those gaps with unspoken assumptions, misunderstandings surface later as unpaid rework or scope disputes.

**BriefReady** converts a single client message into a structured, editable project brief governed by three engineering principles:

* **Cite or Stay Silent:** Every item marked `Confirmed` or `Unclear` is backed by a verbatim substring quote verified word-for-word in the client's original text. Anything omitted is marked `Missing`, and unresolved brief fields read `To be confirmed`.
* **Zero-Assumption Verification:** When AI extraction is active, the model only proposes candidate quotes; a deterministic TypeScript pipeline verifies every substring, enforces label consistency, scans for vague language and semantic contradictions, and populates all brief, checklist, and question templates.
* **Zero-Storage Privacy:** Built with no database, no user accounts, no cookies, and no request logging. A built-in **Local Mode** runs the complete deterministic review directly in the browser in under a second when an API key is absent, rate-limited, or offline.

---

## ⚡ 2. Three-Minute Judge Walkthrough

Open **[https://zeroassume-briefready.vercel.app](https://zeroassume-briefready.vercel.app)** in a Private/Incognito window (no sign-in required) and run these checks:

| # | Action / Exact Input | Expected Output |
| :--- | :--- | :--- |
| **1** | Click **`Build a modern website quickly`** → **Analyse** | `Confirmed: 2` (`"Build"`, `"website"`), `Unclear: 2` (`"modern"`, `"quickly"`), `Missing: 7`. Clarity Score **`18/100`** (*Not ready to quote*), deterministic across repeated runs. |
| **2** | Hover or focus **`"modern"`** in the Review tab | Highlights the exact character span in the left source pane; clicking the highlight focuses its decision card. |
| **3** | Open **Why this score** | Displays `round(100 × C / (C + U + M))`, P1 gate status, and every decision grouped under `C`, `U`, and `M`. |
| **4** | Open **Brief & Checklist** and edit any field | Only `Confirmed` quotes populate fields; unresolved items say `To be confirmed`. Edited lines carry an `(edited)` marker. |
| **5** | Open **Questions** → **Copy** / **WhatsApp** | Orders questions by `P1` (quote blockers) → `P2` → `P3` and opens a pre-formatted `wa.me` draft. |
| **6** | Paste: `Bhai ek simple sa website chahiye jaldi, thoda sa modern bhi` | Flags `"simple sa"`, `"jaldi"`, `"thoda sa"`, and `"modern"` with plain-language scope risk explanations. |
| **7** | Paste: `No login needed. Users see a personalised dashboard after login.` | Pins **both** verbatim quotes and marks the authentication decision `Unclear` as a semantic conflict. |
| **8** | Paste: `We need an Android and iOS app for food delivery` | Shows detected-domain badge (**Mobile App**) and switches the decision set; the 4-button switcher allows 1-click overrides. |
| **9** | Click **Share Link**, open in a new private tab, then alter one character after `#brief=` | Valid link rebuilds the review locally with edit tracking; tampered/altered fragments are rejected with a clear warning. |
| **10** | Click **`Try to break it`** → **Analyse** | Treats pasted instructions as untrusted text, catches internal contradictions, and displays only substring-verified quotes. |
| **11** | Click **Export Markdown** and **Export PDF** | Downloads an HTML/table-escaped `.md` file and opens a clean light-theme `@media print` brief layout. |

---

## 🚀 3. Round 3 Improvements Delivered

| Round 2 Commitment | Status | Round 3 Engineering Implementation |
| :--- | :--- | :--- |
| **1. Multi-Domain Project Taxonomies** | **Delivered** | Extended the 11-decision `Website` taxonomy (`src/lib/taxonomy.ts`) with full decision schemas, `P1`–`P3` questions, and brief mappings for **Mobile App**, **Web App / SaaS**, and **AI / Automation**. Added deterministic signal scoring (`detectProjectDomain()` in `src/lib/domainDetector.ts`) with a visible fallback notice to `Website` on low confidence, a detected-domain badge, domain sample chips, and a wrapped 4-button switcher. |
| **2. Hinglish Support & Semantic Conflict Detection** | **Delivered** | Expanded the regex radar (`src/lib/lexicon.ts`) with curated romanised Hindi + English vague phrases (`"jaldi"`, `"simple sa"`, `"thoda sa"`, `"kuch aisa"`, `"baad mein dekh lenge"`, `"accha sa"`, `"fatafat"`) paired with fixed risk notes. Added deterministic contradiction pairs (`src/lib/conflicts.ts`, `src/lib/verifier.ts`) covering pairs such as `no login` vs. `personalised dashboard`, `no database` vs. `save customer history`, `offline` vs. `real-time sync`, and `zero budget` vs. `paid API/SMS`, pinning both quotes as `Unclear`. |
| **3. Stateless Shareable Links & Client-Ready Exports** | **Delivered** | Implemented zero-storage URL-fragment sharing (`#brief=...` in `src/lib/shareLink.ts`) encoding request text, domain, and user edits client-side without server persistence. Opening a shared link re-runs the deterministic engine and exact substring quote verifier locally, rejecting oversized, wrong-version, or forged payloads. Added privacy/length warnings, escaped Markdown export (`src/lib/exportDoc.ts`), and light-theme print PDF export. |

---

## 🏗️ 4. Technical Architecture & 8-Layer Pipeline

```text
+-----------------------------------------------------------------------+
|                       Browser Client (Next.js)                        |
|  Split-Screen Workspace (Request | Review | Brief & Checklist | Qs)   |
|  • Evidence Pinning (exact char offsets) & Inline Edit Tracking       |
|  • Browser Local Mode Engine (identical deterministic pipeline)       |
|  • Stateless Share Codec (#brief=... fragment, client-side only)      |
|  • Exports: Copy, WhatsApp, Email, Escaped .md, Print-Theme PDF       |
+-----------------------------------+-----------------------------------+
                                    | POST /api/review (same-origin, <=16 KB)
                                    v
+-----------------------------------------------------------------------+
|                 Stateless Next.js Route Handler                       |
|  1. Sanitise: Unicode NFC, control-char cleanup, 4,000-char guard     |
|  2. Contain: Delimited untrusted request block, zero model tools      |
|  3. Schema: Strict Zod validation (malformed JSON rejected cleanly)   |
|  4. Quote Substring Verifier: Drops any quote not found verbatim      |
|  5. Label Consistency: Vague-only -> Unclear; Missing -> zero quotes  |
|  6. Vague-Term Radar: 65+ English & Hinglish regex patterns           |
|  7. Conflict & Taxonomy Engine: Dual-quote conflicts + domain slots   |
|  8. Deterministic Generators: Brief, Checklist & P1-P3 Questions        |
+-----------------------------------+-----------------------------------+
                                    | Schema-constrained extraction only
                                    v
+-----------------------------------------------------------------------+
|            Google Gemini 2.5 Flash (@google/genai, temp=0)            |
|        Proposes candidate quotes only; does not write brief prose     |
+-----------------------------------------------------------------------+
