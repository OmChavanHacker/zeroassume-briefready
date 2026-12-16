import { NextResponse } from 'next/server';
import { requestGeminiCandidates, GeminiFailure } from '@/lib/gemini';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';
import { detectLocalCandidates, hasNonWebsiteProject } from '@/lib/rules';
import { validateAndSanitiseInput, verifyCandidates } from '@/lib/verifier';
import { AnalyzeRequestSchema } from '@/lib/schema';
import { toReviewResponse } from '@/lib/reviewAdapter';
import { detectProjectDomain } from '@/lib/domainDetector';

export const runtime = 'nodejs';
export const maxDuration = 10;

function failure(code: string, message: string, status: number, headers?: HeadersInit) {
  return NextResponse.json({ ok: false, code, message }, { status, headers });
}

export async function POST(request: Request) {
  const fetchSite = request.headers.get('sec-fetch-site');
  if (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'none') {
    return failure('CROSS_SITE', 'Cross-site review requests are not allowed.', 403);
  }
  const contentLength = request.headers.get('content-length');
  if (contentLength && /^\d+$/u.test(contentLength) && Number(contentLength) > 16 * 1024) {
    return failure('BODY_TOO_LARGE', 'The review request body exceeds 16 KB.', 413);
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return failure('INPUT_INVALID', 'Send a valid JSON request with a text field.', 400);
  }
  const parsed = AnalyzeRequestSchema.safeParse(payload);
  if (!parsed.success)
    return failure('INPUT_INVALID', 'Send a valid project request in the text field.', 400);

  const sanitized = validateAndSanitiseInput(parsed.data.text);
  if (!sanitized.ok) {
    const status = sanitized.code === 'TEXT_TOO_LONG' ? 413 : 400;
    return failure(sanitized.code, sanitized.message, status);
  }

  const ip = getClientIp(request.headers.get('x-forwarded-for'));
  const rate = checkRateLimit(ip);
  if (!rate.allowed) {
    return failure(
      'RATE_LIMITED',
      'The review limit has been reached. Please wait before trying again.',
      429,
      { 'Retry-After': String(rate.retryAfterSeconds) }
    );
  }

  try {
    const modelCandidates = await requestGeminiCandidates(sanitized.sanitizedText);
    const candidates = [...detectLocalCandidates(sanitized.sanitizedText), ...modelCandidates];
    const domain = parsed.data.domain ?? detectProjectDomain(sanitized.sanitizedText).domain;
    const notices = [...sanitized.notices];
    if (hasNonWebsiteProject(sanitized.sanitizedText)) {
      notices.push(
        'The required-decision set is designed for websites; this request may need a different review.'
      );
    }
    const analysis = verifyCandidates(sanitized.sanitizedText, candidates, 'ai', notices, domain);
    return NextResponse.json({
      ok: true,
      source: 'ai',
      analysis,
      review: toReviewResponse(analysis),
    });
  } catch (error) {
    if (error instanceof GeminiFailure) {
      const status =
        error.code === 'MODEL_TIMEOUT' ? 504 : error.code === 'MODEL_INVALID' ? 502 : 502;
      console.error(error.code, status);
      const message =
        error.code === 'MODEL_TIMEOUT'
          ? 'AI review took too long. Retry or continue with a local review.'
          : error.code === 'MODEL_INVALID'
            ? 'AI returned an unusable response. Retry or continue with a local review.'
            : 'AI review is unavailable. Retry or continue with a local review.';
      return failure(error.code, message, status);
    }
    console.error('SERVER_ERROR', 500);
    return failure('SERVER_ERROR', 'The review could not be completed. Please retry.', 500);
  }
}
