import React, { useRef } from 'react';

interface VerticalFaderProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  defaultValue?: number;
  ariaLabel: string;
  unit?: string;
  showScale?: boolean;
  compactHeight?: boolean;
  onChange: (val: number) => void;
}

export const VerticalFader: React.FC<VerticalFaderProps> = ({
  value,
  min,
  max,
  step = 0.5,
  defaultValue = 0,
  ariaLabel,
  unit = 'dB',
  showScale = true,
  compactHeight = false,
  onChange,
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{ lastY: number; rawVal: number } | null>(null);

  const clamp = (v: number) => Math.min(max, Math.max(min, v));

  const quantize = (raw: number, fine: boolean) => {
    const activeStep = fine ? step * 0.1 : step;
    const clamped = clamp(raw);
    const snapped = Math.round((clamped - min) / activeStep) * activeStep + min;
    return Number(clamp(snapped).toFixed(4));
  };

  const ratio = (clamp(value) - min) / Math.max(0.0001, max - min);
  const zeroRatio = (clamp(defaultValue) - min) / Math.max(0.0001, max - min);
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
      title={`${ariaLabel} (Shift = 0.1x incə · 2x klik = Sıfırla · ${value.toFixed(1)} ${unit})`}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        const el = trackRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        if (e.shiftKey) {
          dragRef.current = { lastY: e.clientY, rawVal: value };
        } else {
          const clickRatio = 1 - (e.clientY - rect.top) / Math.max(1, rect.height);
          const nextVal = clamp(min + clickRatio * (max - min));
          dragRef.current = { lastY: e.clientY, rawVal: nextVal };
          onChange(quantize(nextVal, false));
        }
      }}
      onPointerMove={(e) => {
        const drag = dragRef.current;
        const el = trackRef.current;
        if (!drag || !el) return;
        const rect = el.getBoundingClientRect();
        const dy = drag.lastY - e.clientY;
        const fineFactor = e.shiftKey ? 0.1 : 1;
        const deltaVal = (dy / Math.max(1, rect.height)) * (max - min) * fineFactor;
        drag.lastY = e.clientY;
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
        e.preventDefault();
        const dir = e.deltaY < 0 ? 1 : -1;
        const activeStep = e.shiftKey ? step * 0.1 : step;
        onChange(quantize(value + dir * activeStep, e.shiftKey));
      }}
      onDoubleClick={() => onChange(quantize(defaultValue, false))}
      onKeyDown={(e) => {
        const activeStep = e.shiftKey ? step * 0.1 : step;
        if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
          e.preventDefault();
          onChange(quantize(value + activeStep, e.shiftKey));
        } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
          e.preventDefault();
          onChange(quantize(value - activeStep, e.shiftKey));
        } else if (e.key === 'Home') {
          e.preventDefault();
          onChange(quantize(defaultValue, false));
        }
      }}
      className={`relative flex-1 w-full flex items-center justify-center cursor-ns-resize touch-none select-none outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded ${
        compactHeight ? 'min-h-[48px] py-1' : 'min-h-[112px] py-2'
      }`}
    >
      {/* Side DJ Hardware Calibration Ticks */}
      {showScale && (
        <div
          className={`absolute left-1/2 -translate-x-1/2 pointer-events-none flex flex-col justify-between ${
            compactHeight ? 'inset-y-1 w-5' : 'inset-y-2 w-7'
          }`}
        >
          {(compactHeight ? [0, 3, 6] : [0, 1, 2, 3, 4, 5, 6]).map((tick) => {
            const isMajor = tick === 0 || tick === 3 || tick === 6;
            return (
              <div key={tick} className="flex items-center justify-between w-full">
                <span
                  className={`h-[1px] ${
                    isMajor ? 'w-1.5 bg-[var(--text-muted)]/80' : 'w-1 bg-[var(--border-subtle)]'
                  }`}
                />
                <span
                  className={`h-[1px] ${
                    isMajor ? 'w-1.5 bg-[var(--text-muted)]/80' : 'w-1 bg-[var(--border-subtle)]'
                  }`}
                />
              </div>
            );
          })}
        </div>
      )}

      {/* Recessed Channel Fader Slot */}
      <div
        className={`relative h-full rounded-sm bg-[#090d14] border border-[var(--border-subtle)]/80 shadow-inner overflow-visible ${
          compactHeight ? 'w-1.5' : 'w-2'
        }`}
      >
        {/* Center 0 dB Notch Line */}
        <div
          className={`absolute left-1/2 -translate-x-1/2 h-[1.5px] bg-[var(--accent)]/60 pointer-events-none ${
            compactHeight ? 'w-3.5' : 'w-5'
          }`}
          style={{ bottom: `${zeroRatio * 100}%` }}
        />

        {/* Illuminated Accent Bar from Reference Point */}
        <div
          className="absolute left-[1px] right-[1px] rounded-sm bg-[var(--accent)]/85 pointer-events-none"
          style={{
            bottom: `${bottomPct}%`,
            height: `${heightPct}%`,
            boxShadow: heightPct > 1 ? '0 0 6px var(--accent)' : undefined,
          }}
        />

        {/* Contoured 3D Pioneer/Xone Fader Cap */}
        <div
          className={`absolute left-1/2 -translate-x-1/2 translate-y-1/2 rounded-[3px] pointer-events-none flex items-center justify-center border border-white/20 shadow-[0_3px_6px_rgba(0,0,0,0.65)] ${
            compactHeight ? 'w-5 h-2.5' : 'w-6 sm:w-7 h-3.5'
          }`}
          style={{
            bottom: `${ratio * 100}%`,
            background: 'linear-gradient(180deg, #3f4a5e 0%, #1d232f 48%, #10141c 100%)',
          }}
        >
          <span
            className={`w-full rounded-full bg-[var(--accent)] ${compactHeight ? 'h-[1.5px]' : 'h-[2px]'}`}
            style={{ boxShadow: '0 0 4px var(--accent)' }}
          />
        </div>
      </div>
    </div>
  );
};
