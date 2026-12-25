import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { createAdminClient } from '@/lib/supabase/admin';
import { LearnView } from '@/features/learn/LearnView';

export default async function ConceptLearnPage({
  params,
}: {
  params: Promise<{ documentId: string; conceptId: string }>;
}) {
  const { documentId, conceptId } = await params;
  const supabase = createAdminClient();

  const { data: concept } = await supabase
    .from('concepts')
    .select('id, title, summary, key_points, difficulty')
    .eq('id', conceptId)
    .eq('document_id', documentId)
    .maybeSingle();

  if (!concept) {
    notFound();
  }

  const keyPoints = Array.isArray(concept.key_points)
    ? (concept.key_points as string[])
    : [];

  return (
    <div className="space-y-6 py-4">
      <div className="space-y-2">
        <Link
          href={`/study/${documentId}`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Overview</span>
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{concept.title}</h1>
          <div className="flex items-center gap-2">
            <span className="shrink-0 rounded-full bg-accent px-2.5 py-0.5 text-xs font-medium text-accent-foreground">
              Level {concept.difficulty}
            </span>
            <Link
              href={`/study/${documentId}/${conceptId}/challenge`}
              className="rounded-lg bg-primary px-3.5 py-1.5 text-xs font-medium text-primary-foreground hover:opacity-90"
            >
              Practice Challenge
            </Link>
          </div>
        </div>
        <p className="text-sm text-muted-foreground">{concept.summary}</p>
      </div>

      {keyPoints.length > 0 && (
        <section className="rounded-xl border border-border bg-card p-5">
          <h2 className="text-sm font-semibold mb-2">Key Points</h2>
          <ul className="space-y-1.5 text-sm text-muted-foreground list-disc list-inside">
            {keyPoints.map((pt, i) => (
              <li key={i}>{pt}</li>
            ))}
          </ul>
        </section>
      )}

      <LearnView conceptId={concept.id} />
    </div>
  );
}
