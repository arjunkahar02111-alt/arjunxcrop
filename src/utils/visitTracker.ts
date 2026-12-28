const VISIT_STORAGE_KEY = 'arjunx.visit';
const WELCOME_DISMISSED_KEY = 'arjunx.welcome_dismissed';
const MAX_RECENT = 4;

export interface VisitRecord {
  visitCount: number;
  firstVisitAt: string;
  lastVisitAt: string;
  previousVisitAt: string | null;
  lastProductSlug: string | null;
  recentSlugs: string[];
}

export interface VisitSnapshot extends VisitRecord {
  isReturningVisitor: boolean;
  isNewSession: boolean;
}

function safeParseVisit(raw: string | null): VisitRecord | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<VisitRecord>;
    if (
      typeof parsed.visitCount !== 'number' ||
      !Number.isFinite(parsed.visitCount) ||
      typeof parsed.firstVisitAt !== 'string' ||
      typeof parsed.lastVisitAt !== 'string'
    ) {
      return null;
    }
    return {
      visitCount: Math.max(1, Math.floor(parsed.visitCount)),
      firstVisitAt: parsed.firstVisitAt,
      lastVisitAt: parsed.lastVisitAt,
      previousVisitAt: typeof parsed.previousVisitAt === 'string' ? parsed.previousVisitAt : null,
      lastProductSlug: typeof parsed.lastProductSlug === 'string' ? parsed.lastProductSlug : null,
      recentSlugs: Array.isArray(parsed.recentSlugs)
        ? parsed.recentSlugs.filter((s): s is string => typeof s === 'string').slice(0, MAX_RECENT)
        : [],
    };
  } catch {
    return null;
  }
}

export function readVisitRecord(): VisitRecord | null {
  try {
    return safeParseVisit(localStorage.getItem(VISIT_STORAGE_KEY));
  } catch {
    return null;
  }
}

/**
 * Records a visit once per browser session (safe to call from React StrictMode).
 * Strictly client-side localStorage — zero IP, fingerprint, or server tracking.
 */
export function registerSessionVisit(): VisitSnapshot {
  const nowIso = new Date().toISOString();
  const existing = readVisitRecord();

  let alreadyCounted = false;
  try {
    alreadyCounted = sessionStorage.getItem('arjunx.session_counted') === '1';
  } catch {
    // ignore storage limits
  }

  if (alreadyCounted && existing) {
    return {
      ...existing,
      isReturningVisitor: existing.visitCount >= 2 || Boolean(existing.previousVisitAt),
      isNewSession: false,
    };
  }

  const next: VisitRecord = existing
    ? {
        visitCount: existing.visitCount + 1,
        firstVisitAt: existing.firstVisitAt,
        lastVisitAt: nowIso,
        previousVisitAt: existing.lastVisitAt,
        lastProductSlug: existing.lastProductSlug,
        recentSlugs: existing.recentSlugs,
      }
    : {
        visitCount: 1,
        firstVisitAt: nowIso,
        lastVisitAt: nowIso,
        previousVisitAt: null,
        lastProductSlug: null,
        recentSlugs: [],
      };

  try {
    localStorage.setItem(VISIT_STORAGE_KEY, JSON.stringify(next));
    sessionStorage.setItem('arjunx.session_counted', '1');
  } catch {
    // ignore storage errors in private mode
  }

  return {
    ...next,
    isReturningVisitor: next.visitCount >= 2 || Boolean(next.previousVisitAt),
    isNewSession: true,
  };
}

export function recordProductView(slug: string): void {
  if (!slug) return;
  try {
    const existing = readVisitRecord();
    const nowIso = new Date().toISOString();
    const base: VisitRecord = existing ?? {
      visitCount: 1,
      firstVisitAt: nowIso,
      lastVisitAt: nowIso,
      previousVisitAt: null,
      lastProductSlug: null,
      recentSlugs: [],
    };
    const nextSlugs = [slug, ...base.recentSlugs.filter((s) => s !== slug)].slice(0, MAX_RECENT);
    const updated: VisitRecord = {
      ...base,
      lastProductSlug: slug,
      recentSlugs: nextSlugs,
    };
    localStorage.setItem(VISIT_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage errors
  }
}

export function isWelcomeBannerDismissed(): boolean {
  try {
    return sessionStorage.getItem(WELCOME_DISMISSED_KEY) === '1';
  } catch {
    return false;
  }
}

export function dismissWelcomeBanner(): void {
  try {
    sessionStorage.setItem(WELCOME_DISMISSED_KEY, '1');
  } catch {
    // ignore
  }
}

export function formatRelativeVisit(iso: string | null): string | null {
  if (!iso) return null;
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return null;
  const diffMs = Math.max(0, Date.now() - ts);
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 2) return 'earlier today';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return 'yesterday';
  if (days < 30) return `${days} days ago`;
  const months = Math.floor(days / 30);
  return months === 1 ? 'a month ago' : `${months} months ago`;
}

/**
 * Extracts a clean, human-readable display name for greetings.
 * Examples:
 *  - "Arjun Kahar"   -> "Arjun"
 *  - "Arjun_CSE_12"  -> "Arjun"
 *  - "arjun.dev"     -> "Arjun"
 */
export function extractFirstName(fullName: string | undefined | null): string {
  if (!fullName) return '';
  const cleaned = fullName.trim();
  if (!cleaned) return '';
  // Split on spaces, underscores, hyphens, dots, or slashes
  const firstToken = cleaned.split(/[\s_\-./]+/).find((part) => part.length > 0) ?? '';
  // Strip trailing digits if token looks like a handle ("Arjun12" -> "Arjun")
  const alphaLead = firstToken.replace(/\d+$/, '') || firstToken;
  const trimmed = alphaLead.slice(0, 18);
  if (!trimmed) return '';
  // Capitalize first letter if all-lowercase
  return trimmed === trimmed.toLowerCase()
    ? trimmed.charAt(0).toUpperCase() + trimmed.slice(1)
    : trimmed;
}

/** Crisp 1-2 character monogram derived cleanly from a user's name. */
export function getMemberInitials(fullName: string | undefined | null): string {
  if (!fullName) return 'A';
  const parts = fullName
    .trim()
    .split(/[\s_\-./]+/)
    .filter((p) => p.length > 0 && /[a-zA-Z]/.test(p));
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  const single = parts[0] ?? fullName.trim();
  return (single[0] ?? 'A').toUpperCase();
}
