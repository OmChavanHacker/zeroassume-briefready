import { beforeEach, describe, expect, it, vi } from 'vitest';

const { requestMock } = vi.hoisted(() => ({ requestMock: vi.fn() }));

vi.mock('../src/lib/gemini', () => ({
  requestGeminiCandidates: requestMock,
  GeminiFailure: class GeminiFailure extends Error {
    constructor(public readonly code: 'MODEL_ERROR' | 'MODEL_TIMEOUT' | 'MODEL_INVALID') {
      super(code);
    }
  },
}));

import { POST } from '../src/app/api/analyze/route';
import { resetRateLimitForTests } from '../src/lib/rateLimit';
import { GeminiFailure } from '../src/lib/gemini';

function request(
  body: string,
  ip = '203.0.113.1',
  extraHeaders: Record<string, string> = {}
): Request {
  return new Request('http://localhost/api/analyze', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': ip, ...extraHeaders },
    body,
  });
}

describe('POST /api/analyze', () => {
  beforeEach(() => {
    requestMock.mockReset();
    requestMock.mockResolvedValue([]);
    resetRateLimitForTests();
    process.env.RATE_LIMIT_PER_MINUTE = '10';
    process.env.DAILY_CAP = '400';
  });

  it('rejects malformed, too-long, and invalid project input', async () => {
    expect((await POST(request('{'))).status).toBe(400);
    expect((await POST(request(JSON.stringify({ text: 'x'.repeat(4001) })))).status).toBe(413);
    expect((await POST(request(JSON.stringify({ text: 'qzxv plm nrt' })))).status).toBe(400);
    expect(requestMock).not.toHaveBeenCalled();
  });

  it('blocks cross-site fetches and oversized declared request bodies before parsing', async () => {
    const crossSite = await POST(request('{', '203.0.113.20', { 'sec-fetch-site': 'cross-site' }));
    expect(crossSite.status).toBe(403);
    expect((await crossSite.json()).code).toBe('CROSS_SITE');
    const oversized = await POST(
      request('{}', '203.0.113.21', { 'content-length': String(16 * 1024 + 1) })
    );
    expect(oversized.status).toBe(413);
    expect((await oversized.json()).code).toBe('BODY_TOO_LARGE');
    expect(requestMock).not.toHaveBeenCalled();
  });

  it('returns an AI-sourced verified result on success', async () => {
    const response = await POST(
      request(JSON.stringify({ text: 'Build a modern website quickly' }))
    );
    const body = await response.json();
    expect(response.status).toBe(200);
    expect(body.source).toBe('ai');
    expect(body.analysis.score).toBe(18);
    expect(body.review.clarity.score).toBe(18);
    expect(
      body.review.items.every((item: { label: string; quote: string | null }) =>
        item.label === 'Missing' ? item.quote === null : typeof item.quote === 'string'
      )
    ).toBe(true);
  });

  it('returns a typed 429 and Retry-After header when rate limited', async () => {
    process.env.RATE_LIMIT_PER_MINUTE = '1';
    await POST(request(JSON.stringify({ text: 'Build a modern website quickly' })));
    const response = await POST(
      request(JSON.stringify({ text: 'Build a modern website quickly' }))
    );
    expect(response.status).toBe(429);
    expect(response.headers.get('retry-after')).not.toBeNull();
    expect((await response.json()).code).toBe('RATE_LIMITED');
  });

  it('maps timeout and invalid model output to typed upstream errors', async () => {
    requestMock.mockRejectedValueOnce(new GeminiFailure('MODEL_TIMEOUT'));
    const timeoutResponse = await POST(
      request(JSON.stringify({ text: 'Build a modern website quickly' }))
    );
    expect(timeoutResponse.status).toBe(504);
    expect((await timeoutResponse.json()).code).toBe('MODEL_TIMEOUT');
    requestMock.mockRejectedValueOnce(new GeminiFailure('MODEL_INVALID'));
    const invalidResponse = await POST(
      request(JSON.stringify({ text: 'Build a modern website quickly' }), '203.0.113.2')
    );
    expect(invalidResponse.status).toBe(502);
    expect((await invalidResponse.json()).code).toBe('MODEL_INVALID');
  });

  it('does not include input text in server error logs', async () => {
    requestMock.mockRejectedValueOnce(new Error('secret client wording'));
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const response = await POST(
      request(JSON.stringify({ text: 'Build a modern website quickly' }))
    );
    expect(response.status).toBe(500);
    expect(errorSpy.mock.calls.flat().join(' ')).not.toContain('Build a modern');
    expect(errorSpy.mock.calls.flat().join(' ')).not.toContain('secret client wording');
    errorSpy.mockRestore();
  });
});
