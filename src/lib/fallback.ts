import { detectLocalCandidates, hasNonWebsiteProject } from './rules';
import { sanitizeInput } from './sanitize';
import type { AnalysisResult, CandidateItem, SanitizeResult } from './types';
import { verifyCandidates } from './verifier';
import { toReviewResponse } from './reviewAdapter';
import type { ReviewResponse } from './types';

export interface FallbackResult {
  input: SanitizeResult;
  analysis: AnalysisResult | null;
}

function findNamedDeliverable(text: string): CandidateItem | null {
  const match =
    /\bnamed\s+([A-Z][A-Za-z0-9& ]{2,60}?\b(?:Web App|Landing Page|Portal|Dashboard|Website|App))(?=[.,!?;:]|$)/u.exec(
      text
    );
  if (!match?.[1]) return null;
  return {
    decisionId: 'deliverable_type',
    label: 'Confirmed',
    quote: match[1],
    source: 'local',
  };
}

export function runLocalReview(input: string): FallbackResult {
  const sanitized = sanitizeInput(input);
  if (!sanitized.ok) return { input: sanitized, analysis: null };
  const notices = [...sanitized.value.notices];
  if (hasNonWebsiteProject(sanitized.value.text)) {
    notices.push(
      'The required-decision set is designed for websites; this request may need a different review.'
    );
  }
  const candidates = detectLocalCandidates(sanitized.value.text);
  const namedDeliverable = findNamedDeliverable(sanitized.value.text);
  if (namedDeliverable) candidates.unshift(namedDeliverable);
  return {
    input: sanitized,
    analysis: verifyCandidates(sanitized.value.text, candidates, 'local', notices),
  };
}

export function runLocalFallback(
  input: string,
  fallbackReason = 'Offline fallback'
): ReviewResponse {
  const result = runLocalReview(input);
  if (!result.analysis) {
    throw new Error(result.input.ok ? 'The request could not be reviewed.' : result.input.message);
  }
  return toReviewResponse({ ...result.analysis, source: 'local' }, fallbackReason);
}
