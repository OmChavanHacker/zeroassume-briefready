import { z } from 'zod';
import { TAXONOMY } from './taxonomy';
import type { DecisionId } from './types';

const decisionIds = TAXONOMY.map((decision) => decision.id) as [DecisionId, ...DecisionId[]];

export const analysisResultSchema = z
  .object({
    canonicalText: z.string(),
    source: z.enum(['ai', 'local']),
    decisions: z
      .array(
        z
          .object({
            id: z.enum(decisionIds),
            label: z.string(),
            priority: z.enum(['P1', 'P2', 'P3']),
            status: z.enum(['Confirmed', 'Unclear', 'Missing']),
            evidence: z.array(
              z
                .object({
                  quote: z.string(),
                  startOffset: z.number().int().nonnegative(),
                  endOffset: z.number().int().positive(),
                  source: z.enum(['model', 'local', 'radar']),
                })
                .strict()
            ),
            risk: z.string().nullable(),
            conflict: z.boolean(),
            whyItMatters: z.string(),
          })
          .strict()
      )
      .length(11),
    counts: z
      .object({
        confirmed: z.number().int().nonnegative(),
        unclear: z.number().int().nonnegative(),
        missing: z.number().int().nonnegative(),
      })
      .strict(),
    score: z.number().int().min(0).max(100),
    verdict: z.enum([
      'Not ready to quote',
      'Needs clarification',
      'Nearly ready',
      'Ready to quote',
    ]),
    gateApplied: z.boolean(),
    blockingP1: z.array(z.string()),
    brief: z
      .array(
        z
          .object({
            decisionId: z.enum(decisionIds),
            label: z.string(),
            value: z.string(),
            confirmed: z.boolean(),
          })
          .strict()
      )
      .length(11),
    checklist: z.array(
      z
        .object({
          decisionId: z.enum(decisionIds),
          label: z.string(),
          value: z.string(),
        })
        .strict()
    ),
    questions: z.array(
      z
        .object({
          decisionId: z.enum(decisionIds),
          priority: z.enum(['P1', 'P2', 'P3']),
          text: z.string(),
        })
        .strict()
    ),
    verifiedQuoteCount: z.number().int().nonnegative(),
    rejectedModelItemsCount: z.number().int().nonnegative(),
    notices: z.array(z.string()),
  })
  .strict()
  .superRefine((analysis, context) => {
    const counted = analysis.counts.confirmed + analysis.counts.unclear + analysis.counts.missing;
    if (counted !== 11) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['counts'],
        message: 'Decision counts must sum to 11.',
      });
    }
    for (const decision of analysis.decisions) {
      if (decision.status === 'Missing' && decision.evidence.length > 0) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['decisions'],
          message: 'Missing decisions cannot contain evidence.',
        });
      }
      for (const evidence of decision.evidence) {
        if (
          evidence.startOffset >= evidence.endOffset ||
          evidence.endOffset > analysis.canonicalText.length ||
          analysis.canonicalText.slice(evidence.startOffset, evidence.endOffset) !== evidence.quote
        ) {
          context.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['decisions'],
            message: 'Evidence offsets must pin the exact quote.',
          });
        }
      }
    }
  });
