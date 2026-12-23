import { NextRequest } from 'next/server';
import { getOrCreateUser } from '@/lib/auth/getUser';
import { createClient } from '@/lib/supabase/server';
import { apiError } from '@/lib/security/apiResponse';
import { checkRateLimit } from '@/lib/security/rateLimit';
import {
  explainRequestSchema,
  buildExplainSystemPrompt,
  buildExplainUserPrompt,
} from '@/lib/ai/prompts/explainConcept.v1';
import { streamAIText } from '@/lib/ai/stream';

const AI_LIMIT_PER_10_MIN = 30;
const WINDOW_SECONDS = 600;

export async function POST(request: NextRequest) {
  try {
    const user = await getOrCreateUser();

    const rate = await checkRateLimit(user.id, 'ai_learn', AI_LIMIT_PER_10_MIN, WINDOW_SECONDS);
    if (!rate.allowed) {
      return apiError('RATE_LIMITED', 'Too many requests. Please wait a moment.', 429, {
        'Retry-After': String(rate.retryAfterSeconds),
      });
    }

    const body = await request.json().catch(() => null);
    const parsed = explainRequestSchema.safeParse(body);
    if (!parsed.success) {
      return apiError('INVALID_INPUT', 'Invalid explanation request.', 400);
    }

    const { conceptId, mode, language } = parsed.data;
    const supabase = await createClient();

    const { data: concept } = await supabase
      .from('concepts')
      .select('id, title, summary, key_points, source_snippet')
      .eq('id', conceptId)
      .eq('user_id', user.id)
      .maybeSingle();

    if (!concept) {
      return apiError('NOT_FOUND', 'Concept not found.', 404);
    }

    // Return cached explanation if available
    const { data: cached } = await supabase
      .from('explanations')
      .select('content')
      .eq('concept_id', conceptId)
      .eq('mode', mode)
      .eq('language', language)
      .maybeSingle();

    if (cached?.content) {
      const encoder = new TextEncoder();
      const stream = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(encoder.encode(cached.content));
          controller.close();
        },
      });
      return new Response(stream, {
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      });
    }

    const keyPoints = Array.isArray(concept.key_points)
      ? (concept.key_points as string[])
      : [];

    const stream = await streamAIText(
      buildExplainSystemPrompt(mode),
      buildExplainUserPrompt({
        title: concept.title,
        summary: concept.summary,
        keyPoints,
        sourceSnippet: concept.source_snippet ?? '',
      }),
      async (fullText) => {
        await supabase.from('explanations').upsert(
          {
            user_id: user.id,
            concept_id: conceptId,
            mode,
            language,
            content: fullText,
          },
          { onConflict: 'concept_id,mode,language' }
        );
      }
    );

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return apiError('INTERNAL_ERROR', 'Could not generate explanation.', 500);
  }
}
