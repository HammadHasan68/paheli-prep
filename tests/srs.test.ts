import { describe, it, expect } from 'vitest';
import { computeNextReview } from '@/lib/srs/sm2';

describe('SM-2 spaced repetition', () => {
  it('increases interval and streak on correct answer', () => {
    const res = computeNextReview(
      { easeFactor: 2.5, intervalDays: 1, streak: 1, score: 0.4 },
      true,
      0
    );
    expect(res.streak).toBe(2);
    expect(res.intervalDays).toBe(6);
    expect(res.score).toBeGreaterThan(0.4);
  });

  it('resets streak and interval on incorrect answer', () => {
    const res = computeNextReview(
      { easeFactor: 2.5, intervalDays: 12, streak: 4, score: 0.8 },
      false,
      0
    );
    expect(res.streak).toBe(0);
    expect(res.intervalDays).toBe(1);
    expect(res.score).toBeLessThan(0.8);
  });
});
