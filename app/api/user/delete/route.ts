import { getOrCreateUser } from '@/lib/auth/getUser';
import { createClient } from '@/lib/supabase/server';
import { apiError, apiSuccess } from '@/lib/security/apiResponse';

export async function DELETE() {
  try {
    const user = await getOrCreateUser();
    const supabase = await createClient();

    await Promise.all([
      supabase.from('documents').delete().eq('user_id', user.id),
      supabase.from('companion_messages').delete().eq('user_id', user.id),
      supabase.from('settings').delete().eq('user_id', user.id),
    ]);

    return apiSuccess({ deleted: true });
  } catch {
    return apiError('INTERNAL_ERROR', 'Failed to delete user data.', 500);
  }
}
