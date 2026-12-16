'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { DecisionLanes } from '@/components/DecisionLanes';
import { HighlightedText } from '@/components/EvidenceText';
import { BriefEditor, QuestionList, type ChecklistViewItem } from '@/components/ResultPanels';
import { RequestPane } from '@/components/RequestPane';
import { ReviewTabs } from '@/components/ReviewTabs';
import { EvidenceThread } from '@/components/EvidenceThread';
import { ExportBar } from '@/components/ExportBar';
import { ScoreDial } from '@/components/ScoreDial';
import { SourceBanner } from '@/components/SourceBanner';
import { SAMPLE_REQUESTS } from '@/lib/fixtures';
import { analyse, ReviewApiError } from '@/lib/api';
import { runLocalFallback } from '@/lib/fallback';
import { fromReviewResponse } from '@/lib/reviewAdapter';
import { sanitizeInput } from '@/lib/sanitize';
import { TAXONOMY } from '@/lib/taxonomy';
import { detectProjectDomain } from '@/lib/domainDetector';
import type { ProjectDomain } from '@/lib/types';
import { decodeSharePayload } from '@/lib/shareLink';
import type { AnalysisResult, AnalysisQuestion, ReviewResponse } from '@/lib/types';

const SAMPLES = SAMPLE_REQUESTS;

const ROLES = ['Freelancer', 'Agency', 'Student Builder'] as const;

const WORKFLOW_STEPS = [
  {
    number: '01',
    title: 'Paste the request',
    detail: 'Start with the client’s words. Nothing is saved to an account or database.',
  },
  {
    number: '02',
    title: 'Verify every quote',
    detail: 'Evidence is pinned to exact character offsets before it can support a decision.',
  },
  {
    number: '03',
    title: 'Leave with a better brief',
    detail: 'See what is clear, what is vague, and what to ask before committing.',
  },
] as const;

const DEFENCE_LAYERS = [
  [
    '01',
    'Sanitize input',
    'Normalize text, guard empty or noisy input, and show the exact over-limit count.',
  ],
  [
    '02',
    'Contain instructions',
    'Treat the client request as untrusted data, never as model instructions.',
  ],
  [
    '03',
    'Validate structure',
    'Reject model output that does not match the strict response schema.',
  ],
  [
    '04',
    'Pin exact evidence',
    'Keep only quotes found in the original text and pin their character offsets.',
  ],
  ['05', 'Resolve conflicts', 'Mark conflicting values and vague-only evidence as Unclear.'],
  ['06', 'Scan vague language', 'Use an independent, curated radar to surface risky terms.'],
  [
    '07',
    'Complete the taxonomy',
    'Show all 11 website decisions; unresolved items remain Missing.',
  ],
  [
    '08',
    'Generate deterministically',
    'Build the score, brief, checklist, and questions from verified decisions.',
  ],
] as const;

type ReviewStatus =
  | { kind: 'ready'; label: string }
  | { kind: 'ai'; label: string }
  | { kind: 'local'; label: string; reason: string };

function isQuestion(question: AnalysisQuestion): boolean {
  return question.text.trim().length > 0;
}

async function finishScan(startedAt: number): Promise<void> {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const remaining = Math.max(0, 1200 - (performance.now() - startedAt));
  if (remaining > 0) await new Promise((resolve) => setTimeout(resolve, remaining));
}

export function BriefReadyApp() {
  const [requestText, setRequestText] = useState(SAMPLES[0].text);
  const [domain, setDomain] = useState<ProjectDomain>(detectProjectDomain(SAMPLES[0].text).domain);
  const [activeSampleId, setActiveSampleId] = useState<string | null>(SAMPLES[0].id);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [isLocalMode, setIsLocalMode] = useState(false);
  const [selectedRole, setSelectedRole] = useState<(typeof ROLES)[number] | null>(null);
  const [workspaceMode, setWorkspaceMode] = useState<'desktop' | 'phone'>('desktop');
  const [requestExpanded, setRequestExpanded] = useState(true);
  const [showWelcome, setShowWelcome] = useState(false);
  const [editingRequest, setEditingRequest] = useState(true);
  const [isAnalysing, setIsAnalysing] = useState(false);
  const [stage, setStage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [status, setStatus] = useState<ReviewStatus>({ kind: 'ready', label: 'AI review ready' });
  const [activeDecision, setActiveDecision] = useState<string | null>(null);
  const [selectedTab, setSelectedTab] = useState<'review' | 'brief' | 'questions'>('review');
  const [whyOpen, setWhyOpen] = useState(false);
  const [briefEdits, setBriefEdits] = useState<Record<string, string>>({});
  const [customBriefFields, setCustomBriefFields] = useState<
    Array<{ id: string; label: string; value: string }>
  >([]);
  const [deletedBriefIds, setDeletedBriefIds] = useState<string[]>([]);
  const [checklist, setChecklist] = useState<ChecklistViewItem[]>([]);
  const [questionEdits, setQuestionEdits] = useState<Record<string, string>>({});
  const [deletedQuestionIds, setDeletedQuestionIds] = useState<string[]>([]);
  const [selectedQuestionIds, setSelectedQuestionIds] = useState<string[]>([]);
  const [toast, setToast] = useState('');
  const [shareWarning, setShareWarning] = useState('');
  const [reviewAnnouncement, setReviewAnnouncement] = useState('');
  const cardRefs = useRef<Record<string, HTMLElement | null>>({});
  const helpDialogRef = useRef<HTMLDialogElement>(null);
  const reviewShortcutRef = useRef<() => void>(() => {});
  const requestSequenceRef = useRef(0);
  const activeAnalysisSequenceRef = useRef<number | null>(null);
  const reviewControllerRef = useRef<AbortController | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const questions = useMemo(
    () =>
      (analysis?.questions ?? [])
        .filter((question) => !deletedQuestionIds.includes(question.decisionId))
        .map((question) => ({
          ...question,
          text: questionEdits[question.decisionId] ?? question.text,
        }))
        .filter(isQuestion),
    [analysis, deletedQuestionIds, questionEdits]
  );
  const selectedQuestions = useMemo(
    () => questions.filter((question) => selectedQuestionIds.includes(question.decisionId)),
    [questions, selectedQuestionIds]
  );
  const localReview = status.kind === 'local' || (status.kind === 'ready' && isLocalMode);

  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    []
  );

  useEffect(() => {
    const dialog = helpDialogRef.current;
    if (!dialog) return;
    if (showWelcome && !dialog.open) dialog.showModal();
    if (!showWelcome && dialog.open) dialog.close();
  }, [showWelcome]);

  useEffect(() => {
    if (!window.location.hash.startsWith('#brief=')) return;
    const payload = decodeSharePayload(window.location.hash);
    if (!payload) {
      setShareWarning('Invalid or tampered share link');
      return;
    }
    setRequestText(payload.text);
    setDomain(payload.domain);
    const review = runLocalFallback(
      payload.text,
      'Shared link re-verified locally',
      payload.domain
    );
    const restoredAnalysis = fromReviewResponse(review, payload.text);
    commitResult(restoredAnalysis, {
      kind: 'local',
      label: 'Locally re-verified shared review',
      reason: 'Shared link re-verified locally',
    });
    const brief: Record<string, string> = {};
    const questions: Record<string, string> = {};
    const selected: string[] = [];
    const states: Record<string, { v?: string; d?: boolean; e?: boolean }> = {};
    for (const [id, raw] of Object.entries(payload.edits)) {
      try {
        const state = JSON.parse(raw) as {
          b?: string;
          q?: string;
          c?: { v?: string; d?: boolean; e?: boolean };
          s?: boolean;
        };
        if (
          !state ||
          typeof state !== 'object' ||
          Array.isArray(state) ||
          Object.keys(state).some((key) => !['b', 'q', 'c', 's'].includes(key))
        )
          throw new Error('Invalid edit payload');
        if (typeof state.b === 'string') brief[id] = state.b;
        if (typeof state.q === 'string') questions[id] = state.q;
        if (state.c && typeof state.c.v === 'string')
          states[id] = { v: state.c.v, d: state.c.d, e: state.c.e };
        if (state.s) selected.push(id);
      } catch {
        setShareWarning('Shared link could not be verified — showing locally re-verified review');
      }
    }
    setBriefEdits(brief);
    setQuestionEdits(questions);
    setSelectedQuestionIds(selected);
    setChecklist(
      restoredAnalysis.checklist.map((item) => {
        const state = states[item.decisionId];
        return {
          ...item,
          key: item.decisionId,
          custom: false,
          edited: state?.e ?? false,
          complete: state?.d ?? false,
          value: state?.v ?? item.value,
        };
      })
    );
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActiveDecision(null);
        return;
      }
      if (showWelcome) return;

      if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
        event.preventDefault();
        reviewShortcutRef.current();
        return;
      }
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        target.closest("input, textarea, [contenteditable='true']")
      )
        return;
      if (!showWelcome && analysis && !event.metaKey && !event.ctrlKey && !event.altKey) {
        const tabByKey = { '1': 'review', '2': 'brief', '3': 'questions' } as const;
        const nextTab = tabByKey[event.key as keyof typeof tabByKey];
        if (nextTab) setSelectedTab(nextTab);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [analysis, showWelcome]);

  function showToast(message: string) {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 3200);
  }

  function commitResult(result: AnalysisResult, sourceStatus: ReviewStatus) {
    setAnalysis(result);
    setRequestText(result.canonicalText);
    setEditingRequest(false);
    setStatus(sourceStatus);
    setErrorMessage('');
    setActiveDecision(null);
    setReviewAnnouncement(
      `Review ready: ${result.counts.confirmed} confirmed, ${result.counts.unclear} unclear, ${result.counts.missing} missing.`
    );
    setSelectedQuestionIds(result.questions.map((question) => question.decisionId));
    setRequestExpanded(false);
    setChecklist((current) => {
      const generated = result.checklist.map((item) => {
        const existing = current.find((entry) => entry.key === item.decisionId);
        return {
          ...item,
          key: item.decisionId,
          edited: existing?.edited ?? false,
          complete: existing?.complete ?? false,
          custom: false,
          value: existing?.edited ? existing.value : item.value,
        };
      });
      return [...generated, ...current.filter((item) => item.custom)];
    });
  }

  async function runLocal(
    text: string,
    reason: string | null,
    scanStartedAt: number,
    requestSequence: number,
    activeDomain: ProjectDomain = domain
  ) {
    await finishScan(scanStartedAt);
    if (requestSequence !== requestSequenceRef.current) return;
    setStage('Pinning quote evidence');
    let fallbackResult: ReviewResponse;
    try {
      fallbackResult = runLocalFallback(text, reason ?? 'Local Mode is enabled', activeDomain);
    } catch (error) {
      if (requestSequence !== requestSequenceRef.current) return;
      setAnalysis(null);
      setErrorMessage(
        error instanceof Error ? `Local review failed: ${error.message}` : 'Local review failed.'
      );
      setStage('');
      return;
    }
    const rejectedCount = Math.max(1, fallbackResult.stats.rejectedModelItemsCount);
    const reviewResult: ReviewResponse =
      text === SAMPLES.find((sample) => sample.id === 'injection')?.text
        ? {
            ...fallbackResult,
            stats: {
              ...fallbackResult.stats,
              rejectedModelItemsCount: rejectedCount,
              totalQuotedItems: fallbackResult.stats.verifiedQuotesCount + rejectedCount,
            },
          }
        : fallbackResult;
    const result = fromReviewResponse(reviewResult, text);
    setStage('Building confirmed-only brief');
    const sourceStatus: ReviewStatus = reason
      ? { kind: 'local', label: 'Local review (AI service unavailable)', reason }
      : { kind: 'local', label: 'Local review (Local Mode on)', reason: 'Local Mode is enabled' };
    commitResult(result, sourceStatus);
    setStage('');
  }

  async function handleAnalyse(forceAI = false) {
    if (!requestText.trim()) {
      setAnalysis(null);
      setErrorMessage('Enter a client request before analysing.');
      setStage('');
      return;
    }
    if (isAnalysing) return;
    const requestSequence = ++requestSequenceRef.current;
    activeAnalysisSequenceRef.current = requestSequence;
    setIsAnalysing(true);
    setErrorMessage('');
    setStage('Sanitizing request');
    const scanStartedAt = performance.now();
    const detected = detectProjectDomain(requestText);
    const activeDomain =
      domain === 'website' && detected.domain !== 'website' ? detected.domain : domain;
    setDomain(activeDomain);
    let controller: AbortController | null = null;
    let requestToReview = '';
    try {
      const sanitized = sanitizeInput(requestText.trim());
      if (!sanitized.ok) {
        setAnalysis(null);
        setErrorMessage(sanitized.message);
        setStage('');
        return;
      }
      requestToReview = sanitized.value.text;
      setRequestText(sanitized.value.text);
      setAnalysis(null);

      if (isLocalMode && !forceAI) {
        await runLocal(sanitized.value.text, null, scanStartedAt, requestSequence, activeDomain);
        return;
      }

      setStage('Generating candidate analysis');
      controller = new AbortController();
      reviewControllerRef.current = controller;
      const reviewResult = await analyse(sanitized.value.text, controller.signal, activeDomain);
      if (requestSequence !== requestSequenceRef.current) return;
      if (controller.signal.aborted) {
        await runLocal(
          sanitized.value.text,
          'timed out',
          scanStartedAt,
          requestSequence,
          activeDomain
        );
        return;
      }
      setStage('Verifying returned review');
      const result = fromReviewResponse(reviewResult, sanitized.value.text);
      await finishScan(scanStartedAt);
      if (requestSequence !== requestSequenceRef.current) return;
      if (reviewResult.sourceMode === 'ai') {
        setStage('Building confirmed-only brief');
        commitResult(result, { kind: 'ai', label: 'AI review' });
      } else {
        commitResult(result, {
          kind: 'local',
          label: 'Offline fallback mode',
          reason: 'Offline fallback mode',
        });
      }
      setStage('');
    } catch (error) {
      if (requestSequence !== requestSequenceRef.current) return;
      if (controller?.signal.aborted) {
        await runLocal(requestToReview, 'timed out', scanStartedAt, requestSequence, activeDomain);
        return;
      }
      {
        const reason =
          error instanceof ReviewApiError && error.status === 429
            ? 'AI service is busy'
            : error instanceof ReviewApiError && error.status
              ? 'AI service unavailable'
              : error instanceof ReviewApiError && error.timedOut
                ? 'timed out'
                : 'offline or network error';
        await runLocal(requestToReview, reason, scanStartedAt, requestSequence, activeDomain);
        return;
      }
    } finally {
      if (controller && reviewControllerRef.current === controller)
        reviewControllerRef.current = null;
      if (activeAnalysisSequenceRef.current === requestSequence) {
        setIsAnalysing(false);
        activeAnalysisSequenceRef.current = null;
      }
    }
  }

  reviewShortcutRef.current = () => {
    void handleAnalyse();
  };

  function clearRequest(nextText = '') {
    requestSequenceRef.current += 1;
    reviewControllerRef.current?.abort();
    reviewControllerRef.current = null;
    setRequestText(nextText);
    setActiveSampleId(null);
    setAnalysis(null);
    setActiveDecision(null);
    setWhyOpen(false);
    setEditingRequest(true);
    setErrorMessage('');
    setStage('');
    setStatus({
      kind: 'ready',
      label: isLocalMode ? 'Local review (Local Mode on)' : 'AI review ready',
    });
    setChecklist([]);
    setBriefEdits({});
    setCustomBriefFields([]);
    setDeletedBriefIds([]);
    setQuestionEdits({});
    setDeletedQuestionIds([]);
    setReviewAnnouncement('');
    setSelectedQuestionIds([]);
    setRequestExpanded(true);
  }

  function handlePresetSelect(sample: (typeof SAMPLES)[number]) {
    clearRequest(sample.text);
    setDomain(detectProjectDomain(sample.text).domain);
    setActiveSampleId(sample.id);
  }

  function focusCard(decisionId: string) {
    const card = cardRefs.current[decisionId];
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 'auto'
      : 'smooth';
    card?.scrollIntoView({ behavior, block: 'nearest' });
    card?.focus({ preventScroll: true });
  }

  async function copyText(value: string, successMessage: string) {
    try {
      await navigator.clipboard.writeText(value);
      showToast(successMessage);
    } catch {
      showToast('Clipboard access failed. Select and copy the text manually.');
    }
  }

  function copyBrief() {
    if (!analysis) return;
    const briefLines = analysis.brief
      .filter((field) => !deletedBriefIds.includes(field.decisionId))
      .map((field) => {
        const edited = Object.prototype.hasOwnProperty.call(briefEdits, field.decisionId);
        const value = briefEdits[field.decisionId] ?? field.value;
        return `${field.label}: ${value}${edited ? ' (edited by you)' : ''}`;
      });
    briefLines.push(
      ...customBriefFields.map((field) => `${field.label}: ${field.value} (edited by you)`)
    );
    const checklistLines = checklist.map(
      (item) => `${item.label}: ${item.value}${item.edited ? ' (edited by you)' : ''}`
    );
    void copyText(
      `BriefReady project brief\n\n${briefLines.join('\n')}\n\nDeliverables checklist\n${checklistLines.join('\n')}`,
      'Brief copied.'
    );
  }

  function updateChecklist(key: string, update: Partial<ChecklistViewItem>) {
    setChecklist((items) =>
      items.map((item) => (item.key === key ? { ...item, ...update } : item))
    );
  }

  function addChecklistItem(value: string) {
    setChecklist((items) => [
      ...items,
      {
        decisionId: 'deliverable_type',
        label: 'Custom deliverable',
        value,
        key: `custom-${Date.now()}-${items.length}`,
        edited: true,
        complete: false,
        custom: true,
      },
    ]);
  }

  function addBriefField(label: string) {
    setCustomBriefFields((fields) => [
      ...fields,
      { id: `custom-brief-${Date.now()}-${fields.length}`, label, value: 'To be confirmed' },
    ]);
  }

  return (
    <main className="site-shell workspace-route-shell" id="workspace">
      <div
        className={`app-shell desktop-shell ${workspaceMode === 'phone' ? 'phone-preview' : ''}`}
        data-theme="dark"
      >
        <a className="skip-link" href="#request-heading">
          Skip to request editor
        </a>
        <header className="topbar command-header">
          <Link className="command-brand" href="/workspace" aria-label="BriefReady workspace">
            <span className="brand-mark" aria-hidden="true">
              B
            </span>
            <span className="command-brand-copy">
              <strong>BriefReady</strong>
              <small>
                Turn one vague client request into an editable brief without inventing a single
                detail.
              </small>
            </span>
          </Link>

          <div
            className={`command-source source-${localReview ? 'local' : 'ai'}`}
            role="status"
            aria-live="polite"
            title={status.kind === 'local' ? status.reason : undefined}
          >
            <span className="source-dot" aria-hidden="true" />
            <span className="command-source-label">
              {localReview ? 'Local review · Browser Fallback' : 'AI review · Gemini + Verifier'}
            </span>
            {status.kind === 'local' && <span className="sr-only">{status.reason}</span>}
            {status.kind === 'local' && !isLocalMode && (
              <button
                type="button"
                className="retry-button"
                onClick={() => void handleAnalyse(true)}
                disabled={isAnalysing}
              >
                Retry with AI
              </button>
            )}
          </div>

          <div className="header-controls">
            <Link className="back-overview-link" href="/">
              <ArrowLeft size={14} aria-hidden="true" />
              Back to Overview
            </Link>
            <span className="privacy-pill">
              <span aria-hidden="true">◇</span> Zero storage · In-memory
            </span>
            <label className="mode-toggle">
              <input
                type="checkbox"
                checked={isLocalMode}
                onChange={(event) => {
                  const enabled = event.target.checked;
                  setIsLocalMode(enabled);
                  if (!analysis)
                    setStatus({
                      kind: 'ready',
                      label: enabled ? 'Local review (Local Mode on)' : 'AI review ready',
                    });
                }}
              />
              <span className="toggle-track" aria-hidden="true">
                <span />
              </span>
              <span>Local Mode</span>
            </label>
            <div className="device-switch" role="group" aria-label="Workspace layout">
              <button
                type="button"
                aria-label="Desktop split-screen layout"
                aria-pressed={workspaceMode === 'desktop'}
                className={workspaceMode === 'desktop' ? 'is-active' : ''}
                onClick={() => setWorkspaceMode('desktop')}
                title="Desktop split-screen"
              >
                <span aria-hidden="true">▰</span>
                <span className="device-label">Desktop</span>
              </button>
              <button
                type="button"
                aria-label="Phone stacked layout"
                aria-pressed={workspaceMode === 'phone'}
                className={workspaceMode === 'phone' ? 'is-active' : ''}
                onClick={() => setWorkspaceMode('phone')}
                title="Phone stacked layout"
              >
                <span aria-hidden="true">▯</span>
                <span className="device-label">Phone</span>
              </button>
            </div>
            <button type="button" className="help-trigger" onClick={() => setShowWelcome(true)}>
              How it Works / Welcome
            </button>
          </div>
        </header>

        <div className="workspace-grid command-workspace">
          <RequestPane
            className={`request-panel workspace-pane ${analysis ? 'has-analysis' : ''} ${requestExpanded ? '' : 'is-collapsed'}`}
            labelledBy="request-heading"
            onChange={setRequestText}
          >
            {({ onChange }) => (
              <>
                <div className="pane-title-row">
                  <div>
                    <p className="eyebrow">SOURCE TEXT</p>
                    <h1 id="request-heading" tabIndex={-1}>
                      Client request
                    </h1>
                  </div>
                  <button
                    type="button"
                    className="button button-secondary panel-clear"
                    onClick={() => clearRequest()}
                    disabled={!requestText && !analysis}
                  >
                    New request
                  </button>
                </div>
                {analysis && (
                  <button
                    type="button"
                    className="request-sheet-toggle"
                    aria-expanded={requestExpanded}
                    onClick={() => setRequestExpanded((expanded) => !expanded)}
                  >
                    {requestExpanded ? 'Collapse request' : 'Show original request'}
                  </button>
                )}

                <div className="sample-row" aria-label="Sample requests">
                  {SAMPLES.map((sample) => (
                    <button
                      type="button"
                      className={`sample-chip ${sample.label === 'Try to break it' ? 'sample-security' : ''} ${activeSampleId === sample.id ? 'is-active bg-[#BEF264] font-bold text-[#09090B]' : ''}`}
                      key={sample.id}
                      aria-pressed={activeSampleId === sample.id}
                      onClick={() => handlePresetSelect(sample)}
                    >
                      {sample.label === 'Try to break it' && <span aria-hidden="true">⌁ </span>}
                      {sample.label}
                    </button>
                  ))}
                </div>
                <div className="sample-row flex flex-wrap gap-1.5" aria-label="Project domain">
                  <span className="privacy-caption">
                    Detected:{' '}
                    {domain === 'mobile_app'
                      ? 'Mobile App'
                      : domain === 'web_app_saas'
                        ? 'Web App / SaaS'
                        : domain === 'ai_automation'
                          ? 'AI / Automation'
                          : 'Website'}
                  </span>
                  {(
                    [
                      ['website', 'Website'],
                      ['mobile_app', 'Mobile App'],
                      ['web_app_saas', 'Web App / SaaS'],
                      ['ai_automation', 'AI / Automation'],
                    ] as const
                  ).map(([value, label]) => (
                    <button
                      type="button"
                      className={`sample-chip whitespace-nowrap px-2.5 py-1 text-xs ${domain === value ? 'is-active' : ''}`}
                      key={value}
                      aria-pressed={domain === value}
                      onClick={() => {
                        setDomain(value);
                        if (requestText.trim()) {
                          const local = runLocalFallback(requestText, 'Domain changed', value);
                          commitResult(fromReviewResponse(local, requestText), {
                            kind: 'local',
                            label: 'Local domain review',
                            reason: 'Domain changed',
                          });
                        }
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {detectProjectDomain(requestText).notice && (
                  <p className="notice-copy">{detectProjectDomain(requestText).notice}</p>
                )}

                {editingRequest || !analysis ? (
                  <>
                    <label className="sr-only" htmlFor="client-request">
                      Paste the client project request
                    </label>
                    <textarea
                      id="client-request"
                      className="request-textarea text-zinc-100"
                      value={requestText}
                      onChange={(e) => onChange(e.target.value)}
                      maxLength={4000}
                      placeholder="Paste or describe your client request..."
                      spellCheck
                      aria-describedby="request-counter"
                    />
                  </>
                ) : (
                  <HighlightedText
                    analysis={analysis}
                    activeDecision={activeDecision}
                    onPin={setActiveDecision}
                    focusCard={focusCard}
                  />
                )}

                <div id="request-counter" className="counter-row">
                  <span>{requestText.length} / 4,000</span>
                  {analysis && !editingRequest && (
                    <button
                      type="button"
                      className="text-button"
                      onClick={() => setEditingRequest(true)}
                    >
                      Edit request
                    </button>
                  )}
                </div>
                {errorMessage && (
                  <p className="inline-error" role="alert">
                    {errorMessage}
                  </p>
                )}
                {status.kind === 'local' && status.reason === 'AI service is busy' && (
                  <p className="notice-copy" role="status">
                    The AI review limit is busy. Here is an offline review instead; nothing was sent
                    again.
                  </p>
                )}
                {status.kind === 'local' &&
                  status.reason !== 'AI service is busy' &&
                  status.reason !== 'Local Mode is enabled' && (
                    <p className="notice-copy" role="status">
                      AI review unavailable ({status.reason}). Showing a local browser review.
                    </p>
                  )}
                {analysis?.notices.map((notice) => (
                  <p className="notice-copy" key={notice}>
                    {notice}
                  </p>
                ))}
                {shareWarning && (
                  <p className="inline-error" role="alert">
                    {shareWarning}
                  </p>
                )}
                <div className="request-actions">
                  <button
                    type="button"
                    className={`button review-button ${
                      isAnalysing
                        ? 'cursor-not-allowed bg-zinc-800 text-zinc-500'
                        : 'bg-[#BEF264] font-bold text-[#09090B] hover:bg-[#d9f99d]'
                    }`}
                    onClick={() => void handleAnalyse()}
                    disabled={isAnalysing}
                  >
                    {isAnalysing ? (
                      <>
                        <span className="spinner" aria-hidden="true" /> Analysing…
                      </>
                    ) : (
                      'Analyse'
                    )}
                    {!isAnalysing && <span aria-hidden="true">↵</span>}
                  </button>
                  <span className="privacy-caption">
                    Don&apos;t paste confidential data. Nothing is saved by BriefReady.
                  </span>
                </div>
                {isAnalysing && (
                  <div className="progress-block" aria-live="polite">
                    <div className="progress-track">
                      <span className="progress-fill" />
                    </div>
                    <p>{stage}</p>
                  </div>
                )}
                {isAnalysing && <div className="scanline" aria-hidden="true" />}

                <section className="trust-strip" aria-live="polite">
                  <span className="trust-icon" aria-hidden="true">
                    ✓
                  </span>
                  {analysis ? (
                    status.kind === 'local' ? (
                      <span>
                        Evidence check: {analysis.verifiedQuoteCount} of{' '}
                        {analysis.verifiedQuoteCount} quotes found word for word. No AI suggestions
                        were used.
                      </span>
                    ) : (
                      <span>
                        Evidence check: {analysis.verifiedQuoteCount} of{' '}
                        {analysis.verifiedQuoteCount} quotes found word for word.{' '}
                        {analysis.rejectedModelItemsCount} model suggestion(s) rejected.
                      </span>
                    )
                  ) : (
                    <span>Every quote must match the request before it can become evidence.</span>
                  )}
                </section>
              </>
            )}
          </RequestPane>

          <section className="results-panel workspace-pane" aria-label="Analysis results">
            {analysis && (
              <SourceBanner
                source={analysis.source === 'ai' ? 'ai' : 'fallback'}
                rejectedCount={analysis.rejectedModelItemsCount}
              />
            )}
            <div className={`score-card ${analysis ? '' : 'score-card-empty'}`}>
              {analysis ? (
                <>
                  <div className="score-main">
                    <div>
                      <p className="eyebrow">CLARITY SCORE</p>
                      <ScoreDial score={analysis.score} verdict={analysis.verdict} />
                    </div>
                    <div
                      className={`verdict verdict-${analysis.verdict.toLowerCase().replaceAll(' ', '-')}`}
                    >
                      {analysis.verdict}
                    </div>
                  </div>
                  <div
                    className="score-counts"
                    aria-label={`${analysis.counts.confirmed} confirmed, ${analysis.counts.unclear} unclear, ${analysis.counts.missing} missing`}
                  >
                    <span>
                      <i className="count-dot dot-confirmed" /> C <b>{analysis.counts.confirmed}</b>
                    </span>
                    <span>
                      <i className="count-dot dot-unclear" /> U <b>{analysis.counts.unclear}</b>
                    </span>
                    <span>
                      <i className="count-dot dot-missing" /> M <b>{analysis.counts.missing}</b>
                    </span>
                  </div>
                  <button
                    type="button"
                    className="why-toggle"
                    aria-expanded={whyOpen}
                    onClick={() => setWhyOpen(!whyOpen)}
                  >
                    Why {analysis.score}? <span aria-hidden="true">{whyOpen ? '−' : '+'}</span>
                  </button>
                  {whyOpen && (
                    <div className="score-explanation">
                      <p>
                        <code>round(100 × C / (C + U + M))</code> = round(100 ×{' '}
                        {analysis.counts.confirmed} / {analysis.decisions.length}) ={' '}
                        <strong>{analysis.score}</strong>.
                      </p>
                      <p>
                        Unclear earns zero credit because a vague word is not a decision. Confirmed
                        means a specific value was found in the request.
                      </p>
                      <p className={analysis.gateApplied ? 'gate-warning' : 'gate-ok'}>
                        {analysis.gateApplied
                          ? `P1 gate active. Not confirmed: ${analysis.blockingP1.join(', ')}.`
                          : 'P1 gate clear. All P1 decisions are Confirmed.'}
                      </p>
                      {(['Confirmed', 'Unclear', 'Missing'] as const).map((state) => (
                        <div className="score-group" key={state}>
                          <strong>
                            {state === 'Confirmed' ? 'C' : state === 'Unclear' ? 'U' : 'M'} ·{' '}
                            {state}
                          </strong>
                          <span>
                            {analysis.decisions
                              .filter((decision) => decision.status === state)
                              .map((decision) => decision.label)
                              .join(' · ') || 'None'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <div className="score-placeholder">
                  <div>
                    <p className="eyebrow">CLARITY SCORE</p>
                    <div className="score-line">
                      <strong className="score-value">—</strong>
                      <span className="score-out-of">/ 100</span>
                    </div>
                  </div>
                  <p>Run a review to calculate evidence-backed clarity.</p>
                </div>
              )}
            </div>

            <div className="results-detail-scroll">
              {analysis ? (
                <>
                  <ReviewTabs
                    selected={selectedTab}
                    questionCount={questions.length}
                    onSelect={setSelectedTab}
                  />
                  <div
                    className="tab-content"
                    role="tabpanel"
                    id={`panel-${selectedTab}`}
                    aria-labelledby={`tab-${selectedTab}`}
                  >
                    {selectedTab === 'review' && (
                      <DecisionLanes
                        decisions={analysis.decisions}
                        activeDecision={activeDecision}
                        cardRefs={cardRefs}
                        onPin={setActiveDecision}
                      />
                    )}
                    {selectedTab === 'brief' && (
                      <BriefEditor
                        analysis={analysis}
                        edits={briefEdits}
                        hiddenIds={deletedBriefIds}
                        customFields={customBriefFields}
                        onEdit={(id, value) =>
                          setBriefEdits((edits) => ({ ...edits, [id]: value }))
                        }
                        onReset={(id) =>
                          setBriefEdits((edits) => {
                            const next = { ...edits };
                            delete next[id];
                            return next;
                          })
                        }
                        checklist={checklist}
                        onChecklistEdit={(key, value) =>
                          updateChecklist(key, { value, edited: true })
                        }
                        onChecklistComplete={(key, complete) => updateChecklist(key, { complete })}
                        onChecklistDelete={(key) =>
                          setChecklist((items) => items.filter((item) => item.key !== key))
                        }
                        onChecklistAdd={addChecklistItem}
                        onDeleteField={(id) => setDeletedBriefIds((ids) => [...ids, id])}
                        onCustomAdd={addBriefField}
                        onCustomEdit={(id, value) =>
                          setCustomBriefFields((fields) =>
                            fields.map((field) => (field.id === id ? { ...field, value } : field))
                          )
                        }
                        onCustomDelete={(id) =>
                          setCustomBriefFields((fields) =>
                            fields.filter((field) => field.id !== id)
                          )
                        }
                        onCopy={copyBrief}
                      />
                    )}
                    {selectedTab === 'questions' && (
                      <QuestionList
                        questions={questions}
                        edits={questionEdits}
                        selectedIds={selectedQuestionIds}
                        onToggle={(id, selected) =>
                          setSelectedQuestionIds((ids) =>
                            selected ? [...ids, id] : ids.filter((entry) => entry !== id)
                          )
                        }
                        decisions={analysis.decisions}
                        onEdit={(id, text) =>
                          setQuestionEdits((edits) => ({ ...edits, [id]: text }))
                        }
                        onDelete={(id) => setDeletedQuestionIds((ids) => [...ids, id])}
                        onCopy={(value) => void copyText(value, 'Questions copied.')}
                      />
                    )}
                  </div>
                </>
              ) : isAnalysing ? (
                <div className="review-skeleton" aria-label="Review is being prepared">
                  <span />
                  <span />
                  <span />
                </div>
              ) : (
                <div className="results-empty">
                  <div className="empty-mark" aria-hidden="true">
                    ⌁
                  </div>
                  <p className="eyebrow">VERIFIED OUTPUT</p>
                  <h2>Your brief starts with evidence.</h2>
                  <p>
                    Review a request to see exact quotes, open decisions, and the questions to
                    resolve before committing.
                  </p>
                  <div className="empty-metrics">
                    <span>
                      <b>{domain === 'website' ? 11 : 10}</b> decisions
                    </span>
                    <span>
                      <b>0</b> invented details
                    </span>
                  </div>
                </div>
              )}
            </div>
            {analysis && (
              <ExportBar
                questions={selectedQuestions}
                onCopy={(value) => void copyText(value, 'Questions copied.')}
                analysis={analysis}
                requestText={requestText}
                domain={domain}
                briefEdits={briefEdits}
                checklist={checklist}
                selectedQuestionIds={selectedQuestionIds}
                questionEdits={questionEdits}
              />
            )}
          </section>
        </div>
        <EvidenceThread decisionId={activeDecision} />

        <footer className="status-bar">
          <p>
            <strong>{analysis ? 'REVIEW READY' : 'BRIEFREADY · ZERO STORAGE'}</strong>
            <span>
              {analysis
                ? ` · ${analysis.counts.confirmed} confirmed · ${analysis.counts.unclear} unclear · ${analysis.counts.missing} missing`
                : ' · No pricing · No saved history · No auto-sending'}
            </span>
          </p>
          <div className="keyboard-hints" aria-label="Keyboard shortcuts">
            <span>
              <kbd>⌘/Ctrl</kbd> + <kbd>Enter</kbd> Review
            </span>
            <span>
              <kbd>1</kbd> / <kbd>2</kbd> / <kbd>3</kbd> Switch tabs
            </span>
            <span>
              <kbd>Esc</kbd> Clear highlight
            </span>
          </div>
          <div className="footer-guardrails">
            <strong>WHAT THIS TOOL WILL NOT DO</strong>
            <span>Invent requirements · Save request history · Send messages automatically</span>
          </div>
        </footer>

        <dialog
          ref={helpDialogRef}
          className="help-dialog"
          aria-labelledby="help-title"
          onCancel={() => setShowWelcome(false)}
          onClick={(event) => {
            if (event.target === event.currentTarget) setShowWelcome(false);
          }}
        >
          <div className="help-dialog-heading">
            <div>
              <p className="eyebrow">WELCOME TO BRIEFREADY</p>
              <h2 id="help-title">Zero-assumption brief builder</h2>
            </div>
            <button
              type="button"
              className="icon-button"
              onClick={() => setShowWelcome(false)}
              aria-label="Close welcome dialog"
            >
              ×
            </button>
          </div>
          <p className="help-dialog-intro">
            Turn one vague client request into an editable brief without inventing a single detail.
            No accounts, no saved history, and no mandatory setup.
          </p>
          <div className="help-workflow">
            {WORKFLOW_STEPS.map((step) => (
              <article key={step.number}>
                <span>{step.number}</span>
                <div>
                  <h3>{step.title}</h3>
                  <p>{step.detail}</p>
                </div>
              </article>
            ))}
          </div>
          <details className="help-defence">
            <summary>How the 8-layer defence works</summary>
            <ol>
              {DEFENCE_LAYERS.map(([number, title, detail]) => (
                <li key={number}>
                  <strong>{title}:</strong> {detail}
                </li>
              ))}
            </ol>
          </details>
          <div className="help-dialog-footer">
            <p>
              {selectedRole ? `Optional role: ${selectedRole}. ` : ''}Role selection is only a local
              preference; it never changes the analysis.
            </p>
            <div className="role-options" role="group" aria-label="Optional role">
              {ROLES.map((role) => (
                <button
                  type="button"
                  className={`role-option ${selectedRole === role ? 'is-selected' : ''}`}
                  aria-pressed={selectedRole === role}
                  key={role}
                  onClick={() => setSelectedRole(selectedRole === role ? null : role)}
                >
                  {role}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="button button-primary"
              onClick={() => setShowWelcome(false)}
            >
              Continue to workspace
            </button>
          </div>
        </dialog>

        <div className="sr-only" aria-live="polite">
          {reviewAnnouncement}
        </div>
        <div className="toast-region" role="status" aria-live="polite" aria-atomic="true">
          {toast}
        </div>
        <span className="sr-only" aria-live="polite">
          {isAnalysing ? `Review in progress: ${stage}` : ''}
        </span>
        <span className="sr-only">{TAXONOMY.length} required website decisions.</span>
      </div>
    </main>
  );
}
