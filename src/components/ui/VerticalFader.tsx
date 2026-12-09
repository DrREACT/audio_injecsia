import React, { useRef } from 'react';

interface VerticalFaderProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  defaultValue?: number;
  ariaLabel: string;
  onChange: (val: number) => void;
}

export const VerticalFader: React.FC<VerticalFaderProps> = ({
  value,
  min,
  max,
  step = 0.5,
  defaultValue = 0,
  ariaLabel,
  onChange,
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const quantize = (raw: number) => {
    const clamped = Math.min(max, Math.max(min, raw));
    const snapped = Math.round((clamped - min) / step) * step + min;
    return Number(Math.min(max, Math.max(min, snapped)).toFixed(2));
  };

  const updateFromClientY = (clientY: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ratio = 1 - (clientY - rect.top) / Math.max(1, rect.height);
    onChange(quantize(min + ratio * (max - min)));
  };

  const ratio = (Math.min(max, Math.max(min, value)) - min) / Math.max(0.0001, max - min);
  const zeroRatio = (defaultValue - min) / Math.max(0.0001, max - min);
  const bottomPct = Math.min(ratio, zeroRatio) * 100;
  const heightPct = Math.abs(ratio - zeroRatio) * 100;

  return (
    <div
      ref={trackRef}
      role="slider"
      tabIndex={0}
      aria-label={ariaLabel}
      aria-orientation="vertical"
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        draggingRef.current = true;
        updateFromClientY(e.clientY);
      }}
      onPointerMove={(e) => {
        if (!draggingRef.current) return;
        updateFromClientY(e.clientY);
      }}
      onPointerUp={() => {
        draggingRef.current = false;
      }}
      onPointerCancel={() => {
        draggingRef.current = false;
      }}
      onDoubleClick={() => onChange(quantize(defaultValue))}
      onKeyDown={(e) => {
        if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
          e.preventDefault();
          onChange(quantize(value + step));
        } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
          e.preventDefault();
          onChange(quantize(value - step));
        } else if (e.key === 'Home') {
          e.preventDefault();
          onChange(quantize(defaultValue));
        }
      }}
      className="relative flex-1 w-full min-h-[120px] flex items-center justify-center cursor-ns-resize touch-none select-none outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded"
    >
      {/* Fader Rail */}
      <div className="relative w-1.5 h-full rounded-full bg-[var(--border-subtle)] overflow-visible">
        {/* Center 0 dB tick */}
        <div
          className="absolute left-1/2 -translate-x-1/2 w-3 h-[1px] bg-[var(--text-muted)]/60 pointer-events-none"
          style={{ bottom: `${zeroRatio * 100}%` }}
        />

        {/* Active Fill Bar from 0dB */}
        <div
          className="absolute left-0 right-0 rounded-full bg-[var(--accent)] pointer-events-none"
          style={{
            bottom: `${bottomPct}%`,
            height: `${heightPct}%`,
          }}
        />

        {/* Thumb */}
        <div
          className="absolute left-1/2 -translate-x-1/2 translate-y-1/2 w-3.5 h-3.5 rounded-full bg-[var(--accent)] border-2 border-[var(--bg-surface)] shadow pointer-events-none"
          style={{ bottom: `${ratio * 100}%` }}
        />
      </div>
    </div>
  );
};
