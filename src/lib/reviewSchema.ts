import { z } from 'zod';
import { DOMAIN_TAXONOMIES } from './taxonomy';
import type { DecisionId } from './types';

const decisionIds = [
  ...new Set(Object.values(DOMAIN_TAXONOMIES).flatMap((taxonomy) => taxonomy.map((d) => d.id))),
] as [DecisionId, ...DecisionId[]];
const itemSchema = z
  .object({
    id: z.string(),
    decisionId: z.enum(decisionIds),
    decisionLabel: z.string(),
    label: z.enum(['Confirmed', 'Unclear', 'Missing']),
    quote: z.string().nullable(),
    startOffset: z.number().int().nonnegative().nullable(),
    endOffset: z.number().int().positive().nullable(),
    risk: z.string().nullable(),
    isConflict: z.boolean().optional(),
    source: z.enum(['gemini', 'lexicon', 'taxonomy', 'fallback']),
    evidence: z
      .array(
        z
          .object({
            quote: z.string(),
            startOffset: z.number().int().nonnegative(),
            endOffset: z.number().int().positive(),
            source: z.enum(['model', 'local', 'radar']),
          })
          .strict()
      )
      .optional(),
  })
  .strict();

export const reviewResponseSchema = z
  .object({
    domain: z.enum(['website', 'mobile_app', 'web_app_saas', 'ai_automation']).default('website'),
    sourceMode: z.enum(['ai', 'fallback']),
    fallbackReason: z.string().optional(),
    isNonEnglishWarning: z.boolean(),
    injectionDetectedNote: z.boolean(),
    sanitizedText: z.string(),
    items: z.array(itemSchema),
    brief: z.array(
      z
        .object({
          decisionId: z.enum(decisionIds),
          label: z.string(),
          value: z.string(),
          isConfirmed: z.boolean(),
          quote: z.string().nullable(),
        })
        .strict()
    ),
    checklist: z.array(
      z
        .object({
          id: z.enum(decisionIds),
          label: z.string(),
          confirmed: z.boolean(),
          quote: z.string().nullable(),
        })
        .strict()
    ),
    questions: z.array(
      z
        .object({
          id: z.string(),
          priority: z.enum(['P1', 'P2', 'P3']),
          decisionId: z.enum(decisionIds),
          question: z.string(),
          resolvesLabel: z.string(),
        })
        .strict()
    ),
    clarity: z
      .object({
        score: z.number().int().min(0).max(100),
        verdict: z.enum([
          'Not ready to quote',
          'Needs clarification',
          'Nearly ready',
          'Ready to quote',
        ]),
        confirmedCount: z.number().int().nonnegative(),
        unclearCount: z.number().int().nonnegative(),
        missingCount: z.number().int().nonnegative(),
        totalDecisions: z.number().int().positive(),
        p1GateTriggered: z.boolean(),
      })
      .strict(),
    stats: z
      .object({
        verifiedQuotesCount: z.number().int().nonnegative(),
        totalQuotedItems: z.number().int().nonnegative(),
        rejectedModelItemsCount: z.number().int().nonnegative(),
      })
      .strict(),
  })
  .strict()
  .superRefine((review, context) => {
    const byId = new Map(review.items.map((item) => [item.decisionId, item]));
    const taxonomy = DOMAIN_TAXONOMIES[review.domain];
    if (
      byId.size !== taxonomy.length ||
      review.items.length !== taxonomy.length ||
      review.brief.length !== taxonomy.length
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['items'],
        message: 'Every decision must appear exactly once.',
      });
    }

    let confirmed = 0;
    let unclear = 0;
    let missing = 0;
    for (const [index, item] of review.items.entries()) {
      if (item.label === 'Confirmed') confirmed += 1;
      if (item.label === 'Unclear') unclear += 1;
      if (item.label === 'Missing') missing += 1;
      const hasEvidence =
        item.quote !== null && item.startOffset !== null && item.endOffset !== null;
      if (item.label === 'Missing' ? hasEvidence : !hasEvidence) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['items', index],
          message: 'Evidence must be present only for confirmed or unclear decisions.',
        });
        continue;
      }
      if (
        hasEvidence &&
        (item.startOffset! >= item.endOffset! ||
          item.endOffset! > review.sanitizedText.length ||
          review.sanitizedText.slice(item.startOffset!, item.endOffset!) !== item.quote)
      ) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['items', index],
          message: 'Evidence offsets must pin the exact quote.',
        });
      }
      for (const evidence of item.evidence ?? []) {
        if (
          evidence.startOffset >= evidence.endOffset ||
          evidence.endOffset > review.sanitizedText.length ||
          review.sanitizedText.slice(evidence.startOffset, evidence.endOffset) !== evidence.quote
        ) {
          context.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['items', index, 'evidence'],
            message: 'Evidence offsets must pin exact quotes.',
          });
        }
      }
    }

    if (
      confirmed !== review.clarity.confirmedCount ||
      unclear !== review.clarity.unclearCount ||
      missing !== review.clarity.missingCount ||
      review.clarity.totalDecisions !== taxonomy.length
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['clarity'],
        message: 'Clarity counts must match the decision set.',
      });
    }

    for (const [index, field] of review.brief.entries()) {
      const item = byId.get(field.decisionId);
      const confirmedItem = item?.label === 'Confirmed';
      if (
        field.isConfirmed !== confirmedItem ||
        field.quote !== (confirmedItem ? (item?.quote ?? null) : null) ||
        (!confirmedItem && field.value !== 'To be confirmed')
      ) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['brief', index],
          message: 'Brief evidence must come only from confirmed decisions.',
        });
      }
    }

    for (const [index, entry] of review.checklist.entries()) {
      const item = byId.get(entry.id);
      const confirmedItem = item?.label === 'Confirmed';
      if (
        entry.confirmed !== confirmedItem ||
        entry.quote !== (confirmedItem ? (item?.quote ?? null) : null)
      ) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['checklist', index],
          message: 'Checklist evidence must come only from confirmed decisions.',
        });
      }
    }
  });
