import type { ProjectDomain } from './types';

export interface SharePayload {
  requestText: string;
  domain: ProjectDomain;
  briefEdits: Record<string, string>;
  checklist: unknown[];
  questionEdits: Record<string, string>;
  selectedQuestionIds: string[];
}
const DOMAINS = new Set<ProjectDomain>(['website', 'mobile_app', 'web_app_saas', 'ai_automation']);
export function encodeSharePayload(payload: SharePayload): string {
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return `#brief=${btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`;
}
export function decodeSharePayload(hash: string): SharePayload | null {
  try {
    const encoded = hash.startsWith('#brief=') ? hash.slice(7) : '';
    if (!encoded || !/^[A-Za-z0-9_-]+$/u.test(encoded)) return null;
    const binary = atob(
      encoded.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (encoded.length % 4)) % 4)
    );
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const value: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    if (!value || typeof value !== 'object') return null;
    const p = value as Partial<SharePayload>;
    const allowed = new Set([
      'requestText',
      'domain',
      'briefEdits',
      'checklist',
      'questionEdits',
      'selectedQuestionIds',
    ]);
    if (Object.keys(value).some((key) => !allowed.has(key))) return null;
    if (
      typeof p.requestText !== 'string' ||
      !DOMAINS.has(p.domain as ProjectDomain) ||
      !Array.isArray(p.checklist) ||
      !Array.isArray(p.selectedQuestionIds) ||
      !p.briefEdits ||
      !p.questionEdits
    )
      return null;
    return p as SharePayload;
  } catch {
    return null;
  }
}
