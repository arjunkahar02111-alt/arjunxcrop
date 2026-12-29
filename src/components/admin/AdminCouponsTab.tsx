import { useState, type FormEvent } from 'react';
import { Loader2, Pause, Play, Plus, Tag, Trash2 } from 'lucide-react';
import { api, type ApiCoupon } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import { SpotlightCard } from '../effects/SpotlightCard';
import { cn } from '../../utils/format';

export function AdminCouponsTab({
  coupons,
  setCoupons,
}: {
  coupons: ApiCoupon[];
  setCoupons: React.Dispatch<React.SetStateAction<ApiCoupon[]>>;
}) {
  const { showToast } = useToast();
  const [code, setCode] = useState('');
  const [type, setType] = useState<'percent' | 'fixed'>('percent');
  const [value, setValue] = useState('20');
  const [minOrderInr, setMinOrderInr] = useState('0');
  const [maxUses, setMaxUses] = useState('0');
  const [expiresInDays, setExpiresInDays] = useState('30');
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await api.admin.createCoupon({
        code: code.trim().toUpperCase(),
        type,
        value: Number(value) || 0,
        minOrderInr: Number(minOrderInr) || 0,
        maxUses: Number.parseInt(maxUses, 10) || 0,
        expiresInDays: Number(expiresInDays) > 0 ? Number(expiresInDays) : null,
      });
      setCoupons((prev) => [res.coupon, ...prev]);
      setCode('');
      showToast({
        title: `Coupon ${res.coupon.code} created`,
        description: `${res.coupon.type === 'percent' ? `${res.coupon.value}%` : `₹${res.coupon.value}`} discount is live.`,
        variant: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Failed to create coupon',
        description: err instanceof Error ? err.message : 'Check coupon fields.',
        variant: 'error',
      });
    } finally {
      setCreating(false);
    }
  };

  const handleToggle = async (c: ApiCoupon) => {
    setBusyId(c.id);
    try {
      const res = await api.admin.updateCoupon(c.id, { active: !c.active });
      setCoupons((prev) => prev.map((x) => (x.id === c.id ? res.coupon : x)));
      showToast({
        title: res.coupon.active ? `Activated ${c.code}` : `Paused ${c.code}`,
        variant: 'info',
      });
    } catch (err) {
      showToast({
        title: 'Update failed',
        description: err instanceof Error ? err.message : 'Could not update coupon.',
        variant: 'error',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (c: ApiCoupon) => {
    setBusyId(c.id);
    try {
      await api.admin.deleteCoupon(c.id);
      setCoupons((prev) => prev.filter((x) => x.id !== c.id));
      showToast({ title: `Deleted ${c.code}`, variant: 'info' });
    } catch (err) {
      showToast({
        title: 'Delete failed',
        description: err instanceof Error ? err.message : 'Could not delete coupon.',
        variant: 'error',
      });
    } finally {
      setBusyId(null);
    }
  };

  const totalUses = coupons.reduce((sum, c) => sum + (c.usedCount || 0), 0);
  const activeCount = coupons.filter((c) => c.active).length;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SpotlightCard className="p-5">
          <p className="text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
            Total Coupons
          </p>
          <p className="mt-2 font-display text-3xl font-extrabold text-white tabular-nums">
            {coupons.length}
          </p>
        </SpotlightCard>
        <SpotlightCard className="p-5">
          <p className="text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
            Active Codes
          </p>
          <p className="mt-2 font-display text-3xl font-extrabold text-emerald-400 tabular-nums">
            {activeCount}
          </p>
        </SpotlightCard>
        <SpotlightCard className="p-5">
          <p className="text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
            Redemptions
          </p>
          <p className="mt-2 font-display text-3xl font-extrabold text-white tabular-nums">
            {totalUses}
          </p>
        </SpotlightCard>
      </div>

      {/* Create Coupon Form */}
      <form onSubmit={handleCreate} className="blaze-glass space-y-4 rounded-3xl p-6">
        <div className="flex items-center gap-2.5 border-b border-white/[0.07] pb-3">
          <Tag className="h-4 w-4 text-red-400" />
          <h2 className="font-display text-base font-bold text-white">Create Promo Code</h2>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <input
            type="text"
            required
            minLength={3}
            maxLength={24}
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))}
            placeholder="LAUNCH20"
            className="rounded-xl border border-white/10 bg-black/50 px-3 py-2 font-mono text-xs font-bold text-white uppercase placeholder-zinc-500 outline-none focus:border-red-500/60"
          />
          <select
            value={type}
            onChange={(e) => setType(e.target.value as 'percent' | 'fixed')}
            className="rounded-xl border border-white/10 bg-black/70 px-3 py-2 text-xs text-white outline-none focus:border-red-500/60"
          >
            <option value="percent">% Percent Off</option>
            <option value="fixed">₹ Flat Off</option>
          </select>
          <input
            type="number"
            required
            min={1}
            max={type === 'percent' ? 95 : 100000}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={type === 'percent' ? '20 (%)' : '200 (₹)'}
            className="rounded-xl border border-white/10 bg-black/50 px-3 py-2 font-mono text-xs text-white outline-none focus:border-red-500/60"
          />
          <input
            type="number"
            min={0}
            value={minOrderInr}
            onChange={(e) => setMinOrderInr(e.target.value)}
            placeholder="Min ₹ (0=any)"
            title="Minimum order value in INR"
            className="rounded-xl border border-white/10 bg-black/50 px-3 py-2 font-mono text-xs text-white outline-none focus:border-red-500/60"
          />
          <input
            type="number"
            min={0}
            value={maxUses}
            onChange={(e) => setMaxUses(e.target.value)}
            placeholder="Max uses (0=∞)"
            title="Max redemptions (0 for unlimited)"
            className="rounded-xl border border-white/10 bg-black/50 px-3 py-2 font-mono text-xs text-white outline-none focus:border-red-500/60"
          />
          <input
            type="number"
            min={0}
            value={expiresInDays}
            onChange={(e) => setExpiresInDays(e.target.value)}
            placeholder="Days (0=never)"
            title="Expires in days (0 for never)"
            className="rounded-xl border border-white/10 bg-black/50 px-3 py-2 font-mono text-xs text-white outline-none focus:border-red-500/60"
          />
        </div>

        <button
          type="submit"
          disabled={creating}
          className="btn-crimson btn-shimmer inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-xs font-bold text-white disabled:opacity-60"
        >
          {creating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
          Create Coupon
        </button>
      </form>

      {/* Coupons List */}
      <div className="blaze-glass overflow-hidden rounded-3xl">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-xs">
            <thead className="border-b border-white/[0.06] bg-white/[0.02] text-[10.5px] tracking-wider text-zinc-400 uppercase">
              <tr>
                <th className="px-5 py-3">Code</th>
                <th className="px-4 py-3">Discount</th>
                <th className="px-4 py-3">Min Order</th>
                <th className="px-4 py-3">Usage</th>
                <th className="px-4 py-3">Expires</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {coupons.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-zinc-500">
                    No promo codes yet. Create one above to run a discount campaign.
                  </td>
                </tr>
              ) : (
                coupons.map((c) => (
                  <tr key={c.id} className="hover:bg-white/[0.025]">
                    <td className="px-5 py-3.5 font-mono font-bold text-red-300">{c.code}</td>
                    <td className="px-4 py-3.5 font-bold text-white">
                      {c.type === 'percent' ? `${c.value}% OFF` : `₹${c.value} OFF`}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-zinc-300">
                      {c.minOrderInr > 0 ? `₹${c.minOrderInr}` : 'Any'}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-zinc-300 tabular-nums">
                      {c.usedCount} / {c.maxUses > 0 ? c.maxUses : '∞'}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-zinc-400">
                      {c.expiresAt ? new Date(c.expiresAt).toLocaleDateString() : 'Never'}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={cn(
                          'rounded-full px-2 py-0.5 text-[10px] font-bold uppercase',
                          c.active
                            ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/35'
                            : 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/35'
                        )}
                      >
                        {c.active ? 'Active' : 'Paused'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={busyId === c.id}
                          onClick={() => void handleToggle(c)}
                          className="inline-flex items-center gap-1 rounded-lg border border-white/12 bg-white/[0.04] px-2.5 py-1 text-[11px] font-semibold text-zinc-200 hover:border-red-500/45"
                        >
                          {c.active ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3 text-emerald-400" />}
                          {c.active ? 'Pause' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          disabled={busyId === c.id}
                          onClick={() => void handleDelete(c)}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-red-500/30 bg-red-500/10 text-red-300 hover:bg-red-500/20"
                          aria-label={`Delete ${c.code}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
