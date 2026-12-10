import 'server-only';

interface RateLimitState {
  timestamps: number[];
}

interface LimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
  reason?: 'minute' | 'daily';
}

const WINDOW_MS = 60_000;
const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_TRACKED_IPS = 5000;
const requestsByIp = new Map<string, RateLimitState>();
let dailyStartedAt = Date.now();
let dailyRequests = 0;
let lastCleanupAt = 0;

function readPositiveInteger(value: string | undefined, defaultValue: number): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? Math.min(parsed, 100_000) : defaultValue;
}

export function getClientIp(forwardedFor: string | null): string {
  const first = forwardedFor?.split(',')[0]?.trim();
  return first || 'unknown';
}

export function checkRateLimit(ip: string, now = Date.now()): LimitResult {
  if (now - dailyStartedAt >= DAY_MS) {
    dailyStartedAt = now;
    dailyRequests = 0;
    requestsByIp.clear();
  }
  if (now - lastCleanupAt > 60_000) {
    for (const [key, state] of requestsByIp.entries()) {
      state.timestamps = state.timestamps.filter((timestamp) => now - timestamp < WINDOW_MS);
      if (state.timestamps.length === 0) requestsByIp.delete(key);
    }
    lastCleanupAt = now;
  }

  const dailyCap = readPositiveInteger(process.env.DAILY_CAP, 400);
  if (dailyRequests >= dailyCap)
    return { allowed: false, retryAfterSeconds: 3600, reason: 'daily' };
  const limit = readPositiveInteger(process.env.RATE_LIMIT_PER_MINUTE, 20);
  const state = requestsByIp.get(ip) ?? { timestamps: [] };
  state.timestamps = state.timestamps.filter((timestamp) => now - timestamp < WINDOW_MS);
  if (state.timestamps.length >= limit) {
    const earliest = state.timestamps[0] ?? now;
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((earliest + WINDOW_MS - now) / 1000)),
      reason: 'minute',
    };
  }
  if (!requestsByIp.has(ip) && requestsByIp.size >= MAX_TRACKED_IPS) {
    const oldestIp = requestsByIp.keys().next().value as string | undefined;
    if (oldestIp) requestsByIp.delete(oldestIp);
  }
  state.timestamps.push(now);
  requestsByIp.set(ip, state);
  dailyRequests += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}

export function resetRateLimitForTests(): void {
  requestsByIp.clear();
  dailyRequests = 0;
  dailyStartedAt = Date.now();
  lastCleanupAt = 0;
}
