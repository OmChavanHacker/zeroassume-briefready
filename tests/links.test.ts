import { describe, expect, it } from 'vitest';
import { buildShareLinks } from '../src/lib/links';

describe('share link builders', () => {
  it('encodes grouped questions for WhatsApp and email', () => {
    const links = buildShareLinks([
      { decisionId: 'timeline', priority: 'P1', text: 'By what date does it need to be live?' },
      { decisionId: 'budget', priority: 'P2', text: 'What is your budget range?' },
    ]);
    expect(links.whatsapp).toContain('https://wa.me/?text=');
    expect(links.email).toContain('mailto:?subject=');
    expect(decodeURIComponent(links.whatsapp)).toContain('P1 questions');
    expect(decodeURIComponent(links.email)).toContain('By what date does it need to be live?');
  });

  it('shortens an oversized share message by omitting P3 questions', () => {
    const links = buildShareLinks([
      { decisionId: 'timeline', priority: 'P1', text: 'P1 question' },
      { decisionId: 'budget', priority: 'P2', text: 'P2 question' },
      { decisionId: 'hosting_domain', priority: 'P3', text: 'A question '.repeat(800) },
    ]);
    expect(links.shortened).toBe(true);
    expect(links.message).toContain('(more questions to follow)');
    expect(links.message).not.toContain('A question');
    expect(links.fullMessage).toContain('A question');
  });
});
