'use client';

import * as React from 'react';
import { useTheme } from 'next-themes';
import { Sun, Moon, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { AppTheme } from './ThemeProvider';

const THEME_OPTIONS: { value: AppTheme; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'aurora', label: 'Aurora', icon: Sparkles },
];

const emptySubscribe = () => () => {};

export function ThemeSwitcher({ className, compact = false }: { className?: string; compact?: boolean }) {
  const { theme, setTheme } = useTheme();
  const mounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  if (!mounted) {
    return (
      <div
        className={cn(
          'inline-flex h-9 items-center rounded-lg border border-border bg-card p-1 gap-1',
          className
        )}
        aria-hidden="true"
      >
        <div className="h-7 w-20 rounded-md bg-muted animate-pulse" />
      </div>
    );
  }

  return (
    <div
      role="radiogroup"
      aria-label="Theme"
      className={cn(
        'inline-flex min-w-0 items-center rounded-lg border border-border bg-card p-1 gap-1',
        compact && 'w-full justify-between',
        className
      )}
    >
      {THEME_OPTIONS.map(({ value, label, icon: Icon }) => {
        const active = theme === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => setTheme(value)}
            className={cn(
              'inline-flex min-w-0 items-center justify-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              compact && 'flex-1 px-2',
              active
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
            )}
          >
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            <span className={compact ? 'sr-only' : undefined}>{label}</span>
          </button>
        );
      })}
    </div>
  );
}
