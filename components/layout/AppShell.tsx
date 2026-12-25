'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpen, Upload, BarChart3, Settings, Sparkles, X, UserRound } from 'lucide-react';
import { Logo } from '@/components/brand/Logo';
import { ThemeSwitcher } from '@/components/theme/ThemeSwitcher';
import { cn } from '@/lib/utils';
import { CompanionPanel } from '@/features/companion/CompanionPanel';

const NAV_ITEMS = [
  { href: '/', label: 'Upload', icon: Upload },
  { href: '/study', label: 'Study', icon: BookOpen },
  { href: '/progress', label: 'Progress', icon: BarChart3 },
  { href: '/settings', label: 'Settings', icon: Settings },
  { href: '/auth', label: 'Account', icon: UserRound },
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [assistantOpen, setAssistantOpen] = React.useState(true);

  return (
    <div className="relative z-10 min-h-screen flex flex-col md:flex-row text-foreground">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 border-r border-border bg-card">
        <div className="flex h-16 items-center px-6 border-b border-border">
          <Link
            href="/"
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md"
          >
            <Logo size="md" />
          </Link>
        </div>

        <nav aria-label="Main navigation" className="flex-1 px-4 py-6 space-y-1.5">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  active
                    ? 'bg-accent text-accent-foreground'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-border">
          <ThemeSwitcher className="w-full" compact />
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="md:hidden sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-card/95 backdrop-blur px-4">
        <Link
          href="/"
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md"
        >
          <Logo size="sm" />
        </Link>
        <ThemeSwitcher />
      </header>

      {/* Main Content */}
      <main className="flex-1 md:pl-64 pb-20 md:pb-0">
        <div className="mx-auto max-w-7xl px-4 py-7 sm:px-7 lg:px-10">{children}</div>
      </main>

      {!pathname.endsWith('/challenge') && <aside className={cn('fixed bottom-20 right-4 z-40 w-[min(25rem,calc(100vw-2rem))] transition duration-300 md:bottom-5', assistantOpen ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-4 opacity-0')} aria-hidden={!assistantOpen}>
        {assistantOpen && <div className="max-h-[min(75vh,44rem)] overflow-y-auto rounded-2xl border border-primary/30 bg-card shadow-2xl shadow-black/25">
          <div className="flex items-center justify-between border-b border-border px-4 py-3"><div className="flex items-center gap-2 text-sm font-semibold"><Sparkles className="h-4 w-4 text-primary" /> Your AI study buddy</div><button type="button" aria-label="Close study assistant" onClick={() => setAssistantOpen(false)} className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"><X className="h-4 w-4" /></button></div>
          <CompanionPanel hasAttempted={false} />
        </div>}
      </aside>}
      {!pathname.endsWith('/challenge') && !assistantOpen && <button type="button" onClick={() => setAssistantOpen(true)} className="fixed bottom-20 right-4 z-40 inline-flex items-center gap-2 rounded-full bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-xl shadow-primary/20 transition hover:-translate-y-0.5 md:bottom-5"><Sparkles className="h-4 w-4" /> Study buddy</button>}

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 flex h-16 items-center justify-around border-t border-border bg-card/95 backdrop-blur px-2"
      >
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex flex-col items-center justify-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                active ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
