import React, { useEffect, useRef, useState } from 'react';
import { Code2, Eye, GripHorizontal, RotateCcw, Search, Video, X } from 'lucide-react';
import { FitSingleRow } from './ui/FitSingleRow';
import type { VisualSubPanel } from '../types/visualizer';

const STORAGE_DRAWER_VH_KEY = 'injecsia_drawer_vh_v2';

interface VisualDrawerProps {
  activePanel: Exclude<VisualSubPanel, null>;
  onSelectPanel: (panel: Exclude<VisualSubPanel, null>) => void;
  searchQuery?: string;
  onChangeSearchQuery?: (q: string) => void;
  searchPlaceholder?: string;
  onResetActivePanel?: () => void;
  onClose: () => void;
  children: React.ReactNode;
}

export const VisualDrawer: React.FC<VisualDrawerProps> = ({
  activePanel,
  onSelectPanel,
  searchQuery,
  onChangeSearchQuery,
  searchPlaceholder = 'Axtar...',
  onResetActivePanel,
  onClose,
  children,
}) => {
  const [mobileHeightVh, setMobileHeightVh] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(STORAGE_DRAWER_VH_KEY));
      return Number.isFinite(saved) && saved >= 24 && saved <= 80 ? saved : 50;
    } catch {
      return 50;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_DRAWER_VH_KEY, String(Math.round(mobileHeightVh)));
    } catch {
      // ignore
    }
  }, [mobileHeightVh]);

  const dragStartRef = useRef<{ y: number; startVh: number } | null>(null);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = { y: e.clientY, startVh: mobileHeightVh };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    const dy = dragStartRef.current.y - e.clientY;
    const deltaVh = (dy / Math.max(300, window.innerHeight)) * 100;
    const nextVh = Math.max(24, Math.min(78, dragStartRef.current.startVh + deltaVh));
    setMobileHeightVh(nextVh);
  };

  const handlePointerUp = () => {
    dragStartRef.current = null;
  };

  return (
    <aside
      aria-label="Vizualizasiya menyu paneli"
      style={{ '--mobile-drawer-h': `${mobileHeightVh}vh` } as React.CSSProperties}
      className="absolute md:static bottom-0 left-0 right-0 md:bottom-auto md:left-auto md:right-auto z-30 h-[var(--mobile-drawer-h)] max-h-full md:h-full w-full md:w-[390px] lg:w-[460px] shrink-0 bg-[var(--bg-surface)] border-t md:border-t-0 md:border-l border-[var(--border-subtle)] flex flex-col shadow-2xl md:shadow-none"
    >
      {/* Mobile Draggable Top-Border Resize Handle */}
      <div
        role="separator"
        aria-orientation="horizontal"
        aria-label="Panel hündürlüyünü dəyişmək üçün sürüşdürün"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="md:hidden h-5 shrink-0 flex items-center justify-center cursor-ns-resize touch-none bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] select-none"
      >
        <GripHorizontal className="w-5 h-3.5 text-[var(--text-muted)]" />
      </div>

      {/* Single-Row Proportional Drawer Header: [Tabs] ... [Search (if browser)] [Sıfırla] [X] */}
      <div className="px-2 py-1.5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] shrink-0">
        <FitSingleRow gapPx={6} minScale={0.2}>
          <div className="w-full flex items-center justify-between gap-1.5 whitespace-nowrap">
            <div className="flex items-center gap-0.5 bg-[var(--bg-input)] p-0.5 rounded-lg border border-[var(--border-subtle)] shrink-0">
              {(
                [
                  { id: 'editor', label: 'Redaktor', icon: Code2 },
                  { id: 'browser', label: 'Vizualizasiya', icon: Eye },
                  { id: 'video', label: 'Video Çək', icon: Video },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active = activePanel === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectPanel(item.id)}
                    title={item.label}
                    className={`px-1.5 py-1 rounded-md text-[11px] font-medium flex items-center gap-1 whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-semibold'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {onChangeSearchQuery && (
                <div className="relative w-28 sm:w-32 shrink-0">
                  <Search className="w-3 h-3 text-[var(--text-muted)] absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery ?? ''}
                    onChange={(e) => onChangeSearchQuery(e.target.value)}
                    placeholder={searchPlaceholder}
                    aria-label={searchPlaceholder}
                    className="w-full bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-lg pl-6 pr-2 py-1 text-[11px] text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </div>
              )}

              {onResetActivePanel && (
                <button
                  type="button"
                  onClick={onResetActivePanel}
                  title="Bölməni sıfırla"
                  className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-[var(--accent-soft)] hover:bg-[var(--accent)] text-[var(--accent)] hover:text-[var(--accent-fg)] border border-[var(--accent)]/45 hover:border-[var(--accent)] transition-colors flex items-center gap-1 shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Sıfırla</span>
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                aria-label="Paneli bağla"
                title="Bağla"
                className="p-1.5 rounded-lg bg-rose-600/15 hover:bg-rose-600 text-rose-500 hover:text-white border border-rose-500/45 hover:border-rose-500 transition-colors shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </FitSingleRow>
      </div>

      {/* Active Sub-panel Body */}
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden">{children}</div>
    </aside>
  );
};
