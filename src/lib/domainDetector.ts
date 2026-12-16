import type { ProjectDomain } from './types';

export interface DomainDetection {
  domain: ProjectDomain;
  confidence: 'high' | 'fallback';
  matchedSignals: string[];
  notice?: string;
}
const SIGNALS: Record<ProjectDomain, RegExp[]> = {
  website: [/\bwebsite\b/giu, /\blanding\s+page\b/giu, /\bportfolio\b/giu],
  mobile_app: [/\b(?:ios|android|play\s+store|app\s+store|apk|mobile\s+app|cross-platform)\b/giu],
  web_app_saas: [/\b(?:saas|rbac|roles?|permissions|dashboard|billing|tenant|subscription)\b/giu],
  ai_automation: [/\b(?:llm|ai|rag|chatbot|automation|workflow|agent|prompt)\b/giu],
};
export function detectProjectDomain(text: string): DomainDetection {
  const scores = (Object.keys(SIGNALS) as ProjectDomain[])
    .map((domain) => {
      const matchedSignals: string[] = [];
      for (const pattern of SIGNALS[domain]) {
        pattern.lastIndex = 0;
        for (const match of text.matchAll(pattern)) matchedSignals.push(match[0]);
      }
      return { domain, matchedSignals, score: matchedSignals.length };
    })
    .sort((a, b) => b.score - a.score);
  const top = scores[0];
  if (!top || top.score === 0 || top.score === scores[1]?.score)
    return {
      domain: 'website',
      confidence: 'fallback',
      matchedSignals: [],
      notice:
        'Project type was unclear, so BriefReady used the Website checklist. You can switch it above.',
    };
  return { domain: top.domain, confidence: 'high', matchedSignals: top.matchedSignals };
}
