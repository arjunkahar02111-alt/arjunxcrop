import { useEffect, useRef } from 'react';

interface WarpTextProps {
  text: string;
  className?: string;
}

/** Interactive footer wordmark canvas with wave ripple, molten sheen, and chromatic pointer distortion. */
export function WarpText({ text, className = '' }: WarpTextProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({ x: -1000, y: -1000, active: false });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const logicalWidth = 480;
    const logicalHeight = 76;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = logicalWidth * dpr;
    canvas.height = logicalHeight * dpr;
    canvas.style.width = `${logicalWidth}px`;
    canvas.style.height = `${logicalHeight}px`;
    ctx.scale(dpr, dpr);

    const sourceCanvas = document.createElement('canvas');
    sourceCanvas.width = logicalWidth;
    sourceCanvas.height = logicalHeight;
    const sctx = sourceCanvas.getContext('2d');
    if (!sctx) return;

    const renderSource = (shineOffset: number) => {
      sctx.clearRect(0, 0, logicalWidth, logicalHeight);
      const grad = sctx.createLinearGradient(shineOffset - 160, 0, shineOffset + 160, logicalHeight);
      grad.addColorStop(0, '#d4d4d8');
      grad.addColorStop(0.28, '#ffffff');
      grad.addColorStop(0.5, '#f87171');
      grad.addColorStop(0.7, '#dc2626');
      grad.addColorStop(0.86, '#ffffff');
      grad.addColorStop(1, '#e4e4e7');

      let fontSize = 46;
      sctx.font = `800 ${fontSize}px "Oxanium", "Plus Jakarta Sans", sans-serif`;
      const measured = sctx.measureText(text).width;
      const maxTextWidth = logicalWidth - 16;
      if (measured > maxTextWidth && measured > 0) {
        fontSize = Math.max(24, Math.floor((fontSize * maxTextWidth) / measured));
        sctx.font = `800 ${fontSize}px "Oxanium", "Plus Jakarta Sans", sans-serif`;
      }

      sctx.textAlign = 'left';
      sctx.textBaseline = 'middle';
      sctx.fillStyle = grad;
      sctx.shadowColor = 'rgba(239, 68, 68, 0.45)';
      sctx.shadowBlur = 16;
      sctx.fillText(text, 4, logicalHeight / 2 + 2);
      sctx.shadowBlur = 0;
    };

    let rafId = 0;
    const start = performance.now();

    const drawFrame = (now: number) => {
      const t = (now - start) * 0.001;
      const shineX = ((t * 145) % (logicalWidth + 360)) - 180;
      renderSource(shineX);

      ctx.clearRect(0, 0, logicalWidth, logicalHeight);

      const sliceWidth = 3;
      const p = pointerRef.current;

      for (let x = 0; x < logicalWidth; x += sliceWidth) {
        let waveY = Math.sin(x * 0.025 + t * 3.1) * 2.2;
        let offsetX = 0;
        if (p.active) {
          const dx = x - p.x;
          const dist = Math.abs(dx);
          const falloff = Math.exp(-(dist * dist) / (82 * 82));
          const verticalPull = (p.y - logicalHeight / 2) * 0.28;
          waveY += Math.sin(dist * 0.09 - t * 10) * 6.2 * falloff + verticalPull * falloff;
          offsetX = Math.sin(dist * 0.06 - t * 8) * 2.0 * falloff;
        }
        ctx.drawImage(
          sourceCanvas,
          x,
          0,
          sliceWidth,
          logicalHeight,
          x + offsetX,
          waveY,
          sliceWidth,
          logicalHeight
        );
      }

      // Subtle chromatic crimson split echo while hovering
      if (p.active) {
        ctx.save();
        ctx.globalAlpha = 0.22;
        ctx.drawImage(sourceCanvas, 2.5, -1.5);
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(drawFrame);
    };

    rafId = window.requestAnimationFrame(drawFrame);

    return () => window.cancelAnimationFrame(rafId);
  }, [text]);

  return (
    <canvas
      ref={canvasRef}
      className={`warp-text max-w-full cursor-crosshair select-none ${className}`}
      aria-label={text}
      role="img"
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const scaleX = 480 / Math.max(rect.width, 1);
        const scaleY = 76 / Math.max(rect.height, 1);
        pointerRef.current = {
          x: (e.clientX - rect.left) * scaleX,
          y: (e.clientY - rect.top) * scaleY,
          active: true,
        };
      }}
      onPointerLeave={() => {
        pointerRef.current.active = false;
      }}
    />
  );
}
