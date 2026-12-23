import { NextRequest } from 'next/server';
import { getOrCreateUser } from '@/lib/auth/getUser';
import { createClient } from '@/lib/supabase/server';
import { apiError, apiSuccess } from '@/lib/security/apiResponse';
import { checkRateLimit } from '@/lib/security/rateLimit';
import {
  chipRequestSchema,
  buildCompanionSystemPrompt,
} from '@/lib/ai/prompts/companionChip.v1';
import { streamAIText } from '@/lib/ai/stream';

export async function POST(request: NextRequest) {
  try {
    const user = await getOrCreateUser();
    const rate = await checkRateLimit(user.id, 'ai_companion', 30, 600);
    if (!rate.allowed) {
      return apiError('RATE_LIMITED', 'Too many companion requests. Please wait.', 429, {
        'Retry-After': String(rate.retryAfterSeconds),
      });
    }

    const body = await request.json().catch(() => null);
    const parsed = chipRequestSchema.safeParse(body);
    if (!parsed.success) {
      return apiError('INVALID_INPUT', 'Invalid companion request or unknown chipId.', 400);
    }

    const { conceptId, puzzleId, chipId, message, hintStep, userAttempt } = parsed.data;
    const supabase = await createClient();

    let context: string;
    let conversationScopeId = conceptId;
    if (conceptId) {
      const { data: concept } = await supabase.from('concepts').select('id, title, summary').eq('id', conceptId).eq('user_id', user.id).maybeSingle();
      if (!concept) return apiError('NOT_FOUND', 'Concept not found.', 404);
      context = `Concept: ${concept.title} (${concept.summary})`;
    } else {
      const { data: concepts } = await supabase.from('concepts').select('id, title, summary').eq('user_id', user.id).order('sort_order', { ascending: true }).limit(8);
      context = concepts?.length
        ? `The learner is in the general study assistant. Their recent study concepts are:\n${concepts.map((item) => `- ${item.title}: ${item.summary}`).join('\n')}`
        : 'The learner has not added study notes yet. Help with general learning questions and invite them to upload notes when relevant.';
      conversationScopeId = concepts?.[0]?.id;
    }

    if (puzzleId) {
      const { data: puzzle } = await supabase
        .from('puzzles')
        .select('id')
        .eq('id', puzzleId)
        .eq('user_id', user.id)
        .maybeSingle();
      if (!puzzle) {
        return apiError('NOT_FOUND', 'Puzzle not found.', 404);
      }
    }

    const userPrompt = [
      context,
      userAttempt ? `Student's attempt: ${userAttempt}` : '',
      message ? `Student's question: ${message}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const stream = await streamAIText(
      buildCompanionSystemPrompt({ chipId, hintStep }),
      userPrompt
    );

    const reader = stream.getReader();
    const decoder = new TextDecoder();
    let reply = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      reply += decoder.decode(value, { stream: true });
    }

    if (conversationScopeId) await supabase.from('companion_messages').insert({
      user_id: user.id,
      scope: puzzleId ? 'puzzle' : 'concept',
      scope_id: puzzleId ?? conversationScopeId,
      role: 'assistant',
      content: reply,
      chip_id: chipId ?? null,
    });

    return apiSuccess({ reply });
  } catch {
    return apiError('INTERNAL_ERROR', 'Companion could not respond.', 500);
  }
}
