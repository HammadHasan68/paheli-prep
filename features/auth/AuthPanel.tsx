'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { cn } from '@/lib/utils';

type Mode = 'sign-in' | 'sign-up';

export function AuthPanel() {
  const router = useRouter();
  const [mode, setMode] = React.useState<Mode>('sign-in');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [message, setMessage] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [signedInEmail, setSignedInEmail] = React.useState<string | null>(null);

  React.useEffect(() => {
    const supabase = createClient();
    void supabase.auth.getUser().then(({ data }) => {
      if (data.user && !data.user.is_anonymous) setSignedInEmail(data.user.email ?? null);
    });
  }, []);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    const supabase = createClient();

    try {
      if (mode === 'sign-in') {
        const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
        if (authError) throw authError;
        setMessage('You are signed in.');
      } else {
        const { data: { user } } = await supabase.auth.getUser();
        if (user?.is_anonymous) {
          const { error: authError } = await supabase.auth.updateUser({ email, password });
          if (authError) throw authError;
          setMessage('Your guest account is now protected with this email and password.');
        } else {
          const { data, error: authError } = await supabase.auth.signUp({ email, password });
          if (authError) throw authError;
          setMessage(data.session ? 'Your account is ready.' : 'Check your email to confirm your account, then sign in.');
        }
      }
      const { data } = await supabase.auth.getUser();
      setSignedInEmail(data.user && !data.user.is_anonymous ? data.user.email ?? email : null);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Authentication failed. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    setBusy(true);
    setError(null);
    const { error: authError } = await createClient().auth.signOut();
    if (authError) setError(authError.message);
    else {
      setSignedInEmail(null);
      setMessage('You are signed out.');
      router.refresh();
    }
    setBusy(false);
  }

  return (
    <section className="w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-xl sm:p-8">
      {signedInEmail ? (
        <div className="space-y-5">
          <div>
            <h2 className="text-xl font-semibold">Account</h2>
            <p className="mt-2 text-sm text-muted-foreground">Signed in as <span className="font-medium text-foreground">{signedInEmail}</span></p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/" className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Continue studying</Link>
            <button type="button" disabled={busy} onClick={() => void signOut()} className="rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50">Sign out</button>
          </div>
        </div>
      ) : (
        <>
          <div className="mb-6">
            <h2 className="text-xl font-semibold">{mode === 'sign-in' ? 'Welcome back' : 'Create your account'}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{mode === 'sign-in' ? 'Sign in to continue your learning.' : 'Save your learning workspace to your account.'}</p>
          </div>
          <div role="tablist" aria-label="Account action" className="mb-5 grid grid-cols-2 rounded-lg bg-muted p-1">
            {(['sign-in', 'sign-up'] as const).map((tab) => <button key={tab} type="button" role="tab" aria-selected={mode === tab} onClick={() => { setMode(tab); setError(null); setMessage(null); }} className={cn('rounded-md px-3 py-2 text-sm font-medium', mode === tab ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground')}>{tab === 'sign-in' ? 'Log in' : 'Sign up'}</button>)}
          </div>
          <form onSubmit={(event) => void submit(event)} className="space-y-4">
            <label className="block space-y-1.5 text-sm font-medium">Email<input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="w-full rounded-lg border border-border bg-background px-3 py-2.5 font-normal outline-none focus:ring-2 focus:ring-ring" /></label>
            <label className="block space-y-1.5 text-sm font-medium">Password<input required minLength={6} type="password" autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'} value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-lg border border-border bg-background px-3 py-2.5 font-normal outline-none focus:ring-2 focus:ring-ring" /><span className="block text-xs font-normal text-muted-foreground">Use at least 6 characters.</span></label>
            {error && <p role="alert" className="text-sm text-danger">{error}</p>}
            {message && <p role="status" className="text-sm text-success">{message}</p>}
            <button type="submit" disabled={busy} className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-50">{busy ? 'Please wait…' : mode === 'sign-in' ? 'Log in' : 'Create account'}</button>
          </form>
          <p className="mt-5 text-center text-xs text-muted-foreground">You can keep using Paheli Prep as a guest without an account.</p>
        </>
      )}
      {error && signedInEmail && <p role="alert" className="mt-4 text-sm text-danger">{error}</p>}
      {message && signedInEmail && <p role="status" className="mt-4 text-sm text-success">{message}</p>}
    </section>
  );
}
