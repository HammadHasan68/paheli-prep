import { describe, it, expect } from 'vitest';
import { checkPuzzleAnswer } from '@/features/puzzles/checkAnswer';
import { computeNextTopicLevel } from '@/features/puzzles/adaptive';

describe('Puzzle answer checking', () => {
  it('checks mcq and spot_bug case-insensitively', () => {
    expect(
      checkPuzzleAnswer({ type: 'mcq', userAnswer: ' O(log n) ', answerKey: 'O(log n)' })
    ).toBe('correct');
    expect(
      checkPuzzleAnswer({ type: 'spot_bug', userAnswer: 'Wrong', answerKey: 'Right' })
    ).toBe('incorrect');
  });

  it('checks fill_blank with accepted variants', () => {
    expect(
      checkPuzzleAnswer({
        type: 'fill_blank',
        userAnswer: 'FIFO',
        answerKey: 'First In First Out',
        acceptedVariants: ['fifo'],
      })
    ).toBe('correct');
  });

  it('checks order_steps in exact sequence', () => {
    expect(
      checkPuzzleAnswer({
        type: 'order_steps',
        userAnswer: ['Step A', 'Step B'],
        answerKey: ['Step A', 'Step B'],
      })
    ).toBe('correct');
    expect(
      checkPuzzleAnswer({
        type: 'order_steps',
        userAnswer: ['Step B', 'Step A'],
        answerKey: ['Step A', 'Step B'],
      })
    ).toBe('incorrect');
  });

  it('checks match_pairs', () => {
    expect(
      checkPuzzleAnswer({
        type: 'match_pairs',
        userAnswer: { Stack: 'LIFO', Queue: 'FIFO' },
        answerKey: { Stack: 'LIFO', Queue: 'FIFO' },
      })
    ).toBe('correct');
  });
});

describe('Adaptive topic level', () => {
  it('levels up on high accuracy with no hints', () => {
    const res = computeNextTopicLevel({
      currentLevel: 2,
      recentAccuracy: 0.85,
      isCorrect: true,
      hintsUsed: 0,
    });
    expect(res.nextLevel).toBe(3);
  });

  it('levels down on low accuracy', () => {
    const res = computeNextTopicLevel({
      currentLevel: 3,
      recentAccuracy: 0.3,
      isCorrect: false,
      hintsUsed: 0,
    });
    expect(res.nextLevel).toBe(2);
  });
});
