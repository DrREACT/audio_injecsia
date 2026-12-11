import React, { useEffect, useRef, useState } from 'react';

interface MarqueeTextProps {
  text: string;
  className?: string;
  gapClassName?: string;
}

/**
 * Single-line text label that stays single-line (no multi-line wrapping)
 * and automatically activates a smooth horizontal marquee when text overflows
 * its container width.
 */
export const MarqueeText: React.FC<MarqueeTextProps> = ({
  text,
  className = '',
  gapClassName = 'pr-8',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const measureRef = useRef<HTMLSpanElement | null>(null);
  const [overflows, setOverflows] = useState(false);

  useEffect(() => {
    const check = () => {
      const box = containerRef.current;
      const probe = measureRef.current;
      if (!box || !probe) return;
      setOverflows(probe.scrollWidth > box.clientWidth + 2);
    };
    check();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', check);
      return () => window.removeEventListener('resize', check);
    }
    const ro = new ResizeObserver(check);
    if (containerRef.current) ro.observe(containerRef.current);
    if (measureRef.current) ro.observe(measureRef.current);
    return () => ro.disconnect();
  }, [text, className]);

  return (
    <div ref={containerRef} className={`relative w-full min-w-0 overflow-hidden whitespace-nowrap ${className}`}>
      <span
        ref={measureRef}
        aria-hidden="true"
        className="invisible absolute left-0 top-0 whitespace-nowrap pointer-events-none"
      >
        {text}
      </span>

      {overflows ? (
        <div className="animate-track-marquee whitespace-nowrap">
          <span className={`${gapClassName} whitespace-nowrap`}>{text}</span>
          <span className={`${gapClassName} whitespace-nowrap`} aria-hidden="true">
            {text}
          </span>
        </div>
      ) : (
        <span className="block whitespace-nowrap truncate">{text}</span>
      )}
    </div>
  );
};
