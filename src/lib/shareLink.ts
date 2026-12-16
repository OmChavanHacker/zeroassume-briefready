import { z } from 'zod';
import { getTaxonomy } from './taxonomy';
import { PROJECT_DOMAINS, type ProjectDomain } from './types';

export const MAX_SHARE_FRAGMENT_LENGTH = 20_000;
export const MAX_SHARE_PAYLOAD_BYTES = 64 * 1024;

export interface SharePayload {
  v: 1;
  domain: ProjectDomain;
  text: string;
  edits: Record<string, string>;
}

function schemaForDomain(domain: ProjectDomain) {
  const allowedIds = new Set<string>(getTaxonomy(domain).map((decision) => decision.id));
  return z
    .object({
      v: z.literal(1),
      domain: z.enum(PROJECT_DOMAINS),
      text: z.string().min(1).max(4000),
      edits: z.record(z.string().max(500)).superRefine((edits, context) => {
        const keys = Object.keys(edits);
        if (keys.length > 40) {
          context.addIssue({ code: z.ZodIssueCode.custom, message: 'Too many share edits.' });
        }
        for (const key of keys) {
          if (
            !allowedIds.has(key) ||
            key === '__proto__' ||
            key === 'constructor' ||
            key === 'prototype'
          ) {
            context.addIssue({
              code: z.ZodIssueCode.custom,
              path: [key],
              message: 'Share edit key is not part of the active taxonomy.',
            });
          }
        }
      }),
    })
    .strict();
}

export function encodeSharePayload(payload: SharePayload): string {
  const parsed = schemaForDomain(payload.domain).safeParse(payload);
  if (!parsed.success)
    throw new TypeError('Share payload does not match the active domain schema.');
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  if (bytes.byteLength > MAX_SHARE_PAYLOAD_BYTES)
    throw new RangeError('Share payload exceeds 64 KB.');
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  const fragment = `#brief=${btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`;
  if (fragment.length > MAX_SHARE_FRAGMENT_LENGTH)
    throw new RangeError('Share link fragment exceeds 20,000 characters.');
  return fragment;
}

export function decodeSharePayload(hash: string): SharePayload | null {
  if (hash.length > MAX_SHARE_FRAGMENT_LENGTH) return null;
  try {
    const encoded = hash.startsWith('#brief=') ? hash.slice(7) : '';
    if (!encoded || !/^[A-Za-z0-9_-]+$/u.test(encoded)) return null;
    const binary = atob(
      encoded.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (encoded.length % 4)) % 4)
    );
    if (binary.length > MAX_SHARE_PAYLOAD_BYTES) return null;
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    const value: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
    const candidate = value as { domain?: unknown; edits?: unknown };
    if (typeof candidate.domain !== 'string') return null;
    const domain = PROJECT_DOMAINS.find((value) => value === candidate.domain);
    if (!domain) return null;
    if (!candidate.edits || typeof candidate.edits !== 'object' || Array.isArray(candidate.edits))
      return null;
    const allowedKeys = new Set<string>(getTaxonomy(domain).map((decision) => decision.id));
    if (Object.keys(candidate.edits).some((key) => !allowedKeys.has(key))) return null;
    const parsed = schemaForDomain(domain).safeParse(value);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
