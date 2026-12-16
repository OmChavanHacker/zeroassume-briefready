import { findVagueMatches } from './lexicon';
import { getDecision, getTaxonomy } from './taxonomy';
import type {
  AnalysisResult,
  CandidateItem,
  DecisionResult,
  Evidence,
  DecisionId,
  ReviewSource,
  ValidationResult,
  ProjectDomain,
} from './types';
import { buildBrief, buildChecklist, buildQuestions, scoreAnalysis } from './generators';
import { sanitizeInput } from './sanitize';
import { semanticConflictRisk } from './conflicts';

export function validateAndSanitiseInput(input: string): ValidationResult {
  const result = sanitizeInput(input);
  if (!result.ok) {
    return {
      ok: false,
      code: result.code === 'TOO_LONG' ? 'TEXT_TOO_LONG' : 'INVALID_INPUT',
      message: result.message,
      ...(result.excess === undefined ? {} : { excess: result.excess }),
    };
  }
  return {
    ok: true,
    sanitizedText: result.value.text,
    notices: result.value.notices,
    isNonEnglishWarning: result.value.notices.some((notice) => notice.includes('best in English')),
    injectionDetectedNote: result.value.notices.some((notice) =>
      notice.includes('Instruction-like')
    ),
  };
}

interface NormalizedText {
  value: string;
  starts: number[];
  ends: number[];
}

function normalizeForSearch(value: string, originalOffset = 0): NormalizedText {
  const chars: string[] = [];
  const starts: number[] = [];
  const ends: number[] = [];
  let offset = 0;
  for (const raw of value) {
    const rawLength = raw.length;
    const sourceStart = originalOffset + offset;
    const sourceEnd = sourceStart + rawLength;
    offset += rawLength;
    let normalized = raw
      .replace(/[“”„‟]/g, '"')
      .replace(/[‘’‚‛]/g, "'")
      .replace(/\u00a0/g, ' ')
      .toLocaleLowerCase();
    if (/^\s+$/u.test(normalized)) {
      normalized = ' ';
      if (chars[chars.length - 1] === ' ') {
        ends[ends.length - 1] = sourceEnd;
        continue;
      }
    }
    for (const character of normalized) {
      chars.push(character);
      starts.push(sourceStart);
      ends.push(sourceEnd);
    }
  }
  return { value: chars.join(''), starts, ends };
}

function locateQuote(
  text: string,
  normalizedText: NormalizedText,
  quote: string,
  claimed: Set<string>
): Evidence | null {
  const normalizedQuote = normalizeForSearch(quote).value.trim();
  if (normalizedQuote.length < 2 || normalizedQuote.length > 120) return null;
  let searchFrom = 0;
  while (searchFrom <= normalizedText.value.length - normalizedQuote.length) {
    const index = normalizedText.value.indexOf(normalizedQuote, searchFrom);
    if (index < 0) return null;
    const startOffset = normalizedText.starts[index];
    const endOffset = normalizedText.ends[index + normalizedQuote.length - 1];
    const key = `${startOffset}:${endOffset}`;
    if (!claimed.has(key)) {
      return { quote: text.slice(startOffset, endOffset), startOffset, endOffset, source: 'local' };
    }
    searchFrom = index + 1;
  }
  return null;
}

function conflictValues(id: DecisionId, evidence: Evidence[]): string[] {
  if (evidence.length < 2) return [];
  const numberWords: Record<string, number> = {
    one: 1,
    single: 1,
    two: 2,
    three: 3,
    four: 4,
    five: 5,
    six: 6,
    seven: 7,
    eight: 8,
    nine: 9,
    ten: 10,
  };
  const values = evidence
    .map(({ quote }) => {
      if (id === 'timeline') {
        const datePattern =
          /\b(?:\d{1,2}\s+[A-Za-z]+\s+\d{4}|[A-Za-z]+\s+\d{1,2},?\s+\d{4}|\d{1,2}[/-]\d{1,2}[/-]\d{2,4})\b/u;
        const date = quote.match(datePattern)?.[0];
        if (date) {
          const timestamp = Date.parse(date);
          if (!Number.isNaN(timestamp))
            return `date:${new Date(timestamp).toISOString().slice(0, 10)}`;
        }
        const duration = quote.match(/\b(?:within|in)\s+(\d+)\s+(days?|weeks?|months?)\b/iu);
        if (duration?.[1] && duration[2]) {
          const count = Number(duration[1]);
          const unit = duration[2].toLocaleLowerCase();
          const days = unit.startsWith('week')
            ? count * 7
            : unit.startsWith('month')
              ? count * 30
              : count;
          return `duration-days:${days}`;
        }
        const weekday = quote.match(
          /\bby\s+(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b/iu
        )?.[1];
        return weekday ? `weekday:${weekday.toLocaleLowerCase()}` : null;
      }
      if (id === 'budget') {
        const amount = quote.match(
          /(?:\b(INR|Rs\.?|USD|EUR)\s?|([₹$€])\s?)([\d,]+(?:\.\d{1,2})?)/iu
        );
        if (!amount?.[3]) return null;
        const token = amount[1] ?? amount[2] ?? '';
        const currency = /^(?:INR|Rs\.?|₹)$/iu.test(token)
          ? 'INR'
          : /^(?:USD|\$)$/iu.test(token)
            ? 'USD'
            : 'EUR';
        return `${currency}:${Number(amount[3].replace(/,/g, ''))}`;
      }
      if (id === 'pages_structure') {
        const pageCount = quote.match(
          /\b(\d+|one|single|two|three|four|five|six|seven|eight|nine|ten)\s*[- ]?\s*pages?\b/iu
        )?.[1];
        if (!pageCount) return null;
        const numeric = Number(pageCount);
        return `pages:${Number.isNaN(numeric) ? numberWords[pageCount.toLocaleLowerCase()] : numeric}`;
      }
      return null;
    })
    .filter((value): value is string => value !== null);
  return [...new Set(values)];
}

function riskFor(evidence: Evidence[], id: DecisionId): string | null {
  for (const item of evidence) {
    const match = findVagueMatches(item.quote).find((hit) => hit.entry.decisionId === id);
    if (match) return match.entry.risk;
  }
  if (evidence.length > 0) {
    return 'This wording does not settle the requirement precisely enough to plan with confidence.';
  }
  return null;
}

function makeDecision(
  id: DecisionId,
  canonicalText: string,
  candidates: CandidateItem[],
  rejected: { count: number },
  domain: ProjectDomain
): DecisionResult {
  const definition = getDecision(id, domain);
  const decisionCandidates = candidates.filter((candidate) => candidate.decisionId === id);
  const localQuoteBases = decisionCandidates
    .filter((candidate) => candidate.source !== 'model')
    .map((candidate) => normalizeForSearch(candidate.quote).value.trim());
  const normalizedText = normalizeForSearch(canonicalText);
  const claimed = new Set<string>();
  const seenQuotes = new Set<string>();
  const verified: Array<{
    evidence: Evidence;
    label: 'Confirmed' | 'Unclear';
    source: CandidateItem['source'];
  }> = [];

  for (const candidate of decisionCandidates) {
    const normalizedCandidate = normalizeForSearch(candidate.quote).value.trim();
    if (seenQuotes.has(normalizedCandidate)) {
      const existing = verified.find(
        (item) => normalizeForSearch(item.evidence.quote).value.trim() === normalizedCandidate
      );
      if (existing && candidate.label === 'Unclear') existing.label = 'Unclear';
      continue;
    }
    const hasDeterministicBasis = localQuoteBases.some((quote) =>
      quote.includes(normalizedCandidate)
    );
    if (candidate.source === 'model' && !hasDeterministicBasis) {
      rejected.count += 1;
      continue;
    }
    const found = locateQuote(canonicalText, normalizedText, candidate.quote, claimed);
    if (!found) {
      if (candidate.source === 'model') rejected.count += 1;
      continue;
    }
    const key = `${found.startOffset}:${found.endOffset}`;
    claimed.add(key);
    seenQuotes.add(normalizedCandidate);
    const evidence = { ...found, source: candidate.source };
    const vagueHit = findVagueMatches(evidence.quote).some((hit) => hit.entry.decisionId === id);
    const label = candidate.label === 'Confirmed' && vagueHit ? 'Unclear' : candidate.label;
    verified.push({ evidence, label, source: candidate.source });
  }

  const unique = new Map<string, (typeof verified)[number]>();
  for (const item of verified) {
    const key = `${item.evidence.startOffset}:${item.evidence.endOffset}:${item.evidence.quote.toLocaleLowerCase()}`;
    const existing = unique.get(key);
    if (!existing || item.label === 'Unclear') unique.set(key, item);
  }
  const items = [...unique.values()];
  const evidence = items.map((item) => item.evidence);
  const hasUnclear = items.some((item) => item.label === 'Unclear');
  const confirmedEvidence = items
    .filter((item) => item.label === 'Confirmed')
    .map((item) => item.evidence);
  const values = conflictValues(id, confirmedEvidence);
  const semanticRisk = semanticConflictRisk(
    id,
    evidence.map((item) => item.quote)
  );
  const conflict = values.length > 1 || semanticRisk !== null;
  const status =
    evidence.length === 0 ? 'Missing' : hasUnclear || conflict ? 'Unclear' : 'Confirmed';
  return {
    id,
    label: definition.label,
    priority: definition.priority,
    status,
    evidence,
    risk:
      semanticRisk ??
      (conflict
        ? 'Your text states this in two different ways, so it cannot be treated as settled.'
        : status === 'Unclear'
          ? riskFor(evidence, id)
          : null),
    conflict,
    whyItMatters: definition.whyItMatters,
  };
}

export function verifyCandidates(
  canonicalText: string,
  candidates: CandidateItem[],
  source: ReviewSource,
  notices: string[] = [],
  domain: ProjectDomain = 'website'
): AnalysisResult {
  const rejected = { count: 0 };
  const decisions = getTaxonomy(domain).map((decision) =>
    makeDecision(decision.id, canonicalText, candidates, rejected, domain)
  );
  const counts = {
    confirmed: decisions.filter((decision) => decision.status === 'Confirmed').length,
    unclear: decisions.filter((decision) => decision.status === 'Unclear').length,
    missing: decisions.filter((decision) => decision.status === 'Missing').length,
  };
  const scoreResult = scoreAnalysis(decisions, counts);
  return {
    canonicalText,
    domain,
    source,
    decisions,
    counts,
    score: scoreResult.score,
    verdict: scoreResult.verdict,
    gateApplied: scoreResult.gateApplied,
    blockingP1: scoreResult.blockingP1,
    brief: buildBrief(decisions, domain),
    checklist: buildChecklist(decisions, domain),
    questions: buildQuestions(decisions, domain),
    verifiedQuoteCount: decisions.reduce((total, decision) => total + decision.evidence.length, 0),
    rejectedModelItemsCount: rejected.count,
    notices,
  };
}
