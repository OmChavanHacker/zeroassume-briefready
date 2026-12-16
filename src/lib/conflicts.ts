import type { CandidateItem, DecisionId } from './types';
const RULES: Array<{ decisionId: DecisionId; left: RegExp; right: RegExp; risk: string }> = [
  {
    decisionId: 'functionality',
    left: /\b(?:no login|without login|no authentication|no accounts)\b/iu,
    right:
      /\b(?:personalised dashboard|personalized dashboard|user profile|my orders|role permissions|saved preferences)\b/iu,
    risk: 'The request rules out sign-in but also asks for personalised or account-specific features. Please clarify whether accounts are required.',
  },
  {
    decisionId: 'database_model',
    left: /\b(?:no database|no backend|static site only)\b/iu,
    right:
      /\b(?:save customer history|store user data|order history|encrypted KYC storage|admin panel to manage users)\b/iu,
    risk: 'The request rules out a database or backend but also requires stored data. Please clarify what should persist and where.',
  },
  {
    decisionId: 'offline_notifications',
    left: /\b(?:completely offline|no internet needed)\b/iu,
    right: /\b(?:real-time sync|live chat|cloud AI|online payments)\b/iu,
    risk: 'The request requires fully offline use and also depends on a live online service. Please clarify which behavior takes priority.',
  },
  {
    decisionId: 'budget',
    left: /\b(?:free|zero budget|no paid tools)\b/iu,
    right: /\b(?:SMS gateway|paid API|WhatsApp Business API|iOS App Store account)\b/iu,
    risk: 'The request sets a zero-cost constraint but also requires a paid service or account. Please clarify the available budget.',
  },
];
export function semanticConflictCandidates(text: string): CandidateItem[] {
  const out: CandidateItem[] = [];
  for (const rule of RULES) {
    rule.left.lastIndex = 0;
    rule.right.lastIndex = 0;
    const left = rule.left.exec(text);
    const right = rule.right.exec(text);
    if (!left || !right) continue;
    const ids =
      rule.decisionId === 'functionality'
        ? (['functionality', 'authentication_roles'] as DecisionId[])
        : [rule.decisionId];
    for (const id of ids)
      for (const m of [left, right]) {
        out.push({ decisionId: id, label: 'Unclear', quote: m[0], source: 'radar' });
      }
  }
  return out;
}
export function semanticConflictRisk(id: DecisionId, quotes: string[]): string | null {
  return (
    RULES.find(
      (rule) =>
        (rule.decisionId === id ||
          (rule.decisionId === 'functionality' && id === 'authentication_roles')) &&
        rule.left.test(quotes.join(' ')) &&
        rule.right.test(quotes.join(' '))
    )?.risk ?? null
  );
}
