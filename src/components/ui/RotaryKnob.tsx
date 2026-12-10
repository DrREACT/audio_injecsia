import React, { useId, useRef } from 'react';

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
  const uid = useId().replace(/:/g, '');
  const dragRef = useRef<{
    lastX: number;
    lastY: number;
    lastAngle: number;
    mode: 'vertical' | 'circular';
    rawVal: number;
    centerX: number;
    centerY: number;
  } | null>(null);

  const quantize = (raw: number, fine: boolean) => {
    const activeStep = fine ? step * 0.1 : step;
    const clamped = clamp(raw, min, max);
    const snapped = Math.round((clamped - min) / activeStep) * activeStep + min;
    return Number(clamp(snapped, min, max).toFixed(4));
  };

  const ratio = (clamp(value, min, max) - min) / Math.max(0.0001, max - min);
  // Pioneer / Xone sweep: -135 deg to +135 deg
  const startDeg = -135;
  const endDeg = 135;
  const currentDeg = startDeg + ratio * (endDeg - startDeg);
  const zeroRatio = (clamp(defaultValue, min, max) - min) / Math.max(0.0001, max - min);
  const zeroDeg = startDeg + zeroRatio * (endDeg - startDeg);

  const cx = 44;
  const cy = 44;
  const ledRadius = 35;
  const tickOuter = 41.5;
  const tickInner = 38.5;

  const trackPath = describeArc(cx, cy, ledRadius, startDeg, endDeg);
  const activeStart = bipolar ? Math.min(zeroDeg, currentDeg) : startDeg;
  const activeEnd = bipolar ? Math.max(zeroDeg, currentDeg) : currentDeg;
  const hasArc = Math.abs(activeEnd - activeStart) > 0.5;
  const activePath = hasArc ? describeArc(cx, cy, ledRadius, activeStart, activeEnd) : '';

  const pointerOuter = polarToCartesian(cx, cy, 24, currentDeg);
  const pointerInner = polarToCartesian(cx, cy, 8, currentDeg);

  // 11 hardware ticks from -135 to +135 (27 deg step)
  const ticks = [];
  for (let i = 0; i <= 10; i++) {
    const deg = startDeg + (i / 10) * (endDeg - startDeg);
    const isMajor = i === 0 || i === 5 || i === 10;
    const p1 = polarToCartesian(cx, cy, isMajor ? tickInner - 1.2 : tickInner, deg);
    const p2 = polarToCartesian(cx, cy, tickOuter, deg);
    const isLit = bipolar
      ? (deg >= Math.min(zeroDeg, currentDeg) - 1 && deg <= Math.max(zeroDeg, currentDeg) + 1)
      : deg <= currentDeg + 1;
    ticks.push({ i, p1, p2, isMajor, isLit });
  }

  const getAngleDeg = (clientX: number, clientY: number, centerX: number, centerY: number) => {
    // 0 deg at top (12 o'clock), clockwise positive
    return (Math.atan2(clientX - centerX, -(clientY - centerY)) * 180) / Math.PI;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const dist = Math.hypot(e.clientX - centerX, e.clientY - centerY);
    const mode = dist >= rect.width * 0.41 ? 'circular' : 'vertical';
    dragRef.current = {
      lastX: e.clientX,
      lastY: e.clientY,
      lastAngle: getAngleDeg(e.clientX, e.clientY, centerX, centerY),
      mode,
      rawVal: value,
      centerX,
      centerY,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const fineFactor = e.shiftKey ? 0.1 : 1;
    const span = max - min;

    let deltaValue = 0;
    if (drag.mode === 'circular') {
      const nextAngle = getAngleDeg(e.clientX, e.clientY, drag.centerX, drag.centerY);
      let dAngle = nextAngle - drag.lastAngle;
      if (dAngle > 180) dAngle -= 360;
      if (dAngle < -180) dAngle += 360;
      drag.lastAngle = nextAngle;
      deltaValue = (dAngle / 270) * span * fineFactor;
    } else {
      const dy = drag.lastY - e.clientY;
      const dx = e.clientX - drag.lastX;
      // Vertical drag primarily, slight horizontal clockwise assist
      deltaValue = ((dy + dx * 0.25) / 120) * span * fineFactor;
    }

    drag.lastX = e.clientX;
    drag.lastY = e.clientY;
    drag.rawVal = clamp(drag.rawVal + deltaValue, min, max);
    onChange(quantize(drag.rawVal, e.shiftKey));
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const dir = e.deltaY < 0 ? 1 : -1;
    const activeStep = e.shiftKey ? step * 0.1 : step;
    onChange(quantize(value + dir * activeStep, e.shiftKey));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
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
  };

  const displayText = formatValue
    ? formatValue(value)
    : `${value > 0 && bipolar ? '+' : ''}${Math.abs(value) < 0.05 ? '0' : Number.isInteger(value) ? value : value.toFixed(1)}${unit ? ` ${unit}` : ''}`;

  return (
    <div className="flex flex-col items-center gap-1 select-none min-w-0 max-w-full">
      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        title={`${label} (Sürüşdür / Dairəvi fırlat · Shift = 0.1x incə · 2x klik = Sıfırla)`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={() => onChange(quantize(defaultValue, false))}
        onWheel={handleWheel}
        onKeyDown={handleKeyDown}
        style={{ width: size, height: size }}
        className="relative cursor-ns-resize touch-none outline-none rounded-full focus-visible:ring-2 focus-visible:ring-[var(--accent)] group shrink-0"
      >
        <svg viewBox="0 0 88 88" className="w-full h-full overflow-visible">
          <defs>
            <radialGradient id={`cap-${uid}`} cx="38%" cy="32%" r="68%">
              <stop offset="0%" stopColor="#3b4558" />
              <stop offset="52%" stopColor="#1e2430" />
              <stop offset="100%" stopColor="#0c0f16" />
            </radialGradient>
            <linearGradient id={`rim-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="rgba(255,255,255,0.28)" />
              <stop offset="100%" stopColor="rgba(0,0,0,0.65)" />
            </linearGradient>
            <filter id={`glow-${uid}`} x="-35%" y="-35%" width="170%" height="170%">
              <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#000000" floodOpacity="0.55" />
            </filter>
          </defs>

          {/* Outer Hardware Scale Ticks */}
          {ticks.map((t) => (
            <line
              key={t.i}
              x1={t.p1.x}
              y1={t.p1.y}
              x2={t.p2.x}
              y2={t.p2.y}
              stroke={t.isLit ? 'var(--accent)' : 'var(--text-muted)'}
              strokeOpacity={t.isLit ? 0.95 : t.isMajor ? 0.65 : 0.35}
              strokeWidth={t.isMajor ? '1.8' : '1.1'}
              strokeLinecap="round"
            />
          ))}

          {/* Recessed LED Ring Track */}
          <path
            d={trackPath}
            fill="none"
            stroke="var(--border-subtle)"
            strokeOpacity="0.6"
            strokeWidth="4.2"
            strokeLinecap="round"
          />

          {/* Illuminated LED Ring Value Arc */}
          {hasArc && (
            <path
              d={activePath}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="4.2"
              strokeLinecap="round"
              style={{ filter: 'drop-shadow(0 0 3px var(--accent))' }}
            />
          )}

          {/* Knurled Skirt & Metallic Anodized Bezel */}
          <circle
            cx={cx}
            cy={cy}
            r="26"
            fill="#11151d"
            stroke={`url(#rim-${uid})`}
            strokeWidth="1.5"
            filter={`url(#glow-${uid})`}
          />

          {/* Rubberized Pioneer-Style Top Cap */}
          <circle
            cx={cx}
            cy={cy}
            r="21.5"
            fill={`url(#cap-${uid})`}
            stroke="rgba(255,255,255,0.1)"
            strokeWidth="0.9"
          />

          {/* Inner Detent Well */}
          <circle
            cx={cx}
            cy={cy}
            r="6"
            fill="rgba(0,0,0,0.4)"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="0.7"
          />

          {/* Crisp DJ Hardware Pointer Line */}
          <line
            x1={pointerInner.x}
            y1={pointerInner.y}
            x2={pointerOuter.x}
            y2={pointerOuter.y}
            stroke="var(--accent)"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        </svg>
      </div>

      <div className="text-[10px] sm:text-[11px] font-bold text-[var(--accent)] tabular-nums leading-none truncate max-w-full">
        {displayText}
      </div>
      <div className="text-[9px] sm:text-[10px] text-[var(--text-secondary)] text-center leading-tight truncate max-w-full">
        {label}
      </div>
    </div>
  );
};
