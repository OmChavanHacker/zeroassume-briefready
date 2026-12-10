'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Layers, ShieldCheck, X } from 'lucide-react';

const DEFENCE_LAYERS = [
  [
    '01',
    'Input Sanitisation & Hard Guards',
    'Unicode NFC normalization, control-character cleanup, a strict 4,000-character limit, and gibberish/non-English checks.',
  ],
  [
    '02',
    'Prompt-Injection Containment',
    '<untrusted_client_request> isolation keeps client text separate from system instructions.',
  ],
  [
    '03',
    'Strict JSON Schema & Zod',
    'Gemini Flash at temperature 0 uses strict JSON Schema and Zod validation with locked decision enums.',
  ],
  [
    '04',
    'Exact Substring & Offset Verifier',
    'Matches curly-quote and space variants, drops unverified quotes, maps exact source offsets, and tracks a live rejected counter.',
  ],
  [
    '05',
    'Label-Consistency & Conflict Engine',
    'Demotes vague-only Confirmed claims to Unclear and flags contradictions.',
  ],
  [
    '06',
    '45+ Regex Vague-Term Radar',
    'An independent lexicon catches vague terms such as modern, quickly, ASAP, and etc.',
  ],
  [
    '07',
    '11-Decision Website Taxonomy',
    'Tracks all 11 website decisions and marks unresolved P1–P3 decisions Missing.',
  ],
  [
    '08',
    'Deterministic Brief, Clarity Score & Local Fallback',
    'Calculates round(100*C/(C+U+M)), applies the P1 Gate, and falls back to offline browser review.',
  ],
] as const;

function DefenceLayerList() {
  return (
    <ol className="welcome-defence-list">
      {DEFENCE_LAYERS.map(([number, title, detail]) => (
        <li key={number}>
          <span className="welcome-defence-number">Layer {number}</span>
          <div>
            <h3>{title}</h3>
            <p>{detail}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export default function WelcomePage() {
  const [showDetails, setShowDetails] = useState(false);
  const defenceDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = defenceDialogRef.current;
    if (!dialog) return;
    if (showDetails && !dialog.open) dialog.showModal();
    if (!showDetails && dialog.open) dialog.close();
  }, [showDetails]);

  return (
    <main className="site-shell welcome-page" id="overview">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-emerald-500/10 blur-[120px]"
      />

      <header className="welcome-header">
        <Link href="/" className="welcome-brand" aria-label="BriefReady home">
          <span className="welcome-brand-mark" aria-hidden="true" />
          <span>BriefReady</span>
          <span className="welcome-brand-credit">by Team ZeroAssume</span>
        </Link>
        <span className="welcome-storage-note">Zero storage · No login</span>
      </header>

      <section className="welcome-hero" aria-labelledby="welcome-title">
        <div className="welcome-eyebrow">
          <ShieldCheck size={15} aria-hidden="true" />
          Cite or Stay Silent
        </div>

        <h1 id="welcome-title">
          <span>Cite or Stay Silent.</span>
          <span className="welcome-title-accent">Zero-Assumption Brief Builder.</span>
        </h1>

        <p className="welcome-value">
          <span>Turn vague client requests into verifiable briefs.</span>
          <span>
            Surface clear facts, missing decisions, and the next questions—without inventing
            requirements.
          </span>
        </p>

        <div className="welcome-actions">
          <Link href="/workspace" className="welcome-primary-cta">
            Open Workspace
            <ArrowRight size={17} aria-hidden="true" />
          </Link>
          <button
            type="button"
            className="welcome-secondary-cta"
            onClick={() => setShowDetails(true)}
            aria-haspopup="dialog"
            aria-expanded={showDetails}
            aria-controls="welcome-details-dialog"
          >
            <Layers size={16} aria-hidden="true" />
            View 8-Layer Defence
          </button>
        </div>
      </section>

      <footer className="welcome-trust-strip" aria-label="BriefReady trust metrics">
        <span>11 Website Decisions</span>
        <span>45+ Vague-Term Radar</span>
        <span>0 Bytes Stored</span>
      </footer>

      <section className="welcome-defence-section" aria-labelledby="welcome-defence-section-title">
        <div>
          <p className="section-kicker">CITE OR STAY SILENT</p>
          <h2 id="welcome-defence-section-title">How the 8-layer defence works</h2>
          <p>
            Scroll through the independent checks that keep unsupported claims out of your brief.
          </p>
        </div>
        <details className="welcome-defence-disclosure">
          <summary>Explore all 8 layers</summary>
          <DefenceLayerList />
        </details>
      </section>

      <dialog
        ref={defenceDialogRef}
        id="welcome-details-dialog"
        className="welcome-details-dialog"
        aria-labelledby="welcome-details-title"
        onCancel={() => setShowDetails(false)}
        onClose={() => setShowDetails(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) setShowDetails(false);
        }}
      >
        <div className="welcome-details-heading">
          <h2 id="welcome-details-title">8-Layer Hallucination Defence</h2>
          <button
            type="button"
            onClick={() => setShowDetails(false)}
            className="welcome-details-close"
            aria-label="Close details"
          >
            <X size={19} aria-hidden="true" />
          </button>
        </div>
        <DefenceLayerList />
      </dialog>
    </main>
  );
}
