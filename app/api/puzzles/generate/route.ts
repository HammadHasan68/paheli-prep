import { NextRequest } from 'next/server';
import { getOrCreateUser } from '@/lib/auth/getUser';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { apiError, apiSuccess } from '@/lib/security/apiResponse';
import { checkRateLimit } from '@/lib/security/rateLimit';
import { generateStructuredJSON } from '@/lib/ai/client';
import {
  generatePuzzleRequestSchema,
  generatedPuzzleSchema,
  buildGeneratePuzzleSystemPrompt,
  buildGeneratePuzzleUserPrompt,
  type PuzzleType,
} from '@/lib/ai/prompts/generatePuzzle.v1';

const PUZZLE_TYPES: PuzzleType[] = [
  'mcq',
  'fill_blank',
  'order_steps',
  'match_pairs',
  'spot_bug',
];

export async function POST(request: NextRequest) {
  try {
    const user = await getOrCreateUser();
    const rate = await checkRateLimit(user.id, 'ai_puzzle', 30, 600);
    if (!rate.allowed) {
      return apiError('RATE_LIMITED', 'Too many puzzle requests. Please wait.', 429, {
        'Retry-After': String(rate.retryAfterSeconds),
      });
    }

    const body = await request.json().catch(() => null);
    const parsed = generatePuzzleRequestSchema.safeParse(body);
    if (!parsed.success) {
      return apiError('INVALID_INPUT', 'Invalid puzzle generation request.', 400);
    }

    const { conceptId, type } = parsed.data;
    const supabase = await createClient();

    const { data: concept } = await supabase
      .from('concepts')
      .select('id, topic_id, title, summary, key_points, source_snippet')
      .eq('id', conceptId)
      .eq('user_id', user.id)
      .maybeSingle();

    if (!concept) {
      return apiError('NOT_FOUND', 'Concept not found.', 404);
    }

    const { data: topicLevel } = await supabase
      .from('topic_levels')
      .select('level')
      .eq('user_id', user.id)
      .eq('topic_id', concept.topic_id)
      .maybeSingle();

    const level = topicLevel?.level ?? 1;
    const chosenType =
      type ?? PUZZLE_TYPES[Math.floor(Math.random() * PUZZLE_TYPES.length)];

    const keyPoints = Array.isArray(concept.key_points)
      ? (concept.key_points as string[])
      : [];

    const systemPrompt = buildGeneratePuzzleSystemPrompt(chosenType, level);
    const userPrompt = buildGeneratePuzzleUserPrompt({
      title: concept.title,
      summary: concept.summary,
      keyPoints,
      sourceSnippet: concept.source_snippet ?? '',
    });
    let generated;
    try {
      generated = await generateStructuredJSON(systemPrompt, userPrompt, generatedPuzzleSchema);
      if (generated.type !== chosenType || !isUsablePuzzle(generated)) {
        throw new Error('AI returned an incomplete puzzle');
      }
    } catch (error) {
      console.warn('Puzzle generation provider failed; using concept-based fallback.', error);
      generated = createFallbackPuzzle(chosenType, concept.title, concept.summary, keyPoints);
    }

    const { data: puzzle, error: puzzleError } = await supabase
      .from('puzzles')
      .insert({
        user_id: user.id,
        concept_id: concept.id,
        topic_id: concept.topic_id,
        level,
        type: generated.type,
        payload: generated.payload,
        explanation: generated.explanation,
      })
      .select('id, type, level, payload')
      .single();

    if (puzzleError || !puzzle) {
      return apiError('DB_ERROR', 'Failed to save puzzle.', 500);
    }

    // Store answer key in server-only table
    const admin = createAdminClient();
    const { error: keyError } = await admin.from('puzzle_keys').insert({
      puzzle_id: puzzle.id,
      answer_key: generated.answer_key,
      accepted_variants: generated.accepted_variants,
    });
    if (keyError) {
      console.error('Puzzle answer key save error:', keyError);
      await supabase.from('puzzles').delete().eq('id', puzzle.id).eq('user_id', user.id);
      if (keyError.message.toLowerCase().includes('invalid api key')) {
        return apiError('CONFIG_ERROR', 'Puzzle answer storage is unavailable. Update SUPABASE_SERVICE_ROLE_KEY in .env.local with this project’s service_role key, then restart the dev server.', 503);
      }
      return apiError('DB_ERROR', 'Could not finish preparing this puzzle. Please try again.', 500);
    }

    // Never return answer_key to client
    return apiSuccess({
      puzzleId: puzzle.id,
      type: puzzle.type,
      level: puzzle.level,
      payload: puzzle.payload,
    });
  } catch (error) {
    console.error('Puzzle generation error:', error);
    return apiError('INTERNAL_ERROR', 'Could not generate puzzle. Please try again.', 500);
  }
}

function isUsablePuzzle(puzzle: { type: PuzzleType; payload: { prompt: string; options?: string[]; items?: string[]; left?: string[]; right?: string[]; snippet?: string }; answer_key: unknown }) {
  const { payload, type, answer_key } = puzzle;
  if (type === 'mcq' || type === 'spot_bug') return Boolean(payload.options && payload.options.length >= 2 && typeof answer_key === 'string' && payload.options.includes(answer_key));
  if (type === 'fill_blank') return payload.prompt.includes('___') && typeof answer_key === 'string';
  if (type === 'order_steps') return Boolean(payload.items && payload.items.length >= 3 && Array.isArray(answer_key) && answer_key.length === payload.items.length);
  return Boolean(payload.left && payload.right && payload.left.length >= 2 && payload.left.length === payload.right.length && typeof answer_key === 'object' && answer_key !== null);
}

function createFallbackPuzzle(_type: PuzzleType, title: string, summary: string, keyPoints: string[]) {
  const core = summary.trim() || keyPoints[0]?.trim() || `${title} is an important concept from your notes.`;
  const explanation = `The key idea is: ${core}`;
  const options = [core, `It is unrelated to ${title}.`, `It always works without any rules or inputs.`, `It means the opposite of the idea described in your notes.`];
  return {
    type: 'mcq' as const,
    payload: { prompt: `Based on your notes, which statement best describes ${title}?`, options },
    answer_key: core,
    accepted_variants: [],
    explanation,
  };
}
