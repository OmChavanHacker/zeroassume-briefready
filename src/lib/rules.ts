import type { CandidateItem } from './types';
import type { DecisionId } from './types';
import { radarCandidates } from './lexicon';

function firstMatch(text: string, decisionId: DecisionId, pattern: RegExp): CandidateItem | null {
  pattern.lastIndex = 0;
  const match = pattern.exec(text);
  if (!match) return null;
  const quote = match[1] ?? match[0];
  return { decisionId, label: 'Confirmed', quote: quote.trim(), source: 'local' };
}

function allMatches(text: string, decisionId: DecisionId, pattern: RegExp): CandidateItem[] {
  const globalPattern = new RegExp(
    pattern.source,
    pattern.flags.includes('g') ? pattern.flags : `${pattern.flags}g`
  );
  const candidates: CandidateItem[] = [];
  for (const match of text.matchAll(globalPattern)) {
    const quote = (match[1] ?? match[0]).trim();
    if (quote) candidates.push({ decisionId, label: 'Confirmed', quote, source: 'local' });
  }
  return candidates;
}

function allLocalCandidates(text: string): CandidateItem[] {
  const candidates: CandidateItem[] = [];
  const add = (candidate: CandidateItem | null) => {
    if (candidate) candidates.push(candidate);
  };

  add(
    firstMatch(
      text,
      'deliverable_type',
      /\b(website|web\s+site|web\s+app|landing\s+page|online\s+store|e-commerce\s+site|portfolio\s+site)\b/iu
    )
  );
  add(
    firstMatch(
      text,
      'work_type',
      /\b(redesign(?:ing)?|revamp(?:ing)?|rebuild(?:ing)?|built\s+from\s+scratch|build(?:ing)?|create|make|develop|design\s+from\s+scratch|update|fix|maintain)\b/iu
    )
  );
  const pageCounts = allMatches(
    text,
    'pages_structure',
    /\b((?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|single)\s*[- ]?\s*pages?)\b/iu
  );
  if (pageCounts.length > 0) candidates.push(...pageCounts);
  else
    add(
      firstMatch(
        text,
        'pages_structure',
        /\b((?:Home|Menu|About|Gallery|Contact|Pricing|Blog|Services)(?:\s*,\s*(?:Home|Menu|About|Gallery|Contact|Pricing|Blog|Services)){1,7})\b/iu
      )
    );

  add(
    firstMatch(
      text,
      'functionality',
      /\b((?:visitors|users)\s+(?:must\s+be\s+able\s+to|should\s+be\s+able\s+to|can|will\s+be\s+able\s+to)\s+[^,.!?]{4,75}|(?:book|buy|order|pay|log\s+in|sign\s+up|search|contact\s+form|booking|checkout|cart|payment)\b[^.!?]{0,70})/iu
    )
  );

  const milestoneDates = allMatches(
    text,
    'timeline',
    /\b((?:go\s+live|launch|be\s+live|deliver|finish|deadline|due\s+date)\s+(?:by|on|is)?\s*:?\s*\d{1,2}\s+[A-Za-z]+\s+\d{4})/iu
  );
  const durations = allMatches(
    text,
    'timeline',
    /\b((?:within|in)\s+\d+\s+(?:days?|weeks?|months?))\b/iu
  );
  const timelineEvidence = [...milestoneDates, ...durations];
  if (timelineEvidence.length > 0) candidates.push(...timelineEvidence);
  else {
    const genericDates = allMatches(text, 'timeline', /\b(by\s+\d{1,2}\s+[A-Za-z]+\s+\d{4})\b/iu);
    if (genericDates.length > 0) candidates.push(...genericDates);
    else
      add(
        firstMatch(
          text,
          'timeline',
          /\b(by\s+(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday))\b/iu
        )
      );
  }
  add(
    firstMatch(
      text,
      'content_provider',
      /\b((?:we|I|client)\s+(?:will\s+)?(?:provide|supply|send|share)\s+(?:all\s+)?(?:the\s+)?(?:text|copy|photos|images|content|logo|text,\s*photos|all\s+text)[^.!?]{0,70}|content\s+is\s+ready)\b/iu
    )
  );
  add(
    firstMatch(
      text,
      'visual_style',
      /\b((?:#[0-9a-f]{6}|similar\s+to\s+[A-Za-z0-9.-]+|like\s+[A-Za-z0-9.-]+|(?:brand\s+)?colours?\s+(?:are|in)\s+[A-Za-z]+))\b/iu
    )
  );
  add(
    firstMatch(
      text,
      'audience_purpose',
      /\b(for\s+(?:customers|students|children|families|businesses|patients|tourists|developers|parents|[A-Za-z]+\s+customers)\b[^.!?]{0,70}|target\s+audience[^.!?]{0,70}|aimed\s+at[^.!?]{0,70}|to\s+(?:sell|book|showcase|teach|inform|promote)\b[^.!?]{0,60})/iu
    )
  );
  add(
    firstMatch(
      text,
      'definition_of_done',
      /\b((?:the\s+project\s+is\s+)?(?:finished|done|complete)\s+when\b[^,.!?]{4,75}|success\s+means\b[^,.!?]{4,75}|acceptance\s+criteria\b[^,.!?]{0,75})/iu
    )
  );
  const budgets = allMatches(
    text,
    'budget',
    /((?:\b(?:INR|Rs\.?|USD|EUR)\s?|[₹$€]\s?)[\d,]+(?:\.\d{1,2})?)/iu
  );
  if (budgets.length > 0) candidates.push(...budgets);
  else
    add(
      firstMatch(
        text,
        'budget',
        /\b(budget\s+of\s+(?:INR|Rs\.?|USD|EUR)?\s?\d[\d,]*(?:\.\d{1,2})?)/iu
      )
    );
  add(
    firstMatch(
      text,
      'hosting_domain',
      /\b((?:we\s+)?(?:already\s+)?(?:own|have|will\s+keep|retain)\s+(?:the\s+)?(?:domain|hosting|hosting\s+account|domain\s+and\s+hosting)[^.!?]{0,90}|domain[^.!?]{0,70}(?:own|ownership|hosting|account)[^.!?]{0,70})/iu
    )
  );
  return candidates;
}

export function detectLocalCandidates(text: string): CandidateItem[] {
  const combined = [...allLocalCandidates(text), ...radarCandidates(text)];
  const unique = new Map<string, CandidateItem>();
  for (const candidate of combined) {
    const key = `${candidate.decisionId}:${candidate.quote.toLocaleLowerCase()}:${candidate.source}`;
    if (!unique.has(key)) unique.set(key, candidate);
  }
  return [...unique.values()];
}

export function hasNonWebsiteProject(text: string): boolean {
  return (
    /\b(?:mobile\s+app|desktop\s+software|game|hardware)\b/iu.test(text) &&
    !/\b(?:website|web\s+site|web\s+app)\b/iu.test(text)
  );
}
