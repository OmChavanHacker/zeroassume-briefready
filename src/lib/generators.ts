import { getTaxonomy, priorityRank } from './taxonomy';
import { findVagueMatches } from './lexicon';
import type {
  AnalysisBriefField,
  ChecklistItem,
  AnalysisQuestion,
  DecisionResult,
  ProjectDomain,
} from './types';

const CHECKLIST_IDS = [
  'deliverable_type',
  'pages_structure',
  'functionality',
  'content_provider',
  'visual_style',
  'hosting_domain',
] as const;

function primaryEvidence(decision: DecisionResult) {
  return decision.evidence[0]?.quote ?? null;
}

function briefValue(decision: DecisionResult): string {
  if (decision.status !== 'Confirmed') return 'To be confirmed';
  const quote = primaryEvidence(decision);
  if (!quote) return 'To be confirmed';
  if (decision.id === 'work_type') {
    const normalized = quote.toLocaleLowerCase();
    const kind = /\b(redesign|revamp|rebuild)\b/u.test(normalized)
      ? 'Redesign'
      : /\b(update|fix|maintain)\b/u.test(normalized)
        ? 'Update or fix'
        : 'New build';
    return `${kind} [${quote}]`;
  }
  if (decision.id === 'deliverable_type' && /\b(?:web|website)\b/iu.test(quote)) {
    return `Website [${quote}]`;
  }
  return `“${quote}”`;
}

export function buildBrief(
  decisions: DecisionResult[],
  domain: ProjectDomain = 'website'
): AnalysisBriefField[] {
  return getTaxonomy(domain).map((definition) => {
    const decision = decisions.find((item) => item.id === definition.id);
    return {
      decisionId: definition.id,
      label: definition.label,
      value: decision ? briefValue(decision) : 'To be confirmed',
      confirmed: decision?.status === 'Confirmed',
    };
  });
}

export function buildChecklist(
  decisions: DecisionResult[],
  domain: ProjectDomain = 'website'
): ChecklistItem[] {
  const ids = domain === 'website' ? CHECKLIST_IDS : getTaxonomy(domain).map((item) => item.id);
  return ids.map((id) => {
    const definition = getTaxonomy(domain).find((item) => item.id === id);
    const decision = decisions.find((item) => item.id === id);
    if (!definition || !decision) {
      throw new Error(`Checklist taxonomy entry missing: ${id}`);
    }
    if (decision.status !== 'Confirmed') {
      return {
        decisionId: id,
        label: definition.label,
        value: `To be confirmed: ${definition.label}`,
      };
    }
    return {
      decisionId: id,
      label: definition.label,
      value: primaryEvidence(decision) ?? `To be confirmed: ${definition.label}`,
    };
  });
}

function questionFor(decision: DecisionResult, domain: ProjectDomain): string {
  const quote = primaryEvidence(decision);
  if (decision.id === 'visual_style' && decision.status === 'Unclear' && quote) {
    return `What does ${quote} mean to you? Please share two or three websites you like.`;
  }
  if (decision.id === 'timeline' && decision.status === 'Unclear' && quote) {
    return `By what date does it need to be live? “${quote}” can mean days or months.`;
  }
  const lexiconQuestion = decision.evidence
    .map(
      (evidence) =>
        findVagueMatches(evidence.quote).find((match) => match.entry.decisionId === decision.id)
          ?.entry.question
    )
    .find((question): question is string => Boolean(question));
  if (lexiconQuestion) return lexiconQuestion;
  return getTaxonomy(domain).find((item) => item.id === decision.id)?.question ?? '';
}

export function buildQuestions(
  decisions: DecisionResult[],
  domain: ProjectDomain = 'website'
): AnalysisQuestion[] {
  return decisions
    .filter((decision) => decision.status !== 'Confirmed')
    .sort((left, right) => priorityRank(left.priority) - priorityRank(right.priority))
    .map((decision) => ({
      decisionId: decision.id,
      priority: decision.priority,
      text: questionFor(decision, domain),
    }));
}

export function scoreAnalysis(
  decisions: DecisionResult[],
  counts: { confirmed: number; unclear: number; missing: number }
) {
  const total = counts.confirmed + counts.unclear + counts.missing;
  const score = total === 0 ? 0 : Math.round((100 * counts.confirmed) / total);
  let verdict: 'Not ready to quote' | 'Needs clarification' | 'Nearly ready' | 'Ready to quote' =
    score < 40
      ? 'Not ready to quote'
      : score < 70
        ? 'Needs clarification'
        : score < 90
          ? 'Nearly ready'
          : 'Ready to quote';
  const blockingP1 = decisions
    .filter((decision) => decision.priority === 'P1' && decision.status !== 'Confirmed')
    .map((decision) => decision.label);
  const gateApplied = blockingP1.length > 0;
  if (gateApplied && (verdict === 'Nearly ready' || verdict === 'Ready to quote')) {
    verdict = 'Needs clarification';
  }
  return { score, verdict, gateApplied, blockingP1 };
}
