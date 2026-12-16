import type { DecisionId, Priority, ProjectDomain } from './types';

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

const domainRows: Record<
  Exclude<ProjectDomain, 'website'>,
  Array<[DecisionId, Priority, string, string, string]>
> = {
  mobile_app: [
    [
      'platforms',
      'P1',
      'Target platforms',
      'Which platforms are required?',
      'Should the app support iOS, Android, or both with a cross-platform build?',
    ],
    [
      'publishing',
      'P1',
      'App store publishing',
      'Who owns publishing accounts and release?',
      'Do you have Apple and Google Play developer accounts, and who will publish the app?',
    ],
    [
      'screens_navigation',
      'P1',
      'Screens and navigation',
      'Which screens and navigation are required?',
      'Which screens should the app include, and how should users move between them?',
    ],
    [
      'functionality',
      'P1',
      'Core features',
      'What must users be able to do?',
      'What are the essential features for the first release?',
    ],
    [
      'offline_notifications',
      'P1',
      'Offline mode and notifications',
      'What should work offline or send notifications?',
      'Should the app work offline, send push notifications, or both?',
    ],
    [
      'backend_integration',
      'P1',
      'Backend and API',
      'Which backend or APIs are needed?',
      'Does the app connect to an existing backend or API?',
    ],
    [
      'design_assets',
      'P2',
      'Design and assets',
      'Who supplies design and assets?',
      'Do you have designs, branding, and app store assets ready?',
    ],
    [
      'timeline',
      'P1',
      'Timeline',
      'What is the target release date?',
      'By what date should the app be ready to publish?',
    ],
    [
      'budget',
      'P2',
      'Budget',
      'What budget is available?',
      'What is your budget range, including ongoing services?',
    ],
    [
      'definition_of_done',
      'P2',
      'Acceptance criteria',
      'How will release acceptance be measured?',
      'What measurable checks define an acceptable first release?',
    ],
  ],
  web_app_saas: [
    [
      'authentication_roles',
      'P1',
      'Authentication and roles',
      'Who can sign in and what can they access?',
      'Which user roles and permissions are required?',
    ],
    [
      'workflows_dashboard',
      'P1',
      'Core workflows and dashboards',
      'Which workflows and dashboards are needed?',
      'What are the key user workflows and dashboard views?',
    ],
    [
      'database_model',
      'P1',
      'Database and data model',
      'What data must be stored and related?',
      'What records and relationships should the database support?',
    ],
    [
      'billing',
      'P1',
      'Billing and subscriptions',
      'How should plans and payments work?',
      'Which subscription plans, billing rules, and payment provider are needed?',
    ],
    [
      'integrations',
      'P2',
      'Third-party integrations',
      'Which external services must connect?',
      'Which third-party services or APIs must be integrated?',
    ],
    [
      'hosting_deployment',
      'P1',
      'Hosting and deployment',
      'Where will the product run?',
      'What hosting, environments, and deployment process do you need?',
    ],
    [
      'security_privacy',
      'P1',
      'Security and privacy',
      'What security and privacy requirements apply?',
      'What security, privacy, and data-retention requirements must be met?',
    ],
    [
      'timeline',
      'P1',
      'Timeline',
      'What is the target launch date?',
      'By what date should the product launch?',
    ],
    [
      'budget',
      'P2',
      'Budget',
      'What budget is available?',
      'What is your budget range, including hosting and service costs?',
    ],
    [
      'definition_of_done',
      'P2',
      'Acceptance criteria',
      'How will launch acceptance be measured?',
      'What measurable acceptance criteria define launch readiness?',
    ],
  ],
  ai_automation: [
    [
      'automation_goal',
      'P1',
      'Task and automation goal',
      'What task should the system automate?',
      'What task or outcome should the AI or automation handle?',
    ],
    [
      'data_sources',
      'P1',
      'Data sources and inputs',
      'What inputs and data sources are used?',
      'What data sources, files, or user inputs should it use?',
    ],
    [
      'model_constraints',
      'P1',
      'Model and provider constraints',
      'Which model or provider constraints apply?',
      'Are there required or prohibited AI models, providers, or deployment regions?',
    ],
    [
      'evaluation',
      'P1',
      'Accuracy and evaluation',
      'How will quality be measured?',
      'What accuracy target and evaluation examples define acceptable results?',
    ],
    [
      'human_review',
      'P1',
      'Human review and fallback',
      'When should a person review or take over?',
      'Which outputs need human approval, and what should happen when confidence is low?',
    ],
    [
      'data_handling',
      'P1',
      'Privacy and data handling',
      'How may data be handled?',
      'What privacy, retention, and data-use restrictions apply?',
    ],
    [
      'integration_target',
      'P2',
      'Integration target',
      'Where should the automation connect?',
      'Which application or workflow should this integrate with?',
    ],
    [
      'timeline',
      'P1',
      'Timeline',
      'When should it be ready?',
      'By what date should the automation be ready?',
    ],
    [
      'budget',
      'P2',
      'Budget',
      'What budget is available?',
      'What is your budget range, including model usage costs?',
    ],
    [
      'definition_of_done',
      'P2',
      'Acceptance criteria',
      'How will success be measured?',
      'What measurable acceptance criteria define success?',
    ],
  ],
};

export interface DecisionDefinition {
  id: DecisionId;
  priority: Priority;
  label: string;
  description: string;
  question: string;
  whyItMatters: string;
}
export const DOMAIN_TAXONOMIES: Record<ProjectDomain, readonly DecisionDefinition[]> = {
  website: TAXONOMY,
  mobile_app: domainRows.mobile_app.map(([id, priority, label, description, question]) => ({
    id,
    priority,
    label,
    description,
    question,
    whyItMatters: description,
  })),
  web_app_saas: domainRows.web_app_saas.map(([id, priority, label, description, question]) => ({
    id,
    priority,
    label,
    description,
    question,
    whyItMatters: description,
  })),
  ai_automation: domainRows.ai_automation.map(([id, priority, label, description, question]) => ({
    id,
    priority,
    label,
    description,
    question,
    whyItMatters: description,
  })),
};

export function getTaxonomy(domain: ProjectDomain = 'website') {
  return DOMAIN_TAXONOMIES[domain];
}

export function isDecisionId(value: string): value is DecisionId {
  return Object.values(DOMAIN_TAXONOMIES).some((taxonomy) =>
    taxonomy.some((decision) => decision.id === value)
  );
}

export function getDecision(id: DecisionId, domain: ProjectDomain = 'website') {
  const decision = getTaxonomy(domain).find((item) => item.id === id);
  if (!decision) throw new Error(`Unknown decision ID: ${id}`);
  return decision;
}

export function priorityRank(priority: Priority): number {
  return priority === 'P1' ? 1 : priority === 'P2' ? 2 : 3;
}
