export const PROJECT_DOMAINS = ['website', 'mobile_app', 'web_app_saas', 'ai_automation'] as const;
export type ProjectDomain = (typeof PROJECT_DOMAINS)[number];

export type DecisionId =
  | 'deliverable_type'
  | 'work_type'
  | 'pages_structure'
  | 'functionality'
  | 'timeline'
  | 'content_provider'
  | 'visual_style'
  | 'audience_purpose'
  | 'definition_of_done'
  | 'budget'
  | 'hosting_domain'
  | 'platforms'
  | 'publishing'
  | 'screens_navigation'
  | 'offline_notifications'
  | 'backend_integration'
  | 'design_assets'
  | 'authentication_roles'
  | 'workflows_dashboard'
  | 'database_model'
  | 'billing'
  | 'integrations'
  | 'hosting_deployment'
  | 'security_privacy'
  | 'automation_goal'
  | 'data_sources'
  | 'model_constraints'
  | 'evaluation'
  | 'human_review'
  | 'data_handling'
  | 'integration_target';

export type Priority = 'P1' | 'P2' | 'P3';
export type DecisionStatus = 'Confirmed' | 'Unclear' | 'Missing';
export type CandidateLabel = Exclude<DecisionStatus, 'Missing'>;
export type CandidateSource = 'model' | 'local' | 'radar';
export type ReviewSource = 'ai' | 'local';
export type Label = 'Confirmed' | 'Unclear' | 'Missing';

export interface CandidateItem {
  decisionId: DecisionId;
  label: CandidateLabel;
  quote: string;
  source: CandidateSource;
}

export interface Evidence {
  quote: string;
  startOffset: number;
  endOffset: number;
  source: CandidateSource;
}

export interface DecisionResult {
  id: DecisionId;
  label: string;
  priority: Priority;
  status: DecisionStatus;
  evidence: Evidence[];
  risk: string | null;
  conflict: boolean;
  whyItMatters: string;
}

export interface AnalysisBriefField {
  decisionId: DecisionId;
  label: string;
  value: string;
  confirmed: boolean;
}

export interface ChecklistItem {
  decisionId: DecisionId;
  label: string;
  value: string;
}

export interface AnalysisQuestion {
  decisionId: DecisionId;
  priority: Priority;
  text: string;
}

export interface AnalysisResult {
  domain: ProjectDomain;
  canonicalText: string;
  source: ReviewSource;
  decisions: DecisionResult[];
  counts: { confirmed: number; unclear: number; missing: number };
  score: number;
  verdict: 'Not ready to quote' | 'Needs clarification' | 'Nearly ready' | 'Ready to quote';
  gateApplied: boolean;
  blockingP1: string[];
  brief: AnalysisBriefField[];
  checklist: ChecklistItem[];
  questions: AnalysisQuestion[];
  verifiedQuoteCount: number;
  rejectedModelItemsCount: number;
  notices: string[];
}

export interface SanitizedInput {
  text: string;
  notices: string[];
}

export type SanitizeResult =
  | { ok: true; value: SanitizedInput }
  | { ok: false; code: 'EMPTY' | 'GIBBERISH' | 'TOO_LONG'; message: string; excess?: number };

export type ValidationResult =
  | {
      ok: true;
      sanitizedText: string;
      notices: string[];
      isNonEnglishWarning: boolean;
      injectionDetectedNote: boolean;
    }
  | { ok: false; code: 'INVALID_INPUT' | 'TEXT_TOO_LONG'; message: string; excess?: number };

export interface ReviewItem {
  id: string;
  decisionId: DecisionId;
  decisionLabel: string;
  label: Label;
  quote: string | null;
  startOffset: number | null;
  endOffset: number | null;
  risk: string | null;
  isConflict?: boolean;
  source: 'gemini' | 'lexicon' | 'taxonomy' | 'fallback';
  evidence?: Evidence[];
}

export interface BriefField {
  decisionId: DecisionId;
  label: string;
  value: string;
  isConfirmed: boolean;
  quote: string | null;
}

export interface ClientQuestion {
  id: string;
  priority: Priority;
  decisionId: DecisionId;
  question: string;
  resolvesLabel: string;
}

export interface ClarityBreakdown {
  score: number;
  verdict: 'Not ready to quote' | 'Needs clarification' | 'Nearly ready' | 'Ready to quote';
  confirmedCount: number;
  unclearCount: number;
  missingCount: number;
  totalDecisions: number;
  p1GateTriggered: boolean;
}

export interface ReviewResponse {
  domain: ProjectDomain;
  sourceMode: 'ai' | 'fallback';
  fallbackReason?: string;
  isNonEnglishWarning: boolean;
  injectionDetectedNote: boolean;
  sanitizedText: string;
  items: ReviewItem[];
  brief: BriefField[];
  checklist: { id: string; label: string; confirmed: boolean; quote: string | null }[];
  questions: ClientQuestion[];
  clarity: ClarityBreakdown;
  stats: { verifiedQuotesCount: number; totalQuotedItems: number; rejectedModelItemsCount: number };
}
