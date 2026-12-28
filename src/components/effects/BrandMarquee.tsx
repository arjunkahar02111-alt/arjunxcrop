/** Sleek masked infinite horizontal trust ribbon displayed under the hero. */
export function BrandMarquee() {
  const items = [
    'On-Time Delivery Guarantee',
    'Instant License Provisioning',
    'Live FX Currency Rates',
    'Direct Discord Support',
    'Encrypted Checkout',
    'Authorized OSINT Research',
  ];

  const track = [...items, ...items];

  return (
    <div
      className="marquee-ribbon relative z-10 w-full overflow-hidden border-y border-white/[0.06] bg-black/35 py-3.5 backdrop-blur-md"
      aria-label="Store highlights"
    >
      <div className="marquee-ribbon-track flex w-max items-center gap-8 pr-8">
        {track.map((label, idx) => (
          <span
            key={`${idx}-${label}`}
            className="inline-flex items-center gap-8 whitespace-nowrap text-[11px] font-bold tracking-[0.26em] text-zinc-300/90 uppercase"
          >
            <span>{label}</span>
            <span
              className="h-1.5 w-1.5 rotate-45 bg-red-500 shadow-[0_0_10px_#ef4444]"
              aria-hidden="true"
            />
          </span>
        ))}
      </div>
    </div>
  );
}
