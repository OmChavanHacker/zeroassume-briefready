import type { AnalysisResult } from './types';
export function buildMarkdownExport(
  analysis: AnalysisResult,
  edits: Record<string, string> = {}
): string {
  const domain = analysis.domain.replaceAll('_', ' / ');
  const lines = [
    `# BriefReady Project Brief`,
    '',
    `**Domain:** ${domain}`,
    `**Clarity Score:** ${analysis.score}/100`,
    `**Verdict:** ${analysis.verdict}`,
    `**C / U / M:** ${analysis.counts.confirmed} / ${analysis.counts.unclear} / ${analysis.counts.missing}`,
    '',
    '## Brief',
    '',
    '| Decision | Value | Evidence |',
    '|---|---|---|',
  ];
  for (const field of analysis.brief) {
    const decision = analysis.decisions.find((d) => d.id === field.decisionId);
    const value = edits[field.decisionId] ?? field.value;
    const edited = edits[field.decisionId] !== undefined ? ' *(user-edited)*' : '';
    lines.push(
      `| ${field.label} | ${value}${edited} | ${decision?.status === 'Confirmed' ? decision.evidence.map((e) => `“${e.quote}”`).join('; ') || 'Verified' : 'To be confirmed'} |`
    );
  }
  lines.push('', '## Deliverables Checklist', '');
  for (const item of analysis.checklist) lines.push(`- [ ] **${item.label}:** ${item.value}`);
  lines.push('', '## Client Questions', '');
  for (const priority of ['P1', 'P2', 'P3'] as const) {
    const group = analysis.questions.filter((q) => q.priority === priority);
    if (!group.length) continue;
    lines.push(`### ${priority}`, '');
    for (const question of group) lines.push(`- ${question.text}`);
    lines.push('');
  }
  return lines.join('\n');
}
