/** Compact authoring format for built-in questions. d: e = easy, m = medium, h = hard. */
export type D = 'e' | 'm' | 'h';
export type QuestionRow =
  | [type: 'mc', d: D, text: string, choicesCorrectFirst: string[], explanation?: string]
  | [type: 'tf', d: D, text: string, answer: boolean, explanation?: string]
  | [type: 'num', d: D, text: string, answer: number, tolerance: number, unit: string, explanation?: string]
  | [type: 'txt', d: D, text: string, accepted: string[], explanation?: string];

export type QuestionBank = Record<string, QuestionRow[]>;
