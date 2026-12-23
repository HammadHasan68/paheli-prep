'use client';

import * as React from 'react';
import Link from 'next/link';
import { Upload, FileText, CheckCircle2, AlertCircle, Loader2, ArrowRight } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { cn } from '@/lib/utils';

type TabMode = 'file' | 'paste';

interface UploadResult {
  documentId: string;
  jobId: string | null;
  cached: boolean;
  chunkCount: number;
}

export function UploadForm() {
  const [tab, setTab] = React.useState<TabMode>('file');
  const [file, setFile] = React.useState<File | null>(null);
  const [title, setTitle] = React.useState('');
  const [text, setText] = React.useState('');
  const [isDragging, setIsDragging] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [progress, setProgress] = React.useState<number>(0);
  const [jobStatus, setJobStatus] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [result, setResult] = React.useState<UploadResult | null>(null);

  const fileInputRef = React.useRef<HTMLInputElement>(null);

  // Subscribe to Realtime job updates when a jobId is active
  React.useEffect(() => {
    if (!result?.jobId) return;
    const supabase = createClient();
    const channel = supabase
      .channel(`job-${result.jobId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'jobs',
          filter: `id=eq.${result.jobId}`,
        },
        (payload) => {
          const row = payload.new as { status?: string; progress?: number; error?: string };
          if (typeof row.progress === 'number') setProgress(row.progress);
          if (row.status) setJobStatus(row.status);
          if (row.error) setError(row.error);
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [result?.jobId]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setResult(null);
    setProgress(10);
    setJobStatus('uploading');
    setIsSubmitting(true);

    try {
      let response: Response;
      if (tab === 'file') {
        if (!file) {
          setError('Please choose a PDF, Markdown, or text file first.');
          setIsSubmitting(false);
          return;
        }
        const formData = new FormData();
        formData.append('file', file);
        response = await fetch('/api/upload', { method: 'POST', body: formData });
      } else {
        response = await fetch('/api/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title, text }),
        });
      }

      const json = (await response.json()) as {
        ok: boolean;
        data: UploadResult | null;
        error: { code: string; message: string } | null;
      };

      if (!response.ok || !json.ok || !json.data) {
        setError(json.error?.message ?? 'Upload failed. Please try again.');
        setProgress(0);
        setJobStatus(null);
        return;
      }

      setResult(json.data);
      setProgress(100);
      setJobStatus('ready');
    } catch {
      setError('Network error while uploading. Please check your connection and try again.');
      setProgress(0);
      setJobStatus(null);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
      <div role="tablist" aria-label="Upload method" className="flex gap-2 border-b border-border pb-4">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'file'}
          onClick={() => {
            setTab('file');
            setError(null);
          }}
          className={cn(
            'inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            tab === 'file'
              ? 'bg-primary text-primary-foreground'
              : 'text-muted-foreground hover:bg-muted hover:text-foreground'
          )}
        >
          <Upload className="h-4 w-4" aria-hidden="true" />
          <span>Upload File</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'paste'}
          onClick={() => {
            setTab('paste');
            setError(null);
          }}
          className={cn(
            'inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            tab === 'paste'
              ? 'bg-primary text-primary-foreground'
              : 'text-muted-foreground hover:bg-muted hover:text-foreground'
          )}
        >
          <FileText className="h-4 w-4" aria-hidden="true" />
          <span>Paste Notes</span>
        </button>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        {tab === 'file' ? (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const dropped = e.dataTransfer.files?.[0];
              if (dropped) setFile(dropped);
            }}
            className={cn(
              'rounded-xl border-2 border-dashed p-8 text-center transition-colors duration-150',
              isDragging ? 'border-primary bg-accent/40' : 'border-border bg-background/50'
            )}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.md,.txt,application/pdf,text/markdown,text/plain"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="sr-only"
              id="note-file-input"
            />
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-accent text-accent-foreground">
              <Upload className="h-6 w-6" aria-hidden="true" />
            </div>
            <p className="mt-3 text-sm font-medium">
              {file ? file.name : 'Drag and drop your notes here, or browse'}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Supports PDF, Markdown (.md), and plain text (.txt) up to 10 MB.
            </p>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="mt-4 inline-flex items-center rounded-lg border border-border bg-card px-4 py-2 text-xs font-medium hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Choose File
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <label htmlFor="notes-title" className="block text-sm font-medium mb-1.5">
                Title
              </label>
              <input
                id="notes-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Operating Systems — Deadlocks"
                required
                maxLength={120}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            <div>
              <label htmlFor="notes-text" className="block text-sm font-medium mb-1.5">
                Study Notes
              </label>
              <textarea
                id="notes-text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Paste your lecture notes, textbook summary, or markdown here..."
                required
                rows={7}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-danger/40 bg-danger/10 p-3 text-sm text-danger"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {isSubmitting && (
          <div className="space-y-2" aria-live="polite">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                <span>Processing ({jobStatus ?? 'uploading'})...</span>
              </span>
              <span>{progress}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full bg-primary transition-all duration-150"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        {result && !isSubmitting && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-success/40 bg-success/10 p-3 text-sm text-success"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {result.cached
                  ? `Loaded from cache (${result.chunkCount} chunks ready).`
                  : `Notes processed into ${result.chunkCount} chunks and concepts extracted!`}
              </span>
            </div>
            <Link
              href={`/study/${result.documentId}`}
              className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:opacity-90"
            >
              <span>View Concepts</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-colors duration-150 hover:opacity-90 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {isSubmitting ? 'Processing...' : 'Process Notes'}
          </button>
        </div>
      </form>
    </div>
  );
}
