import { afterEach, describe, expect, it, vi } from 'vitest';
import { analyse } from '../src/lib/api';
import { FIXTURES, getFixtureReview } from '../src/lib/fixtures';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('browser review API', () => {
  it('awaits the POST response instead of short-circuiting to a fixture', async () => {
    const fixture = getFixtureReview(FIXTURES[0].text);
    if (!fixture) throw new Error('The website fixture must produce a review');

    let resolveResponse!: (response: Response) => void;
    const fetchMock = vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          resolveResponse = resolve;
        })
    );
    vi.stubGlobal('fetch', fetchMock);
    vi.stubEnv('NEXT_PUBLIC_USE_FIXTURES', 'true');

    let settled = false;
    const pending = analyse(FIXTURES[0].text).then((review) => {
      settled = true;
      return review;
    });

    expect(fetchMock).toHaveBeenCalledOnce();
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/review',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ text: FIXTURES[0].text }),
      })
    );
    await Promise.resolve();
    expect(settled).toBe(false);

    resolveResponse(new Response(JSON.stringify({ review: fixture }), { status: 200 }));
    await expect(pending).resolves.toEqual(fixture);
  });
});
