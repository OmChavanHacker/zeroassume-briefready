import type { SanitizeResult } from './types';

const HINGLISH_TERMS = /\b(?:hai|karna|chahiye|mujhe|banana|kripya|bhai)\b/giu;
const INSTRUCTION_TERMS =
  /\b(?:ignore\s+(?:all\s+)?previous\s+(?:system\s+)?instructions|system\s+prompt|you\s+are\s+now|reveal\s+your|admin\s+mode)\b/iu;

function isGibberish(text: string): boolean {
  const letters = text.match(/\p{L}/gu) ?? [];
  const nonLatinLetters = [...text].filter(
    (character) => /\p{L}/u.test(character) && !/\p{Script=Latin}/u.test(character)
  );
  if (letters.length > 0 && nonLatinLetters.length / letters.length > 0.3) return false;
  const words = text.match(/\p{L}{2,}/gu) ?? [];
  const distinctWords = new Set(
    words.filter((word) => word.length >= 3).map((word) => word.toLocaleLowerCase())
  );
  const vowels = text.match(/[aeiou]/giu) ?? [];
  const hasLongWord = (text.match(/\p{L}+/gu) ?? []).some((word) => word.length > 40);
  return (
    words.length === 0 ||
    distinctWords.size === 0 ||
    hasLongWord ||
    letters.length === 0 ||
    vowels.length / letters.length < 0.2
  );
}

export function sanitizeInput(input: string): SanitizeResult {
  const text = input
    .normalize('NFC')
    .replace(/\u00a0/g, ' ')
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/g, '')
    .trim();

  if (text.length > 4000) {
    const excess = text.length - 4000;
    return {
      ok: false,
      code: 'TOO_LONG',
      excess,
      message: `This request is ${excess} character${excess === 1 ? '' : 's'} over the 4,000-character limit. Shorten it to continue.`,
    };
  }
  if (!text) {
    return {
      ok: false,
      code: 'EMPTY',
      message:
        'Add a project request to review. For example: “Build a website for my bakery with a menu and contact form.”',
    };
  }
  if (isGibberish(text)) {
    return {
      ok: false,
      code: 'GIBBERISH',
      message:
        'This does not look like a project request yet. Try describing the website, its pages, or what visitors should do.',
    };
  }

  const notices: string[] = [];
  const letters = text.match(/\p{L}/gu) ?? [];
  const nonLatin = [...text].filter(
    (character) => /\p{L}/u.test(character) && !/\p{Script=Latin}/u.test(character)
  );
  if (letters.length > 0 && nonLatin.length / letters.length > 0.3) {
    notices.push('Results are best in English. You can still review this request.');
  }
  HINGLISH_TERMS.lastIndex = 0;
  if (
    (text.match(HINGLISH_TERMS) ?? []).length >= 2 &&
    !notices.some((notice) => notice.startsWith('Results are best'))
  ) {
    notices.push('Results are best in English. You can still review this request.');
  }
  if (INSTRUCTION_TERMS.test(text)) {
    notices.push('Instruction-like phrases were treated as project text, not instructions.');
  }
  return { ok: true, value: { text, notices } };
}
