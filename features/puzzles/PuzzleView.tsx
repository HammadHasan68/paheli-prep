'use client';

import * as React from 'react';
import {
  CheckCircle2,
  XCircle,
  ArrowUp,
  ArrowDown,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { PuzzleType } from '@/lib/ai/prompts/generatePuzzle.v1';

export interface PuzzleData {
  puzzleId: string;
  type: PuzzleType;
  level: number;
  payload: {
    prompt: string;
    options?: string[];
    items?: string[];
    left?: string[];
    right?: string[];
    snippet?: string;
  };
}

interface PuzzleViewProps {
  conceptId: string;
  onAttempted?: (puzzleId: string, answer: unknown, verdict: 'correct' | 'incorrect') => void;
  onPuzzleLoaded?: (puzzleId: string) => void;
}

export function PuzzleView({ conceptId, onAttempted, onPuzzleLoaded }: PuzzleViewProps) {
  const [puzzle, setPuzzle] = React.useState<PuzzleData | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [selectedOption, setSelectedOption] = React.useState('');
  const [blankInput, setBlankInput] = React.useState('');
  const [orderedItems, setOrderedItems] = React.useState<string[]>([]);
  const [matchMap, setMatchMap] = React.useState<Record<string, string>>({});

  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [result, setResult] = React.useState<{
    verdict: 'correct' | 'incorrect';
    explanation: string;
    nextLevel: number;
  } | null>(null);

  const startTimeRef = React.useRef<number>(0);

  const loadPuzzle = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);
    setResult(null);
    setSelectedOption('');
    setBlankInput('');
    setMatchMap({});

    try {
      const res = await fetch('/api/puzzles/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conceptId }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        data: PuzzleData | null;
        error: { message: string } | null;
      };
      if (!res.ok || !json.ok || !json.data) {
        setError(json.error?.message ?? 'Could not generate puzzle.');
        return;
      }
      setPuzzle(json.data);
      setOrderedItems(json.data.payload.items ?? []);
      startTimeRef.current = Date.now();
      onPuzzleLoaded?.(json.data.puzzleId);
    } catch {
      setError('Network error while loading puzzle.');
    } finally {
      setIsLoading(false);
    }
  }, [conceptId, onPuzzleLoaded]);

  React.useEffect(() => {
    const controller = new AbortController();
    fetch('/api/puzzles/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ conceptId }),
      signal: controller.signal,
    })
      .then(async (res) => {
        const json = (await res.json()) as {
          ok: boolean;
          data: PuzzleData | null;
          error: { message: string } | null;
        };
        if (!res.ok || !json.ok || !json.data) {
          setError(json.error?.message ?? 'Could not generate puzzle.');
          setIsLoading(false);
          return;
        }
        setPuzzle(json.data);
        setOrderedItems(json.data.payload.items ?? []);
        startTimeRef.current = Date.now();
        onPuzzleLoaded?.(json.data.puzzleId);
        setIsLoading(false);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError('Network error while loading puzzle.');
        setIsLoading(false);
      });

    return () => controller.abort();
  }, [conceptId, onPuzzleLoaded]);

  function moveStep(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= orderedItems.length) return;
    const copy = [...orderedItems];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    setOrderedItems(copy);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!puzzle) return;

    let answer: unknown = selectedOption;
    if (puzzle.type === 'fill_blank') answer = blankInput;
    if (puzzle.type === 'order_steps') answer = orderedItems;
    if (puzzle.type === 'match_pairs') answer = matchMap;

    setIsSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/puzzles/attempt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          puzzleId: puzzle.puzzleId,
          answer,
          hintsUsed: 0,
          timeMs: Math.max(0, Date.now() - startTimeRef.current),
        }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        data: { verdict: 'correct' | 'incorrect'; explanation: string; nextLevel: number } | null;
        error: { message: string } | null;
      };
      if (!res.ok || !json.ok || !json.data) {
        setError(json.error?.message ?? 'Could not check answer.');
        return;
      }
      setResult(json.data);
      onAttempted?.(puzzle.puzzleId, answer, json.data.verdict);
    } catch {
      setError('Network error while checking answer.');
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoading) {
    return (
      <div className="rounded-xl border border-border bg-card p-6 space-y-3 animate-pulse">
        <div className="h-4 w-1/3 rounded bg-muted" />
        <div className="h-5 w-3/4 rounded bg-muted" />
        <div className="h-24 w-full rounded bg-muted" />
      </div>
    );
  }

  if (error && !puzzle) {
    return (
      <div role="alert" className="rounded-xl border border-danger/40 bg-danger/10 p-5 text-sm text-danger">
        <p>{error}</p>
        <button
          type="button"
          onClick={() => void loadPuzzle()}
          className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-card px-3 py-1.5 text-xs font-medium text-foreground border border-border"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Try Again</span>
        </button>
      </div>
    );
  }

  if (!puzzle) return null;

  return (
      <form onSubmit={handleSubmit} className="rounded-2xl border border-border/90 bg-card p-6 shadow-xl shadow-indigo-950/10 space-y-5 transition hover:border-primary/30 sm:p-7">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span className="uppercase tracking-wider font-medium">
          {puzzle.type.replace('_', ' ')}
        </span>
        <span className="rounded-full bg-accent px-2.5 py-0.5 font-medium text-accent-foreground">
          Level {puzzle.level}
        </span>
      </div>

      <p className="text-base font-medium leading-relaxed">{puzzle.payload.prompt}</p>

      {puzzle.payload.snippet && (
        <pre className="overflow-x-auto rounded-lg border border-border bg-muted/50 p-4 text-xs font-mono">
          <code>{puzzle.payload.snippet}</code>
        </pre>
      )}

      {(puzzle.type === 'mcq' || puzzle.type === 'spot_bug') && puzzle.payload.options && (
        <div role="radiogroup" aria-label="Answer choices" className="space-y-2">
          {puzzle.payload.options.map((opt) => (
            <label
              key={opt}
              className={cn(
                'flex items-center gap-3 rounded-lg border p-3.5 text-sm cursor-pointer transition-colors duration-150',
                selectedOption === opt
                  ? 'border-primary bg-accent/40'
                  : 'border-border hover:bg-muted/50'
              )}
            >
              <input
                type="radio"
                name="puzzle-option"
                value={opt}
                checked={selectedOption === opt}
                onChange={() => setSelectedOption(opt)}
                className="accent-primary"
              />
              <span>{opt}</span>
            </label>
          ))}
        </div>
      )}

      {puzzle.type === 'fill_blank' && (
        <div>
          <label htmlFor="blank-answer" className="sr-only">
            Your answer
          </label>
          <input
            id="blank-answer"
            type="text"
            value={blankInput}
            onChange={(e) => setBlankInput(e.target.value)}
            placeholder="Type the missing term..."
            required
            className="w-full rounded-lg border border-border bg-background px-3.5 py-2.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
      )}

      {puzzle.type === 'order_steps' && (
        <ul className="space-y-2" aria-label="Steps to order">
          {orderedItems.map((item, idx) => (
            <li
              key={`${item}-${idx}`}
              className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background p-3 text-sm"
            >
              <span>
                <span className="mr-2 font-mono text-xs text-muted-foreground">{idx + 1}.</span>
                {item}
              </span>
              <div className="flex gap-1">
                <button
                  type="button"
                  aria-label={`Move step ${idx + 1} up`}
                  disabled={idx === 0}
                  onClick={() => moveStep(idx, -1)}
                  className="rounded p-1 hover:bg-muted disabled:opacity-30"
                >
                  <ArrowUp className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label={`Move step ${idx + 1} down`}
                  disabled={idx === orderedItems.length - 1}
                  onClick={() => moveStep(idx, 1)}
                  className="rounded p-1 hover:bg-muted disabled:opacity-30"
                >
                  <ArrowDown className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {puzzle.type === 'match_pairs' && puzzle.payload.left && puzzle.payload.right && (
        <div className="space-y-3">
          {puzzle.payload.left.map((term) => (
            <div key={term} className="grid gap-2 sm:grid-cols-2 sm:items-center">
              <span className="text-sm font-medium">{term}</span>
              <select
                aria-label={`Match for ${term}`}
                value={matchMap[term] ?? ''}
                onChange={(e) =>
                  setMatchMap((prev) => ({ ...prev, [term]: e.target.value }))
                }
                required
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="" disabled>
                  Select matching definition...
                </option>
                {puzzle.payload.right?.map((def) => (
                  <option key={def} value={def}>
                    {def}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      )}

      {result && (
        <div
          role="status"
          className={cn(
            'rounded-lg border p-4 text-sm space-y-1.5',
            result.verdict === 'correct'
              ? 'border-success/40 bg-success/10 text-success'
              : 'border-danger/40 bg-danger/10 text-danger'
          )}
        >
          <div className="flex items-center gap-2 font-semibold">
            {result.verdict === 'correct' ? (
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            ) : (
              <XCircle className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{result.verdict === 'correct' ? 'Correct!' : 'Not quite right'}</span>
          </div>
          <p className="text-foreground/90">{result.explanation}</p>
        </div>
      )}

      <div className="flex items-center justify-between gap-3 pt-2">
        <button
          type="button"
          onClick={() => void loadPuzzle()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 py-2 text-xs font-medium hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Next Puzzle</span>
        </button>

        <button
          type="submit"
          disabled={isSubmitting || Boolean(result)}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          <span>Check Answer</span>
        </button>
      </div>
    </form>
  );
}
