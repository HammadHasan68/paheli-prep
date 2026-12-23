export const MIN_LEVEL = 1;
export const MAX_LEVEL = 5;

/**
 * Computes the next adaptive difficulty level (1-5) and updated recent accuracy.
 */
export function computeNextTopicLevel(params: {
  currentLevel: number;
  recentAccuracy: number;
  isCorrect: boolean;
  hintsUsed: number;
}): { nextLevel: number; nextAccuracy: number } {
  const { currentLevel, recentAccuracy, isCorrect, hintsUsed } = params;
  const score = isCorrect ? (hintsUsed > 0 ? 0.7 : 1.0) : 0.0;
  const nextAccuracy = Number((recentAccuracy * 0.7 + score * 0.3).toFixed(3));

  let nextLevel = currentLevel;
  if (isCorrect && hintsUsed === 0 && nextAccuracy >= 0.8) {
    nextLevel = Math.min(MAX_LEVEL, currentLevel + 1);
  } else if (!isCorrect && nextAccuracy <= 0.4) {
    nextLevel = Math.max(MIN_LEVEL, currentLevel - 1);
  }

  return { nextLevel, nextAccuracy };
}
