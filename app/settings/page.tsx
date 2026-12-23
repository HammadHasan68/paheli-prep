import { SettingsPanel } from '@/features/settings/SettingsPanel';

export default function SettingsPage() {
  return (
    <div className="space-y-6 py-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Manage your theme preferences, data export, and account data.
        </p>
      </div>
      <SettingsPanel />
    </div>
  );
}
