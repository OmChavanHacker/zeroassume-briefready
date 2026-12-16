import { describe, expect, it } from 'vitest';
import { detectProjectDomain } from '../src/lib/domainDetector';
import { runLocalFallback, runLocalReview } from '../src/lib/fallback';
import { encodeSharePayload, decodeSharePayload } from '../src/lib/shareLink';
import { buildMarkdownExport } from '../src/lib/exportDoc';

describe('multi-domain and share improvements', () => {
  it('detects each project family and explains ambiguous fallback', () => {
    expect(detectProjectDomain('iOS and Android app for Play Store').domain).toBe('mobile_app');
    expect(detectProjectDomain('SaaS with tenants, RBAC and billing dashboard').domain).toBe(
      'web_app_saas'
    );
    expect(detectProjectDomain('LLM chatbot with RAG workflow').domain).toBe('ai_automation');
    expect(detectProjectDomain('Build a modern website').domain).toBe('website');
    expect(detectProjectDomain('Make a thing').notice).toContain('unclear');
  });
  it('uses domain questions and flags exact Hinglish evidence and semantic conflicts', () => {
    const mobile = runLocalFallback('Make an iOS Android app for Play Store', 'test', 'mobile_app');
    expect(mobile.questions.some((q) => /platform|app store/i.test(q.question))).toBe(true);
    const ai = runLocalFallback(
      'Create an AI automation agent for an internal task',
      'test',
      'ai_automation'
    );
    expect(ai.questions.some((q) => /data sources/i.test(q.question))).toBe(true);
    const vague = runLocalFallback('Build a website jaldi, thoda sa', 'test');
    expect(vague.items.some((i) => i.quote === 'jaldi' && i.label === 'Unclear')).toBe(true);
    const conflict = runLocalReview(
      'No login needed but provide a personalised dashboard',
      'web_app_saas'
    );
    const decision = conflict.analysis?.decisions.find((i) => i.id === 'authentication_roles');
    expect(decision?.status).toBe('Unclear');
    expect(decision?.evidence.map((e) => e.quote)).toEqual(
      expect.arrayContaining(['No login', 'personalised dashboard'])
    );
  });
  it('keeps the clarity formula and P1 gate consistent across all taxonomies', () => {
    for (const domain of ['website', 'mobile_app', 'web_app_saas', 'ai_automation'] as const) {
      const result = runLocalReview('A project request with no decisions stated.', domain).analysis;
      expect(result).not.toBeNull();
      expect(result!.score).toBe(
        Math.round(
          (100 * result!.counts.confirmed) /
            (result!.counts.confirmed + result!.counts.unclear + result!.counts.missing)
        )
      );
      expect(result!.gateApplied).toBe(true);
      expect(result!.blockingP1.length).toBeGreaterThan(0);
    }
  });
  it('round-trips fragment payloads and emits client-ready markdown', () => {
    const payload = {
      v: 1 as const,
      text: 'Build a website café',
      domain: 'website' as const,
      edits: { budget: JSON.stringify({ b: 'User edit', s: true }) },
    };
    expect(decodeSharePayload(encodeSharePayload(payload))).toEqual(payload);
    expect(decodeSharePayload('#brief=not%valid')).toBeNull();
    const forged = btoa(JSON.stringify({ ...payload, quotes: ['unverified quote'] }))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/g, '');
    expect(decodeSharePayload(`#brief=${forged}`)).toBeNull();
    expect(decodeSharePayload(`#brief=${'A'.repeat(20_001)}`)).toBeNull();

    const fragmentFor = (value: unknown) => {
      const encoded = btoa(JSON.stringify(value))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/g, '');
      return `#brief=${encoded}`;
    };
    expect(decodeSharePayload(fragmentFor({ ...payload, v: 2 }))).toBeNull();
    expect(
      decodeSharePayload(fragmentFor({ ...payload, edits: { not_a_taxonomy_id: 'forged' } }))
    ).toBeNull();
    expect(
      decodeSharePayload(
        fragmentFor(
          JSON.parse('{"v":1,"domain":"website","text":"ok","edits":{"__proto__":"polluted"}}')
        )
      )
    ).toBeNull();
    const result = runLocalReview('Build a modern website quickly');
    if (!result.analysis) throw new Error('review should be valid');
    const document = buildMarkdownExport(result.analysis, {});
    expect(document).toContain('Clarity Score');
    expect(document).toContain('To be confirmed');
    expect(document).toContain('### P1');
    const unsafe = runLocalReview('Build website with <script>alert(1)</script> | `inline`');
    if (!unsafe.analysis) throw new Error('unsafe sample request should be reviewable');
    const escaped = buildMarkdownExport(unsafe.analysis, { visual_style: '<script> | `text`' });
    expect(escaped).toContain('&lt;script&gt;');
    expect(escaped).toContain('\\|');
    expect(escaped).toContain('\\`');
  });
});
