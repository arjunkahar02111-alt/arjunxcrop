import { useEffect, useState, type FormEvent } from 'react';
import { Loader2, Save, ShieldAlert, SlidersHorizontal, Wrench } from 'lucide-react';
import { api, type ApiSiteSettings } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { cn } from '../../utils/format';

export function AdminSettingsTab({
  settings,
  setSettings,
}: {
  settings: ApiSiteSettings;
  setSettings: React.Dispatch<React.SetStateAction<ApiSiteSettings>>;
}) {
  const { showToast } = useToast();
  const { refreshAuth } = useAuth();

  const [maintenanceMode, setMaintenanceMode] = useState(settings.maintenanceMode);
  const [maintenanceMessage, setMaintenanceMessage] = useState(settings.maintenanceMessage);
  const [freeSignupTokens, setFreeSignupTokens] = useState(String(settings.freeSignupTokens));
  const [osintVehicleCost, setOsintVehicleCost] = useState(String(settings.osintVehicleCost));
  const [referralBonusTokens, setReferralBonusTokens] = useState(
    String(settings.referralBonusTokens)
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setMaintenanceMode(settings.maintenanceMode);
    setMaintenanceMessage(settings.maintenanceMessage);
    setFreeSignupTokens(String(settings.freeSignupTokens));
    setOsintVehicleCost(String(settings.osintVehicleCost));
    setReferralBonusTokens(String(settings.referralBonusTokens));
  }, [settings]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.admin.updateSettings({
        maintenanceMode,
        maintenanceMessage: maintenanceMessage.trim(),
        freeSignupTokens: Number.parseInt(freeSignupTokens, 10) || 0,
        osintVehicleCost: Math.max(1, Number.parseInt(osintVehicleCost, 10) || 10),
        referralBonusTokens: Number.parseInt(referralBonusTokens, 10) || 0,
      });
      setSettings(res.settings);
      // Reload public config across the app
      await refreshAuth();
      showToast({
        title: 'Site settings saved',
        description: res.settings.maintenanceMode
          ? 'Maintenance Mode is ON (admins bypass).'
          : 'Live settings synced via MongoDB.',
        variant: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Save failed',
        description: err instanceof Error ? err.message : 'Unable to save settings.',
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Maintenance Kill-Switch */}
      <div
        className={cn(
          'blaze-glass rounded-3xl border p-6 transition',
          maintenanceMode ? 'border-amber-500/45 bg-amber-500/[0.06]' : 'border-white/[0.09]'
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span
              className={cn(
                'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border',
                maintenanceMode
                  ? 'border-amber-400/45 bg-amber-500/20 text-amber-300'
                  : 'border-red-500/35 bg-red-500/14 text-red-400'
              )}
            >
              <Wrench className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-base font-bold text-white">
                Maintenance Mode Kill-Switch
              </h2>
              <p className="mt-0.5 text-xs text-zinc-400">
                Displays a branded maintenance curtain to visitors &amp; members. Admins bypass it
                automatically.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMaintenanceMode((prev) => !prev)}
            className={cn(
              'relative inline-flex h-8 w-16 shrink-0 items-center rounded-full border transition',
              maintenanceMode
                ? 'border-amber-400 bg-amber-500/80'
                : 'border-white/15 bg-white/[0.08]'
            )}
            aria-pressed={maintenanceMode}
            aria-label="Toggle maintenance mode"
          >
            <span
              className={cn(
                'inline-block h-6 w-6 rounded-full bg-white shadow transition-transform',
                maintenanceMode ? 'translate-x-8' : 'translate-x-1'
              )}
            />
          </button>
        </div>

        <div className="mt-4">
          <label className="mb-1.5 block text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
            Maintenance Notice Message
          </label>
          <textarea
            rows={2}
            minLength={5}
            maxLength={280}
            value={maintenanceMessage}
            onChange={(e) => setMaintenanceMessage(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-black/50 px-3.5 py-2.5 text-sm text-white outline-none focus:border-red-500/60"
          />
          {maintenanceMode && (
            <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-amber-300">
              <ShieldAlert className="h-3.5 w-3.5" />
              Visitors will see this message immediately after you click Save Settings.
            </p>
          )}
        </div>
      </div>

      {/* Live Token Economy */}
      <div className="blaze-glass rounded-3xl p-6">
        <div className="flex items-center gap-2.5 border-b border-white/[0.07] pb-4">
          <SlidersHorizontal className="h-4 w-4 text-red-400" />
          <div>
            <h2 className="font-display text-base font-bold text-white">
              Dynamic OSINT Token Economy
            </h2>
            <p className="text-xs text-zinc-400">
              Adjust token rewards &amp; lookup pricing live without redeploying
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
              Free Signup Tokens
            </label>
            <input
              type="number"
              min={0}
              max={5000}
              value={freeSignupTokens}
              onChange={(e) => setFreeSignupTokens(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-black/50 px-3.5 py-2.5 font-mono text-sm font-bold text-white outline-none focus:border-red-500/60"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
              OSINT Lookup Cost
            </label>
            <input
              type="number"
              min={1}
              max={1000}
              value={osintVehicleCost}
              onChange={(e) => setOsintVehicleCost(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-black/50 px-3.5 py-2.5 font-mono text-sm font-bold text-white outline-none focus:border-red-500/60"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
              Referral Bonus Tokens
            </label>
            <input
              type="number"
              min={0}
              max={1000}
              value={referralBonusTokens}
              onChange={(e) => setReferralBonusTokens(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-black/50 px-3.5 py-2.5 font-mono text-sm font-bold text-white outline-none focus:border-red-500/60"
            />
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono text-[10.5px] text-zinc-500">
            {settings.updatedAt
              ? `Last updated ${new Date(settings.updatedAt).toLocaleString()} by ${settings.updatedBy}`
              : 'Using default site configuration'}
          </p>
          <button
            type="submit"
            disabled={saving}
            className="btn-crimson btn-shimmer inline-flex items-center gap-2 rounded-full px-7 py-2.5 text-xs font-bold text-white disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            Save Live Settings
          </button>
        </div>
      </div>
    </form>
  );
}
