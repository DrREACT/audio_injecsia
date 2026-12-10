import React, { useRef } from 'react';

interface DjCrossfaderProps {
  label?: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  defaultValue?: number;
  unit?: string;
  variant?: 'crossfader' | 'fader';
  compact?: boolean;
  disabled?: boolean;
  valueDisplay?: string;
  onChange: (val: number) => void;
  ariaLabel?: string;
}

export const DjCrossfader: React.FC<DjCrossfaderProps> = ({
  label,
  value,
  min,
  max,
  step = 1,
  defaultValue,
  unit = '',
  variant = 'fader',
  compact = false,
  disabled = false,
  valueDisplay,
  onChange,
  ariaLabel,
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{ lastX: number; rawVal: number } | null>(null);

  const clamp = (v: number) => Math.min(max, Math.max(min, v));
  const refZero =
    defaultValue !== undefined
      ? clamp(defaultValue)
      : variant === 'crossfader'
        ? (min + max) / 2
        : min;

  const quantize = (raw: number, fine: boolean) => {
    const activeStep = fine ? step * 0.1 : step;
    let clamped = clamp(raw);
    // Subtle magnetic center notch detent on crossfaders when not holding Shift
    if (!fine && variant === 'crossfader') {
      const span = max - min;
      if (Math.abs(clamped - refZero) < span * 0.015) {
        clamped = refZero;
      }
    }
    const snapped = Math.round((clamped - min) / activeStep) * activeStep + min;
    return Number(clamp(snapped).toFixed(4));
  };

  const ratio = (clamp(value) - min) / Math.max(0.0001, max - min);
  const zeroRatio = (refZero - min) / Math.max(0.0001, max - min);
  const leftPct = Math.min(ratio, zeroRatio) * 100;
  const widthPct = Math.abs(ratio - zeroRatio) * 100;

  const formattedValue =
    valueDisplay ??
    `${variant === 'crossfader' && value > refZero ? '+' : ''}${
      Number.isInteger(step) && Math.abs(value - Math.round(value)) < 0.001
        ? Math.round(value)
        : value.toFixed(step < 0.1 ? 2 : 1)
    }${unit ? ` ${unit}` : ''}`;

  return (
    <div className={`w-full min-w-0 select-none ${disabled ? 'opacity-45 pointer-events-none' : ''}`}>
      {label && (
        <div className="flex items-center justify-between gap-1.5 mb-1 text-[10px] sm:text-xs">
          <span className="text-[var(--text-secondary)] truncate">{label}</span>
          <span className="font-bold text-[var(--accent)] tabular-nums shrink-0">
            {formattedValue}
          </span>
        </div>
      )}

      <div
        ref={trackRef}
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label={ariaLabel || label || 'DJ Fader'}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        title={`${ariaLabel || label || 'Fader'} (Shift = 0.1x incə${
          defaultValue !== undefined || variant === 'crossfader' ? ' · 2x klik = Sıfırla' : ''
        })`}
        onPointerDown={(e) => {
          if (disabled) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          const el = trackRef.current;
          if (!el) return;
          const rect = el.getBoundingClientRect();
          if (e.shiftKey) {
            dragRef.current = { lastX: e.clientX, rawVal: value };
          } else {
            const clickRatio = (e.clientX - rect.left) / Math.max(1, rect.width);
            const nextVal = clamp(min + clickRatio * (max - min));
            dragRef.current = { lastX: e.clientX, rawVal: nextVal };
            onChange(quantize(nextVal, false));
          }
        }}
        onPointerMove={(e) => {
          const drag = dragRef.current;
          const el = trackRef.current;
          if (!drag || !el || disabled) return;
          const rect = el.getBoundingClientRect();
          const dx = e.clientX - drag.lastX;
          const fineFactor = e.shiftKey ? 0.1 : 1;
          const deltaVal = (dx / Math.max(1, rect.width)) * (max - min) * fineFactor;
          drag.lastX = e.clientX;
          drag.rawVal = clamp(drag.rawVal + deltaVal);
          onChange(quantize(drag.rawVal, e.shiftKey));
        }}
        onPointerUp={() => {
          dragRef.current = null;
        }}
        onPointerCancel={() => {
          dragRef.current = null;
        }}
        onWheel={(e) => {
          if (disabled) return;
          e.preventDefault();
          const dir = e.deltaY < 0 ? 1 : -1;
          const activeStep = e.shiftKey ? step * 0.1 : step;
          onChange(quantize(value + dir * activeStep, e.shiftKey));
        }}
        onDoubleClick={() => {
          if (disabled) return;
          if (defaultValue !== undefined || variant === 'crossfader') {
            onChange(quantize(refZero, false));
          }
        }}
        onKeyDown={(e) => {
          if (disabled) return;
          const activeStep = e.shiftKey ? step * 0.1 : step;
          if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
            e.preventDefault();
            onChange(quantize(value + activeStep, e.shiftKey));
          } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
            e.preventDefault();
            onChange(quantize(value - activeStep, e.shiftKey));
          } else if (e.key === 'Home') {
            e.preventDefault();
            onChange(quantize(refZero, false));
          }
        }}
        className={`relative w-full ${
          compact ? 'h-5' : 'h-6'
        } flex items-center cursor-ew-resize touch-none outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded px-1`}
      >
        {/* Crossfader Calibration Ticks */}
        <div className="absolute inset-x-1 top-0.5 bottom-0.5 flex justify-between pointer-events-none opacity-55">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="flex flex-col justify-between h-full">
              <span
                className={`w-[1px] ${
                  i === 2 && variant === 'crossfader'
                    ? 'h-1.5 bg-[var(--accent)]'
                    : 'h-1 bg-[var(--text-muted)]'
                }`}
              />
              <span
                className={`w-[1px] ${
                  i === 2 && variant === 'crossfader'
                    ? 'h-1.5 bg-[var(--accent)]'
                    : 'h-1 bg-[var(--text-muted)]'
                }`}
              />
            </div>
          ))}
        </div>

        {/* Recessed Horizontal Rail Slot */}
        <div className="relative w-full h-2 rounded-sm bg-[#090d14] border border-[var(--border-subtle)]/80 shadow-inner overflow-visible">
          {/* Center Notch Marker */}
          {variant === 'crossfader' && (
            <div
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-[2px] h-4 bg-[var(--accent)]/75 pointer-events-none"
              style={{ left: `${zeroRatio * 100}%` }}
            />
          )}

          {/* Illuminated LED Track Fill */}
          <div
            className="absolute top-[1px] bottom-[1px] rounded-sm bg-[var(--accent)]/90 pointer-events-none"
            style={{
              left: `${leftPct}%`,
              width: `${widthPct}%`,
              boxShadow: widthPct > 1 ? '0 0 5px var(--accent)' : undefined,
            }}
          />

          {/* Tactile Crossfader Cap */}
          <div
            className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 ${
              compact ? 'w-3.5 h-4.5' : 'w-4 h-5.5'
            } rounded-[3px] pointer-events-none flex items-center justify-center border border-white/25 shadow-[0_2px_6px_rgba(0,0,0,0.7)]`}
            style={{
              left: `${ratio * 100}%`,
              background: 'linear-gradient(90deg, #10141c 0%, #384357 50%, #10141c 100%)',
            }}
          >
            <span
              className="h-full w-[2px] rounded-full bg-[var(--accent)]"
              style={{ boxShadow: '0 0 4px var(--accent)' }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
