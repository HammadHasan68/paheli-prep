import { getOrCreateUser } from '@/lib/auth/getUser';
import { createClient } from '@/lib/supabase/server';
import { apiError, apiSuccess } from '@/lib/security/apiResponse';

export async function GET() {
  try {
    const user = await getOrCreateUser();
    const supabase = await createClient();

    const [{ data: documents }, { data: concepts }, { data: mastery }, { data: attempts }] =
      await Promise.all([
        supabase.from('documents').select('id, title, status, page_count, created_at').eq('user_id', user.id),
        supabase.from('concepts').select('id, document_id, title, summary, difficulty').eq('user_id', user.id),
        supabase.from('mastery').select('concept_id, score, streak, next_review_at').eq('user_id', user.id),
        supabase.from('attempts').select('puzzle_id, verdict, hints_used, created_at').eq('user_id', user.id),
      ]);

    return apiSuccess({
      exportedAt: new Date().toISOString(),
      documents: documents ?? [],
      concepts: concepts ?? [],
      mastery: mastery ?? [],
      attempts: attempts ?? [],
    });
  } catch {
    return apiError('INTERNAL_ERROR', 'Failed to export data.', 500);
  }
}
