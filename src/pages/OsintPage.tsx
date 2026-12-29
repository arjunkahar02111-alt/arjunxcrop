import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FileText,
  Mail,
  Scale,
  SearchCheck,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { SITE_CONFIG } from '../data/siteConfig';
import {
  OSINT_DOC_TABS,
  OSINT_PERMITTED,
  OSINT_PROHIBITED,
  OSINT_SERVICES,
  OSINT_WORKFLOW,
} from '../data/osintConfig';
import { SpotlightCard } from '../components/effects/SpotlightCard';
import { VehicleOsintConsole } from '../components/ui/VehicleOsintConsole';
import { setPageMeta } from '../utils/seo';
import { cn } from '../utils/format';

export function OsintPage() {
  const [activeDocTab, setActiveDocTab] = useState(OSINT_DOC_TABS[0].id);

  useEffect(() => {
    setPageMeta(
      `OSINT Services — ${SITE_CONFIG.brandFull}`,
      'Authorized vehicle registration lookup with live model imagery, policy expiry tracking, side-by-side comparison, and documented AUP.'
    );
  }, []);

  const currentTab = OSINT_DOC_TABS.find((tab) => tab.id === activeDocTab) ?? OSINT_DOC_TABS[0];

  return (
    <div className="mx-auto max-w-6xl px-5 pt-32 pb-20 sm:px-8 sm:pt-36">
      {/* HERO */}
      <section className="mx-auto max-w-3xl text-center">
        <div className="mb-4 inline-flex items-center gap-3">
          <span className="h-[1.5px] w-7 rounded-full bg-gradient-to-r from-red-500 to-rose-300 shadow-[0_0_12px_rgba(239,68,68,0.85)]" />
          <span className="text-[11px] font-semibold tracking-[0.3em] text-zinc-300 uppercase">
            Open-Source Intelligence
          </span>
          <span className="h-[1.5px] w-7 rounded-full bg-gradient-to-l from-red-500 to-rose-300 shadow-[0_0_12px_rgba(239,68,68,0.85)]" />
        </div>

        <h1 className="font-display text-4xl font-extrabold tracking-tight text-white sm:text-6xl">
          OSINT <span className="blaze-text-gradient">Services</span>
        </h1>

        <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-zinc-400 sm:text-base">
          Structured, lawful open-source intelligence research conducted exclusively on publicly accessible
          information — built with transparent methodology, documented scope authorization, and strict
          compliance guardrails.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/osint-terms"
            className="btn-crimson btn-shimmer inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold text-white"
          >
            <Scale className="h-4 w-4" />
            Legal Terms &amp; AUP
          </Link>
          <Link
            to="/osint-docs"
            className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-5 py-2.5 text-sm font-semibold text-zinc-200 transition hover:border-red-500/45 hover:bg-red-500/10 hover:text-white"
          >
            <BookOpen className="h-4 w-4 text-red-400" />
            Full Documentation
          </Link>
          <Link
            to="/contact"
            className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-transparent px-5 py-2.5 text-sm font-semibold text-zinc-300 transition hover:border-white/25 hover:text-white"
          >
            Request Engagement
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* LIVE VEHICLE OSINT LOOKUP CONSOLE */}
      <section className="mt-16">
        <VehicleOsintConsole />
      </section>

      {/* SERVICE CATALOG (modular — ready for specific service listings) */}
      <section id="services" className="mt-20 scroll-mt-28">
        <div className="mb-8 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-bold tracking-[0.2em] text-red-400 uppercase">
              Service Catalog
            </p>
            <h2 className="font-display mt-1 text-2xl font-bold text-white sm:text-3xl">
              Available Research Scopes
            </h2>
          </div>
          <Link
            to="/osint-terms"
            className="text-xs font-medium text-zinc-400 underline decoration-white/15 underline-offset-4 transition hover:text-red-400"
          >
            All engagements require prior acceptance of OSINT Terms
          </Link>
        </div>

        {OSINT_SERVICES.length > 0 ? (
          <div
            className={cn(
              'grid grid-cols-1 gap-5',
              OSINT_SERVICES.length === 1 ? 'md:grid-cols-2' : 'md:grid-cols-2 lg:grid-cols-3'
            )}
          >
            {OSINT_SERVICES.map((service) => (
              <SpotlightCard key={service.id} className="flex flex-col justify-between p-6">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full border border-red-500/30 bg-red-500/10 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-red-300 uppercase">
                      {service.tag}
                    </span>
                    <span className="text-[11px] text-zinc-500">{service.turnaround}</span>
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-white">{service.name}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-400">{service.description}</p>
                </div>
                <div className="mt-6 flex items-center justify-between border-t border-white/[0.07] pt-4">
                  <span className="text-xs font-semibold text-zinc-300">{service.status}</span>
                  {service.id === 'vehicle-lookup' ? (
                    <a
                      href="#vehicle-lookup"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-red-400 transition hover:text-red-300"
                    >
                      Open Console <ArrowRight className="h-3.5 w-3.5" />
                    </a>
                  ) : (
                    <Link
                      to="/contact"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-200 transition hover:text-red-400"
                    >
                      Inquire <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  )}
                </div>
              </SpotlightCard>
            ))}

            {OSINT_SERVICES.length === 1 && (
              <SpotlightCard className="flex flex-col justify-between border-dashed border-white/14 bg-white/[0.02] p-6">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full border border-white/12 bg-white/[0.04] px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-zinc-300 uppercase">
                      Custom Scope
                    </span>
                    <span className="text-[11px] text-zinc-500">By Approval</span>
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-white">
                    Custom Authorized Engagement
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                    Need bespoke public-source monitoring, brand-impersonation checks, or corporate
                    due diligence? Submit a written lawful scope for review.
                  </p>
                </div>
                <div className="mt-6 flex items-center justify-between border-t border-white/[0.07] pt-4">
                  <span className="text-xs font-semibold text-zinc-400">Case-by-Case</span>
                  <Link
                    to="/contact"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-200 transition hover:text-red-400"
                  >
                    Request Scope <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </SpotlightCard>
            )}
          </div>
        ) : (
          <SpotlightCard className="flex flex-col items-start justify-between gap-6 p-7 sm:flex-row sm:items-center sm:p-9">
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-3 py-1 text-[11px] font-semibold text-zinc-300">
                <SearchCheck className="h-3.5 w-3.5 text-red-400" />
                Custom Authorized Engagements
              </span>
              <h3 className="mt-4 text-xl font-bold text-white sm:text-2xl">
                Service lineup being finalized
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                Standardized OSINT service packages will be listed here shortly. In the meantime, you can
                review our legal terms and methodology documentation or send a direct lawful-scope inquiry.
              </p>
            </div>
            <a
              href={`mailto:${SITE_CONFIG.email}?subject=OSINT%20Service%20Inquiry`}
              className="btn-crimson btn-shimmer inline-flex shrink-0 items-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold text-white"
            >
              <Mail className="h-4 w-4" />
              Email Scope Inquiry
            </a>
          </SpotlightCard>
        )}
      </section>

      {/* LEGAL BOUNDARIES — PERMITTED vs PROHIBITED */}
      <section id="compliance" className="mt-20 scroll-mt-28">
        <div className="mb-8 text-center">
          <p className="text-[11px] font-bold tracking-[0.2em] text-red-400 uppercase">
            Compliance &amp; Acceptable Use
          </p>
          <h2 className="font-display mt-1 text-2xl font-bold text-white sm:text-4xl">
            Clear Legal <span className="blaze-text-gradient">Boundaries</span>
          </h2>
          <p className="mx-auto mt-2.5 max-w-xl text-sm text-zinc-400">
            We enforce a strict zero-tolerance policy on unlawful, abusive, or intrusive requests. Every
            engagement is screened before acceptance.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <SpotlightCard className="p-6 sm:p-7">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/12 text-emerald-400">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-lg font-bold text-white">Permitted &amp; Lawful Scope</h3>
                <p className="text-xs text-zinc-400">Public sources &amp; authorized research only</p>
              </div>
            </div>
            <ul className="mt-5 space-y-3">
              {OSINT_PERMITTED.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm text-zinc-200">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </SpotlightCard>

          <SpotlightCard className="p-6 sm:p-7">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-red-500/35 bg-red-500/12 text-red-400">
                <ShieldAlert className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-lg font-bold text-white">Strictly Prohibited</h3>
                <p className="text-xs text-zinc-400">Rejected immediately without exception</p>
              </div>
            </div>
            <ul className="mt-5 space-y-3">
              {OSINT_PROHIBITED.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm text-zinc-300">
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </SpotlightCard>
        </div>
      </section>

      {/* ENGAGEMENT WORKFLOW */}
      <section className="mt-20">
        <div className="mb-8">
          <p className="text-[11px] font-bold tracking-[0.2em] text-red-400 uppercase">Process</p>
          <h2 className="font-display mt-1 text-2xl font-bold text-white sm:text-3xl">
            How Engagements Work
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {OSINT_WORKFLOW.map((item) => (
            <SpotlightCard key={item.step} className="p-6">
              <span className="font-mono text-xs font-bold tracking-widest text-red-400">
                STEP {item.step}
              </span>
              <h3 className="mt-3 text-base font-bold text-white">{item.title}</h3>
              <p className="mt-2 text-xs leading-relaxed text-zinc-400">{item.description}</p>
            </SpotlightCard>
          ))}
        </div>
      </section>

      {/* INTERACTIVE DOCUMENTATION OVERVIEW */}
      <section id="documentation" className="mt-20 scroll-mt-28">
        <SpotlightCard className="p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-4 border-b border-white/[0.08] pb-5 sm:flex-row sm:items-center">
            <div>
              <p className="text-[11px] font-bold tracking-[0.2em] text-red-400 uppercase">
                Documentation
              </p>
              <h2 className="font-display mt-1 text-2xl font-bold text-white">
                Standards &amp; Governance
              </h2>
            </div>

            <div className="inline-flex flex-wrap gap-1.5 rounded-2xl border border-white/[0.08] bg-black/45 p-1">
              {OSINT_DOC_TABS.map((tab) => {
                const active = tab.id === activeDocTab;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveDocTab(tab.id)}
                    className={cn(
                      'relative z-10 rounded-xl px-4 py-2 text-xs font-bold transition-colors',
                      active ? 'text-white' : 'text-zinc-400 hover:text-zinc-200'
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="osint-doc-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 -z-10 rounded-xl bg-red-500/90 shadow-[0_6px_18px_-6px_rgba(239,68,68,0.8)]"
                      />
                    )}
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={currentTab.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="pt-6"
            >
              <h3 className="text-lg font-bold text-white">{currentTab.heading}</h3>
              <p className="mt-1.5 max-w-2xl text-sm text-zinc-400">{currentTab.summary}</p>

              <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
                {currentTab.points.map((pt) => (
                  <div
                    key={pt.title}
                    className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5"
                  >
                    <h4 className="text-sm font-bold text-white">{pt.title}</h4>
                    <p className="mt-2 text-xs leading-relaxed text-zinc-400">{pt.detail}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          </AnimatePresence>

          <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.08] pt-5">
            <p className="text-xs text-zinc-400">
              Disclaimer: Reports are informational research artifacts only and do not constitute legal
              advice.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/osint-terms"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-400 transition hover:text-red-300"
              >
                <FileText className="h-3.5 w-3.5" />
                OSINT Terms &amp; Conditions
              </Link>
              <span className="text-zinc-700">·</span>
              <Link
                to="/osint-docs"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-300 transition hover:text-white"
              >
                <BookOpen className="h-3.5 w-3.5" />
                Documentation Manual
              </Link>
            </div>
          </div>
        </SpotlightCard>
      </section>
    </div>
  );
}
