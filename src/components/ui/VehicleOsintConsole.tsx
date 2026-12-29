import { useEffect, useMemo, useState } from 'react';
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
  mono?: boolean;
  tone?: 'default' | 'alert' | 'ok';
}

interface DossierSection {
  id: string;
  title: string;
  fields: ParsedField[];
}

interface HeroMeta {
  title: string;
  variant: string | null;
  owner: string | null;
  status: string | null;
  chips: string[];
}

const SKIP_KEYS = new Set([
  'api_key',
  'token',
  'key',
  'secret',
  'developer',
  'acdam',
  '_tf_vehicle_id',
  '_tf_product_code',
  'assigned_to_id',
  'lead_flow_type',
  'botowner',
  'premium bot',
  'your usage',
]);

const SCAN_STAGES = [
  'Connecting to registry proxy',
  'Resolving registration record',
  'Structuring dossier fields',
];

function stripLeadingDecor(input: string): string {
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

function titleCase(raw: string | null | undefined): string {
  if (!raw) return '';
  return raw
    .trim()
    .split(/\s+/)
    .map((word) => {
      if (word.length <= 3 && /^(2wd|4wd|rto|cc|abs|bs6|cng|ev|lpg|suv|mpv|ona|tp|od)$/i.test(word)) {
        return word.toUpperCase();
      }
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(' ');
}

function cleanStr(val: unknown): string | null {
  if (val === null || val === undefined) return null;
  const s = String(val).trim();
  if (!s || /^null$/i.test(s) || /^undefined$/i.test(s) || /^n\/a$/i.test(s)) return null;
  return s;
}

function formatPlateDisplay(raw: string): string {
  const s = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const m = s.match(/^([A-Z]{2})(\d{1,2})([A-Z]{1,3})(\d{1,4})$/);
  if (m) return `${m[1]} ${m[2]} ${m[3]} ${m[4]}`;
  return s;
}

/** Dedicated parser for the structured `data.car_info` JSON schema. */
function parseWorkersCarInfo(data: Record<string, unknown>): {
  sections: DossierSection[];
  hero: HeroMeta;
} | null {
  const inner = data.data && typeof data.data === 'object' ? (data.data as Record<string, unknown>) : null;
  const carInfo =
    inner?.car_info && typeof inner.car_info === 'object'
      ? (inner.car_info as Record<string, unknown>)
      : null;
  if (!carInfo) return null;

  const vd = (carInfo.vehicleDetails as Record<string, unknown> | undefined) ?? {};
  const cd = (carInfo.customerDetails as Record<string, unknown> | undefined) ?? {};
  const pd = (carInfo.previousPolicyDetails as Record<string, unknown> | undefined) ?? {};
  const nd = (carInfo.nomineeDetails as Record<string, unknown> | undefined) ?? {};

  const rtoObj =
    vd.rtoCode && typeof vd.rtoCode === 'object' ? (vd.rtoCode as Record<string, unknown>) : null;
  const rtoCode = cleanStr(rtoObj?.internalName) || cleanStr(vd.rtoCode);
  const rtoName = cleanStr(vd.rtoName);
  const rtoCombined = [rtoCode, rtoName].filter(Boolean).join(' · ') || null;

  const make = titleCase(cleanStr(vd.make));
  const model = titleCase(cleanStr(vd.model));
  const variant = cleanStr(vd.variant) ? titleCase(cleanStr(vd.variant)) : null;
  const fuel = cleanStr(vd.fuelType)?.toUpperCase() ?? null;
  const year = cleanStr(vd.manufacturingYear) || cleanStr(vd.makeYear) || cleanStr(vd.registrationYear);
  const seats = cleanStr(vd.seatingCapacity);
  const cc = cleanStr(vd.cubicCapacity) || cleanStr(vd.vehicleCubicCapacity);
  const financier = cleanStr(vd.financierName);

  const pushIf = (
    list: ParsedField[],
    key: string,
    label: string,
    value: string | null,
    opts?: { mono?: boolean; tone?: 'default' | 'alert' | 'ok' }
  ) => {
    if (!value) return;
    list.push({ key, label, value, mono: opts?.mono, tone: opts?.tone });
  };

  const vehicleFields: ParsedField[] = [];
  pushIf(vehicleFields, 'regNo', 'Registration No', cleanStr(vd.registrationNo) || cleanStr(carInfo.regNo), { mono: true });
  pushIf(vehicleFields, 'make', 'Make', make || null);
  pushIf(vehicleFields, 'model', 'Model', model || null);
  pushIf(vehicleFields, 'variant', 'Variant', variant);
  pushIf(vehicleFields, 'rto', 'RTO', rtoCombined);
  pushIf(vehicleFields, 'regDate', 'Date of Registration', cleanStr(vd.dateOfRegistration), { mono: true });
  pushIf(vehicleFields, 'mfgYear', 'Manufacturing Year', year, { mono: true });
  pushIf(vehicleFields, 'fuel', 'Fuel Type', fuel);
  pushIf(vehicleFields, 'cc', 'Cubic Capacity', cc ? `${cc} CC` : null, { mono: true });
  pushIf(vehicleFields, 'seats', 'Seating Capacity', seats ? `${seats} Seats` : null);
  pushIf(vehicleFields, 'financier', 'Financier', financier);
  pushIf(vehicleFields, 'chassis', 'Chassis No', cleanStr(vd.chassisNo), { mono: true });
  pushIf(vehicleFields, 'engine', 'Engine No', cleanStr(vd.engineNo), { mono: true });

  const ownerFields: ParsedField[] = [];
  pushIf(ownerFields, 'fullName', 'Full Name', cleanStr(cd.fullName));
  pushIf(ownerFields, 'title', 'Title', cleanStr(cd.title));
  pushIf(ownerFields, 'gender', 'Gender', cleanStr(cd.gender) === 'M' ? 'Male' : cleanStr(cd.gender) === 'F' ? 'Female' : cleanStr(cd.gender));
  pushIf(ownerFields, 'ownerCount', 'Owner Count', cleanStr(cd.ownerCount), { mono: true });
  pushIf(ownerFields, 'pincode', 'Pincode', cleanStr(cd.pincode), { mono: true });
  pushIf(ownerFields, 'address1', 'Address 1', cleanStr(cd.address1));
  pushIf(ownerFields, 'address2', 'Address 2', cleanStr(cd.address2));
  pushIf(ownerFields, 'occupation', 'Occupation', cleanStr(cd.occupation));
  pushIf(ownerFields, 'emailId', 'Email', cleanStr(cd.emailId));
  pushIf(ownerFields, 'dobOrDoi', 'DOB / DOI', cleanStr(cd.dobOrDoi), { mono: true });

  const policyFields: ParsedField[] = [];
  pushIf(policyFields, 'insurer', 'Insurer Code', cleanStr(pd.insurerCode), { mono: true });
  pushIf(policyFields, 'policyNo', 'Policy Number', cleanStr(pd.policyNumber), { mono: true });
  pushIf(policyFields, 'planType', 'Plan Type', cleanStr(pd.previousPlanType), { mono: true });
  pushIf(policyFields, 'odExpiry', 'OD Expiry Date', cleanStr(pd.odExpiryDate), { mono: true });
  pushIf(policyFields, 'tpExpiry', 'TP Expiry Date', cleanStr(pd.tpExpiryDate), { mono: true });
  if (typeof pd.hasFiledClaim === 'boolean') {
    policyFields.push({
      key: 'claimFiled',
      label: 'Claim Filed',
      value: pd.hasFiledClaim ? 'Yes' : 'No',
      tone: pd.hasFiledClaim ? 'alert' : 'ok',
    });
  }

  const nomineeFields: ParsedField[] = [];
  pushIf(nomineeFields, 'nomName', 'Nominee Name', cleanStr(nd.nomineeName));
  pushIf(nomineeFields, 'nomDob', 'Nominee DOB', cleanStr(nd.nomineeDOB), { mono: true });
  pushIf(nomineeFields, 'nomRel', 'Relationship', cleanStr(nd.relationshipWithNominee));
  pushIf(nomineeFields, 'nomGender', 'Gender', cleanStr(nd.nomineeGender));

  const statusFields: ParsedField[] = [];
  pushIf(statusFields, 'apiStatus', 'Record Status', cleanStr(data.status)?.toUpperCase() ?? null, { tone: 'ok' });
  pushIf(statusFields, 'message', 'Message', cleanStr(inner?.message));
  pushIf(statusFields, 'leadId', 'Lead ID', cleanStr(inner?.lead_id), { mono: true });
  pushIf(statusFields, 'leadStatus', 'Lead Status', cleanStr(inner?.lead_status) ? humanizeKey(String(inner?.lead_status)) : null);
  const cachedIso = cleanStr(data.cached_at);
  if (cachedIso) {
    const dt = new Date(cachedIso);
    pushIf(
      statusFields,
      'cachedAt',
      'Snapshot Date',
      Number.isFinite(dt.getTime()) ? dt.toLocaleString() : cachedIso,
      { mono: true }
    );
  }

  // Sweep ANY additional non-empty unmapped fields across the entire payload
  // so 100% of upstream data renders in styled cards — zero silent field loss.
  const mappedVd = new Set([
    'registrationNo', 'make', 'model', 'variant', 'rtoCode', 'rtoName',
    'dateOfRegistration', 'manufacturingYear', 'makeYear', 'registrationYear',
    'fuelType', 'cubicCapacity', 'vehicleCubicCapacity', 'seatingCapacity',
    'financierName', 'chassisNo', 'engineNo',
  ]);
  const mappedCd = new Set([
    'fullName', 'title', 'gender', 'ownerCount', 'pincode',
    'address1', 'address2', 'occupation', 'emailId', 'dobOrDoi',
  ]);
  const mappedPd = new Set([
    'insurerCode', 'policyNumber', 'previousPlanType',
    'odExpiryDate', 'tpExpiryDate', 'hasFiledClaim',
  ]);
  const mappedNd = new Set([
    'nomineeName', 'nomineeDOB', 'relationshipWithNominee', 'nomineeGender',
  ]);
  const mappedCarTop = new Set([
    'regNo', 'vehicleDetails', 'customerDetails', 'previousPolicyDetails', 'nomineeDetails',
  ]);
  const mappedInnerTop = new Set([
    'success', 'message', 'data', 'lead_id', 'lead_status', 'car_info',
  ]);
  const mappedRoot = new Set(['status', 'source', 'vehicle', 'cached_at', 'data']);

  const extraFields: ParsedField[] = [];
  const sweepExtras = (obj: Record<string, unknown>, ignore: Set<string>, prefix = '', depth = 0) => {
    if (depth > 3) return;
    for (const [k, v] of Object.entries(obj)) {
      if (ignore.has(k) || SKIP_KEYS.has(k.toLowerCase()) || v === null || v === undefined) continue;
      const label = prefix ? `${prefix} · ${humanizeKey(k)}` : humanizeKey(k);
      if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
        const str = cleanStr(v);
        if (str) extraFields.push({ key: `extra-${prefix}-${k}`, label, value: str });
      } else if (Array.isArray(v)) {
        const joined = v
          .map((item) => (typeof item === 'object' ? JSON.stringify(item) : String(item)))
          .filter(Boolean)
          .join(', ');
        if (joined) extraFields.push({ key: `extra-${prefix}-${k}`, label, value: joined });
      } else if (typeof v === 'object') {
        sweepExtras(v as Record<string, unknown>, new Set(), label, depth + 1);
      }
    }
  };

  sweepExtras(vd, mappedVd, 'Vehicle');
  sweepExtras(cd, mappedCd, 'Owner');
  sweepExtras(pd, mappedPd, 'Policy');
  sweepExtras(nd, mappedNd, 'Nominee');
  sweepExtras(carInfo, mappedCarTop, 'Car Info');
  if (inner) sweepExtras(inner, mappedInnerTop, 'Record');
  sweepExtras(data, mappedRoot, 'Meta');

  const sections: DossierSection[] = [
    { id: 'vehicle-details', title: 'Vehicle Details', fields: vehicleFields },
    { id: 'owner-details', title: 'Owner Details', fields: ownerFields },
    { id: 'previous-policy', title: 'Previous Policy', fields: policyFields },
    { id: 'nominee-details', title: 'Nominee Details', fields: nomineeFields },
    { id: 'lead-status', title: 'Lead & Status', fields: statusFields },
    { id: 'additional-details', title: 'Additional Details', fields: extraFields },
  ].filter((s) => s.fields.length > 0);

  return {
    sections,
    hero: {
      title: [make, model].filter(Boolean).join(' ') || 'Vehicle Record',
      variant,
      owner: cleanStr(cd.fullName),
      status: cleanStr(data.status),
      chips: [fuel, year, rtoCombined, seats ? `${seats} Seats` : null, financier].filter(
        Boolean
      ) as string[],
    },
  };
}

/** Fallback parser for formatted text reports (`Key : Value` lines). */
function parseTextReport(rawText: string): DossierSection[] {
  const lines = rawText.split(/\r?\n/);
  const sections: DossierSection[] = [];
  let current: DossierSection | null = null;

  const pushSection = (title: string) => {
    const clean = stripLeadingDecor(title);
    if (!clean || /vehicle\s+lookup\s+result/i.test(clean)) return;
    current = { id: clean.toLowerCase().replace(/[^a-z0-9]+/g, '-'), title: clean, fields: [] };
    sections.push(current);
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || /^[━─═\-_*]{4,}$/.test(line)) continue;
    const colonIdx = line.indexOf(':');
    if (colonIdx > 0) {
      const left = stripLeadingDecor(line.slice(0, colonIdx)).replace(/\s+/g, ' ').trim();
      const right = line.slice(colonIdx + 1).trim();
      if (!left || !right || SKIP_KEYS.has(left.toLowerCase())) continue;
      if (!current) pushSection('Details');
      current!.fields.push({ key: `${current!.id}-${left}`, label: left, value: right });
      continue;
    }
    pushSection(line);
  }
  return sections.filter((s) => s.fields.length > 0);
}

/** Unified parser supporting Workers `car_info` JSON, generic JSON, and text reports. */
function parseDossier(data: unknown): { sections: DossierSection[]; hero: HeroMeta } {
  const emptyHero: HeroMeta = {
    title: 'Vehicle Record',
    variant: null,
    owner: null,
    status: null,
    chips: [],
  };

  if (!data || typeof data !== 'object') {
    return { sections: [], hero: emptyHero };
  }

  const rec = data as Record<string, unknown>;
  const structured = parseWorkersCarInfo(rec);
  if (structured) return structured;

  if (typeof rec.raw === 'string' && Object.keys(rec).length === 1) {
    if (/^<!doctype\s+html/i.test(rec.raw.trim()) || /<script\b/i.test(rec.raw)) {
      return { sections: [], hero: emptyHero };
    }
    const textSections = parseTextReport(rec.raw);
    const findVal = (re: RegExp) => {
      for (const s of textSections) {
        for (const f of s.fields) {
          if (re.test(f.label) && cleanStr(f.value)) return f.value;
        }
      }
      return null;
    };
    const make = titleCase(findVal(/^make$/i));
    const model = titleCase(findVal(/^model$/i));
    return {
      sections: textSections,
      hero: {
        title: [make, model].filter(Boolean).join(' ') || findVal(/make\/model/i) || 'Vehicle Record',
        variant: findVal(/^variant$/i),
        owner: findVal(/^name$/i),
        status: findVal(/^status$/i),
        chips: [findVal(/^fuel$/i), findVal(/mfg year|year/i), findVal(/^rto$/i)].filter(
          Boolean
        ) as string[],
      },
    };
  }

  const flattenObj = (obj: Record<string, unknown>, prefix = '', depth = 0): ParsedField[] => {
    if (depth > 3) return [];
    const out: ParsedField[] = [];
    for (const [k, v] of Object.entries(obj)) {
      if (SKIP_KEYS.has(k.toLowerCase()) || v === null || v === undefined) continue;
      const label = prefix ? `${prefix} · ${humanizeKey(k)}` : humanizeKey(k);
      if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
        const str = cleanStr(v);
        if (str) out.push({ key: `${prefix}-${k}`, label, value: str });
      } else if (v && typeof v === 'object' && !Array.isArray(v)) {
        out.push(...flattenObj(v as Record<string, unknown>, label, depth + 1));
      }
    }
    return out;
  };

  const fields = flattenObj(rec);
  return {
    sections: fields.length ? [{ id: 'overview', title: 'Overview', fields }] : [],
    hero: emptyHero,
  };
}

function sectionIcon(title: string) {
  const t = title.toLowerCase();
  if (t.includes('owner') || t.includes('nominee')) return User;
  if (t.includes('policy') || t.includes('insur')) return ShieldCheck;
  if (t.includes('vehicle')) return Car;
  if (t.includes('lead') || t.includes('status')) return Info;
  return FileText;
}

/**
 * Authenticated, token-gated Vehicle Registration OSINT console with rich
 * obsidian-crimson dossier cards, scanning animation, and one-click copy tools.
 */
export function VehicleOsintConsole() {
  const { user, isAuthenticated, appConfig, refreshAuth } = useAuth();
  const { showToast } = useToast();

  const [plate, setPlate] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [scanStageIdx, setScanStageIdx] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ApiVehicleOsintResponse | null>(null);
  const [activeSection, setActiveSection] = useState<string>('all');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const lookupCost = appConfig.osintVehicleCost ?? 10;
  const tokenBalance = user?.osintTokens ?? 0;
  const hasEnoughTokens = !isAuthenticated || tokenBalance >= lookupCost;
  const normalizedPlate = plate.toUpperCase().replace(/[^A-Z0-9]/g, '');

  useEffect(() => {
    if (!loading) {
      setScanStageIdx(0);
      return;
    }
    const timer = window.setInterval(() => {
      setScanStageIdx((prev) => (prev + 1) % SCAN_STAGES.length);
    }, 950);
    return () => window.clearInterval(timer);
  }, [loading]);

  const parsed = useMemo(
    () => (result ? parseDossier(result.data) : { sections: [], hero: null }),
    [result]
  );

  const visibleSections =
    activeSection === 'all'
      ? parsed.sections
      : parsed.sections.filter((s) => s.id === activeSection);

  const handleCellSpot = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--gx', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--gy', `${e.clientY - rect.top}px`);
  };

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
      setError('Enter a valid registration number (5–15 letters or digits, e.g. UP26R3009).');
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
      `VEHICLE DOSSIER — ${formatPlateDisplay(result.query)}`,
      ...parsed.sections.flatMap((s) => [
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
      className="scroll-mt-28 overflow-hidden rounded-3xl border border-white/[0.09] bg-[#0b0204]/84 backdrop-blur-2xl"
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
                  {appConfig.vehicleOsintEnabled === false ? 'Setup Pending' : 'Live API'}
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
                placeholder="UP26R3009"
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
                tokens — failed or not-found queries are never charged.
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

        {/* Multi-stage animated scan indicator */}
        <AnimatePresence>
          {loading && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden pt-6"
            >
              <div className="corp-laser-line h-1 w-full rounded-full" />
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] tracking-[0.12em] text-zinc-400 uppercase">
                <span className="inline-flex items-center gap-2">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-500" />
                  {SCAN_STAGES[scanStageIdx]} ·{' '}
                  <span className="text-white">{formatPlateDisplay(normalizedPlate)}</span>
                </span>
                <span className="text-red-400">Encrypted Proxy</span>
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
          {result && parsed.hero && (
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
              className="mt-8 space-y-5"
            >
              {/* Stylized Vehicle Hero Card with corner ticks & ambient glow */}
              <div className="relative overflow-hidden rounded-2xl border border-white/[0.1] bg-gradient-to-br from-[#190509]/95 via-[#0d0204]/95 to-[#060102] p-6 sm:p-7">
                {/* Corner ticks */}
                <span className="pointer-events-none absolute top-0 left-0 h-6 w-6 border-t border-l border-red-400/60" aria-hidden="true" />
                <span className="pointer-events-none absolute top-0 right-0 h-6 w-6 border-t border-r border-red-400/60" aria-hidden="true" />
                <span className="pointer-events-none absolute bottom-0 left-0 h-6 w-6 border-b border-l border-red-400/40" aria-hidden="true" />
                <span className="pointer-events-none absolute right-0 bottom-0 h-6 w-6 border-r border-b border-red-400/40" aria-hidden="true" />

                {/* Soft breathing crimson glow */}
                <div
                  className="ax-orb-breathe pointer-events-none absolute -top-20 -right-16 h-56 w-56 rounded-full bg-red-600/20 blur-[70px]"
                  aria-hidden="true"
                />

                <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
                  <div className="space-y-3">
                    {/* Stylized metallic plate readout */}
                    <motion.div
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.35, delay: 0.05 }}
                      className="inline-flex items-center overflow-hidden rounded-lg border border-white/15 bg-black/75 shadow-[0_8px_28px_-14px_rgba(239,68,68,0.85)]"
                    >
                      <span className="border-r border-white/12 bg-red-500/20 px-2.5 py-1.5 font-mono text-[10px] font-bold tracking-widest text-red-300">
                        IND
                      </span>
                      <span className="px-4 py-1.5 font-mono text-base font-bold tracking-[0.22em] text-white tabular-nums sm:text-lg">
                        {formatPlateDisplay(result.query)}
                      </span>
                    </motion.div>

                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.38, delay: 0.1 }}
                    >
                      <h4 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                        {parsed.hero.title}
                      </h4>
                      {(parsed.hero.variant || parsed.hero.owner) && (
                        <p className="mt-1.5 text-sm text-zinc-400">
                          {parsed.hero.variant && (
                            <span className="text-zinc-300">{parsed.hero.variant}</span>
                          )}
                          {parsed.hero.variant && parsed.hero.owner && (
                            <span className="mx-2 text-zinc-600">·</span>
                          )}
                          {parsed.hero.owner && <span>{parsed.hero.owner}</span>}
                        </p>
                      )}
                    </motion.div>

                    {parsed.hero.chips.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {parsed.hero.chips.map((chip, idx) => (
                          <motion.span
                            key={chip}
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.25, delay: 0.14 + idx * 0.04 }}
                            className="rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-[10px] font-semibold tracking-[0.1em] text-zinc-200 uppercase"
                          >
                            {chip}
                          </motion.span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col items-start gap-3 lg:items-end">
                    <div className="font-mono text-[10px] tracking-[0.12em] text-zinc-400 uppercase tabular-nums">
                      {result.cached ? 'Cached' : 'Live'}
                      {typeof result.latencyMs === 'number' && ` · ${result.latencyMs}ms`}
                      {' · '}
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
                        onClick={handleReset}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-transparent px-3 py-1.5 text-[11px] font-semibold text-zinc-400 transition hover:border-white/25 hover:text-white"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Clear
                      </button>
                    </div>
                  </div>
                </div>

                {result.note && (
                  <div className="relative z-10 mt-5 flex items-center gap-2.5 rounded-xl border border-amber-500/25 bg-amber-500/[0.08] px-4 py-2.5 text-xs text-amber-200">
                    <Info className="h-4 w-4 shrink-0 text-amber-400" />
                    <span>{result.note}</span>
                  </div>
                )}
              </div>

              {/* Section filter tabs */}
              {parsed.sections.length > 1 && (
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
                  {parsed.sections.map((section) => {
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

              {/* Sectioned Dossier Cards with spotlight hairline cells */}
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
                              onPointerMove={handleCellSpot}
                              className={`ax-grid-cell group/field relative flex items-start justify-between gap-3 overflow-hidden border-b border-white/[0.06] px-5 py-3.5 ${
                                idx % 2 === 1 ? 'sm:border-l sm:border-white/[0.06]' : ''
                              }`}
                            >
                              <div className="relative z-10 min-w-0">
                                <p className="font-mono text-[10px] font-medium tracking-[0.12em] text-zinc-500 uppercase">
                                  {field.label}
                                </p>
                                <p
                                  className={cn(
                                    'mt-1 break-words text-sm font-medium',
                                    field.mono && 'font-mono tracking-[0.04em] tabular-nums',
                                    field.tone === 'alert'
                                      ? 'text-red-300'
                                      : field.tone === 'ok'
                                        ? 'text-zinc-100'
                                        : 'text-zinc-100'
                                  )}
                                >
                                  {field.value}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  copyText(field.value, `${section.id}-${idx}`, field.label)
                                }
                                aria-label={`Copy ${field.label}`}
                                className="relative z-10 mt-1 shrink-0 rounded-md p-1.5 text-zinc-500 opacity-0 transition group-hover/field:opacity-100 hover:bg-white/10 hover:text-white"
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
