import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Sparkles, Zap } from 'lucide-react';
import { createAdminClient } from '@/lib/supabase/admin';
import { ChallengeWorkspace } from '@/features/puzzles/ChallengeWorkspace';

export default async function ConceptChallengePage({
  params,
}: {
  params: Promise<{ documentId: string; conceptId: string }>;
}) {
  const { documentId, conceptId } = await params;
  const supabase = createAdminClient();

  const { data: concept } = await supabase
    .from('concepts')
    .select('id, title')
    .eq('id', conceptId)
    .eq('document_id', documentId)
    .maybeSingle();

  if (!concept) {
    notFound();
  }

  return (
    <div className="space-y-7 py-4">
      <div className="relative overflow-hidden rounded-3xl border border-indigo-400/25 bg-gradient-to-br from-[#1b2c68]/90 via-[#20204d]/90 to-[#351d58]/90 p-6 shadow-2xl shadow-indigo-950/30 sm:p-8">
        <div aria-hidden="true" className="ambient-glow pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-violet-500/25 blur-3xl" />
        <div className="relative space-y-4">
        <Link
          href={`/study/${documentId}/${conceptId}`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Learn Mode</span>
        </Link>
        <p className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-semibold tracking-wide text-indigo-100"><Sparkles className="h-3.5 w-3.5 text-violet-300" /> FOCUSED PRACTICE <span className="text-white/35">·</span> <Zap className="h-3.5 w-3.5 text-blue-300" /> ADAPTIVE LEVELS</p>
        <h1 className="max-w-3xl bg-gradient-to-r from-white via-indigo-100 to-violet-200 bg-clip-text text-3xl font-bold tracking-tight text-transparent sm:text-4xl">Challenge: {concept.title}</h1>
        <p className="max-w-xl text-sm leading-6 text-indigo-100/75">One concept at a time. Work through a short puzzle and build confidence as you go.</p>
        </div>
      </div>

      <ChallengeWorkspace conceptId={concept.id} />
    </div>
  );
}
