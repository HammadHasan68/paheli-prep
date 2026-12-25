import { NextRequest } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { apiError, apiSuccess } from '@/lib/security/apiResponse';

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ documentId: string }> }) {
  try {
    const { documentId } = await params;
    const supabase = createAdminClient();
    const { data, error } = await supabase.from('documents').delete().eq('id', documentId).select('id').maybeSingle();
    if (error) return apiError('DB_ERROR', 'Could not delete this note set.', 500);
    if (!data) return apiError('NOT_FOUND', 'Note set not found.', 404);
    return apiSuccess({ deleted: true });
  } catch {
    return apiError('INTERNAL_ERROR', 'Could not delete this note set.', 500);
  }
}
