'use client';

import * as React from 'react';
import { BookOpen, Sparkles, RefreshCw, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ExplanationMode } from '@/lib/ai/prompts/explainConcept.v1';
import { MarkdownPreview } from '@/components/markdown/MarkdownPreview';

const MODES: { id: ExplanationMode; label: string }[] = [
  { id: 'intuitive', label: 'Intuitive' },
  { id: 'deep', label: 'Deep Dive' },
  { id: 'analogy', label: 'Analogy' },
];

export function LearnView({ conceptId }: { conceptId: string }) {
  const [mode, setMode] = React.useState<ExplanationMode>('intuitive');
  const [content, setContent] = React.useState('');
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const loadExplanation = React.useCallback(
    async (selectedMode: ExplanationMode) => {
      setIsLoading(true);
      setError(null);
      setContent('');

      try {
        const res = await fetch('/api/learn/explain', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ conceptId, mode: selectedMode, language: 'en' }),
        });

        if (!res.ok || !res.body) {
          const errJson = (await res.json().catch(() => null)) as {
            error?: { message?: string };
          } | null;
          setError(errJson?.error?.message ?? 'Could not load explanation.');
          return;
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          setContent((prev) => prev + decoder.decode(value, { stream: true }));
        }
      } catch {
        setError('Network error while streaming explanation. Please retry.');
      } finally {
        setIsLoading(false);
      }
    },
    [conceptId]
  );

  React.useEffect(() => {
    const controller = new AbortController();
    fetch('/api/learn/explain', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ conceptId, mode, language: 'en' }),
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok || !res.body) {
          const errJson = (await res.json().catch(() => null)) as {
            error?: { message?: string };
          } | null;
          setError(errJson?.error?.message ?? 'Could not load explanation.');
          setIsLoading(false);
          return;
        }
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        setContent('');
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          setContent((prev) => prev + decoder.decode(value, { stream: true }));
        }
        setIsLoading(false);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError('Network error while streaming explanation. Please retry.');
        setIsLoading(false);
      });

    return () => controller.abort();
  }, [conceptId, mode]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Explanation style" className="flex gap-1.5 rounded-lg border border-border bg-card p-1">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={mode === m.id}
              onClick={() => setMode(m.id)}
              className={cn(
                'rounded-md px-3 py-1.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                mode === m.id
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              )}
            >
              {m.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => void loadExplanation(mode)}
          disabled={isLoading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium hover:bg-muted disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <RefreshCw className={cn('h-3.5 w-3.5', isLoading && 'animate-spin')} aria-hidden="true" />
          <span>Regenerate</span>
        </button>
      </div>

      <div
        aria-live="polite"
        className="rounded-xl border border-border bg-card p-6 min-h-[220px]"
      >
        {error ? (
          <div role="alert" className="flex items-start gap-2 text-sm text-danger">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : !content && isLoading ? (
          <div className="space-y-3 animate-pulse" aria-label="Loading explanation">
            <div className="h-4 w-3/4 rounded bg-muted" />
            <div className="h-4 w-full rounded bg-muted" />
            <div className="h-4 w-5/6 rounded bg-muted" />
          </div>
        ) : (
          <div className="space-y-3 text-sm leading-relaxed">
            <div className="flex items-center gap-1.5 text-xs font-medium text-primary">
              {mode === 'analogy' ? (
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span className="capitalize">{mode} explanation</span>
            </div>
            <MarkdownPreview content={content} />
          </div>
        )}
      </div>
    </div>
  );
}
