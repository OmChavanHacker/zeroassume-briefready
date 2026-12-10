import type { DecisionResult, Evidence } from './types';

export interface TextSegment {
  text: string;
  startOffset: number;
  endOffset: number;
  decisionIds: string[];
}

export function buildSegments(text: string, decisions: DecisionResult[]): TextSegment[] {
  const boundaries = new Set<number>([0, text.length]);
  const evidenceSpans: Array<{ evidence: Evidence; decisionId: string }> = [];
  for (const decision of decisions) {
    if (decision.status === 'Missing') continue;
    for (const evidence of decision.evidence) {
      if (
        evidence.startOffset < 0 ||
        evidence.endOffset > text.length ||
        evidence.startOffset >= evidence.endOffset
      )
        continue;
      boundaries.add(evidence.startOffset);
      boundaries.add(evidence.endOffset);
      evidenceSpans.push({ evidence, decisionId: decision.id });
    }
  }
  const sorted = [...boundaries].sort((a, b) => a - b);
  const segments: TextSegment[] = [];
  for (let index = 0; index < sorted.length - 1; index += 1) {
    const startOffset = sorted[index];
    const endOffset = sorted[index + 1];
    if (startOffset === undefined || endOffset === undefined || startOffset === endOffset) continue;
    const decisionIds = evidenceSpans
      .filter(
        ({ evidence }) => evidence.startOffset < endOffset && evidence.endOffset > startOffset
      )
      .map(({ decisionId }) => decisionId);
    segments.push({
      text: text.slice(startOffset, endOffset),
      startOffset,
      endOffset,
      decisionIds,
    });
  }
  return segments;
}
