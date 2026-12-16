import { detectLocalCandidates } from './rules';
import { sanitizeInput } from './sanitize';
import type { AnalysisResult, CandidateItem, SanitizeResult } from './types';
import { verifyCandidates } from './verifier';
import { toReviewResponse } from './reviewAdapter';
import type { ReviewResponse } from './types';
import type { ProjectDomain } from './types';
import { detectProjectDomain } from './domainDetector';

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

export function runLocalReview(input: string, domain?: ProjectDomain): FallbackResult {
  const sanitized = sanitizeInput(input);
  if (!sanitized.ok) return { input: sanitized, analysis: null };
  const notices = [...sanitized.value.notices];
  const detected = detectProjectDomain(sanitized.value.text);
  const activeDomain = domain ?? detected.domain;
  if (!domain && detected.notice) notices.push(detected.notice);
  if (
    /\b(?:jaldi|fatafat|turant|abhi chahiye|thoda fast|thoda sa|kuch aisa|bas simple sa|chota sa|baad mein dekh lenge|wagera|vagerah|baki sab|accha sa|badiya|mast|classy sa|ekdum modern|sasta|kam budget|dekh lenge)\b/iu.test(
      sanitized.value.text
    )
  )
    notices.push('Curated Hinglish patterns were scanned for vague requirements.');
  const candidates = detectLocalCandidates(sanitized.value.text);
  const namedDeliverable = findNamedDeliverable(sanitized.value.text);
  if (namedDeliverable) candidates.unshift(namedDeliverable);
  return {
    input: sanitized,
    analysis: verifyCandidates(sanitized.value.text, candidates, 'local', notices, activeDomain),
  };
}

export function runLocalFallback(
  input: string,
  fallbackReason = 'Offline fallback',
  domain?: ProjectDomain
): ReviewResponse {
  const result = runLocalReview(input, domain);
  if (!result.analysis) {
    throw new Error(result.input.ok ? 'The request could not be reviewed.' : result.input.message);
  }
  return toReviewResponse({ ...result.analysis, source: 'local' }, fallbackReason);
}
