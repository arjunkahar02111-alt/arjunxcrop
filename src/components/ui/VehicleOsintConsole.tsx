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
  FileText,
  Info,
  Loader2,
  Lock,
  RotateCcw,
  Search,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { api, ApiError, type ApiVehicleOsintResponse } from '../../lib/api';
import { SITE_CONFIG } from '../../data/siteConfig';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { cn } from '../../utils/format';

interface ParsedField {
  key: string;
  label: string;
  value: string;
}

interface DossierSection {
  id: string;
  title: string;
  fields: ParsedField[];
}

const SKIP_KEYS = new Set([
  'api_key',
  'token',
  'key',
  'secret',
  'botowner',
  'premium bot',
  'developer',
  'your usage',
]);

function stripLeadingDecor(input: string): string {
  // Remove leading emojis, pictographs, variation selectors, and box-drawing glyphs
  return input
    .replace(/^[\p{Extended_Pictographic}\uFE0F\u200D\u2600-\u27BF\s•\-–—]+/gu, '')
    .trim();
}

function humanizeKey(raw: string): string {
  return raw
    .replace(/[._-]+/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatPlateDisplay(raw: string): string {
  const s = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const m = s.match(/^([A-Z]{2})(\d{1,2})([A-Z]{1,3})(\d{1,4})$/);
  if (m) return `${m[1]} ${m[2]} ${m[3]} ${m[4]}`;
  return s;
}

/** Parses upstream formatted text report (sections + `Key : Value` lines) into dossier sections. */
function parseTextReport(rawText: string): DossierSection[] {
  const lines = rawText.split(/\r?\n/);
  const sections: DossierSection[] = [];
  let current: DossierSection | null = null;

  const pushSection = (title: string) => {
    const clean = stripLeadingDecor(title);
    if (!clean) return;
    if (/vehicle\s+lookup\s+result/i.test(clean)) return;
    const id = clean.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    current = { id, title: clean, fields: [] };
    sections.push(current);
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    // Skip divider bars (━━━, ---, ===)
    if (/^[━─═\-_*]{4,}$/.test(line)) continue;

    const colonIdx = line.indexOf(':');
    if (colonIdx > 0) {
      const leftRaw = stripLeadingDecor(line.slice(0, colonIdx)).replace(/\s+/g, ' ').trim();
      const rightRaw = line.slice(colonIdx + 1).trim();
      if (!leftRaw || !rightRaw) continue;
      if (SKIP_KEYS.has(leftRaw.toLowerCase())) continue;

      if (!current) {
        pushSection('Details');
      }
      current!.fields.push({
        key: `${current!.id}-${leftRaw}`,
        label: leftRaw,
        value: rightRaw,
      });
      continue;
    }

    // Header line (all caps / section title without colon)
    pushSection(line);
  }

  return sections.filter((s) => s.fields.length > 0);
}

/** Converts flat or nested JSON payloads into clean dossier sections. */
function parseJsonPayload(data: unknown): DossierSection[] {
  if (!data || typeof data !== 'object') return [];

  // Handle `{ raw: "..." }` text reports returned by server proxy
  const rec = data as Record<string, unknown>;
  if (typeof rec.raw === 'string' && Object.keys(rec).length === 1) {
    if (/^<!doctype\s+html/i.test(rec.raw.trim()) || /<script\b/i.test(rec.raw)) {
      return [];
    }
    return parseTextReport(rec.raw);
  }

  const topFields: ParsedField[] = [];
  const sections: DossierSection[] = [];

  const flattenObject = (obj: Record<string, unknown>, prefix = '', depth = 0): ParsedField[] => {
    if (depth > 3) return [];
    const out: ParsedField[] = [];
    for (const [k, v] of Object.entries(obj)) {
      if (SKIP_KEYS.has(k.toLowerCase()) || v === null || v === undefined) continue;
      const label = prefix ? `${prefix} · ${humanizeKey(k)}` : humanizeKey(k);
      if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
        const str = String(v).trim();
        if (str) out.push({ key: `${prefix}-${k}`, label, value: str });
      } else if (Array.isArray(v)) {
        const primitives = v.every(
          (i) => typeof i === 'string' || typeof i === 'number' || typeof i === 'boolean'
        );
        if (primitives) {
          const joined = v.map(String).filter(Boolean).join(', ');
          if (joined) out.push({ key: `${prefix}-${k}`, label, value: joined });
        } else {
          v.forEach((item, idx) => {
            if (item && typeof item === 'object') {
              out.push(
                ...flattenObject(item as Record<string, unknown>, `${label} ${idx + 1}`, depth + 1)
              );
            }
          });
        }
      } else if (typeof v === 'object') {
        out.push(...flattenObject(v as Record<string, unknown>, label, depth + 1));
      }
    }
    return out;
  };

  for (const [k, v] of Object.entries(rec)) {
    if (SKIP_KEYS.has(k.toLowerCase()) || v === null || v === undefined) continue;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      const fields = flattenObject(v as Record<string, unknown>);
      if (fields.length > 0) {
        sections.push({
          id: k.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          title: humanizeKey(k),
          fields,
        });
      }
    } else if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
      const str = String(v).trim();
      if (str) {
        topFields.push({ key: k, label: humanizeKey(k), value: str });
      }
    }
  }

  if (topFields.length > 0) {
    sections.unshift({ id: 'overview', title: 'Overview', fields: topFields });
  }
  return sections;
}

function getFieldValue(sections: DossierSection[], pattern: RegExp): string | null {
  for (const s of sections) {
    for (const f of s.fields) {
      if (pattern.test(f.label) && f.value && f.value.toUpperCase() !== 'N/A') {
        return f.value;
      }
    }
  }
  return null;
}

function sectionIcon(title: string) {
  const t = title.toLowerCase();
  if (t.includes('owner')) return User;
  if (t.includes('policy') || t.includes('insur')) return ShieldCheck;
  if (t.includes('vehicle')) return Car;
  if (t.includes('lead') || t.includes('message')) return Info;
  return FileText;
}

/**
 * Sleek authenticated & token-gated Vehicle Registration OSINT console.
 * Parses both structured JSON payloads and formatted text reports into animated dossier cards.
 */
export function VehicleOsintConsole() {
  const { user, isAuthenticated, appConfig, refreshAuth } = useAuth();
  const { showToast } = useToast();

  const [plate, setPlate] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ApiVehicleOsintResponse | null>(null);
  const [activeSection, setActiveSection] = useState<string>('all');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const lookupCost = appConfig.osintVehicleCost ?? 10;
  const tokenBalance = user?.osintTokens ?? 0;
  const hasEnoughTokens = !isAuthenticated || tokenBalance >= lookupCost;
  const normalizedPlate = plate.toUpperCase().replace(/[^A-Z0-9]/g, '');

  const sections = useMemo(() => (result ? parseJsonPayload(result.data) : []), [result]);

  const heroMeta = useMemo(() => {
    const make = getFieldValue(sections, /^make$/i);
    const model = getFieldValue(sections, /^model$/i);
    const makeModel = getFieldValue(sections, /make\/model/i);
    const variant = getFieldValue(sections, /^variant$/i);
    const fuel = getFieldValue(sections, /^fuel$/i);
    const year = getFieldValue(sections, /mfg year|year/i);
    const rto = getFieldValue(sections, /^rto$/i);
    const seats = getFieldValue(sections, /^seats$/i);
    const owner = getFieldValue(sections, /^name$/i);
    const status = getFieldValue(sections, /^status$/i);
    const title = [make, model].filter(Boolean).join(' ') || makeModel || 'Vehicle Record';
    return {
      title,
      variant,
      owner,
      status,
      chips: [fuel, year, rto, seats ? `${seats} Seats` : null].filter(Boolean) as string[],
    };
  }, [sections]);

  const visibleSections =
    activeSection === 'all' ? sections : sections.filter((s) => s.id === activeSection);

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
      setError('Enter a valid registration number (5–15 letters or digits, e.g. PB10HS2829).');
      return;
    }

    if (!acceptedTerms) {
      setError('Confirm acceptance of the OSINT Terms & Acceptable Use Policy before querying.');
      return;
    }

    setLoading(true);
    setResult(null);
    setActiveSection('all');
    try {
      const res = await api.osint.lookupVehicle({
        number: normalizedPlate,
        acceptedTerms: true,
      });
      setResult(res);
      await refreshAuth();
      showToast({
        title: 'Dossier ready',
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

  const buildFormattedText = () => {
    if (!result) return '';
    return [
      `VEHICLE DOSSIER — ${result.query}`,
      ...sections.flatMap((s) => [
        '',
        `[${s.title.toUpperCase()}]`,
        ...s.fields.map((f) => `${f.label}: ${f.value}`),
      ]),
    ].join('\n');
  };

  const handleReset = () => {
    setPlate('');
    setResult(null);
    setError(null);
    setActiveSection('all');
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
                Enter a vehicle registration number to retrieve a structured public-record dossier
                through our authenticated server proxy.
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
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
                placeholder="PB10HS2829"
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
                    Scanning…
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
                Your balance is{' '}
                <strong className="font-mono text-white tabular-nums">{tokenBalance}</strong> tokens.
                Each successful lookup uses <strong className="font-mono text-white">{lookupCost}</strong>{' '}
                tokens — failed or blocked requests are never charged.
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

        {/* Animated scanning bar */}
        <AnimatePresence>
          {loading && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden pt-6"
            >
              <div className="corp-laser-line h-1 w-full rounded-full" />
              <div className="mt-3 flex items-center justify-between font-mono text-[11px] tracking-[0.12em] text-zinc-400 uppercase">
                <span>
                  Compiling vehicle dossier for{' '}
                  <span className="text-white">{formatPlateDisplay(normalizedPlate)}</span>
                </span>
                <span className="text-red-400">Live Query</span>
              </div>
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

        {/* Animated Architectural Dossier Results */}
        <AnimatePresence>
          {result && (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
              className="mt-8 space-y-5"
            >
              {/* Stylized Vehicle Hero Card */}
              <div className="relative overflow-hidden rounded-2xl border border-white/[0.09] bg-gradient-to-br from-[#170508]/95 via-[#0d0204]/95 to-[#070102] p-5 sm:p-6">
                <div
                  className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-red-600/22 blur-3xl"
                  aria-hidden="true"
                />
                <div className="relative z-10 flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
                  <div className="space-y-2.5">
                    {/* Stylized metallic plate readout */}
                    <div className="inline-flex items-center overflow-hidden rounded-lg border border-white/15 bg-black/70 shadow-[0_6px_22px_-12px_rgba(239,68,68,0.85)]">
                      <span className="border-r border-white/12 bg-red-500/18 px-2.5 py-1 font-mono text-[10px] font-bold tracking-widest text-red-300">
                        IND
                      </span>
                      <span className="px-3.5 py-1 font-mono text-sm font-bold tracking-[0.2em] text-white tabular-nums sm:text-base">
                        {formatPlateDisplay(result.query)}
                      </span>
                    </div>

                    <div>
                      <h4 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                        {heroMeta.title}
                      </h4>
                      {(heroMeta.variant || heroMeta.owner) && (
                        <p className="mt-1 text-sm text-zinc-400">
                          {[heroMeta.variant, heroMeta.owner ? `Owner: ${heroMeta.owner}` : null]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      )}
                    </div>

                    {heroMeta.chips.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {heroMeta.chips.map((chip) => (
                          <span
                            key={chip}
                            className="rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-[10px] font-semibold tracking-[0.1em] text-zinc-200 uppercase"
                          >
                            {chip}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col items-start gap-3 lg:items-end">
                    <div className="font-mono text-[10px] tracking-[0.12em] text-zinc-400 uppercase tabular-nums">
                      {result.cached ? 'Cached' : 'Live'} ·{' '}
                      {new Date(result.fetchedAt).toLocaleTimeString()}
                      {typeof result.tokensCharged === 'number' &&
                        ` · -${result.tokensCharged} tokens`}
                      {typeof result.remainingTokens === 'number' &&
                        ` · Bal ${result.remainingTokens}`}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          copyText(buildFormattedText(), 'report-txt', 'Formatted report')
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/35 bg-red-500/12 px-3 py-1.5 text-[11px] font-semibold text-white transition hover:border-red-400/70 hover:bg-red-500/22"
                      >
                        {copiedKey === 'report-txt' ? (
                          <Check className="h-3.5 w-3.5 text-red-300" />
                        ) : (
                          <Copy className="h-3.5 w-3.5 text-red-300" />
                        )}
                        Copy Report
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          copyText(JSON.stringify(result.data, null, 2), 'all-json', 'JSON record')
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.04] px-3 py-1.5 text-[11px] font-semibold text-zinc-200 transition hover:border-white/25 hover:text-white"
                      >
                        {copiedKey === 'all-json' ? (
                          <Check className="h-3.5 w-3.5 text-red-400" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        JSON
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
                </div>
              </div>

              {/* Section filter tabs */}
              {sections.length > 1 && (
                <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-white/[0.08] bg-black/45 p-1">
                  <button
                    type="button"
                    onClick={() => setActiveSection('all')}
                    className={cn(
                      'relative z-10 rounded-xl px-3.5 py-1.5 font-display text-[11px] font-bold tracking-[0.04em] uppercase transition-colors',
                      activeSection === 'all' ? 'text-white' : 'text-zinc-400 hover:text-zinc-200'
                    )}
                  >
                    {activeSection === 'all' && (
                      <motion.span
                        layoutId="dossier-tab-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 -z-10 rounded-xl bg-red-500/85 shadow-[0_6px_18px_-6px_rgba(239,68,68,0.8)]"
                      />
                    )}
                    All Sections
                  </button>
                  {sections.map((section) => {
                    const active = activeSection === section.id;
                    return (
                      <button
                        key={section.id}
                        type="button"
                        onClick={() => setActiveSection(section.id)}
                        className={cn(
                          'relative z-10 rounded-xl px-3.5 py-1.5 font-display text-[11px] font-bold tracking-[0.04em] uppercase transition-colors',
                          active ? 'text-white' : 'text-zinc-400 hover:text-zinc-200'
                        )}
                      >
                        {active && (
                          <motion.span
                            layoutId="dossier-tab-pill"
                            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                            className="absolute inset-0 -z-10 rounded-xl bg-red-500/85 shadow-[0_6px_18px_-6px_rgba(239,68,68,0.8)]"
                          />
                        )}
                        {section.title}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Sectioned Dossier Cards */}
              {visibleSections.length > 0 ? (
                <div className="space-y-4">
                  {visibleSections.map((section, sIdx) => {
                    const Icon = sectionIcon(section.title);
                    return (
                      <motion.div
                        key={section.id}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3, delay: sIdx * 0.05, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden rounded-2xl border border-white/[0.08] bg-black/45"
                      >
                        <div className="flex items-center justify-between border-b border-white/[0.07] bg-white/[0.02] px-5 py-3">
                          <div className="flex items-center gap-2.5">
                            <Icon className="h-4 w-4 text-red-400" />
                            <h5 className="font-display text-xs font-bold tracking-[0.14em] text-white uppercase">
                              {section.title}
                            </h5>
                          </div>
                          <span className="font-mono text-[10px] text-zinc-500 tabular-nums">
                            {section.fields.length}{' '}
                            {section.fields.length === 1 ? 'field' : 'fields'}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2">
                          {section.fields.map((field, idx) => (
                            <div
                              key={`${section.id}-${field.key}-${idx}`}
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
                                onClick={() =>
                                  copyText(field.value, `${section.id}-${idx}`, field.label)
                                }
                                aria-label={`Copy ${field.label}`}
                                className="mt-1 shrink-0 rounded-md p-1.5 text-zinc-500 opacity-0 transition group-hover/field:opacity-100 hover:bg-white/10 hover:text-white"
                              >
                                {copiedKey === `${section.id}-${idx}` ? (
                                  <Check className="h-3.5 w-3.5 text-red-400" />
                                ) : (
                                  <Copy className="h-3.5 w-3.5" />
                                )}
                              </button>
                            </div>
                          ))}
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              ) : (
                <pre className="max-h-80 overflow-auto rounded-2xl border border-white/[0.08] bg-black/50 p-5 font-mono text-xs leading-relaxed text-zinc-300">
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
