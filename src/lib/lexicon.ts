import type { CandidateItem, CandidateSource } from './types';
import type { DecisionId } from './types';

export type VagueCategory =
  'Visual Style' | 'Timeline' | 'Scope and Usability' | 'Quantity' | 'Open-ended Scope' | 'Quality';

export interface LexiconEntry {
  id: string;
  category: VagueCategory;
  pattern: RegExp;
  decisionId: DecisionId;
  risk: string;
  question: string;
  fixture: string;
  nearMiss: string;
}

const definitions: Array<{
  category: VagueCategory;
  decisionId: DecisionId;
  risk: string;
  question: string;
  terms: string[];
}> = [
  {
    category: 'Visual Style',
    decisionId: 'visual_style',
    risk: 'Different people picture different styles, so a mismatch usually means redesign work.',
    question: 'What do you mean by this style? Please share two or three visual references.',
    terms: [
      'modern',
      'clean',
      'minimal',
      'minimalist',
      'premium',
      'professional',
      'sleek',
      'aesthetic',
      'stylish',
      'trendy',
      'elegant',
      'beautiful',
      'eye-catching',
      'fresh',
      'creative',
      'look and feel',
      'accha sa',
      'badiya',
      'mast',
      'classy sa',
      'ekdum modern',
    ],
  },
  {
    category: 'Timeline',
    decisionId: 'timeline',
    risk: 'This timing is not a date, so the builder cannot plan a reliable schedule yet.',
    question: 'What date should the work be completed or launched by?',
    terms: [
      'quickly',
      'quick',
      'ASAP',
      'as soon as possible',
      'soon',
      'urgent',
      'urgently',
      'fast',
      'rapidly',
      'immediately',
      'right away',
      'at the earliest',
      'quick turnaround',
      'in no time',
      'jaldi',
      'fatafat',
      'turant',
      'abhi chahiye',
      'thoda fast',
    ],
  },
  {
    category: 'Scope and Usability',
    decisionId: 'functionality',
    risk: 'This describes a general quality rather than a specific visitor action, so the scope is still open.',
    question: 'What specific actions should users be able to complete?',
    terms: [
      'simple',
      'easy',
      'easy to use',
      'user-friendly',
      'user friendly',
      'intuitive',
      'seamless',
      'smooth',
      'basic',
      'smart',
      'useful features',
      'standard features',
      'bas simple sa',
      'simple sa',
    ],
  },
  {
    category: 'Quantity',
    decisionId: 'pages_structure',
    risk: 'This does not set a page or feature count, so the amount of work remains unclear.',
    question: 'How many pages or features should be included? Please list them if possible.',
    terms: [
      'a few pages',
      'some pages',
      'several pages',
      'a couple of pages',
      'many pages',
      'a handful of',
      'a few screens',
      'few screens',
      'some features',
      'a bit of',
      'a couple of',
      'several',
      'thoda sa',
      'kuch aisa',
      'chota sa',
      'baad mein dekh lenge',
      'wagera',
      'vagerah',
      'baki sab',
    ],
  },
  {
    category: 'Open-ended Scope',
    decisionId: 'functionality',
    risk: 'This leaves additional work open-ended, so the complete scope is not settled.',
    question: 'Could you list the complete set of features you expect?',
    terms: [
      'etc.',
      'etc',
      'and so on',
      'and more',
      'things like',
      'such as',
      'stuff like',
      'stuff',
      'more features',
      'anything else',
    ],
  },
  {
    category: 'Quality',
    decisionId: 'definition_of_done',
    risk: 'This is subjective and does not define a testable completion condition.',
    question: 'What measurable checks will confirm the work is complete?',
    terms: [
      'good',
      'nice',
      'great',
      'awesome',
      'perfect',
      'polished',
      'complete',
      'high quality',
      'world class',
      'amazing',
      'attractive',
      'catchy',
      'useful',
      'best',
      'sasta',
      'kam budget',
      'dekh lenge',
    ],
  },
];

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
}

function toFixture(term: string): string {
  return term.includes(' ') ? `A ${term} website` : `A ${term} website`;
}

export const LEXICON: LexiconEntry[] = definitions.flatMap((definition) =>
  definition.terms.map((term, index) => ({
    id: `${definition.category.toLowerCase().replace(/[^a-z]+/g, '-')}-${index + 1}`,
    category: definition.category,
    pattern: new RegExp(`(^|[^\\p{L}\\p{N}_])(${escapeRegex(term)})(?=$|[^\\p{L}\\p{N}_])`, 'iu'),
    decisionId: definition.decisionId,
    risk: definition.risk,
    question: definition.question,
    fixture: toFixture(term),
    nearMiss: `x${term.replace(/\s+/g, '')}z`,
  }))
);

export function findVagueMatches(text: string): Array<{
  entry: LexiconEntry;
  quote: string;
  startOffset: number;
  endOffset: number;
}> {
  const hits: Array<{
    entry: LexiconEntry;
    quote: string;
    startOffset: number;
    endOffset: number;
  }> = [];
  for (const entry of LEXICON) {
    entry.pattern.lastIndex = 0;
    const match = entry.pattern.exec(text);
    if (!match) continue;
    const quote = match[2];
    const startOffset = match.index + match[1].length;
    hits.push({ entry, quote, startOffset, endOffset: startOffset + quote.length });
  }
  return hits.sort((a, b) => a.startOffset - b.startOffset || a.entry.id.localeCompare(b.entry.id));
}

export function radarCandidates(text: string): CandidateItem[] {
  return findVagueMatches(text).map(({ entry, quote }) => ({
    decisionId: entry.decisionId,
    label: 'Unclear',
    quote,
    source: 'radar' satisfies CandidateSource,
  }));
}
