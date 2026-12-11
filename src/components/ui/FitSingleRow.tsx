import React, { useLayoutEffect, useRef } from 'react';

interface FitSingleRowProps {
  children: React.ReactNode;
  className?: string;
  innerClassName?: string;
  gapPx?: number;
  minScale?: number;
}

/**
 * Keeps toolbar/header contents strictly on a single horizontal row across all
 * viewport widths (150px to 4K+). When natural minimum width fits inside the
 * container, scale stays 1:1 with zero transform. Below that threshold, the row
 * scales proportionally with exact container height compensation so controls
 * never wrap, collide, clip, or overflow.
 */
export const FitSingleRow: React.FC<FitSingleRowProps> = ({
  children,
  className = '',
  innerClassName = 'gap-1.5',
  gapPx,
  minScale = 0.2,
}) => {
  const outerRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;

    let rafId = 0;

    const sync = () => {
      const availW = outer.clientWidth;
      if (availW <= 0) return;

      // Measure unscaled natural single-row minimum footprint
      inner.style.transform = 'none';
      inner.style.width = '100%';
      outer.style.height = '';

      const naturalW = Math.ceil(inner.scrollWidth);
      const naturalH = Math.ceil(inner.scrollHeight);

      if (naturalW <= availW + 1) {
        inner.style.transform = '';
        inner.style.width = '100%';
        outer.style.height = '';
        return;
      }

      const scale = Math.max(minScale, availW / naturalW);
      inner.style.width = `${naturalW}px`;
      inner.style.transformOrigin = 'top left';
      inner.style.transform = `scale(${scale})`;
      outer.style.height = `${Math.max(16, Math.ceil(naturalH * scale))}px`;
    };

    sync();

    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(sync);
    });
    ro.observe(outer);

    const mo = new MutationObserver(() => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(sync);
    });
    mo.observe(inner, { childList: true, subtree: true, characterData: true });

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      mo.disconnect();
    };
  }, [minScale]);

  return (
    <div
      ref={outerRef}
      className={`w-full min-w-0 overflow-hidden relative ${className}`}
    >
      <div
        ref={innerRef}
        style={gapPx !== undefined ? { gap: `${gapPx}px` } : undefined}
        className={`w-full flex flex-nowrap items-center justify-between ${innerClassName}`}
      >
        {children}
      </div>
    </div>
  );
};
