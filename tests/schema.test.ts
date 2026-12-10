import { describe, expect, it } from 'vitest';
import { parseModelJson } from '../src/lib/schema';

describe('Gemini response schema', () => {
  it('parses fenced JSON and validates the fixed decision IDs', () => {
    expect(
      parseModelJson(
        '```json\n{"items":[{"decisionId":"timeline","label":"Unclear","quote":"quickly"}]}\n```'
      )
    ).toEqual({
      items: [{ decisionId: 'timeline', label: 'Unclear', quote: 'quickly' }],
    });
    expect(() =>
      parseModelJson('{"items":[{"decisionId":"unknown","label":"Confirmed","quote":"website"}]}')
    ).toThrow();
    expect(() => parseModelJson('{"items":[],"extra":true}')).toThrow();
  });
});
