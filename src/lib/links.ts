import type { AnalysisQuestion, Priority } from './types';

export interface ShareLinks {
  message: string;
  fullMessage: string;
  whatsapp: string;
  email: string;
  shortened: boolean;
}

function groupedMessage(questions: AnalysisQuestion[]): string {
  const priorities: Priority[] = ['P1', 'P2', 'P3'];
  const lines = ['Hello, I have a few questions before we start:'];
  let number = 1;
  for (const priority of priorities) {
    const group = questions.filter((question) => question.priority === priority);
    if (group.length === 0) continue;
    lines.push('', `${priority} questions`);
    for (const question of group) {
      lines.push(`${number}. ${question.text}`);
      number += 1;
    }
  }
  return lines.join('\n');
}

export function buildShareLinks(questions: AnalysisQuestion[]): ShareLinks {
  const fullMessage = groupedMessage(questions);
  let message = fullMessage;
  let shortened = false;
  const emailUrl = (body: string) =>
    `mailto:?subject=${encodeURIComponent('Questions before we start: Website')}&body=${encodeURIComponent(body)}`;
  if (
    `https://wa.me/?text=${encodeURIComponent(fullMessage)}`.length > 2000 ||
    emailUrl(fullMessage).length > 2000
  ) {
    const highPriority = questions.filter((question) => question.priority !== 'P3');
    message = `${groupedMessage(highPriority)}\n\n(more questions to follow)`;
    shortened = true;
  }
  return {
    message,
    fullMessage,
    whatsapp: `https://wa.me/?text=${encodeURIComponent(message)}`,
    email: emailUrl(message),
    shortened,
  };
}
