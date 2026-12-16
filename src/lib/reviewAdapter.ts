import { getDecision, isDecisionId } from './taxonomy';
import type {
  AnalysisResult,
  CandidateSource,
  DecisionResult,
  DecisionStatus,
  ReviewItem,
  ReviewResponse,
} from './types';

function sourceForItem(decision: DecisionResult): ReviewItem['source'] {
  if (decision.status === 'Missing') return 'taxonomy';
  const source = decision.evidence[0]?.source;
  return source === 'model' ? 'gemini' : source === 'radar' ? 'lexicon' : 'fallback';
}

function candidateSource(source: ReviewItem['source']): CandidateSource {
  return source === 'gemini' ? 'model' : source === 'lexicon' ? 'radar' : 'local';
}

export function toReviewResponse(
  analysis: AnalysisResult,
  fallbackReason?: string
): ReviewResponse {
  const items: ReviewItem[] = analysis.decisions.map((decision) => {
    const evidence = decision.evidence[0];
    return {
      id: decision.id,
      decisionId: decision.id,
      decisionLabel: decision.label,
      label: decision.status,
      quote: evidence?.quote ?? null,
      startOffset: evidence?.startOffset ?? null,
      endOffset: evidence?.endOffset ?? null,
      risk: decision.risk,
      ...(decision.conflict ? { isConflict: true } : {}),
      source: sourceForItem(decision),
      evidence: decision.evidence,
    };
  });
  const decisionById = new Map(analysis.decisions.map((decision) => [decision.id, decision]));
  const result: ReviewResponse = {
    domain: analysis.domain,
    sourceMode: analysis.source === 'ai' ? 'ai' : 'fallback',
    ...(fallbackReason ? { fallbackReason } : {}),
    isNonEnglishWarning: analysis.notices.some((notice) => notice.includes('best in English')),
    injectionDetectedNote: analysis.notices.some((notice) => notice.includes('Instruction-like')),
    sanitizedText: analysis.canonicalText,
    items,
    brief: analysis.brief.map((field) => ({
      decisionId: field.decisionId,
      label: field.label,
      value: field.value,
      isConfirmed: field.confirmed,
      quote: field.confirmed
        ? (decisionById.get(field.decisionId)?.evidence[0]?.quote ?? null)
        : null,
    })),
    checklist: analysis.checklist.map((entry) => ({
      id: entry.decisionId,
      label: entry.label,
      confirmed: decisionById.get(entry.decisionId)?.status === 'Confirmed',
      quote:
        decisionById.get(entry.decisionId)?.status === 'Confirmed'
          ? (decisionById.get(entry.decisionId)?.evidence[0]?.quote ?? null)
          : null,
    })),
    questions: analysis.questions.map((question, index) => ({
      id: `${question.decisionId}-${index + 1}`,
      priority: question.priority,
      decisionId: question.decisionId,
      question: question.text,
      resolvesLabel: decisionById.get(question.decisionId)?.label ?? question.decisionId,
    })),
    clarity: {
      score: analysis.score,
      verdict: analysis.verdict,
      confirmedCount: analysis.counts.confirmed,
      unclearCount: analysis.counts.unclear,
      missingCount: analysis.counts.missing,
      totalDecisions: analysis.decisions.length,
      p1GateTriggered: analysis.gateApplied,
    },
    stats: {
      verifiedQuotesCount: analysis.verifiedQuoteCount,
      totalQuotedItems: analysis.verifiedQuoteCount + analysis.rejectedModelItemsCount,
      rejectedModelItemsCount: analysis.rejectedModelItemsCount,
    },
  };
  return result;
}

export function fromReviewResponse(
  review: ReviewResponse,
  canonicalText: string = review.sanitizedText
): AnalysisResult {
  const domain = review.domain ?? 'website';
  const decisions: DecisionResult[] = review.items.map((item) => {
    if (!isDecisionId(item.decisionId)) throw new Error('Review contains an unknown decision.');
    const status: DecisionStatus = item.label;
    const hasExactEvidence =
      item.quote !== null && item.startOffset !== null && item.endOffset !== null;
    if (status !== 'Missing' && !hasExactEvidence)
      throw new Error('Review evidence is missing a source quote.');
    if (
      status === 'Missing' &&
      (item.quote !== null || item.startOffset !== null || item.endOffset !== null)
    ) {
      throw new Error('Missing decisions cannot include evidence.');
    }

    return {
      id: item.decisionId,
      label: item.decisionLabel,
      priority: getDecision(item.decisionId, domain).priority,
      status,
      evidence:
        item.evidence?.length &&
        item.evidence.every(
          (e) =>
            e.startOffset >= 0 &&
            e.endOffset <= canonicalText.length &&
            canonicalText.slice(e.startOffset, e.endOffset) === e.quote
        )
          ? item.evidence
          : hasExactEvidence
            ? [
                {
                  quote: item.quote as string,
                  startOffset: item.startOffset as number,
                  endOffset: item.endOffset as number,
                  source: candidateSource(item.source),
                },
              ]
            : [],
      risk: item.risk,
      conflict: item.isConflict ?? false,
      whyItMatters: getDecision(item.decisionId, domain).whyItMatters,
    };
  });

  const decisionById = new Map(decisions.map((decision) => [decision.id, decision]));
  const brief = review.brief.map((field) => {
    if (!isDecisionId(field.decisionId)) throw new Error('Review contains an unknown brief field.');
    return {
      decisionId: field.decisionId,
      label: field.label,
      value: field.value,
      confirmed: field.isConfirmed,
    };
  });
  const checklist = review.checklist.map((entry) => {
    if (!isDecisionId(entry.id)) throw new Error('Review contains an unknown checklist item.');
    return {
      decisionId: entry.id,
      label: entry.label,
      value:
        decisionById.get(entry.id)?.status === 'Confirmed' && entry.quote
          ? entry.quote
          : `To be confirmed: ${entry.label}`,
    };
  });
  const questions = review.questions.map((question) => {
    if (!isDecisionId(question.decisionId))
      throw new Error('Review contains an unknown question target.');
    return {
      decisionId: question.decisionId,
      priority: question.priority,
      text: question.question,
    };
  });
  const blockingP1 = decisions
    .filter((decision) => decision.priority === 'P1' && decision.status !== 'Confirmed')
    .map((decision) => decision.label);

  return {
    canonicalText,
    domain,
    source: review.sourceMode === 'ai' ? 'ai' : 'local',
    decisions,
    counts: {
      confirmed: review.clarity.confirmedCount,
      unclear: review.clarity.unclearCount,
      missing: review.clarity.missingCount,
    },
    score: review.clarity.score,
    verdict: review.clarity.verdict,
    gateApplied: review.clarity.p1GateTriggered,
    blockingP1,
    brief,
    checklist,
    questions,
    verifiedQuoteCount: review.stats.verifiedQuotesCount,
    rejectedModelItemsCount: review.stats.rejectedModelItemsCount,
    notices: [
      ...(review.isNonEnglishWarning
        ? ['Results are best in English. You can still review this request.']
        : []),
      ...(review.injectionDetectedNote
        ? ['Instruction-like phrases were treated as project text, not instructions.']
        : []),
    ],
  };
}
