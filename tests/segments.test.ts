import { describe, expect, it } from 'vitest';
import { buildSegments } from '../src/lib/segments';
import type { DecisionResult } from '../src/lib/types';

describe('annotated evidence segments', () => {
  it('splits overlaps into non-overlapping segments and lists all evidence owners', () => {
    const decisions = [
      {
        id: 'work_type',
        status: 'Confirmed',
        evidence: [{ quote: 'Build a', startOffset: 0, endOffset: 7, source: 'local' }],
      },
      {
        id: 'deliverable_type',
        status: 'Confirmed',
        evidence: [{ quote: 'a website', startOffset: 6, endOffset: 15, source: 'local' }],
      },
    ] as DecisionResult[];
    expect(buildSegments('Build a website', decisions)).toEqual([
      { text: 'Build ', startOffset: 0, endOffset: 6, decisionIds: ['work_type'] },
      { text: 'a', startOffset: 6, endOffset: 7, decisionIds: ['work_type', 'deliverable_type'] },
      { text: ' website', startOffset: 7, endOffset: 15, decisionIds: ['deliverable_type'] },
    ]);
  });
});
