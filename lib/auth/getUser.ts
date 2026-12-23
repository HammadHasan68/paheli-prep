import { createClient } from '@/lib/supabase/server';

/**
 * Returns the current authenticated user, or signs in anonymously if no session exists.
 */
export async function getOrCreateUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    return user;
  }

  const { data, error } = await supabase.auth.signInAnonymously();
  if (error || !data.user) {
    throw new Error(error?.message ?? 'Failed to create anonymous session');
  }

  return data.user;
}
