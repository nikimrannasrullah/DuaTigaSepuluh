import { describe, expect, it } from 'vitest';
import { formatNumber, isYearQuestion } from '@dts/shared';
import { correctAnswerText } from './brain-battle/scoring.js';

describe('year formatting', () => {
  it('spots year questions', () => {
    expect(isYearQuestion('In which year did the Second World War begin?', '')).toBe(true);
    expect(isYearQuestion('In what year was the Great Pyramid finished?', 'BC')).toBe(true);
    expect(isYearQuestion("How many years did the Hundred Years' War last?", 'years')).toBe(false);
    expect(isYearQuestion('How far is the Moon?', 'km')).toBe(false);
  });
  it('shows years without a thousands separator', () => {
    expect(formatNumber(1939, { year: true })).toBe('1939');
    expect(formatNumber(384400)).toBe('384,400');
    expect(formatNumber(1939)).toBe('1,939');
  });
  it('Brain Battle answer text', () => {
    const q = { id: 'x', type: 'numeric', text: 'In which year did the Second World War begin?', category: 'History', difficulty: 'easy', answer: 1939, unit: '' } as const;
    expect(correctAnswerText(q as any)).toBe('1939');
    expect(correctAnswerText({ ...q, text: 'How far is the Moon?', answer: 384400, unit: 'km' } as any)).toBe('384,400 km');
  });
});
