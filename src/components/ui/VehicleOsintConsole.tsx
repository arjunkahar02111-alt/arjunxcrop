import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowUpRight,
  Car,
  Check,
  Coins,
  Copy,
  Loader2,
  Lock,
  RotateCcw,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { api, ApiError, type ApiVehicleOsintResponse } from '../../lib/api';
import { SITE_CONFIG } from '../../data/siteConfig';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

interface ParsedField {
  key: string;
  label: string;
  value: string;
}

function humanizeKey(raw: string): string {
  return raw
    .replace(/[._-]+/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function flattenPayload(value: unknown, prefix = '', depth = 0): ParsedField[] {
  if (depth > 3 || value === null || value === undefined) return [];

  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    const str = String(value).trim();
    if (!str) return [];
    return [{ key: prefix || 'Result', label: humanizeKey(prefix || 'Result'), value: str }];
  }

  if (Array.isArray(value)) {
    const primitives = value.every(
      (item) => typeof item === 'string' || typeof item === 'number' || typeof item === 'boolean'
    );
    if (primitives) {
      const joined = value.map(String).filter(Boolean).join(', ');
      return joined
        ? [{ key: prefix || 'Items', label: humanizeKey(prefix || 'Items'), value: joined }]
        : [];
    }
    return value.flatMap((item, idx) =>
      flattenPayload(item, prefix ? `${prefix} ${idx + 1}` : `Record ${idx + 1}`, depth + 1)
    );
  }

  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>);
    const results: ParsedField[] = [];
    for (const [k, v] of entries) {
      // Skip noise metadata fields that duplicate status booleans
      if (['api_key', 'token', 'key', 'secret'].includes(k.toLowerCase())) continue;
      const nextPrefix = prefix ? `${prefix} · ${k}` : k;
      results.push(...flattenPayload(v, nextPrefix, depth + 1));
    }
    return results;
  }

  return [];
}

/**
 * Sleek authenticated Vehicle Registration OSINT console.
 * All requests proxy strictly through POST /api/osint/vehicle (server-side env credentials).
 */
export function VehicleOsintConsole() {
  const { user, isAuthenticated, appConfig, refreshAuth } = useAuth();
  const { showToast } = useToast();

  const [plate, setPlate] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ApiVehicleOsintResponse | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const lookupCost = appConfig.osintVehicleCost ?? 10;
  const tokenBalance = user?.osintTokens ?? 0;
  const hasEnoughTokens = !isAuthenticated || tokenBalance >= lookupCost;
  const normalizedPlate = plate.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const fields = useMemo(() => (result ? flattenPayload(result.data) : []), [result]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isAuthenticated) {
      setError('Please sign in to run authorized vehicle lookups.');
      return;
    }

    if (tokenBalance < lookupCost) {
      setError(
        `Insufficient OSINT tokens. Each lookup costs ${lookupCost} tokens (your balance: ${tokenBalance}). Contact an admin to receive tokens.`
      );
      return;
    }

    if (!/^[A-Z0-9]{5,15}$/.test(normalizedPlate)) {
      setError('Enter a valid registration number (5–15 letters or digits, e.g. MH12DE1433).');
      return;
    }

    if (!acceptedTerms) {
      setError('Confirm acceptance of the OSINT Terms & Acceptable Use Policy before querying.');
      return;
    }

    setLoading(true);
    setResult(null);
    try {
      const res = await api.osint.lookupVehicle({
        number: normalizedPlate,
        acceptedTerms: true,
      });
      setResult(res);
      await refreshAuth();
      showToast({
        title: 'Lookup complete',
        description: `-${res.tokensCharged ?? lookupCost} tokens · Remaining: ${res.remainingTokens ?? Math.max(0, tokenBalance - lookupCost)}`,
        variant: 'success',
      });
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Unable to complete the lookup right now. Please try again.';
      setError(msg);
      if (err instanceof ApiError && err.status === 402) {
        await refreshAuth();
      }
    } finally {
      setLoading(false);
    }
  };

  const copyText = (text: string, key: string, label: string) => {
    navigator.clipboard
      ?.writeText(text)
      .then(() => {
        setCopiedKey(key);
        showToast({ title: `${label} copied`, variant: 'success', durationMs: 2200 });
        window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
      })
      .catch(() => {
        showToast({ title: 'Copy failed', variant: 'error' });
      });
  };

  const handleReset = () => {
    setPlate('');
    setResult(null);
    setError(null);
  };

  return (
    <div
      id="vehicle-lookup"
      className="scroll-mt-28 overflow-hidden rounded-3xl border border-white/[0.09] bg-[#0b0204]/82 backdrop-blur-2xl"
    >
      {/* Top crimson laser hairline */}
      <div className="corp-laser-line h-[1.5px] w-full opacity-75" aria-hidden="true" />

      <div className="p-6 sm:p-8">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 border-b border-white/[0.07] pb-6 sm:flex-row sm:items-center">
          <div className="flex items-start gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-red-500/30 bg-red-500/12 text-red-400 shadow-[0_0_24px_-8px_rgba(239,68,68,0.65)]">
              <Car className="h-5 w-5" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h3 className="font-display text-xl font-bold tracking-tight text-white sm:text-2xl">
                  Vehicle Registration Lookup
                </h3>
                <span className="font-mono text-[10px] font-semibold tracking-[0.14em] text-zinc-400 uppercase">
                  {appConfig.vehicleOsintEnabled === false ? 'Setup Pending' : 'Proxied API'}
                </span>
              </div>
              <p className="mt-1 text-sm text-zinc-400">
                Enter a vehicle registration number to retrieve structured public record fields
                through our authenticated server proxy.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1 font-mono text-[10px] font-semibold tracking-[0.12em] text-red-200 uppercase tabular-nums">
              <Coins className="h-3 w-3 text-red-400" />
              {isAuthenticated
                ? `${tokenBalance} Tokens · ${lookupCost}/search`
                : `${lookupCost} Tokens / Search`}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 font-mono text-[10px] font-medium tracking-[0.12em] text-zinc-300 uppercase">
              <ShieldCheck className="h-3 w-3 text-red-400" />
              Rate-Limited
            </span>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
            {/* Registration plate input */}
            <div className="ax-auth-input relative flex flex-1 items-center overflow-hidden rounded-2xl border border-white/12 bg-black/50 transition-all duration-200">
              <span className="flex h-full shrink-0 items-center border-r border-white/10 bg-white/[0.03] px-3.5 font-mono text-[10px] font-bold tracking-[0.16em] text-red-400 uppercase select-none">
                REG
              </span>
              <input
                type="text"
                value={plate}
                onChange={(e) => {
                  const next = e.target.value.toUpperCase().replace(/[^A-Z0-9\s-]/g, '').slice(0, 18);
                  setPlate(next);
                  if (error) setError(null);
                }}
                placeholder="MH12DE1433"
                autoComplete="off"
                spellCheck={false}
                aria-label="Vehicle registration number"
                className="w-full bg-transparent px-4 py-3.5 font-mono text-base font-semibold tracking-[0.22em] text-white uppercase placeholder-zinc-600 focus:outline-none sm:text-lg"
              />
              {plate && (
                <button
                  type="button"
                  onClick={() => setPlate('')}
                  aria-label="Clear registration number"
                  className="mr-3 rounded-lg p-1 text-zinc-500 transition hover:bg-white/10 hover:text-zinc-200"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Submit / Auth / Token gate button */}
            {!isAuthenticated ? (
              <Link
                to="/signin?redirect=/osint"
                className="btn-crimson btn-shimmer inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl px-7 py-3.5 font-display text-sm font-bold tracking-[0.04em] text-white uppercase"
              >
                <Lock className="h-4 w-4" />
                Sign In to Query
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            ) : !hasEnoughTokens ? (
              <a
                href={SITE_CONFIG.discordInvite}
                target="_blank"
                rel="noreferrer"
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl border border-red-500/45 bg-red-500/14 px-6 py-3.5 font-display text-sm font-bold tracking-[0.04em] text-red-100 uppercase transition hover:border-red-400 hover:bg-red-500/24"
              >
                <Coins className="h-4 w-4 text-red-400" />
                Need {lookupCost} Tokens
                <ArrowUpRight className="h-4 w-4" />
              </a>
            ) : (
              <button
                type="submit"
                disabled={loading}
                className="btn-crimson btn-shimmer inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl px-7 py-3.5 font-display text-sm font-bold tracking-[0.04em] text-white uppercase disabled:cursor-not-allowed disabled:opacity-65"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Querying…
                  </>
                ) : (
                  <>
                    <Search className="h-4 w-4" />
                    Run Lookup · {lookupCost}
                  </>
                )}
              </button>
            )}
          </div>

          {isAuthenticated && !hasEnoughTokens && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-xs text-zinc-300">
              <span>
                Your balance is <strong className="font-mono text-white tabular-nums">{tokenBalance}</strong> tokens.
                Each successful lookup uses <strong className="font-mono text-white">{lookupCost}</strong> tokens — failed or unconfigured requests are never charged.
              </span>
              <a
                href={SITE_CONFIG.discordInvite}
                target="_blank"
                rel="noreferrer"
                className="shrink-0 font-semibold text-red-400 underline decoration-red-500/35 underline-offset-4 hover:text-red-300"
              >
                Request Tokens on Discord
              </a>
            </div>
          )}

          {/* Explicit Terms & AUP confirmation */}
          <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-zinc-400 select-none">
            <input
              type="checkbox"
              checked={acceptedTerms}
              onChange={(e) => {
                setAcceptedTerms(e.target.checked);
                if (error) setError(null);
              }}
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-white/20 bg-black/60 accent-red-500"
            />
            <span>
              I confirm this lookup has a lawful, authorized purpose and agree to the{' '}
              <Link
                to="/osint-terms"
                className="font-medium text-zinc-200 underline decoration-white/25 underline-offset-2 transition hover:text-red-400 hover:decoration-red-400"
              >
                OSINT Terms &amp; Acceptable Use Policy
              </Link>
              . Queries are audited and rate-limited.
            </span>
          </label>
        </form>

        {/* Animated lookup progress bar */}
        <AnimatePresence>
          {loading && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden pt-5"
            >
              <div className="corp-laser-line h-1 w-full rounded-full" />
              <p className="mt-2.5 font-mono text-[11px] tracking-[0.12em] text-zinc-400 uppercase">
                Resolving record for <span className="text-white">{normalizedPlate}</span>…
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Error banner */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              className="mt-5 flex items-start gap-2.5 rounded-2xl border border-red-500/35 bg-red-500/10 px-4 py-3 text-xs leading-relaxed text-red-200"
              role="alert"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
              <span>{error}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Structured Dossier Results */}
        <AnimatePresence>
          {result && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="mt-7 overflow-hidden rounded-2xl border border-white/[0.09] bg-black/45"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] bg-white/[0.02] px-5 py-3.5">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-sm font-bold tracking-[0.18em] text-white">
                    {result.query}
                  </span>
                  <span className="h-3.5 w-px bg-white/15" aria-hidden="true" />
                  <span className="font-mono text-[10px] tracking-[0.12em] text-zinc-400 uppercase tabular-nums">
                    {result.cached ? 'Cached' : 'Live'} ·{' '}
                    {new Date(result.fetchedAt).toLocaleTimeString()}
                    {typeof result.tokensCharged === 'number' &&
                      ` · -${result.tokensCharged} tokens`}
                    {typeof result.remainingTokens === 'number' &&
                      ` · Bal ${result.remainingTokens}`}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      copyText(JSON.stringify(result.data, null, 2), 'all-json', 'JSON record')
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] font-semibold text-zinc-200 transition hover:border-red-500/40 hover:text-white"
                  >
                    {copiedKey === 'all-json' ? (
                      <Check className="h-3.5 w-3.5 text-red-400" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    Copy JSON
                  </button>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-transparent px-3 py-1.5 text-[11px] font-semibold text-zinc-400 transition hover:border-white/25 hover:text-white"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Clear
                  </button>
                </div>
              </div>

              {fields.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2">
                  {fields.map((field, idx) => (
                    <div
                      key={`${field.key}-${idx}`}
                      className={`group/field flex items-start justify-between gap-3 border-b border-white/[0.06] px-5 py-3.5 transition-colors hover:bg-white/[0.025] ${
                        idx % 2 === 1 ? 'sm:border-l sm:border-white/[0.06]' : ''
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-mono text-[10px] font-medium tracking-[0.12em] text-zinc-500 uppercase">
                          {field.label}
                        </p>
                        <p className="mt-1 break-words text-sm font-medium text-zinc-100">
                          {field.value}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyText(field.value, `f-${idx}`, field.label)}
                        aria-label={`Copy ${field.label}`}
                        className="mt-1 shrink-0 rounded-md p-1.5 text-zinc-500 opacity-0 transition group-hover/field:opacity-100 hover:bg-white/10 hover:text-white"
                      >
                        {copiedKey === `f-${idx}` ? (
                          <Check className="h-3.5 w-3.5 text-red-400" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <pre className="max-h-80 overflow-auto p-5 font-mono text-xs leading-relaxed text-zinc-300">
                  {JSON.stringify(result.data, null, 2)}
                </pre>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
