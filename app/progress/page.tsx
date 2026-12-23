import Link from 'next/link';
import { BarChart3, CheckCircle2, Clock } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';

export default async function ProgressPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: masteryRows } = user
    ? await supabase
        .from('mastery')
        .select('concept_id, score, streak, next_review_at')
        .eq('user_id', user.id)
        .order('next_review_at', { ascending: true })
        .limit(50)
    : { data: [] };

  const rows = masteryRows ?? [];
  const avgScore =
    rows.length > 0
      ? Math.round((rows.reduce((acc, r) => acc + r.score, 0) / rows.length) * 100)
      : 0;

  return (
    <div className="space-y-6 py-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Your Progress</h1>
        <p className="text-sm text-muted-foreground">
          Track mastery scores and spaced-repetition review schedules.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <BarChart3 className="h-4 w-4 text-primary" aria-hidden="true" />
            <span>Average Mastery</span>
          </div>
          <p className="mt-2 text-2xl font-bold">{avgScore}%</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <CheckCircle2 className="h-4 w-4 text-success" aria-hidden="true" />
            <span>Concepts Practiced</span>
          </div>
          <p className="mt-2 text-2xl font-bold">{rows.length}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <Clock className="h-4 w-4 text-warning" aria-hidden="true" />
            <span>Due for Review</span>
          </div>
          <p className="mt-2 text-2xl font-bold">
            {rows.filter((r) => new Date(r.next_review_at) <= new Date()).length}
          </p>
        </div>
      </div>

      {rows.length === 0 && (
        <div className="rounded-xl border border-dashed border-border bg-card p-8 text-center">
          <p className="text-sm text-muted-foreground">
            Complete a Challenge puzzle to start building your mastery history.
          </p>
          <Link
            href="/study"
            className="mt-3 inline-block text-sm font-medium text-primary hover:underline"
          >
            Go to Study Library
          </Link>
        </div>
      )}
    </div>
  );
}
