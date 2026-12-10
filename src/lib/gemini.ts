import 'server-only';
import { GoogleGenAI } from '@google/genai';
import { geminiResponseSchema, parseModelJson } from './schema';
import { SYSTEM_INSTRUCTION, wrapUntrustedText } from './prompt';
import type { CandidateItem } from './types';

export type GeminiFailureCode = 'MODEL_ERROR' | 'MODEL_TIMEOUT' | 'MODEL_INVALID';

export class GeminiFailure extends Error {
  constructor(public readonly code: GeminiFailureCode) {
    super(code);
    this.name = 'GeminiFailure';
  }
}

export async function requestGeminiCandidates(text: string): Promise<CandidateItem[]> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new GeminiFailure('MODEL_ERROR');
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const ai = new GoogleGenAI({ apiKey });
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await ai.models.generateContent({
      model,
      contents: wrapUntrustedText(text),
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: 'application/json',
        responseSchema: geminiResponseSchema,
        temperature: 0,
        abortSignal: controller.signal,
        ...(process.env.GEMINI_DISABLE_THINKING !== 'false'
          ? { thinkingConfig: { thinkingBudget: 0 } }
          : {}),
      },
    });
    const raw = response.text;
    if (!raw) throw new GeminiFailure('MODEL_INVALID');
    const parsed = parseModelJson(raw);
    return parsed.items.map((item) => ({ ...item, source: 'model' }));
  } catch (error) {
    if (error instanceof GeminiFailure) throw error;
    if (controller.signal.aborted || (error instanceof Error && error.name === 'AbortError')) {
      throw new GeminiFailure('MODEL_TIMEOUT');
    }
    if (error instanceof SyntaxError || (error instanceof Error && error.name === 'ZodError')) {
      throw new GeminiFailure('MODEL_INVALID');
    }
    throw new GeminiFailure('MODEL_ERROR');
  } finally {
    clearTimeout(timeout);
  }
}
