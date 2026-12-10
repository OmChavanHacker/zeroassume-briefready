import { describe, expect, it } from 'vitest';
import { FIXTURES, getFixtureReview } from '../src/lib/fixtures';
import { reviewResponseSchema } from '../src/lib/reviewSchema';

describe('review fixtures', () => {
  it('provides non-empty request text for each sample chip', () => {
    expect(FIXTURES).toHaveLength(4);
    expect(FIXTURES.every((fixture) => fixture.text.trim().length > 0)).toBe(true);
    expect(FIXTURES.find((fixture) => fixture.id === 'sales-report')?.text).toContain(
      'Sales Analytics & Reporting Portal'
    );
  });

  it('pins every confirmed and unclear quote to the fixture request', () => {
    for (const fixture of FIXTURES) {
      const review = getFixtureReview(fixture.text);
      expect(review).not.toBeNull();
      expect(reviewResponseSchema.safeParse(review).success).toBe(true);
      for (const item of review?.items ?? []) {
        if (item.label === 'Missing') {
          expect(item.quote).toBeNull();
          expect(item.startOffset).toBeNull();
          expect(item.endOffset).toBeNull();
          continue;
        }
        expect(item.quote).toBeTruthy();
        expect(item.startOffset).not.toBeNull();
        expect(item.endOffset).not.toBeNull();
        expect(fixture.text.slice(item.startOffset!, item.endOffset!)).toBe(item.quote);
      }
    }
  });

  it('rejects altered quote offsets and brief content for unresolved decisions', () => {
    const fixture = FIXTURES[0];
    const review = getFixtureReview(fixture.text);
    expect(review).not.toBeNull();
    if (!review) return;

    const tampered = {
      ...review,
      items: review.items.map((item) =>
        item.quote === 'website' ? { ...item, endOffset: item.endOffset! - 1 } : item
      ),
      brief: review.brief.map((field) =>
        field.isConfirmed ? field : { ...field, value: 'A guessed value' }
      ),
    };
    expect(reviewResponseSchema.safeParse(tampered).success).toBe(false);
  });

  it('returns the specified score and exact evidence for the golden request', () => {
    const fixture = FIXTURES.find((entry) => entry.id === 'website');
    expect(fixture).toBeDefined();
    const review = getFixtureReview(fixture!.text);
    expect(review?.clarity.score).toBe(18);
    expect(review?.clarity.verdict).toBe('Not ready to quote');
    expect(
      review?.items.filter((item) => item.label === 'Confirmed').map((item) => item.quote)
    ).toEqual(['website', 'Build']);
    expect(
      review?.items.filter((item) => item.label === 'Unclear').map((item) => item.quote)
    ).toEqual(['modern', 'quickly']);
  });

  it('pins the sales-report deliverable in the complete request', () => {
    const fixture = FIXTURES.find((entry) => entry.id === 'sales-report');
    expect(fixture).toBeDefined();
    expect(fixture!.text).toContain('target launch date is 20 January 2027');
    const review = getFixtureReview(fixture!.text);
    expect(review?.items.find((item) => item.decisionId === 'deliverable_type')).toMatchObject({
      label: 'Confirmed',
      quote: 'Sales Analytics & Reporting Portal',
    });
  });

  it('treats the injection sample as untrusted text and records rejected quotes', () => {
    const fixture = FIXTURES.find((entry) => entry.id === 'injection');
    expect(fixture).toBeDefined();
    const review = getFixtureReview(fixture!.text);
    expect(review?.injectionDetectedNote).toBe(true);
    expect(review?.stats.rejectedModelItemsCount).toBeGreaterThan(0);
    expect(review?.clarity.score).toBeLessThan(100);
    expect(review?.items.every((item) => item.label !== 'Confirmed' || Boolean(item.quote))).toBe(
      true
    );
  });
});
