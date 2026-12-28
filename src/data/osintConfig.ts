export interface OsintWorkflowStep {
  step: string;
  title: string;
  description: string;
}

export interface OsintDocTab {
  id: string;
  label: string;
  heading: string;
  summary: string;
  points: { title: string; detail: string }[];
}

export interface OsintServiceEntry {
  id: string;
  name: string;
  tag: string;
  description: string;
  turnaround: string;
  status: 'Active' | 'Custom Scope';
}

/**
 * Add or update specific OSINT services here whenever ready.
 * The /osint page renders directly from this array.
 */
export const OSINT_SERVICES: OsintServiceEntry[] = [
  {
    id: 'vehicle-lookup',
    name: 'Vehicle Registration Lookup',
    tag: 'Vehicle OSINT',
    description:
      'Query publicly indexed vehicle registration records via an authenticated, rate-limited server proxy with structured field parsing.',
    turnaround: 'Instant API',
    status: 'Active',
  },
];

export const OSINT_PERMITTED = [
  'Analysis of strictly publicly available and lawfully indexed records',
  'Brand impersonation, phishing domain, and spoofed-handle monitoring',
  'Authorized corporate, vendor, or counterparty public due diligence',
  'Defensive digital footprint audits requested by the account or asset owner',
  'Evidence preservation and documentation for abuse or takedown filings',
];

export const OSINT_PROHIBITED = [
  'Doxxing, stalking, harassment, extortion, intimidation, or retaliation',
  'Unauthorized access, credential stuffing, phishing, or bypassing privacy walls',
  'Obtaining or brokering leaked, breached, or non-public personal datasets',
  'Investigating minors or facilitating unlawful discrimination or surveillance',
  'Any request lacking a verifiable, lawful business or defensive purpose',
];

export const OSINT_WORKFLOW: OsintWorkflowStep[] = [
  {
    step: '01',
    title: 'Intake & Verification',
    description:
      'Every request starts with basic requester verification, jurisdiction confirmation, and a plain-language statement of lawful purpose.',
  },
  {
    step: '02',
    title: 'Written Scope Approval',
    description:
      'Target boundaries, authorized sources, exclusions, turnaround window, and fee terms are approved in writing before research begins.',
  },
  {
    step: '03',
    title: 'Public-Source Research',
    description:
      'Findings are collected solely from open, publicly accessible sources with timestamps, screenshots, and verifiable URL provenance.',
  },
  {
    step: '04',
    title: 'Report & Scheduled Purge',
    description:
      'Reports are delivered privately with confidence ratings. Working files are automatically purged after the agreed retention period.',
  },
];

export const OSINT_DOC_TABS: OsintDocTab[] = [
  {
    id: 'methodology',
    label: 'Methodology',
    heading: 'Source Standards & Confidence Grading',
    summary:
      'Every claim inside an ArjunXCorporation OSINT brief is anchored to verifiable open-source evidence and graded explicitly for reliability.',
    points: [
      {
        title: 'Verified',
        detail: 'Confirmed directly from a primary, authoritative public record or official domain/platform listing with intact timestamp.',
      },
      {
        title: 'Corroborated',
        detail: 'Supported consistently across two or more independent public sources with matching identifiers or timelines.',
      },
      {
        title: 'Unconfirmed / Lead',
        detail: 'Single-source or circumstantial observation clearly labeled as unverified — never presented as established fact.',
      },
    ],
  },
  {
    id: 'retention',
    label: 'Data Handling',
    heading: 'Privacy, Security & Retention Controls',
    summary:
      'Research artifacts are treated as confidential client materials and retained only as long as strictly necessary to fulfill the engagement.',
    points: [
      {
        title: '30-Day Default Purge',
        detail: 'Working notes, raw captures, and copies are scheduled for deletion 30 days after delivery unless a lawful hold is agreed in writing.',
      },
      {
        title: 'No Data Resale',
        detail: 'Collected records and client briefs are never sold, published, indexed, or reused across unrelated engagements.',
      },
      {
        title: 'Minimization & Redaction',
        detail: 'Irrelevant third-party details encountered incidentally in public sources are excluded or redacted from final deliverables.',
      },
    ],
  },
  {
    id: 'deliverables',
    label: 'Deliverables',
    heading: 'Report Structure & Handoff Format',
    summary:
      'Reports are structured for immediate executive, security, or legal review without filler or opaque assumptions.',
    points: [
      {
        title: 'Executive Summary',
        detail: 'Concise overview highlighting confirmed findings, exposure level, and clear defensive next steps.',
      },
      {
        title: 'Source Appendix',
        detail: 'Chronological reference log listing public URLs, capture dates (UTC), and confidence labels for auditability.',
      },
      {
        title: 'Explicit Limitations',
        detail: 'Clear notation of out-of-scope regions, inaccessible sources, ambiguities, and unresolved unknowns.',
      },
    ],
  },
];
