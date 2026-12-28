interface KineticHeadingProps {
  text: string;
  className?: string;
}

/** Dual-layer kinetic letter roll heading (white → crimson on hover). */
export function KineticHeading({ text, className = '' }: KineticHeadingProps) {
  const letters = Array.from(text);

  return (
    <h1
      className={`font-display group inline-flex flex-wrap justify-center select-none ${className}`}
      aria-label={text}
    >
      {letters.map((char, index) => {
        const isSpace = char === ' ';
        const delayMs = index * 18;
        return (
          <span
            key={`${index}-${char}`}
            className={`relative inline-block overflow-hidden leading-[1.12] align-top ${
              isSpace ? 'w-[0.3em]' : ''
            }`}
            aria-hidden="true"
          >
            {isSpace ? (
              '\u00A0'
            ) : (
              <>
                <span
                  className="inline-block text-white transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-[112%]"
                  style={{ transitionDelay: `${delayMs}ms` }}
                >
                  {char}
                </span>
                <span
                  className="blaze-text-gradient absolute inset-x-0 top-[112%] inline-block transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-[112%]"
                  style={{ transitionDelay: `${delayMs}ms` }}
                >
                  {char}
                </span>
              </>
            )}
          </span>
        );
      })}
    </h1>
  );
}
