'use client';

import { buildShareLinks } from '@/lib/links';
import type { AnalysisQuestion } from '@/lib/types';
import type { AnalysisResult, ProjectDomain } from '@/lib/types';
import { encodeSharePayload } from '@/lib/shareLink';
import { buildMarkdownExport } from '@/lib/exportDoc';
import { useState } from 'react';

interface ExportBarProps {
  questions: AnalysisQuestion[];
  onCopy: (text: string) => void;
  analysis?: AnalysisResult;
  requestText?: string;
  domain?: ProjectDomain;
  briefEdits?: Record<string, string>;
  checklist?: unknown[];
  selectedQuestionIds?: string[];
  questionEdits?: Record<string, string>;
}

export function ExportBar({
  questions,
  onCopy,
  analysis,
  requestText = '',
  domain = 'website',
  briefEdits = {},
  checklist = [],
  selectedQuestionIds = [],
  questionEdits = {},
}: ExportBarProps) {
  const [showPrivacy, setShowPrivacy] = useState(false);
  const links = buildShareLinks(questions);
  function downloadMarkdown() {
    if (!analysis) return;
    const blob = new Blob([buildMarkdownExport(analysis, briefEdits)], {
      type: 'text/markdown;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'briefready-brief.md';
    anchor.click();
    URL.revokeObjectURL(url);
  }
  async function shareLink() {
    const fragment = encodeSharePayload({
      requestText,
      domain,
      briefEdits,
      checklist,
      questionEdits,
      selectedQuestionIds,
    });
    const url = `${window.location.origin}${window.location.pathname}${fragment}`;
    setShowPrivacy(true);
    if (url.length > 4000) {
      onCopy(
        `Share link is very long (${url.length} characters). Consider shortening the request before sharing.`
      );
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      onCopy('Verified share link copied.');
    } catch {
      onCopy(url);
    }
  }
  return (
    <nav className="export-bar" aria-label="Export selected questions">
      <button
        type="button"
        className="button button-primary"
        onClick={() => onCopy(links.fullMessage)}
      >
        Copy
      </button>
      <button type="button" className="button button-secondary" onClick={() => void shareLink()}>
        Share Link
      </button>
      <button type="button" className="button button-secondary" onClick={downloadMarkdown}>
        Export Markdown
      </button>
      <button type="button" className="button button-secondary" onClick={() => window.print()}>
        Export PDF
      </button>
      {showPrivacy && (
        <span className="export-note">
          This link contains your request text in the URL fragment. Anyone with the link can read
          it. Nothing is stored on our servers.
        </span>
      )}
      <a
        className="button button-primary"
        href={links.whatsapp}
        target="_blank"
        rel="noopener noreferrer"
      >
        WhatsApp
      </a>
      <a className="button button-secondary" href={links.email}>
        Email
      </a>
      <span className="export-note">Nothing is sent automatically.</span>
    </nav>
  );
}
