'use client';

import { useRef } from 'react';
import { buildSegments } from '@/lib/segments';
import type { AnalysisResult } from '@/lib/types';

interface EvidenceTextProps {
  analysis: AnalysisResult;
  activeDecision: string | null;
  onPin: (decisionId: string | null) => void;
  focusCard: (decisionId: string) => void;
}

export function EvidenceText({ analysis, activeDecision, onPin, focusCard }: EvidenceTextProps) {
  const pointerType = useRef<string>('');
  const segments = buildSegments(analysis.canonicalText, analysis.decisions);
  const evidenceAnchors = new Set<string>();
  return (
    <div className="evidence-copy" aria-label="Request with verified evidence highlights">
      {segments.map((segment, index) => {
        if (segment.decisionIds.length === 0)
          return <span key={`${segment.startOffset}-${segment.endOffset}`}>{segment.text}</span>;
        const selected = segment.decisionIds.includes(activeDecision ?? '')
          ? activeDecision
          : (segment.decisionIds[0] ?? null);
        const anchorId =
          selected && !evidenceAnchors.has(selected) ? `evidence-${selected}` : undefined;
        if (selected) evidenceAnchors.add(selected);
        const label = segment.decisionIds
          .map((id) => analysis.decisions.find((decision) => decision.id === id)?.label ?? id)
          .join(', ');
        return (
          <button
            id={anchorId}
            data-evidence-decision={selected ?? undefined}
            type="button"
            className={`evidence-span ${segment.decisionIds
              .map((id) =>
                analysis.decisions.find((decision) => decision.id === id)?.status.toLowerCase()
              )
              .join(' ')} ${segment.decisionIds.includes(activeDecision ?? '') ? 'is-pinned' : ''}`}
            key={`${segment.startOffset}-${segment.endOffset}`}
            style={{ animationDelay: `${Math.min(index * 45, 900)}ms` }}
            aria-label={`Verified evidence for ${label}: ${segment.text}`}
            onPointerDown={(event) => {
              pointerType.current = event.pointerType;
            }}
            onFocus={() => {
              onPin(selected);
              if (selected) window.requestAnimationFrame(() => focusCard(selected));
            }}
            onMouseEnter={() => onPin(selected)}
            onMouseLeave={() => onPin(null)}
            onClick={() => {
              if (!selected) return;
              onPin(
                pointerType.current === 'touch' && selected === activeDecision ? null : selected
              );
              focusCard(selected);
            }}
          >
            {segment.text}
          </button>
        );
      })}
    </div>
  );
}

export const HighlightedText = EvidenceText;
