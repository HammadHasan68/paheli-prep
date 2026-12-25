import { BRAND } from '@/lib/brand';
import Link from 'next/link';
import { BookOpen, Sparkles, UserRound } from 'lucide-react';
import { UploadForm } from '@/features/upload/UploadForm';

export default function HomePage() {
  return (
    <div className="space-y-8 py-4">
      <section className="flex flex-wrap items-start justify-between gap-5">
        <div className="space-y-3">
        <p className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-foreground">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{BRAND.tagline}</span>
        </p>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Welcome to {BRAND.name}
        </h1>
        <p className="max-w-2xl text-base text-muted-foreground">
          {BRAND.description}
        </p>
        </div>
        <Link href="/auth" className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-primary/40 bg-card px-4 py-2.5 text-sm font-semibold text-foreground shadow-sm hover:border-primary hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <UserRound className="h-4 w-4 text-primary" aria-hidden="true" />
          Log in / Sign up
        </Link>
      </section>

      <UploadForm />

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <BookOpen className="h-4 w-4 text-primary" aria-hidden="true" />
            <span>Learn Mode</span>
          </div>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Streamed, structured explanations tailored to your notes.
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
            <span>Challenge Mode</span>
          </div>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Five interactive puzzle types with adaptive difficulty and an AI study companion.
          </p>
        </div>
      </section>
    </div>
  );
}
