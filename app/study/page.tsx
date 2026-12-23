import Link from 'next/link';
import { BookOpen, FileText, ArrowRight } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { DeleteDocumentButton } from '@/features/study/DeleteDocumentButton';

export default async function StudyIndexPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: documents } = user
    ? await supabase
        .from('documents')
        .select('id, title, status, page_count, created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(30)
    : { data: [] };

  const docs = documents ?? [];

  return (
    <div className="space-y-6 py-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Your Study Library</h1>
          <p className="text-sm text-muted-foreground">
            Select a note set to explore its extracted topics and concepts.
          </p>
        </div>
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Upload Notes
        </Link>
      </div>

      {docs.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center">
          <BookOpen className="mx-auto h-10 w-10 text-muted-foreground" aria-hidden="true" />
          <h2 className="mt-3 text-base font-semibold">No notes uploaded yet</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Upload a PDF, Markdown, or text file to generate your first concept map.
          </p>
          <Link
            href="/"
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
          >
            <span>Go to Upload</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {docs.map((doc) => (
            <div
              key={doc.id}
              className="group relative rounded-2xl border border-border bg-card p-5 transition duration-200 hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-lg hover:shadow-primary/5"
            >
              <div className="flex items-start gap-3">
                <div className="flex items-center gap-2.5">
                  <FileText className="h-5 w-5 text-primary shrink-0" aria-hidden="true" />
                  <h2 className="font-semibold group-hover:text-primary transition-colors">
                    {doc.title}
                  </h2>
                </div>
                <div className="ml-auto flex items-center gap-2">
                  <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground capitalize">{doc.status}</span>
                  <DeleteDocumentButton id={doc.id} title={doc.title} />
                </div>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                {doc.page_count} {doc.page_count === 1 ? 'page' : 'pages'}
              </p>
              <Link href={`/study/${doc.id}`} className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Explore notes <ArrowRight className="h-3.5 w-3.5" /></Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
