import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

interface WaveformScrubBarProps {
  value: number;
  max: number;
  waveform?: number[];
  seedKey?: string;
  disabled?: boolean;
  compact?: boolean;
  ariaLabel?: string;
  onChange: (nextTime: number) => void;
}

function formatClock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function buildFallbackWaveform(seedKey: string, count = 96): number[] {
  let seed = 2166136261;
  for (let i = 0; i < seedKey.length; i++) {
    seed ^= seedKey.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }
  const bins: number[] = new Array(count);
  for (let i = 0; i < count; i++) {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    const t = i / count;
    const macro = 0.45 + 0.35 * Math.sin(t * Math.PI * 2.5 + (seed & 3));
    const micro = ((seed >>> 0) % 100) / 100;
    const amp = Math.round(14 + Math.min(1, macro * 0.65 + micro * 0.35) * 68);
    bins[i] = amp;
  }
  return bins;
}

function sampleBinAt(bins: number[], pos01: number): number {
  if (bins.length === 0) return 24;
  const fIdx = Math.max(0, Math.min(bins.length - 1, pos01 * (bins.length - 1)));
  const i0 = Math.floor(fIdx);
  const i1 = Math.min(bins.length - 1, i0 + 1);
  const frac = fIdx - i0;
  return bins[i0] * (1 - frac) + bins[i1] * frac;
}

export const WaveformScrubBar: React.FC<WaveformScrubBarProps> = ({
  value,
  max,
  waveform,
  seedKey = 'injecsia',
  disabled = false,
  compact = false,
  ariaLabel = 'Ses xəritəsi irəliləyiş çubuğu',
  onChange,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const draggingRef = useRef(false);
  const [hoverRatio, setHoverRatio] = useState<number | null>(null);
  const [size, setSize] = useState<{ w: number; h: number }>({
    w: 240,
    h: compact ? 26 : 36,
  });
  const [themeTick, setThemeTick] = useState(0);

  const safeMax = max > 0 && Number.isFinite(max) ? max : 0;
  const progressRatio = safeMax > 0 ? Math.max(0, Math.min(1, value / safeMax)) : 0;

  const activeBins = useMemo(() => {
    if (Array.isArray(waveform) && waveform.length > 0) {
      return waveform;
    }
    return buildFallbackWaveform(seedKey, 96);
  }, [waveform, seedKey]);

  const hasAnalyzedWave = Array.isArray(waveform) && waveform.length > 0;

  // Observe container dimensions
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateSize = () => {
      const w = Math.max(40, Math.floor(el.clientWidth));
      const h = Math.max(18, Math.floor(el.clientHeight));
      setSize((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Re-draw when theme (.dark) or data-accent changes on <html> / [data-accent]
  useEffect(() => {
    const obs = new MutationObserver(() => {
      setThemeTick((t) => t + 1);
    });
    obs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-accent'],
    });
    const accentHost = containerRef.current?.closest('[data-accent]');
    if (accentHost) {
      obs.observe(accentHost, {
        attributes: true,
        attributeFilter: ['data-accent'],
      });
    }
    return () => obs.disconnect();
  }, []);

  // Render SoundCloud + Poweramp style dual-plane waveform sound-map
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = size.w;
    const h = size.h;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const styles = getComputedStyle(canvas);
    const accent = styles.getPropertyValue('--accent').trim() || '#06b6d4';
    const textMuted = styles.getPropertyValue('--text-muted').trim() || '#64748b';
    const textPrimary = styles.getPropertyValue('--text-primary').trim() || '#f1f5f9';

    // Poweramp / SoundCloud horizon baseline (68% top body, 30% mirrored reflection)
    const horizonY = Math.round(h * 0.68);
    const topMaxH = Math.max(6, horizonY - 2);
    const botMaxH = Math.max(3, h - horizonY - 2);

    const stepPx = w < 140 ? 2.5 : 3.4;
    const barCount = Math.max(12, Math.floor(w / stepPx));
    const slotW = w / barCount;
    const barW = Math.max(1.2, Math.min(2.6, slotW * 0.68));
    const gapOffset = (slotW - barW) / 2;

    // Subtle horizon hairline
    ctx.fillStyle = textMuted;
    ctx.globalAlpha = 0.22;
    ctx.fillRect(0, horizonY, w, 1);

    const playX = progressRatio * w;

    for (let i = 0; i < barCount; i++) {
      const pos01 = barCount <= 1 ? 0 : i / (barCount - 1);
      const amp01 = Math.max(0.08, Math.min(1, sampleBinAt(activeBins, pos01) / 100));
      const x = i * slotW + gapOffset;
      const barCenter = x + barW / 2;

      const topBarH = Math.max(2, amp01 * topMaxH);
      const botBarH = Math.max(1.5, amp01 * botMaxH * 0.88);

      const isPlayed = !disabled && safeMax > 0 && barCenter <= playX;
      const isHovered =
        !disabled &&
        safeMax > 0 &&
        hoverRatio !== null &&
        ((barCenter >= playX && barCenter <= hoverRatio * w) ||
          (barCenter <= playX && barCenter >= hoverRatio * w));

      if (isPlayed) {
        ctx.fillStyle = accent;
        ctx.globalAlpha = 0.96;
      } else if (isHovered) {
        ctx.fillStyle = accent;
        ctx.globalAlpha = 0.55;
      } else {
        ctx.fillStyle = textMuted;
        ctx.globalAlpha = hasAnalyzedWave ? 0.36 : 0.24;
      }

      // Upper main waveform bar
      const r = Math.min(1.2, barW / 2);
      if (typeof ctx.roundRect === 'function') {
        ctx.beginPath();
        ctx.roundRect(x, horizonY - topBarH, barW, topBarH, [r, r, 0, 0]);
        ctx.fill();
      } else {
        ctx.fillRect(x, horizonY - topBarH, barW, topBarH);
      }

      // Lower SoundCloud-style mirrored reflection
      ctx.globalAlpha = isPlayed ? 0.42 : isHovered ? 0.26 : 0.16;
      if (typeof ctx.roundRect === 'function') {
        ctx.beginPath();
        ctx.roundRect(x, horizonY + 1, barW, botBarH, [0, 0, r, r]);
        ctx.fill();
      } else {
        ctx.fillRect(x, horizonY + 1, barW, botBarH);
      }
    }

    // Playhead vertical laser needle
    if (!disabled && safeMax > 0) {
      const clampedX = Math.max(1, Math.min(w - 1, playX));
      ctx.globalAlpha = 0.95;
      ctx.fillStyle = accent;
      ctx.shadowColor = accent;
      ctx.shadowBlur = 6;
      ctx.fillRect(clampedX - 1, 1, 2, h - 2);
      ctx.shadowBlur = 0;
    }

    // Hover preview hairline
    if (!disabled && safeMax > 0 && hoverRatio !== null) {
      const hx = Math.max(1, Math.min(w - 1, hoverRatio * w));
      ctx.globalAlpha = 0.75;
      ctx.fillStyle = textPrimary;
      ctx.fillRect(hx - 0.5, 1, 1, h - 2);
    }

    ctx.restore();
  }, [size, activeBins, hasAnalyzedWave, progressRatio, hoverRatio, disabled, safeMax, themeTick]);

  const ratioFromClientX = useCallback((clientX: number): number => {
    const el = containerRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    return Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
  }, []);

  const commitRatio = useCallback(
    (r: number) => {
      if (disabled || safeMax <= 0) return;
      onChange(Number((r * safeMax).toFixed(2)));
    },
    [disabled, safeMax, onChange]
  );

  const hoverTimeLabel =
    !disabled && safeMax > 0 && hoverRatio !== null
      ? formatClock(hoverRatio * safeMax)
      : null;

  return (
    <div
      ref={containerRef}
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-label={ariaLabel}
      aria-valuemin={0}
      aria-valuemax={safeMax > 0 ? Math.round(safeMax) : 100}
      aria-valuenow={Math.round(value)}
      aria-valuetext={`${formatClock(value)} / ${formatClock(safeMax)}`}
      title={
        safeMax > 0
          ? hasAnalyzedWave
            ? 'Analiz edilmiş səs xəritəsi — keçid üçün klikləyin və ya sürüşdürün'
            : 'Trek vaxt xəritəsi — keçid üçün klikləyin və ya sürüşdürün'
          : 'Audio yüklənməyib'
      }
      onPointerDown={(e) => {
        if (disabled || safeMax <= 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        draggingRef.current = true;
        const r = ratioFromClientX(e.clientX);
        setHoverRatio(r);
        commitRatio(r);
      }}
      onPointerMove={(e) => {
        if (disabled || safeMax <= 0) return;
        const r = ratioFromClientX(e.clientX);
        setHoverRatio(r);
        if (draggingRef.current) {
          commitRatio(r);
        }
      }}
      onPointerUp={() => {
        draggingRef.current = false;
      }}
      onPointerCancel={() => {
        draggingRef.current = false;
        setHoverRatio(null);
      }}
      onPointerLeave={() => {
        if (!draggingRef.current) {
          setHoverRatio(null);
        }
      }}
      onKeyDown={(e) => {
        if (disabled || safeMax <= 0) return;
        const step = e.shiftKey ? 15 : 5;
        if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
          e.preventDefault();
          onChange(Math.min(safeMax, value + step));
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
          e.preventDefault();
          onChange(Math.max(0, value - step));
        } else if (e.key === 'Home') {
          e.preventDefault();
          onChange(0);
        } else if (e.key === 'End') {
          e.preventDefault();
          onChange(safeMax);
        }
      }}
      className={`relative w-full ${
        compact ? 'h-7' : 'h-9'
      } rounded-md bg-[var(--bg-input)]/80 border border-[var(--border-subtle)]/80 px-1 flex items-center select-none touch-none outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
        disabled || safeMax <= 0 ? 'opacity-45 cursor-default' : 'cursor-pointer'
      }`}
    >
      <canvas ref={canvasRef} className="w-full h-full block pointer-events-none" />

      {hoverTimeLabel && hoverRatio !== null && (
        <span
          className="pointer-events-none absolute -top-5 -translate-x-1/2 px-1.5 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[9px] font-bold text-[var(--accent)] tabular-nums shadow-md z-10"
          style={{ left: `${Math.max(10, Math.min(90, hoverRatio * 100))}%` }}
        >
          {hoverTimeLabel}
        </span>
      )}
    </div>
  );
};
