'use client';

import { buildShareLinks } from '@/lib/links';
import type { AnalysisQuestion } from '@/lib/types';

interface ExportBarProps {
  questions: AnalysisQuestion[];
  onCopy: (text: string) => void;
}

export function ExportBar({ questions, onCopy }: ExportBarProps) {
  const links = buildShareLinks(questions);
  return (
    <nav className="export-bar" aria-label="Export selected questions">
      <button
        type="button"
        className="button button-primary"
        onClick={() => onCopy(links.fullMessage)}
      >
        Copy
      </button>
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
