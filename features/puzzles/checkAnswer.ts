import type { PuzzleType } from '@/lib/ai/prompts/generatePuzzle.v1';

export type Verdict = 'correct' | 'incorrect';

function normalizeText(value: unknown): string {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

/**
 * Deterministic, code-based answer checking for all 5 puzzle types.
 */
export function checkPuzzleAnswer(params: {
  type: PuzzleType;
  userAnswer: unknown;
  answerKey: unknown;
  acceptedVariants?: string[];
}): Verdict {
  const { type, userAnswer, answerKey, acceptedVariants = [] } = params;

  if (type === 'mcq' || type === 'spot_bug') {
    return normalizeText(userAnswer) === normalizeText(answerKey)
      ? 'correct'
      : 'incorrect';
  }

  if (type === 'fill_blank') {
    const normalizedUser = normalizeText(userAnswer);
    if (!normalizedUser) return 'incorrect';
    const validSet = new Set([
      normalizeText(answerKey),
      ...acceptedVariants.map((v) => normalizeText(v)),
    ]);
    return validSet.has(normalizedUser) ? 'correct' : 'incorrect';
  }

  if (type === 'order_steps') {
    if (!Array.isArray(userAnswer) || !Array.isArray(answerKey)) {
      return 'incorrect';
    }
    if (userAnswer.length !== answerKey.length) return 'incorrect';
    const allMatch = answerKey.every(
      (step, idx) => normalizeText(userAnswer[idx]) === normalizeText(step)
    );
    return allMatch ? 'correct' : 'incorrect';
  }

  if (type === 'match_pairs') {
    if (
      typeof userAnswer !== 'object' ||
      userAnswer === null ||
      typeof answerKey !== 'object' ||
      answerKey === null
    ) {
      return 'incorrect';
    }
    const userMap = userAnswer as Record<string, unknown>;
    const keyMap = answerKey as Record<string, unknown>;
    const keys = Object.keys(keyMap);
    if (keys.length === 0) return 'incorrect';
    const allMatch = keys.every(
      (k) => normalizeText(userMap[k]) === normalizeText(keyMap[k])
    );
    return allMatch ? 'correct' : 'incorrect';
  }

  return 'incorrect';
}
