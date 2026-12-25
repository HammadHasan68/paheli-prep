import { createAdminClient } from '@/lib/supabase/admin';
import { apiError, apiSuccess } from '@/lib/security/apiResponse';

export async function DELETE() {
  try {
    const supabase = createAdminClient();

    await Promise.all([
      supabase.from('documents').delete().not('id', 'is', null),
      supabase.from('companion_messages').delete().not('id', 'is', null),
    ]);

    return apiSuccess({ deleted: true });
  } catch {
    return apiError('INTERNAL_ERROR', 'Failed to delete user data.', 500);
  }
}
