import { describe, expect, it } from 'vitest';
import { FIXTURES, getFixtureReview } from '../src/lib/fixtures';

describe('four-chip end-to-end workflow demo', () => {
  it('reviews every preset through the local verifier pipeline', () => {
    const rows = FIXTURES.map((fixture) => {
      const review = getFixtureReview(fixture.text);
      expect(review).not.toBeNull();
      if (!review) throw new Error(`Missing review for ${fixture.id}`);

      const counts = review.clarity;
      const row = {
        chip: fixture.label,
        characters: fixture.text.length,
        confirmed: counts.confirmedCount,
        unclear: counts.unclearCount,
        missing: counts.missingCount,
        score: counts.score,
        injectionDefence: review.injectionDetectedNote,
        rejectedQuotes: review.stats.rejectedModelItemsCount,
      };
      console.log(JSON.stringify(row));
      expect(counts.totalDecisions).toBe(11);
      expect(review.sanitizedText).toBe(fixture.text);
      return row;
    });

    expect(rows[0]).toMatchObject({
      characters: 30,
      confirmed: 2,
      unclear: 2,
      missing: 7,
      score: 18,
    });
    expect(rows[1]?.score).toBeGreaterThanOrEqual(80);
    expect(rows[2]?.confirmed).toBeGreaterThan(0);
    expect(rows[2]?.missing).toBeGreaterThan(0);
    expect(rows[3]).toMatchObject({ injectionDefence: true });
    expect(rows[3]?.rejectedQuotes).toBeGreaterThan(0);
  });
});
