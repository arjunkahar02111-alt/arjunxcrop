import { useId, useState } from 'react';

interface HeroWordmarkProps {
  text: string;
}

/** Metallic SVG wordmark with live liquid chrome-crimson sheen + pointer chromatic glow mask. */
export function HeroWordmark({ text }: HeroWordmarkProps) {
  const maskId = useId().replace(/:/g, '');
  const [spot, setSpot] = useState({ x: 50, y: 50, active: false });

  return (
    <div
      className="relative w-full max-w-[600px] cursor-default select-none"
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        setSpot({
          x: ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 100,
          y: ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 100,
          active: true,
        });
      }}
      onPointerLeave={() => setSpot((prev) => ({ ...prev, active: false }))}
    >
      <svg
        viewBox="0 0 760 132"
        className="h-auto w-full overflow-visible drop-shadow-[0_18px_40px_rgba(0,0,0,0.72)]"
        role="img"
        aria-label={text}
      >
        <defs>
          {/* Base metallic gradient with smooth animated vertical-diagonal glint */}
          <linearGradient id={`metal-${maskId}`} x1="-40%" y1="0%" x2="140%" y2="0%">
            <stop offset="0%" stopColor="#a1a1aa" />
            <stop offset="30%" stopColor="#f4f4f5" />
            <stop offset="46%" stopColor="#ffffff" />
            <stop offset="53%" stopColor="#fecaca" />
            <stop offset="60%" stopColor="#ffffff" />
            <stop offset="76%" stopColor="#d4d4d8" />
            <stop offset="100%" stopColor="#71717a" />
            <animateTransform
              attributeName="gradientTransform"
              type="translate"
              from="-1 0"
              to="1 0"
              dur="4.4s"
              repeatCount="indefinite"
            />
          </linearGradient>

          <linearGradient id={`crimson-${maskId}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffe4e6" />
            <stop offset="28%" stopColor="#f87171" />
            <stop offset="68%" stopColor="#ef4444" />
            <stop offset="100%" stopColor="#b91c1c" />
          </linearGradient>

          <radialGradient
            id={`spot-${maskId}`}
            cx={`${spot.x}%`}
            cy={`${spot.y}%`}
            r={spot.active ? '42%' : '0%'}
          >
            <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="58%" stopColor="#ffffff" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </radialGradient>

          <mask id={`mask-${maskId}`}>
            <rect width="760" height="132" fill={`url(#spot-${maskId})`} />
          </mask>
        </defs>

        {/* Subtle crimson chromatic depth shadow layer */}
        <text
          x={spot.active ? 2.5 : 1}
          y={spot.active ? 105.5 : 104}
          fill="#ef4444"
          fillOpacity={spot.active ? 0.42 : 0.16}
          fontFamily="Oxanium, Plus Jakarta Sans, sans-serif"
          fontSize="118"
          fontWeight="800"
          letterSpacing="16"
          style={{ transition: 'all 220ms ease' }}
        >
          {text}
        </text>

        {/* Base animated liquid metallic wordmark */}
        <text
          x="0"
          y="104"
          fill={`url(#metal-${maskId})`}
          fontFamily="Oxanium, Plus Jakarta Sans, sans-serif"
          fontSize="118"
          fontWeight="800"
          letterSpacing="16"
        >
          {text}
        </text>

        {/* Pointer-masked fiery crimson hover glow overlay */}
        <text
          x="0"
          y="104"
          fill={`url(#crimson-${maskId})`}
          fontFamily="Oxanium, Plus Jakarta Sans, sans-serif"
          fontSize="118"
          fontWeight="800"
          letterSpacing="16"
          mask={`url(#mask-${maskId})`}
          style={{ filter: 'drop-shadow(0 0 24px rgba(239, 68, 68, 0.95))' }}
        >
          {text}
        </text>

        {/* Fine precision outline */}
        <text
          x="0"
          y="104"
          fill="none"
          stroke="rgba(255,255,255,0.2)"
          strokeWidth="1"
          fontFamily="Oxanium, Plus Jakarta Sans, sans-serif"
          fontSize="118"
          fontWeight="800"
          letterSpacing="16"
        >
          {text}
        </text>
      </svg>
    </div>
  );
}
