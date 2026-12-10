import type { DecisionId, Priority } from './types';

export const TAXONOMY = [
  {
    id: 'deliverable_type',
    priority: 'P1',
    label: 'Deliverable type',
    description: 'What kind of website or web deliverable is requested?',
    question:
      'What exactly should be built, for example a website, an online shop or a landing page?',
    whyItMatters: 'The deliverable defines what the project is expected to produce.',
  },
  {
    id: 'work_type',
    priority: 'P1',
    label: 'Work type',
    description: 'Is the work a new build, redesign, update, or another type of work?',
    question: 'Is this a new build, a redesign of an existing site, or an update?',
    whyItMatters: 'The type of work changes the starting point and the work involved.',
  },
  {
    id: 'pages_structure',
    priority: 'P1',
    label: 'Pages and structure',
    description: 'Which pages, page count, or site structure is specified?',
    question: 'Which pages should the website have, or roughly how many?',
    whyItMatters: 'Page count and structure define a major part of the project scope.',
  },
  {
    id: 'functionality',
    priority: 'P1',
    label: 'Functionality',
    description: 'What specific actions or capabilities must the website support?',
    question:
      'What must visitors be able to do on it, for example contact you, book, buy or log in?',
    whyItMatters: 'Specific functionality determines implementation and testing needs.',
  },
  {
    id: 'timeline',
    priority: 'P1',
    label: 'Timeline',
    description: 'What concrete date or duration is stated?',
    question: 'By what date does it need to be live?',
    whyItMatters: 'A concrete timeline is needed to assess schedule and availability.',
  },
  {
    id: 'content_provider',
    priority: 'P1',
    label: 'Who supplies content',
    description: 'Who will provide copy, images, photos, and branding assets?',
    question: 'Who will provide the text, images and logo?',
    whyItMatters: 'Content responsibility affects both the work plan and delivery.',
  },
  {
    id: 'visual_style',
    priority: 'P2',
    label: 'Visual style',
    description: 'What concrete visual reference, colors, or style is specified?',
    question: 'Please share two or three websites whose look you like.',
    whyItMatters: 'Concrete visual references help align expectations before design work.',
  },
  {
    id: 'audience_purpose',
    priority: 'P2',
    label: 'Audience and purpose',
    description: 'Who is the website for and what should it help them achieve?',
    question: 'Who is the website for, and what should it achieve?',
    whyItMatters: 'Audience and purpose guide content, structure, and design choices.',
  },
  {
    id: 'definition_of_done',
    priority: 'P2',
    label: 'Definition of done',
    description: 'What measurable condition or acceptance criteria define completion?',
    question: 'How will we both know the project is finished?',
    whyItMatters: 'Shared completion criteria reduce disagreement at handover.',
  },
  {
    id: 'budget',
    priority: 'P2',
    label: 'Budget',
    description: 'What budget or price range is stated?',
    question: 'What is your budget range?',
    whyItMatters: 'A budget range helps determine a feasible scope.',
  },
  {
    id: 'hosting_domain',
    priority: 'P3',
    label: 'Hosting, domain and ownership',
    description: 'What is stated about hosting, domain, and account ownership?',
    question: 'Do you already have a domain and hosting, and who should own those accounts?',
    whyItMatters: 'Account ownership and hosting need to be clear for launch and maintenance.',
  },
] as const;

export function isDecisionId(value: string): value is DecisionId {
  return TAXONOMY.some((decision) => decision.id === value);
}

export function getDecision(id: DecisionId) {
  const decision = TAXONOMY.find((item) => item.id === id);
  if (!decision) throw new Error(`Unknown decision ID: ${id}`);
  return decision;
}

export function priorityRank(priority: Priority): number {
  return priority === 'P1' ? 1 : priority === 'P2' ? 2 : 3;
}
