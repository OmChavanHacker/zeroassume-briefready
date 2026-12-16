import type { AnalysisResult } from './types';

export function escapeMarkdown(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/([\\`*_{}\[\]()#+!|~\-])/g, '\\$1')
    .replace(/\r\n|\r|\n/g, '<br>');
}

export function buildMarkdownExport(
  analysis: AnalysisResult,
  edits: Record<string, string> = {}
): string {
  const domain = escapeMarkdown(analysis.domain.replaceAll('_', ' / '));
  const lines = [
    '# BriefReady Project Brief',
    '',
    `**Domain:** ${domain}`,
    `**Clarity Score:** ${analysis.score}/100`,
    `**Verdict:** ${analysis.verdict}`,
    `**C / U / M:** ${analysis.counts.confirmed} / ${analysis.counts.unclear} / ${analysis.counts.missing}`,
    '',
    '## Original Request',
    '',
    escapeMarkdown(analysis.canonicalText),
    '',
    '## Brief',
    '',
    '| Decision | Value | Evidence |',
    '|---|---|---|',
  ];
  for (const field of analysis.brief) {
    const decision = analysis.decisions.find((item) => item.id === field.decisionId);
    const rawValue = edits[field.decisionId] ?? field.value;
    const value = escapeMarkdown(rawValue);
    const edited = edits[field.decisionId] !== undefined ? ' *(user-edited)*' : '';
    const evidence =
      decision?.status === 'Confirmed'
        ? decision.evidence.map((item) => `“${escapeMarkdown(item.quote)}”`).join('; ') ||
          'Verified'
        : 'To be confirmed';
    lines.push(`| ${escapeMarkdown(field.label)} | ${value}${edited} | ${evidence} |`);
  }
  lines.push('', '## Deliverables Checklist', '');
  for (const item of analysis.checklist) {
    lines.push(`- [ ] **${escapeMarkdown(item.label)}:** ${escapeMarkdown(item.value)}`);
  }
  lines.push('', '## Client Questions', '');
  for (const priority of ['P1', 'P2', 'P3'] as const) {
    const group = analysis.questions.filter((question) => question.priority === priority);
    if (!group.length) continue;
    lines.push(`### ${priority}`, '');
    for (const question of group) lines.push(`- ${escapeMarkdown(question.text)}`);
    lines.push('');
  }
  return lines.join('\n');
}
