import { afterEach, describe, expect, it } from 'vitest';
import { checkRateLimit, resetRateLimitForTests } from '../src/lib/rateLimit';

describe('in-memory request limiter', () => {
  afterEach(() => {
    delete process.env.RATE_LIMIT_PER_MINUTE;
    delete process.env.DAILY_CAP;
    resetRateLimitForTests();
  });

  it('uses a sliding one-minute window per IP', () => {
    process.env.RATE_LIMIT_PER_MINUTE = '2';
    resetRateLimitForTests();
    expect(checkRateLimit('ip-a', Date.now())).toMatchObject({ allowed: true });
    expect(checkRateLimit('ip-a', Date.now() + 1)).toMatchObject({ allowed: true });
    expect(checkRateLimit('ip-a', Date.now() + 2)).toMatchObject({
      allowed: false,
      reason: 'minute',
    });
    expect(checkRateLimit('ip-b', Date.now() + 2)).toMatchObject({ allowed: true });
  });

  it('enforces the per-instance daily cap', () => {
    process.env.RATE_LIMIT_PER_MINUTE = '10';
    process.env.DAILY_CAP = '1';
    resetRateLimitForTests();
    expect(checkRateLimit('ip-a')).toMatchObject({ allowed: true });
    expect(checkRateLimit('ip-b')).toMatchObject({ allowed: false, reason: 'daily' });
  });
});
