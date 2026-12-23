export interface SrsState {
  easeFactor: number;
  intervalDays: number;
  streak: number;
  score: number;
}

export interface SrsResult extends SrsState {
  nextReviewAt: string;
}

/**
 * SM-2 inspired spaced repetition scheduler.
 */
export function computeNextReview(
  prev: SrsState,
  isCorrect: boolean,
  hintsUsed = 0,
  now = new Date()
): SrsResult {
  const quality = isCorrect ? (hintsUsed > 0 ? 3 : 5) : 1;
  let { easeFactor, intervalDays, streak, score } = prev;

  if (quality < 3) {
    streak = 0;
    intervalDays = 1;
    score = Math.max(0, Number((score * 0.7).toFixed(2)));
  } else {
    streak += 1;
    if (streak === 1) intervalDays = 1;
    else if (streak === 2) intervalDays = 6;
    else intervalDays = Math.round(intervalDays * easeFactor);

    score = Math.min(1, Number((score + (1 - score) * 0.25).toFixed(2)));
  }

  easeFactor = Math.max(
    1.3,
    Number((easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))).toFixed(2))
  );

  const nextDate = new Date(now.getTime() + intervalDays * 86_400_000);
  return {
    easeFactor,
    intervalDays,
    streak,
    score,
    nextReviewAt: nextDate.toISOString(),
  };
}
