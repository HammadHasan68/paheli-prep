import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, BookOpen, Layers } from 'lucide-react';
import { createAdminClient } from '@/lib/supabase/admin';

export default async function DocumentOverviewPage({
  params,
}: {
  params: Promise<{ documentId: string }>;
}) {
  const { documentId } = await params;
  const supabase = createAdminClient();

  const { data: doc } = await supabase
    .from('documents')
    .select('id, title, status, page_count')
    .eq('id', documentId)
    .maybeSingle();

  if (!doc) {
    notFound();
  }

  const { data: topics } = await supabase
    .from('topics')
    .select('id, name, sort_order')
    .eq('document_id', documentId)
    .order('sort_order', { ascending: true });

  const { data: concepts } = await supabase
    .from('concepts')
    .select('id, topic_id, title, summary, key_points, difficulty, sort_order')
    .eq('document_id', documentId)
    .order('sort_order', { ascending: true });

  const topicList = topics ?? [];
  const conceptList = concepts ?? [];

  return (
    <div className="space-y-8 py-4">
      <div className="space-y-2">
        <Link
          href="/study"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Study Library</span>
        </Link>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{doc.title}</h1>
        <p className="text-sm text-muted-foreground">
          {topicList.length} {topicList.length === 1 ? 'topic' : 'topics'} &middot;{' '}
          {conceptList.length} {conceptList.length === 1 ? 'concept' : 'concepts'}
        </p>
      </div>

      {topicList.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-8 text-center">
          <Layers className="mx-auto h-8 w-8 text-muted-foreground" aria-hidden="true" />
          <p className="mt-2 text-sm text-muted-foreground">
            No concepts extracted yet for this document.
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {topicList.map((topic) => {
            const topicConcepts = conceptList.filter((c) => c.topic_id === topic.id);
            return (
              <section key={topic.id} className="space-y-3">
                <h2 className="flex items-center gap-2 text-lg font-semibold">
                  <Layers className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span>{topic.name}</span>
                </h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  {topicConcepts.map((concept) => {
                    const points = Array.isArray(concept.key_points)
                      ? (concept.key_points as string[])
                      : [];
                    return (
                      <Link
                        key={concept.id}
                        href={`/study/${doc.id}/${concept.id}`}
                        className="group flex flex-col justify-between rounded-xl border border-border bg-card p-5 transition-colors duration-150 hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-semibold group-hover:text-primary transition-colors">
                              {concept.title}
                            </h3>
                            <span className="shrink-0 rounded-full bg-accent px-2 py-0.5 text-xs font-medium text-accent-foreground">
                              Lvl {concept.difficulty}
                            </span>
                          </div>
                          <p className="text-sm text-muted-foreground line-clamp-2">
                            {concept.summary}
                          </p>
                          {points.length > 0 && (
                            <ul className="mt-2 space-y-1 text-xs text-muted-foreground list-disc list-inside">
                              {points.slice(0, 3).map((pt, i) => (
                                <li key={i} className="truncate">
                                  {pt}
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                        <div className="mt-4 flex items-center gap-1.5 text-xs font-medium text-primary">
                          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Study concept</span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
