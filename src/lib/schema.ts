import { Type } from '@google/genai';
import { z } from 'zod';
import { TAXONOMY } from './taxonomy';
import type { DecisionId } from './types';

const decisionIds = TAXONOMY.map((decision) => decision.id) as [DecisionId, ...DecisionId[]];
const LABELS = ['Confirmed', 'Unclear'] as const;
const MAX_ITEMS = 25;

const candidateFields = {
  decisionId: {
    validator: z.enum(decisionIds),
    schema: { type: Type.STRING, enum: decisionIds },
  },
  label: {
    validator: z.enum(LABELS),
    schema: { type: Type.STRING, enum: LABELS },
  },
  quote: {
    validator: z.string().min(1).max(400),
    schema: { type: Type.STRING, minLength: '1', maxLength: '400' },
  },
} as const;

export const AnalyzeRequestSchema = z
  .object({
    text: z.string(),
    domain: z.enum(['website', 'mobile_app', 'web_app_saas', 'ai_automation']).optional(),
  })
  .strict();

type FieldDefinitions = typeof candidateFields;

const candidateShape = Object.fromEntries(
  Object.entries(candidateFields).map(([key, field]) => [key, field.validator])
) as { [Key in keyof FieldDefinitions]: FieldDefinitions[Key]['validator'] };

const candidateProperties = Object.fromEntries(
  Object.entries(candidateFields).map(([key, field]) => [key, field.schema])
);

export const GeminiCandidateSchema = z.object(candidateShape).strict();
export const candidateSchema = GeminiCandidateSchema;

export const modelResponseSchema = z
  .object({
    items: z.array(GeminiCandidateSchema).max(MAX_ITEMS),
  })
  .strict();

export type ModelResponse = z.infer<typeof modelResponseSchema>;

export const geminiResponseSchema = {
  type: Type.OBJECT,
  properties: {
    items: {
      type: Type.ARRAY,
      maxItems: String(MAX_ITEMS),
      items: {
        type: Type.OBJECT,
        properties: candidateProperties,
        required: Object.keys(candidateFields),
        propertyOrdering: Object.keys(candidateFields),
      },
    },
  },
  required: ['items'],
  propertyOrdering: ['items'],
};

export function parseModelJson(raw: string): ModelResponse {
  const stripped = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '');
  const parsed: unknown = JSON.parse(stripped);
  return modelResponseSchema.parse(parsed);
}
