'use client';

import * as React from 'react';
import { Sparkles, Send, Loader2 } from 'lucide-react';
import { COMPANION_CHIPS, type ChipId } from '@/features/companion/chips';
import { cn } from '@/lib/utils';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

interface CompanionPanelProps {
  conceptId?: string;
  puzzleId?: string;
  hasAttempted: boolean;
  lastAttemptText?: string;
}

export function CompanionPanel({
  conceptId,
  puzzleId,
  hasAttempted,
  lastAttemptText,
}: CompanionPanelProps) {
  const [messages, setMessages] = React.useState<Message[]>([]);
  const [input, setInput] = React.useState('');
  const [hintStep, setHintStep] = React.useState(1);
  const [isLoading, setIsLoading] = React.useState(false);

  async function sendRequest(opts: { chipId?: ChipId; label?: string; text?: string }) {
    const displayLabel = opts.label ?? opts.text ?? '';
    if (!displayLabel) return;

    const currentHint = opts.chipId === 'hint' ? hintStep : 1;
    setMessages((prev) => [
      ...prev,
      { id: `${Date.now()}-u`, role: 'user', content: displayLabel },
    ]);
    setIsLoading(true);

    try {
      const res = await fetch('/api/companion/chip', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conceptId,
          puzzleId,
          chipId: opts.chipId,
          message: opts.text,
          hintStep: currentHint,
          userAttempt: opts.chipId === 'why_wrong' ? lastAttemptText : undefined,
        }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        data: { reply: string } | null;
        error: { message: string } | null;
      };
      const replyText =
        json.ok && json.data
          ? json.data.reply
          : json.error?.message ?? 'Could not get a response.';

      setMessages((prev) => [
        ...prev,
        { id: `${Date.now()}-a`, role: 'assistant', content: replyText },
      ]);

      if (opts.chipId === 'hint') {
        setHintStep((prev) => Math.min(3, prev + 1));
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-e`,
          role: 'assistant',
          content: 'Network error. Please try again.',
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <aside
      aria-label="AI Study Companion"
      className="rounded-xl border border-border bg-card p-5 space-y-4"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
          <span>Study Companion</span>
        </div>
        <span className="text-xs text-muted-foreground">Hint {hintStep}/3</span>
      </div>

      <div className="flex flex-wrap gap-2">
        {COMPANION_CHIPS.map((chip) => {
          const disabled = Boolean(chip.requiresAttempt && !hasAttempted) || isLoading;
          return (
            <button
              key={chip.id}
              type="button"
              disabled={disabled}
              onClick={() => void sendRequest({ chipId: chip.id, label: chip.label })}
              className={cn(
                'rounded-full border border-border bg-background px-3 py-1.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                disabled
                  ? 'opacity-40 cursor-not-allowed'
                  : 'hover:border-primary/60 hover:bg-accent/40'
              )}
            >
              {chip.label}
            </button>
          );
        })}
      </div>

      <div
        aria-live="polite"
        className="space-y-3 max-h-64 overflow-y-auto rounded-lg border border-border bg-background/60 p-3 min-h-[120px]"
      >
        {messages.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            Tap a chip above or ask a question about this concept.
          </p>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={cn(
                'rounded-lg px-3 py-2 text-xs leading-relaxed whitespace-pre-wrap',
                m.role === 'user'
                  ? 'bg-primary text-primary-foreground ml-8'
                  : 'bg-muted text-foreground mr-4'
              )}
            >
              {m.content}
            </div>
          ))
        )}
        {isLoading && (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            <span>Thinking...</span>
          </div>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          const trimmed = input.trim();
          if (!trimmed || isLoading) return;
          setInput('');
          void sendRequest({ text: trimmed });
        }}
        className="flex gap-2"
      >
        <label htmlFor="companion-input" className="sr-only">
          Ask the study companion
        </label>
        <input
          id="companion-input"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask a follow-up question..."
          maxLength={500}
          className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <button
          type="submit"
          disabled={isLoading || !input.trim()}
          aria-label="Send message"
          className="inline-flex items-center justify-center rounded-lg bg-primary px-3 py-2 text-primary-foreground disabled:opacity-50"
        >
          <Send className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </form>
    </aside>
  );
}
