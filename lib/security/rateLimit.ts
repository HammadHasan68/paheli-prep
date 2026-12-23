import 'server-only';
import { createAdminClient } from '@/lib/supabase/admin';

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

/**
 * Checks and increments a sliding-window rate limit in Postgres (`rate_limits`).
 */
export async function checkRateLimit(
  subject: string,
  bucket: string,
  limit: number,
  windowSeconds: number
): Promise<RateLimitResult> {
  const supabase = createAdminClient();
  const now = new Date();
  const windowStartCutoff = new Date(now.getTime() - windowSeconds * 1000);

  const { data: existing } = await supabase
    .from('rate_limits')
    .select('count, window_start')
    .eq('subject', subject)
    .eq('bucket', bucket)
    .maybeSingle();

  if (!existing || new Date(existing.window_start) < windowStartCutoff) {
    await supabase.from('rate_limits').upsert({
      subject,
      bucket,
      count: 1,
      window_start: now.toISOString(),
    });
    return { allowed: true, remaining: Math.max(0, limit - 1), retryAfterSeconds: 0 };
  }

  if (existing.count >= limit) {
    const resetAt = new Date(existing.window_start).getTime() + windowSeconds * 1000;
    const retryAfterSeconds = Math.max(1, Math.ceil((resetAt - now.getTime()) / 1000));
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }

  const nextCount = existing.count + 1;
  await supabase
    .from('rate_limits')
    .update({ count: nextCount })
    .eq('subject', subject)
    .eq('bucket', bucket);

  return {
    allowed: true,
    remaining: Math.max(0, limit - nextCount),
    retryAfterSeconds: 0,
  };
}
