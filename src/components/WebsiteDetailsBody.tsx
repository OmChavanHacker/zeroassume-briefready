import {
  BadgeCheck,
  Braces,
  ChartNoAxesCombined,
  ClipboardPaste,
  FileCheck2,
  GitCompareArrows,
  ListChecks,
  MessageSquareText,
  Radar,
  ShieldCheck,
  WifiOff,
} from 'lucide-react';

const STEPS = [
  {
    icon: ClipboardPaste,
    number: '01',
    title: 'Paste one client message',
    description:
      'Start with the client’s actual words. No account, login, or saved request history.',
    label: 'ZERO LOGIN · ZERO STORAGE',
  },
  {
    icon: ShieldCheck,
    number: '02',
    title: 'Verify before asserting',
    description:
      'Eight defence layers isolate verbatim Confirmed quotes, flag vague risks as Unclear, and list every Missing decision.',
    label: 'CITE OR STAY SILENT',
  },
  {
    icon: FileCheck2,
    number: '03',
    title: 'Leave with a usable brief',
    description:
      'Edit the generated brief, with unresolved fields marked “To be confirmed”. See the transparent Clarity Score, and export P1–P3 questions by Copy, WhatsApp, or Email.',
    label: 'YOUR BRIEF · YOUR CALL',
  },
];

const ARCHITECTURE = [
  {
    icon: ListChecks,
    metric: '11',
    title: 'Required website decisions',
    description:
      'A complete P1–P3 taxonomy keeps scope gaps visible instead of filling them with guesses.',
    label: 'P1 · P2 · P3',
  },
  {
    icon: Radar,
    metric: '45+',
    title: 'Independent vague-term radar',
    description:
      'Deterministic regex patterns catch subjective terms such as “modern”, “quickly”, and “ASAP”.',
    label: 'RULE-BASED CHECK',
  },
  {
    icon: ChartNoAxesCombined,
    metric: 'C / 11',
    title: 'Transparent Clarity Score',
    description:
      'round(100 × C / (C + U + M)). Unclear and Missing details earn no credit; a P1 Gate prevents a false “Ready to quote”.',
    label: 'ARITHMETIC · P1 GATE',
    className: 'architecture-card-score',
  },
  {
    icon: WifiOff,
    metric: 'LOCAL',
    title: 'Never-fail client-side fallback',
    description:
      'If the AI API fails, times out, or goes offline, the browser review engine continues the analysis.',
    label: 'OFFLINE-READY',
  },
];

const DEFENCE_LAYERS = [
  {
    icon: ShieldCheck,
    title: 'Input sanitisation & hard guards',
    detail:
      'Unicode NFC, control-character cleanup, a strict 4,000-character limit with no silent truncation, plus gibberish and non-English checks.',
    badge: 'NFC · 4,000 CHARS',
  },
  {
    icon: MessageSquareText,
    title: 'Prompt-injection containment',
    detail:
      'Wraps client text in <untrusted_client_request> delimiters; embedded override instructions remain untrusted data.',
    badge: 'UNTRUSTED INPUT',
  },
  {
    icon: Braces,
    title: 'Strict structured schema',
    detail:
      'Zod and JSON Schema constrain Gemini Flash output to the decision taxonomy and valid labels at temperature 0.',
    badge: 'ZOD · JSON SCHEMA',
  },
  {
    icon: FileCheck2,
    title: 'Exact quote & offset verifier',
    detail:
      'Normalises quotes and spaces, maps matches to source offsets, and rejects quotes not found in the request.',
    badge: 'REJECTED COUNT',
  },
  {
    icon: GitCompareArrows,
    title: 'Label consistency & conflict engine',
    detail:
      'Vague-only Confirmed claims become Unclear; contradictory statements are explicitly flagged.',
    badge: 'CONFLICT-AWARE',
  },
  {
    icon: Radar,
    title: 'Independent vague-term radar',
    detail: '45+ deterministic patterns find risky wording even when the AI extraction misses it.',
    badge: '45+ PATTERNS',
  },
  {
    icon: ListChecks,
    title: '11-decision missing engine',
    detail:
      'Computes every unresolved website decision as Missing: nothing in the request settles it.',
    badge: '11 DECISIONS',
  },
  {
    icon: BadgeCheck,
    title: 'Deterministic brief, score & fallback',
    detail:
      'Builds the brief from verified evidence, calculates the score arithmetically, and keeps a local review path available.',
    badge: 'VERIFIED OUTPUT',
  },
];

const SCOPE_LIMITS = [
  'No database or saved client text',
  'No pricing or cost guessing',
  'No automatic messages to clients',
  'English-first analysis',
];

export function WebsiteDetailsBody() {
  return (
    <div className="website-details-body">
      <section
        id="features"
        className="showcase-section details-workflow-section"
        aria-labelledby="how-it-works-title"
      >
        <div className="section-heading-row">
          <div>
            <p className="section-kicker">A CLEARER WAY TO SCOPE WORK</p>
            <h2 id="how-it-works-title">
              How BriefReady <span>works.</span>
            </h2>
          </div>
          <p>From the client’s first message to a brief you can explain, edit, and share.</p>
        </div>
        <div className="workflow-grid">
          {STEPS.map(({ icon: Icon, number, title, description, label }) => (
            <article key={number} className="workflow-card glass-surface">
              <div className="workflow-card-top">
                <span className="workflow-number">{number}</span>
                <span className="workflow-icon">
                  <Icon size={20} aria-hidden="true" />
                </span>
              </div>
              <h3>{title}</h3>
              <p>{description}</p>
              <span className="workflow-label">{label}</span>
            </article>
          ))}
        </div>
      </section>

      <section
        className="showcase-section architecture-section"
        aria-labelledby="architecture-title"
      >
        <div className="section-heading-row">
          <div>
            <p className="section-kicker">VISIBLE BY DESIGN</p>
            <h2 id="architecture-title">
              Core architecture <span>&amp; metrics.</span>
            </h2>
          </div>
          <p>
            Independent checks, clear arithmetic, and a fallback path — all without a storage layer.
          </p>
        </div>
        <div className="architecture-grid">
          {ARCHITECTURE.map(({ icon: Icon, metric, title, description, label, className }) => (
            <article key={title} className={`architecture-card glass-surface ${className ?? ''}`}>
              <div className="architecture-card-top">
                <span className="architecture-icon">
                  <Icon size={19} aria-hidden="true" />
                </span>
                <span className="architecture-label">{label}</span>
              </div>
              <span className="architecture-metric">{metric}</span>
              <h3>{title}</h3>
              <p>{description}</p>
            </article>
          ))}
        </div>
      </section>

      <section
        id="defence"
        className="showcase-section defence-section details-defence-section"
        aria-labelledby="defence-title"
      >
        <div className="section-heading-row">
          <div>
            <p className="section-kicker">CITE OR STAY SILENT</p>
            <h2 id="defence-title">
              8-layer hallucination <span>defence.</span>
            </h2>
          </div>
          <p>Each layer adds a separate check between raw input and a statement in your brief.</p>
        </div>
        <div className="defence-grid">
          {DEFENCE_LAYERS.map(({ icon: Icon, title, detail, badge }, index) => (
            <article key={title} className="defence-card glass-surface">
              <div className="defence-card-top">
                <span className="defence-number">{String(index + 1).padStart(2, '0')}</span>
                <Icon size={18} aria-hidden="true" />
              </div>
              <h3>{title}</h3>
              <p>{detail}</p>
              <span className="defence-badge">{badge}</span>
            </article>
          ))}
        </div>
      </section>

      <aside className="scope-strip glass-surface" aria-labelledby="scope-title">
        <div className="scope-heading">
          <span className="scope-icon">
            <BadgeCheck size={18} aria-hidden="true" />
          </span>
          <div>
            <p className="section-kicker">HONEST SCOPE</p>
            <h2 id="scope-title">What BriefReady will not do</h2>
          </div>
        </div>
        <ul>
          {SCOPE_LIMITS.map((limit) => (
            <li key={limit}>{limit}</li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
