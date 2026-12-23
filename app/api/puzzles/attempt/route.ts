import { NextRequest } from 'next/server';
import { z } from 'zod';
import { getOrCreateUser } from '@/lib/auth/getUser';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { apiError, apiSuccess } from '@/lib/security/apiResponse';
import { checkPuzzleAnswer } from '@/features/puzzles/checkAnswer';
import { computeNextTopicLevel } from '@/features/puzzles/adaptive';
import type { PuzzleType } from '@/lib/ai/prompts/generatePuzzle.v1';

const attemptSchema = z.object({
  puzzleId: z.string().uuid(),
  answer: z.unknown(),
  hintsUsed: z.number().int().min(0).max(3).default(0),
  timeMs: z.number().int().min(0).default(0),
});

export async function POST(request: NextRequest) {
  try {
    const user = await getOrCreateUser();
    const body = await request.json().catch(() => null);
    const parsed = attemptSchema.safeParse(body);
    if (!parsed.success) {
      return apiError('INVALID_INPUT', 'Invalid attempt payload.', 400);
    }

    const { puzzleId, answer, hintsUsed, timeMs } = parsed.data;
    const supabase = await createClient();

    const { data: puzzle } = await supabase
      .from('puzzles')
      .select('id, topic_id, concept_id, type, explanation')
      .eq('id', puzzleId)
      .eq('user_id', user.id)
      .maybeSingle();

    if (!puzzle) {
      return apiError('NOT_FOUND', 'Puzzle not found.', 404);
    }

    const admin = createAdminClient();
    const { data: keyRow } = await admin
      .from('puzzle_keys')
      .select('answer_key, accepted_variants')
      .eq('puzzle_id', puzzle.id)
      .maybeSingle();

    if (!keyRow) {
      return apiError('NOT_FOUND', 'Answer key not found.', 404);
    }

    const verdict = checkPuzzleAnswer({
      type: puzzle.type as PuzzleType,
      userAnswer: answer,
      answerKey: keyRow.answer_key,
      acceptedVariants: Array.isArray(keyRow.accepted_variants)
        ? (keyRow.accepted_variants as string[])
        : [],
    });

    await supabase.from('attempts').insert({
      user_id: user.id,
      puzzle_id: puzzle.id,
      answer: answer as never,
      verdict,
      hints_used: hintsUsed,
      time_ms: timeMs,
    });

    // Update adaptive topic level
    const { data: existingLevel } = await supabase
      .from('topic_levels')
      .select('level, recent_accuracy')
      .eq('user_id', user.id)
      .eq('topic_id', puzzle.topic_id)
      .maybeSingle();

    const { nextLevel, nextAccuracy } = computeNextTopicLevel({
      currentLevel: existingLevel?.level ?? 1,
      recentAccuracy: existingLevel?.recent_accuracy ?? 0.5,
      isCorrect: verdict === 'correct',
      hintsUsed,
    });

    await supabase.from('topic_levels').upsert({
      user_id: user.id,
      topic_id: puzzle.topic_id,
      level: nextLevel,
      recent_accuracy: nextAccuracy,
    });

    return apiSuccess({
      verdict,
      explanation: puzzle.explanation,
      nextLevel,
      conceptId: puzzle.concept_id,
    });
  } catch {
    return apiError('INTERNAL_ERROR', 'Could not check answer.', 500);
  }
}
