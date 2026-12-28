import { useEffect } from 'react';
import { LEGAL_DOCUMENTS, SITE_CONFIG } from '../data/siteConfig';
import { SpotlightCard } from '../components/effects/SpotlightCard';

export function LegalDocumentPage({ docKey }: { docKey: keyof typeof LEGAL_DOCUMENTS }) {
  const doc = LEGAL_DOCUMENTS[docKey];

  useEffect(() => {
    document.title = `${doc.title} — ${SITE_CONFIG.brandFull}`;
  }, [doc.title]);

  return (
    <section className="mx-auto max-w-4xl px-5 pt-32 pb-20 sm:px-8 sm:pt-36">
      <div className="text-center">
        <span className="inline-flex items-center rounded-full border border-red-500/25 bg-red-500/10 px-3.5 py-1 text-[11px] font-bold tracking-[0.2em] text-red-300 uppercase">
          {doc.badge}
        </span>
        <h1 className="font-display mt-5 text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
          {doc.title}
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-sm text-zinc-400">{doc.subtitle}</p>
        <p className="mt-2 font-mono text-xs text-zinc-500">Last updated: {doc.updatedAt}</p>

        {/* Jump pills */}
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {doc.sections.map((section) => (
            <a
              key={section.number}
              href={`#sec-${section.number}`}
              className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-xs text-zinc-300 transition hover:border-red-500/40 hover:text-white"
            >
              {section.number} · {section.title}
            </a>
          ))}
        </div>
      </div>

      <div className="mt-10 space-y-4">
        {doc.sections.map((section) => (
          <SpotlightCard
            key={section.number}
            id={`sec-${section.number}`}
            className="scroll-mt-28 p-6 sm:p-7"
          >
            <div className="flex items-start gap-4">
              <span className="font-mono text-sm font-bold text-red-400">{section.number}</span>
              <div className="min-w-0 flex-1 space-y-3">
                <h2 className="text-lg font-bold text-white">{section.title}</h2>
                {section.paragraphs.map((p, idx) => (
                  <p key={idx} className="text-sm leading-relaxed text-zinc-300">
                    {p}
                  </p>
                ))}
                {section.bullets && (
                  <ul className="list-inside list-disc space-y-1.5 pt-1 text-sm text-zinc-300">
                    {section.bullets.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </SpotlightCard>
        ))}
      </div>
    </section>
  );
}
