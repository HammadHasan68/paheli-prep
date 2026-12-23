'use client';

import * as React from 'react';
import { Download, Trash2, CheckCircle2, AlertCircle } from 'lucide-react';
import { ThemeSwitcher } from '@/components/theme/ThemeSwitcher';

export function SettingsPanel() {
  const [status, setStatus] = React.useState<{ type: 'ok' | 'err'; msg: string } | null>(null);
  const [isDeleting, setIsDeleting] = React.useState(false);

  async function handleExport() {
    setStatus(null);
    try {
      const res = await fetch('/api/user/export');
      const json = await res.json();
      const blob = new Blob([JSON.stringify(json.data ?? json, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `paheli-prep-export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setStatus({ type: 'ok', msg: 'Your data has been exported.' });
    } catch {
      setStatus({ type: 'err', msg: 'Could not export data.' });
    }
  }

  async function handleDeleteAll() {
    if (!window.confirm('Delete all your uploaded notes, concepts, and progress? This cannot be undone.')) {
      return;
    }
    setIsDeleting(true);
    setStatus(null);
    try {
      const res = await fetch('/api/user/delete', { method: 'DELETE' });
      if (!res.ok) {
        setStatus({ type: 'err', msg: 'Failed to delete data.' });
        return;
      }
      setStatus({ type: 'ok', msg: 'All your data has been deleted.' });
    } catch {
      setStatus({ type: 'err', msg: 'Network error while deleting data.' });
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-border bg-card p-5 space-y-3">
        <h2 className="text-base font-semibold">Appearance</h2>
        <p className="text-sm text-muted-foreground">Choose your preferred theme.</p>
        <ThemeSwitcher />
      </section>

      <section className="rounded-xl border border-border bg-card p-5 space-y-4">
        <h2 className="text-base font-semibold">Your Data</h2>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => void handleExport()}
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-4 py-2 text-sm font-medium hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export Data (JSON)</span>
          </button>

          <button
            type="button"
            disabled={isDeleting}
            onClick={() => void handleDeleteAll()}
            className="inline-flex items-center gap-2 rounded-lg border border-danger/40 bg-danger/10 px-4 py-2 text-sm font-medium text-danger hover:bg-danger/20 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            <span>{isDeleting ? 'Deleting...' : 'Delete Everything'}</span>
          </button>
        </div>

        {status && (
          <div
            role="status"
            className={`flex items-center gap-2 text-sm ${
              status.type === 'ok' ? 'text-success' : 'text-danger'
            }`}
          >
            {status.type === 'ok' ? (
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            ) : (
              <AlertCircle className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{status.msg}</span>
          </div>
        )}
      </section>
    </div>
  );
}
