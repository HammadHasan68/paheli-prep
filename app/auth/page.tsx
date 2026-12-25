import { AuthPanel } from '@/features/auth/AuthPanel';

export default function AuthPage() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center gap-6 py-8">
      <div className="text-center">
        <h1 className="text-3xl font-bold tracking-tight">Your Paheli Prep account</h1>
        <p className="mt-2 text-sm text-muted-foreground">Sign in or create an account to keep your learning progress.</p>
      </div>
      <AuthPanel />
    </div>
  );
}
