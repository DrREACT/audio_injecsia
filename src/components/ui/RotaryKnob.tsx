import React, { useRef } from 'react';

interface RotaryKnobProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  defaultValue?: number;
  unit?: string;
  size?: number;
  bipolar?: boolean;
  onChange: (val: number) => void;
  formatValue?: (val: number) => string;
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
): string {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = Math.abs(endAngle - startAngle) <= 180 ? '0' : '1';
  if (endAngle >= startAngle) {
    return `M ${end.x} ${end.y} A ${r} ${r} 0 ${largeArc} 1 ${start.x} ${start.y}`;
  }
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 1 ${end.x} ${end.y}`;
}

export const RotaryKnob: React.FC<RotaryKnobProps> = ({
  label,
  value,
  min,
  max,
  step = 0.5,
  defaultValue = 0,
  unit = 'dB',
  size = 64,
  bipolar = true,
  onChange,
  formatValue,
}) => {
  const dragRef = useRef<{ startY: number; startVal: number } | null>(null);

  const quantize = (raw: number) => {
    const clamped = clamp(raw, min, max);
    const snapped = Math.round((clamped - min) / step) * step + min;
    return Number(clamp(snapped, min, max).toFixed(3));
  };

  const ratio = (clamp(value, min, max) - min) / Math.max(0.0001, max - min);
  // Sweep from -135 deg to +135 deg (270 deg total)
  const startDeg = -135;
  const endDeg = 135;
  const currentDeg = startDeg + ratio * (endDeg - startDeg);
  const zeroRatio = (clamp(defaultValue, min, max) - min) / Math.max(0.0001, max - min);
  const zeroDeg = startDeg + zeroRatio * (endDeg - startDeg);

  const cx = 40;
  const cy = 40;
  const radius = 31;
  const trackPath = describeArc(cx, cy, radius, startDeg, endDeg);

  const activeStart = bipolar ? Math.min(zeroDeg, currentDeg) : startDeg;
  const activeEnd = bipolar ? Math.max(zeroDeg, currentDeg) : currentDeg;
  const hasArc = Math.abs(activeEnd - activeStart) > 0.5;
  const activePath = hasArc ? describeArc(cx, cy, radius, activeStart, activeEnd) : '';

  const pointerPos = polarToCartesian(cx, cy, 20, currentDeg);
  const centerPos = polarToCartesian(cx, cy, 8, currentDeg);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { startY: e.clientY, startVal: value };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const dy = dragRef.current.startY - e.clientY;
    const sensitivity = (max - min) / 130;
    onChange(quantize(dragRef.current.startVal + dy * sensitivity));
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const dir = e.deltaY < 0 ? 1 : -1;
    onChange(quantize(value + dir * step));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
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
  };

  const displayText = formatValue
    ? formatValue(value)
    : `${value > 0 && bipolar ? '+' : ''}${Number.isInteger(step) ? value : value.toFixed(1)}${unit ? ` ${unit}` : ''}`;

  return (
    <div className="flex flex-col items-center gap-1 select-none min-w-0">
      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        title={`${label} (Sıfırlamaq üçün iki dəfə klikləyin)`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={() => onChange(quantize(defaultValue))}
        onWheel={handleWheel}
        onKeyDown={handleKeyDown}
        style={{ width: size, height: size }}
        className="relative cursor-ns-resize touch-none outline-none rounded-full focus-visible:ring-2 focus-visible:ring-[var(--accent)] group"
      >
        <svg viewBox="0 0 80 80" className="w-full h-full overflow-visible">
          {/* Background track arc */}
          <path
            d={trackPath}
            fill="none"
            stroke="var(--border-subtle)"
            strokeWidth="6"
            strokeLinecap="round"
          />
          {/* Active value arc */}
          {hasArc && (
            <path
              d={activePath}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="6"
              strokeLinecap="round"
            />
          )}
          {/* Inner dial disc */}
          <circle
            cx={cx}
            cy={cy}
            r="22"
            fill="var(--bg-elevated)"
            stroke="var(--border-subtle)"
            strokeWidth="1.5"
          />
          {/* Indicator needle */}
          <line
            x1={centerPos.x}
            y1={centerPos.y}
            x2={pointerPos.x}
            y2={pointerPos.y}
            stroke="var(--accent)"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </svg>
      </div>

      <div className="text-[11px] font-semibold text-[var(--accent)] tabular-nums leading-none">
        {displayText}
      </div>
      <div className="text-[10px] sm:text-[11px] text-[var(--text-secondary)] text-center leading-tight truncate max-w-full">
        {label}
      </div>
    </div>
  );
};
