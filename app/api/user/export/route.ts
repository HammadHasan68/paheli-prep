import { createAdminClient } from '@/lib/supabase/admin';
import { apiError, apiSuccess } from '@/lib/security/apiResponse';

export async function GET() {
  try {
    const supabase = createAdminClient();

    const [{ data: documents }, { data: concepts }, { data: mastery }, { data: attempts }] =
      await Promise.all([
        supabase.from('documents').select('id, title, status, page_count, created_at'),
        supabase.from('concepts').select('id, document_id, title, summary, difficulty'),
        supabase.from('mastery').select('concept_id, score, streak, next_review_at'),
        supabase.from('attempts').select('puzzle_id, verdict, hints_used, created_at'),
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
