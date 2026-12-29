import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRightLeft,
  ArrowUpRight,
  Car,
  Check,
  Coins,
  Copy,
  Expand,
  FileText,
  Gauge,
  History,
  Info,
  Loader2,
  Lock,
  Pin,
  Printer,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import {
  api,
  ApiError,
  type ApiVehicleImageResponse,
  type ApiVehicleOsintResponse,
} from '../../lib/api';
import { BuyTokensModal } from './BuyTokensModal';
import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';
import { useToast } from '../../context/ToastContext';
import { cn } from '../../utils/format';

const RECENT_PLATES_KEY = 'arjunx.recent_plates';

function loadRecentPlates(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_PLATES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((s): s is string => typeof s === 'string').slice(0, 5)
      : [];
  } catch {
    return [];
  }
}

function saveRecentPlate(plate: string): string[] {
  const clean = plate.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!clean) return loadRecentPlates();
  const next = [clean, ...loadRecentPlates().filter((p) => p !== clean)].slice(0, 5);
  try {
    localStorage.setItem(RECENT_PLATES_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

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
  make: string;
  model: string;
  variant: string | null;
  owner: string | null;
  status: string | null;
  chips: string[];
  stats: Array<{ label: string; value: string }>;
  policyExpiry: {
    label: string;
    dateStr: string;
    daysDelta: number;
    expired: boolean;
    progressPct: number;
  } | null;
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
  'Structuring dossier & model media',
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

/** Parses DD/MM/YYYY into a real UTC date timestamp and computes days remaining. */
function computePolicyExpiry(odDate: string | null, tpDate: string | null): HeroMeta['policyExpiry'] {
  const pick = odDate || tpDate;
  const label = odDate ? 'OD Policy Expiry' : 'TP Policy Expiry';
  if (!pick) return null;
  const match = pick.match(/^(\d{1,2})[/\-](\d{1,2})[/\-](\d{4})$/);
  if (!match) return null;
  const [, d, m, y] = match;
  const expiryMs = Date.UTC(Number(y), Number(m) - 1, Number(d));
  if (!Number.isFinite(expiryMs)) return null;
  const daysDelta = Math.ceil((expiryMs - Date.now()) / (24 * 60 * 60 * 1000));
  const expired = daysDelta < 0;
  // Scale progress over a standard 365-day policy cycle
  const progressPct = expired ? 100 : Math.min(100, Math.max(6, Math.round((daysDelta / 365) * 100)));
  return { label, dateStr: pick, daysDelta, expired, progressPct };
}

/** Dedicated parser for the structured `data.car_info` JSON schema with full extra-field sweep. */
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
  const ccRaw = cleanStr(vd.cubicCapacity) || cleanStr(vd.vehicleCubicCapacity);
  const ccFormatted = ccRaw && /^\d+$/.test(ccRaw) ? Number(ccRaw).toLocaleString('en-IN') : ccRaw;
  const ownerCount = cleanStr(cd.ownerCount);
  const financier = cleanStr(vd.financierName);
  const odExpiry = cleanStr(pd.odExpiryDate);
  const tpExpiry = cleanStr(pd.tpExpiryDate);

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
  pushIf(vehicleFields, 'cc', 'Cubic Capacity', ccFormatted ? `${ccFormatted} CC` : null, { mono: true });
  pushIf(vehicleFields, 'seats', 'Seating Capacity', seats ? `${seats} Seats` : null);
  pushIf(vehicleFields, 'financier', 'Financier', financier);
  pushIf(vehicleFields, 'chassis', 'Chassis No', cleanStr(vd.chassisNo), { mono: true });
  pushIf(vehicleFields, 'engine', 'Engine No', cleanStr(vd.engineNo), { mono: true });

  const ownerFields: ParsedField[] = [];
  pushIf(ownerFields, 'fullName', 'Full Name', cleanStr(cd.fullName));
  pushIf(ownerFields, 'title', 'Title', cleanStr(cd.title));
  pushIf(ownerFields, 'gender', 'Gender', cleanStr(cd.gender) === 'M' ? 'Male' : cleanStr(cd.gender) === 'F' ? 'Female' : cleanStr(cd.gender));
  pushIf(ownerFields, 'ownerCount', 'Owner Count', ownerCount, { mono: true });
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
  pushIf(policyFields, 'odExpiry', 'OD Expiry Date', odExpiry, { mono: true });
  pushIf(policyFields, 'tpExpiry', 'TP Expiry Date', tpExpiry, { mono: true });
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

  // Sweep ANY unmapped non-empty fields dynamically so zero upstream data is dropped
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

  const stats: HeroMeta['stats'] = [];
  if (ccFormatted) stats.push({ label: 'Displacement', value: `${ccFormatted} cc` });
  if (year) stats.push({ label: 'Model Year', value: year });
  if (ownerCount) stats.push({ label: 'Owner Serial', value: `#${ownerCount}` });
  if (seats) stats.push({ label: 'Capacity', value: `${seats} Seats` });

  return {
    sections,
    hero: {
      title: [make, model].filter(Boolean).join(' ') || 'Vehicle Record',
      make,
      model,
      variant,
      owner: cleanStr(cd.fullName),
      status: cleanStr(data.status),
      chips: [fuel, rtoCombined, financier].filter(Boolean) as string[],
      stats,
      policyExpiry: computePolicyExpiry(odExpiry, tpExpiry),
    },
  };
}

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

function parseDossier(data: unknown): { sections: DossierSection[]; hero: HeroMeta } {
  const emptyHero: HeroMeta = {
    title: 'Vehicle Record',
    make: '',
    model: '',
    variant: null,
    owner: null,
    status: null,
    chips: [],
    stats: [],
    policyExpiry: null,
  };
  if (!data || typeof data !== 'object') return { sections: [], hero: emptyHero };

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
        ...emptyHero,
        title: [make, model].filter(Boolean).join(' ') || findVal(/make\/model/i) || 'Vehicle Record',
        make,
        model,
        variant: findVal(/^variant$/i),
        owner: findVal(/^name$/i),
        status: findVal(/^status$/i),
        chips: [findVal(/^fuel$/i), findVal(/^rto$/i)].filter(Boolean) as string[],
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
 * Flagship obsidian-crimson Vehicle OSINT console featuring:
 * - Free live Wikimedia Commons HD reference photo matching the exact make/model
 * - Brushed metallic registration plate & real policy expiry progress indicator
 * - Key displacement/year/owner/seating stat strip + full field sweep + Print/PDF export
 */
function getSectionFieldValue(sections: DossierSection[], sectionId: string, fieldKey: string): string {
  const sec = sections.find((s) => s.id === sectionId);
  const field = sec?.fields.find((f) => f.key === fieldKey);
  return field?.value || '—';
}

interface PinnedDossier {
  query: string;
  hero: HeroMeta;
  sections: DossierSection[];
}

export function VehicleOsintConsole() {
  const [searchParams] = useSearchParams();
  const { user, isAuthenticated, appConfig, refreshAuth } = useAuth();
  const { setLightboxImage } = useStore();
  const { showToast } = useToast();

  const [plate, setPlate] = useState(() => {
    const pre = searchParams.get('plate') || '';
    return pre.toUpperCase().replace(/[^A-Z0-9\s-]/g, '').slice(0, 18);
  });
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [scanStageIdx, setScanStageIdx] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ApiVehicleOsintResponse | null>(null);
  const [pinnedVehicle, setPinnedVehicle] = useState<PinnedDossier | null>(null);
  const [vehiclePhoto, setVehiclePhoto] = useState<ApiVehicleImageResponse | null>(null);
  const [photoLoading, setPhotoLoading] = useState(false);
  const [photoError, setPhotoError] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('all');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [buyModalOpen, setBuyModalOpen] = useState(false);
  const [recentPlates, setRecentPlates] = useState<string[]>(loadRecentPlates);

  // Sync `?plate=` query param changes (e.g. jumping from Command Palette or Dashboard)
  useEffect(() => {
    const raw = searchParams.get('plate');
    if (!raw) return;
    const sanitized = raw.toUpperCase().replace(/[^A-Z0-9\s-]/g, '').slice(0, 18);
    if (sanitized) {
      setPlate(sanitized);
      setError(null);
    }
  }, [searchParams]);

  const lookupCost = appConfig.osintVehicleCost ?? 10;
  const freeSignupTokens = appConfig.freeSignupTokens ?? 10;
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

  // Automatically fetch a free HD Wikimedia reference photo for the resolved make/model
  useEffect(() => {
    const make = parsed.hero?.make || '';
    const model = parsed.hero?.model || '';
    if (!result || (!make && !model)) {
      setVehiclePhoto(null);
      setPhotoLoading(false);
      setPhotoError(false);
      return;
    }

    let active = true;
    setPhotoLoading(true);
    setPhotoError(false);
    setVehiclePhoto(null);

    api.osint
      .vehicleImage(make, model)
      .then((res) => {
        if (!active) return;
        setVehiclePhoto(res.ok && res.imageUrl ? res : null);
      })
      .catch(() => {
        if (active) setVehiclePhoto(null);
      })
      .finally(() => {
        if (active) setPhotoLoading(false);
      });

    return () => {
      active = false;
    };
  }, [result, parsed.hero?.make, parsed.hero?.model]);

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
    setVehiclePhoto(null);
    setPhotoError(false);
    setActiveSection('all');
    try {
      const res = await api.osint.lookupVehicle({
        number: normalizedPlate,
        acceptedTerms: true,
      });
      setResult(res);
      setRecentPlates(saveRecentPlate(res.query));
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
    setVehiclePhoto(null);
    setPhotoError(false);
    setError(null);
    setActiveSection('all');
  };

  const showPhotoPanel = Boolean((vehiclePhoto?.imageUrl && !photoError) || photoLoading);

  return (
    <div
      id="vehicle-lookup"
      className="scroll-mt-28 overflow-hidden rounded-3xl border border-white/[0.09] bg-[#0b0204]/86 backdrop-blur-2xl"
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
                Enter any registration number to compile a structured public-record dossier with
                live model reference imagery and policy validity tracking.
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2 print:hidden">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1 font-mono text-[10px] font-semibold tracking-[0.12em] text-red-200 uppercase tabular-nums">
              <Coins className="h-3 w-3 text-red-400" />
              {isAuthenticated
                ? `${tokenBalance} Tokens · ${lookupCost}/search`
                : `${freeSignupTokens} Free on Signup`}
            </span>
            {isAuthenticated && (
              <button
                type="button"
                onClick={() => setBuyModalOpen(true)}
                className="inline-flex items-center gap-1 rounded-full border border-white/14 bg-white/[0.04] px-3 py-1 font-mono text-[10px] font-bold tracking-[0.1em] text-zinc-200 uppercase transition hover:border-red-500/50 hover:bg-red-500/16 hover:text-white"
              >
                Buy Tokens
              </button>
            )}
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 font-mono text-[10px] font-medium tracking-[0.12em] text-zinc-300 uppercase">
              <ShieldCheck className="h-3 w-3 text-red-400" />
              Rate-Limited
            </span>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="mt-6 space-y-5 print:hidden">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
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
              <button
                type="button"
                onClick={() => setBuyModalOpen(true)}
                className="btn-crimson btn-shimmer inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl px-6 py-3.5 font-display text-sm font-bold tracking-[0.04em] text-white uppercase"
              >
                <Coins className="h-4 w-4" />
                Buy Tokens
                <ArrowUpRight className="h-4 w-4" />
              </button>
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

          {!isAuthenticated && (
            <div className="flex items-center gap-2 rounded-2xl border border-red-500/20 bg-red-500/[0.06] px-4 py-2.5 text-xs text-zinc-200">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-red-400" />
              <span>
                New members receive{' '}
                <strong className="font-mono text-white">{freeSignupTokens} free OSINT tokens</strong>{' '}
                instantly on signup — enough for your first vehicle lookup.
              </span>
            </div>
          )}

          {isAuthenticated && !hasEnoughTokens && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-500/30 bg-red-500/[0.07] px-4 py-3 text-xs text-zinc-200">
              <span>
                Tokens exhausted (balance:{' '}
                <strong className="font-mono text-white tabular-nums">{tokenBalance}</strong>).
                Message or remind the admin to top up your account instantly.
              </span>
              <button
                type="button"
                onClick={() => setBuyModalOpen(true)}
                className="shrink-0 font-semibold text-red-300 underline decoration-red-400/50 underline-offset-4 transition hover:text-white"
              >
                Buy Tokens / Remind Admin
              </button>
            </div>
          )}

          {/* Member Recent Searched Plates quick-fill strip */}
          {isAuthenticated && recentPlates.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.12em] text-zinc-500 uppercase">
                <History className="h-3 w-3 text-red-400/80" />
                Recent
              </span>
              {recentPlates.map((rp) => (
                <button
                  key={rp}
                  type="button"
                  onClick={() => {
                    setPlate(rp);
                    setError(null);
                  }}
                  className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 font-mono text-[11px] font-semibold tracking-wider text-zinc-300 transition hover:border-red-500/45 hover:bg-red-500/12 hover:text-white"
                >
                  {rp}
                </button>
              ))}
            </div>
          )}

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

        {/* SHOWROOM VEHICLE DOSSIER RESULTS */}
        <AnimatePresence>
          {result && parsed.hero && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="mt-8 space-y-5"
            >
              {/* 1. SPLIT SHOWROOM HERO STAGE */}
              <div className="relative overflow-hidden rounded-3xl border border-white/[0.11] bg-gradient-to-br from-[#190509]/96 via-[#0d0204]/96 to-[#050102]">
                {/* Corner reticles */}
                <span className="pointer-events-none absolute top-0 left-0 z-20 h-7 w-7 border-t border-l border-red-400/70" aria-hidden="true" />
                <span className="pointer-events-none absolute top-0 right-0 z-20 h-7 w-7 border-t border-r border-red-400/70" aria-hidden="true" />
                <span className="pointer-events-none absolute bottom-0 left-0 z-20 h-7 w-7 border-b border-l border-red-400/45" aria-hidden="true" />
                <span className="pointer-events-none absolute right-0 bottom-0 z-20 h-7 w-7 border-r border-b border-red-400/45" aria-hidden="true" />

                <div
                  className={cn(
                    'grid grid-cols-1 items-stretch',
                    showPhotoPanel && 'lg:grid-cols-12'
                  )}
                >
                  {/* Left Identity Column */}
                  <div
                    className={cn(
                      'relative z-10 flex flex-col justify-between p-6 sm:p-8',
                      showPhotoPanel ? 'lg:col-span-7' : 'w-full'
                    )}
                  >
                    <div
                      className="ax-orb-breathe pointer-events-none absolute -top-20 -left-16 h-56 w-56 rounded-full bg-red-600/20 blur-[74px]"
                      aria-hidden="true"
                    />

                    <div className="relative z-10 space-y-4">
                      {/* Brushed metallic IND registration plate */}
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <motion.div
                          initial={{ opacity: 0, x: -12 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ duration: 0.35, delay: 0.04 }}
                          className="ax-plate-sheen inline-flex items-center rounded-lg border border-white/20 bg-gradient-to-b from-zinc-900 to-black shadow-[0_10px_30px_-14px_rgba(239,68,68,0.9)]"
                        >
                          <span className="border-r border-white/15 bg-gradient-to-b from-red-500/30 to-red-700/20 px-2.5 py-1.5 font-mono text-[10px] font-bold tracking-[0.2em] text-red-200">
                            IND
                          </span>
                          <span className="px-4 py-1.5 font-mono text-base font-bold tracking-[0.22em] text-white tabular-nums sm:text-lg">
                            {formatPlateDisplay(result.query)}
                          </span>
                        </motion.div>

                        <span className="font-mono text-[10px] tracking-[0.12em] text-zinc-400 uppercase tabular-nums">
                          {result.cached ? 'Cached' : 'Live'}
                          {typeof result.latencyMs === 'number' && ` · ${result.latencyMs}ms`}
                          {typeof result.tokensCharged === 'number' &&
                            ` · -${result.tokensCharged} tok`}
                          {typeof result.remainingTokens === 'number' &&
                            ` · Bal ${result.remainingTokens}`}
                        </span>
                      </div>

                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.4, delay: 0.08 }}
                      >
                        <h4 className="font-display text-3xl leading-[1.06] font-extrabold tracking-tight sm:text-5xl">
                          <span className="bg-gradient-to-r from-white via-zinc-100 to-rose-200 bg-clip-text text-transparent">
                            {parsed.hero.title}
                          </span>
                        </h4>
                        {(parsed.hero.variant || parsed.hero.owner) && (
                          <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                            {parsed.hero.variant && (
                              <span className="font-medium text-zinc-200">
                                {parsed.hero.variant}
                              </span>
                            )}
                            {parsed.hero.variant && parsed.hero.owner && (
                              <span className="mx-2 text-zinc-600">·</span>
                            )}
                            {parsed.hero.owner && <span>{parsed.hero.owner}</span>}
                          </p>
                        )}
                      </motion.div>

                      {parsed.hero.chips.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2 pt-0.5">
                          {parsed.hero.chips.map((chip, idx) => (
                            <motion.span
                              key={chip}
                              initial={{ opacity: 0, y: 6 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ duration: 0.25, delay: 0.14 + idx * 0.04 }}
                              className="rounded-md border border-white/12 bg-white/[0.04] px-2.5 py-1 font-mono text-[10px] font-semibold tracking-[0.1em] text-zinc-200 uppercase"
                            >
                              {chip}
                            </motion.span>
                          ))}
                        </div>
                      )}

                      {result.note && (
                        <div className="flex items-center gap-2.5 rounded-xl border border-amber-500/25 bg-amber-500/[0.08] px-3.5 py-2.5 text-xs text-amber-200">
                          <Info className="h-4 w-4 shrink-0 text-amber-400" />
                          <span>{result.note}</span>
                        </div>
                      )}
                    </div>

                    {/* Action Row */}
                    <div className="relative z-10 mt-6 flex flex-wrap items-center gap-2 print:hidden">
                      <button
                        type="button"
                        onClick={() =>
                          copyText(buildFormattedText(), 'report-txt', 'Formatted report')
                        }
                        className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/40 bg-red-500/14 px-3.5 py-2 text-xs font-semibold text-white transition hover:border-red-400 hover:bg-red-500/24"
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
                        onClick={() => window.print()}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.04] px-3.5 py-2 text-xs font-semibold text-zinc-200 transition hover:border-white/25 hover:text-white"
                      >
                        <Printer className="h-3.5 w-3.5 text-red-400" />
                        Print / PDF
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!parsed.hero) return;
                          if (pinnedVehicle?.query === result.query) {
                            setPinnedVehicle(null);
                            showToast({ title: 'Unpinned comparison vehicle', variant: 'info' });
                          } else {
                            setPinnedVehicle({
                              query: result.query,
                              hero: parsed.hero,
                              sections: parsed.sections,
                            });
                            showToast({
                              title: `Pinned ${formatPlateDisplay(result.query)}`,
                              description: 'Run another lookup to compare side-by-side.',
                              variant: 'success',
                            });
                          }
                        }}
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition',
                          pinnedVehicle?.query === result.query
                            ? 'border-red-400/70 bg-red-500/22 text-white'
                            : 'border-white/12 bg-white/[0.04] text-zinc-200 hover:border-red-500/45 hover:text-white'
                        )}
                      >
                        <Pin className="h-3.5 w-3.5 text-red-400" />
                        {pinnedVehicle?.query === result.query ? 'Pinned' : 'Compare'}
                      </button>
                      <button
                        type="button"
                        onClick={handleReset}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-transparent px-3.5 py-2 text-xs font-semibold text-zinc-400 transition hover:border-white/25 hover:text-white"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Clear
                      </button>
                    </div>
                  </div>

                  {/* Right Exact Model Photo Column (Wikimedia Commons free API) */}
                  {showPhotoPanel && (
                    <div className="relative min-h-[240px] overflow-hidden border-t border-white/[0.08] bg-black lg:col-span-5 lg:min-h-[300px] lg:border-t-0 lg:border-l">
                      {photoLoading && !vehiclePhoto && (
                        <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#160407] to-[#080102] p-6">
                          <Loader2 className="h-5 w-5 animate-spin text-red-400" />
                          <span className="font-mono text-[10px] tracking-[0.16em] text-zinc-500 uppercase">
                            Fetching model image
                          </span>
                        </div>
                      )}

                      {vehiclePhoto?.imageUrl && !photoError && (
                        <button
                          type="button"
                          onClick={() =>
                            setLightboxImage({
                              src: vehiclePhoto.imageUrl!,
                              alt: vehiclePhoto.title || parsed.hero!.title,
                            })
                          }
                          className="group/photo relative block h-full w-full text-left"
                          aria-label={`Zoom ${vehiclePhoto.title || parsed.hero.title} reference photo`}
                        >
                          <img
                            src={vehiclePhoto.imageUrl}
                            alt={vehiclePhoto.title || parsed.hero.title}
                            onError={() => setPhotoError(true)}
                            className="ax-vehicle-photo-drift h-full w-full object-cover"
                          />
                          {/* Atmospheric obsidian-crimson edge blend */}
                          <div
                            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090204] via-transparent to-[#090204]/30 lg:bg-gradient-to-r lg:from-[#0d0204] lg:via-transparent lg:to-transparent"
                            aria-hidden="true"
                          />
                          <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/60 px-2.5 py-1 font-mono text-[9.5px] font-semibold tracking-wider text-zinc-100 uppercase backdrop-blur-md transition group-hover/photo:border-red-400/60 group-hover/photo:bg-red-500/80">
                            <Expand className="h-3 w-3" />
                            Zoom
                          </span>
                          <div className="absolute inset-x-4 bottom-3 flex items-end justify-between gap-2">
                            <div className="min-w-0">
                              <p className="truncate font-display text-xs font-bold text-white drop-shadow">
                                {vehiclePhoto.title || parsed.hero.title}
                              </p>
                              <p className="font-mono text-[9.5px] tracking-[0.1em] text-zinc-400 uppercase">
                                Reference Model · Wikimedia
                              </p>
                            </div>
                          </div>
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Real Key Metrics Strip */}
                {parsed.hero.stats.length > 0 && (
                  <div className="grid grid-cols-2 border-t border-white/[0.08] bg-black/35 sm:grid-cols-4">
                    {parsed.hero.stats.map((st, idx) => (
                      <div
                        key={st.label}
                        className={cn(
                          'px-5 py-3.5',
                          idx % 2 === 1 && 'border-l border-white/[0.07]',
                          idx >= 2 && 'border-t border-white/[0.07] sm:border-t-0 sm:border-l'
                        )}
                      >
                        <p className="flex items-center gap-1.5 font-mono text-[9.5px] font-medium tracking-[0.14em] text-zinc-500 uppercase">
                          {idx === 0 && <Gauge className="h-3 w-3 text-red-400/80" />}
                          {st.label}
                        </p>
                        <p className="mt-1 font-display text-lg font-bold text-white tabular-nums">
                          {st.value}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Real Policy Expiry Validity Bar */}
                {parsed.hero.policyExpiry && (
                  <div className="border-t border-white/[0.08] bg-[#0a0203]/85 px-6 py-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-2 font-mono text-[10.5px] font-semibold tracking-[0.12em] text-zinc-300 uppercase">
                        <ShieldCheck
                          className={cn(
                            'h-3.5 w-3.5',
                            parsed.hero.policyExpiry.expired ? 'text-red-400' : 'text-zinc-200'
                          )}
                        />
                        {parsed.hero.policyExpiry.label} · {parsed.hero.policyExpiry.dateStr}
                      </span>
                      <span
                        className={cn(
                          'font-mono text-[11px] font-bold tracking-[0.06em] tabular-nums',
                          parsed.hero.policyExpiry.expired ? 'text-red-300' : 'text-white'
                        )}
                      >
                        {parsed.hero.policyExpiry.expired
                          ? `Expired ${Math.abs(parsed.hero.policyExpiry.daysDelta)}d ago`
                          : `${parsed.hero.policyExpiry.daysDelta} days remaining`}
                      </span>
                    </div>
                    <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                      <motion.div
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: parsed.hero.policyExpiry.progressPct / 100 }}
                        transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                        className={cn(
                          'h-full origin-left rounded-full',
                          parsed.hero.policyExpiry.expired
                            ? 'bg-gradient-to-r from-red-700 to-red-400'
                            : 'bg-gradient-to-r from-red-500 via-rose-300 to-white'
                        )}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* 1b. Side-by-Side Vehicle Compare Matrix */}
              {pinnedVehicle && pinnedVehicle.query !== result.query && (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="overflow-hidden rounded-2xl border border-red-500/30 bg-[#120407]/90"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-red-500/[0.07] px-5 py-3">
                    <div className="flex items-center gap-2">
                      <ArrowRightLeft className="h-4 w-4 text-red-400" />
                      <h5 className="font-display text-xs font-bold tracking-[0.14em] text-white uppercase">
                        Side-by-Side Comparison
                      </h5>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPinnedVehicle(null)}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-black/40 px-2.5 py-1 text-[10.5px] font-semibold text-zinc-300 transition hover:border-red-500/40 hover:text-white"
                    >
                      <X className="h-3 w-3" /> Dismiss
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[560px] text-left text-xs">
                      <thead className="border-b border-white/[0.07] bg-black/35 font-mono text-[10.5px] tracking-wider uppercase">
                        <tr>
                          <th className="px-5 py-3 text-zinc-500">Attribute</th>
                          <th className="px-4 py-3 text-red-300">
                            {formatPlateDisplay(pinnedVehicle.query)} (Pinned)
                          </th>
                          <th className="px-4 py-3 text-white">
                            {formatPlateDisplay(result.query)} (Current)
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.05]">
                        {[
                          { label: 'Vehicle', a: pinnedVehicle.hero.title, b: parsed.hero.title },
                          {
                            label: 'Variant',
                            a: pinnedVehicle.hero.variant || '—',
                            b: parsed.hero.variant || '—',
                          },
                          {
                            label: 'Mfg Year',
                            a: getSectionFieldValue(pinnedVehicle.sections, 'vehicle-details', 'mfgYear'),
                            b: getSectionFieldValue(parsed.sections, 'vehicle-details', 'mfgYear'),
                          },
                          {
                            label: 'Fuel Type',
                            a: getSectionFieldValue(pinnedVehicle.sections, 'vehicle-details', 'fuel'),
                            b: getSectionFieldValue(parsed.sections, 'vehicle-details', 'fuel'),
                          },
                          {
                            label: 'Displacement',
                            a: getSectionFieldValue(pinnedVehicle.sections, 'vehicle-details', 'cc'),
                            b: getSectionFieldValue(parsed.sections, 'vehicle-details', 'cc'),
                          },
                          {
                            label: 'Seating',
                            a: getSectionFieldValue(pinnedVehicle.sections, 'vehicle-details', 'seats'),
                            b: getSectionFieldValue(parsed.sections, 'vehicle-details', 'seats'),
                          },
                          {
                            label: 'Owner Count',
                            a: getSectionFieldValue(pinnedVehicle.sections, 'owner-details', 'ownerCount'),
                            b: getSectionFieldValue(parsed.sections, 'owner-details', 'ownerCount'),
                          },
                          {
                            label: 'RTO',
                            a: getSectionFieldValue(pinnedVehicle.sections, 'vehicle-details', 'rto'),
                            b: getSectionFieldValue(parsed.sections, 'vehicle-details', 'rto'),
                          },
                          {
                            label: 'Policy Expiry',
                            a: pinnedVehicle.hero.policyExpiry
                              ? `${pinnedVehicle.hero.policyExpiry.dateStr} (${pinnedVehicle.hero.policyExpiry.expired ? 'Expired' : `${pinnedVehicle.hero.policyExpiry.daysDelta}d left`})`
                              : '—',
                            b: parsed.hero.policyExpiry
                              ? `${parsed.hero.policyExpiry.dateStr} (${parsed.hero.policyExpiry.expired ? 'Expired' : `${parsed.hero.policyExpiry.daysDelta}d left`})`
                              : '—',
                          },
                          {
                            label: 'Claim Filed',
                            a: getSectionFieldValue(pinnedVehicle.sections, 'previous-policy', 'claimFiled'),
                            b: getSectionFieldValue(parsed.sections, 'previous-policy', 'claimFiled'),
                          },
                        ].map((row) => (
                          <tr key={row.label} className="hover:bg-white/[0.02]">
                            <td className="px-5 py-2.5 font-mono text-[10.5px] tracking-wider text-zinc-500 uppercase">
                              {row.label}
                            </td>
                            <td
                              className={cn(
                                'px-4 py-2.5 font-medium',
                                row.a !== row.b ? 'text-red-200' : 'text-zinc-300'
                              )}
                            >
                              {row.a}
                            </td>
                            <td
                              className={cn(
                                'px-4 py-2.5 font-medium',
                                row.a !== row.b ? 'text-white' : 'text-zinc-300'
                              )}
                            >
                              {row.b}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </motion.div>
              )}

              {/* 2. Section filter tabs */}
              {parsed.sections.length > 1 && (
                <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-white/[0.08] bg-black/45 p-1 print:hidden">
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

              {/* 3. Sectioned Dossier Cards (every non-empty field rendered in UI) */}
              {visibleSections.length > 0 && (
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
                                    field.tone === 'alert' ? 'text-red-300' : 'text-zinc-100'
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
                                className="relative z-10 mt-1 shrink-0 rounded-md p-1.5 text-zinc-500 opacity-0 transition group-hover/field:opacity-100 hover:bg-white/10 hover:text-white print:hidden"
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
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <BuyTokensModal open={buyModalOpen} onClose={() => setBuyModalOpen(false)} />
    </div>
  );
}
