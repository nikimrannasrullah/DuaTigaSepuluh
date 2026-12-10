import { z } from 'zod';
import { QUESTION_CATEGORIES } from '@dts/shared';

const difficulty = z.enum(['easy', 'medium', 'hard']);

/** One question as used by the admin API and import/export files. Category is referenced by name. */
export const questionInput = z
  .object({
    category: z.string().min(1).max(60),
    type: z.enum(['multiple_choice', 'true_false', 'numeric', 'text']),
    difficulty,
    language: z.string().min(2).max(8).default('en'),
    text: z.string().min(5).max(300),
    choices: z.array(z.string().min(1).max(120)).min(2).max(6).optional(),
    answer: z.union([z.number(), z.boolean(), z.array(z.string().min(1).max(80)).min(1).max(10)]),
    tolerance: z.number().min(0).optional().nullable(),
    unit: z.string().max(30).optional().nullable(),
    explanation: z.string().max(400).optional().nullable(),
    active: z.boolean().default(true),
  })
  .superRefine((q, ctx) => {
    const bad = (message: string) => ctx.addIssue({ code: z.ZodIssueCode.custom, message });
    if (q.type === 'multiple_choice') {
      if (!q.choices) bad('Multiple choice questions need choices.');
      else if (!Number.isInteger(q.answer) || (q.answer as number) < 0 || (q.answer as number) >= q.choices.length) bad('Answer must be the index of the correct choice.');
    }
    if (q.type === 'true_false' && typeof q.answer !== 'boolean') bad('True/false answer must be true or false.');
    if (q.type === 'numeric' && typeof q.answer !== 'number') bad('Numeric answer must be a number.');
    if (q.type === 'text' && !Array.isArray(q.answer)) bad('Text answer must be a list of accepted answers.');
  });

export type QuestionInput = z.infer<typeof questionInput>;

export const wordInput = z.object({
  word: z.string().min(2).max(40),
  difficulty,
  category: z.string().max(40).optional().nullable(),
  hint: z.string().trim().max(80).optional().nullable().transform((v) => v || null),
  language: z.string().min(2).max(8).default('en'),
  active: z.boolean().default(true),
});

export type WordInput = z.infer<typeof wordInput>;

export const DEFAULT_CATEGORIES = QUESTION_CATEGORIES;
