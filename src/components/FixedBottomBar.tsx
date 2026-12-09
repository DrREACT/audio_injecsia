import React, { useEffect, useRef, useState } from 'react';
import {
  AudioWaveform,
  Code2,
  Eye,
  Library,
  Menu,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Sliders,
  SlidersHorizontal,
  Sparkles,
  Video,
  X,
} from 'lucide-react';
import type {
  AppSection,
  AudioSubPanel,
  VisualSubPanel,
} from '../types/visualizer';

interface FixedBottomBarProps {
  section: AppSection;
  activeAudioPanel: AudioSubPanel;
  activeVisualPanel: VisualSubPanel;
  trackTitle: string;
  isPlaying: boolean;
  onSelectAudioPanel: (panel: AudioSubPanel) => void;
  onSelectVisualPanel: (panel: VisualSubPanel) => void;
  onClickTrackTitle: () => void;
  onPrev: () => void;
  onTogglePlay: () => void;
  onNext: () => void;
}

const AUDIO_MENU_ITEMS: {
  id: Exclude<AudioSubPanel, null>;
  label: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'eq', label: 'Ekvalazer', icon: SlidersHorizontal },
  { id: 'mixer', label: 'Mikşer', icon: AudioWaveform },
  { id: 'library', label: 'Kitabxana', icon: Library },
  { id: 'extras', label: 'Əlavə', icon: Sparkles },
];

const VISUAL_MENU_ITEMS: {
  id: Exclude<VisualSubPanel, null>;
  label: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'editor', label: 'Redaktor', icon: Code2 },
  { id: 'browser', label: 'Vizualizasiya', icon: Eye },
  { id: 'video', label: 'Video Çək', icon: Video },
];

export const FixedBottomBar: React.FC<FixedBottomBarProps> = ({
  section,
  activeAudioPanel,
  activeVisualPanel,
  trackTitle,
  isPlaying,
  onSelectAudioPanel,
  onSelectVisualPanel,
  onClickTrackTitle,
  onPrev,
  onTogglePlay,
  onNext,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [needsMarquee, setNeedsMarquee] = useState(false);
  const titleContainerRef = useRef<HTMLButtonElement | null>(null);
  const titleMeasureRef = useRef<HTMLSpanElement | null>(null);
  const menuWrapRef = useRef<HTMLDivElement | null>(null);

  // Close upward menu when switching sections
  useEffect(() => {
    setMenuOpen(false);
  }, [section]);

  // Close upward dropdown on outside pointerdown (note: this is only the small upward dropdown trigger, NOT the Visual Drawer!)
  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (menuWrapRef.current && !menuWrapRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [menuOpen]);

  // Measure whether track title exceeds container width for Winamp/Poweramp marquee
  useEffect(() => {
    const checkOverflow = () => {
      const box = titleContainerRef.current;
      const text = titleMeasureRef.current;
      if (!box || !text) return;
      setNeedsMarquee(text.scrollWidth > box.clientWidth + 4);
    };
    checkOverflow();
    const ro = new ResizeObserver(checkOverflow);
    if (titleContainerRef.current) ro.observe(titleContainerRef.current);
    return () => ro.disconnect();
  }, [trackTitle]);

  return (
    <footer
      aria-label="Sabit pleyer idarəetmə paneli"
      className="fixed bottom-0 left-0 right-0 z-40 h-14 sm:h-16 bg-[var(--bg-surface)] border-t border-[var(--border-subtle)] px-1.5 sm:px-4 flex items-center justify-between gap-1.5 sm:gap-4"
    >
      {/* Left: Menu (Inline with icons+labels on wide Audio desktop, upward dropdown on mobile or Visual) */}
      <div ref={menuWrapRef} className="relative flex items-center shrink-0">
        {section === 'audio' && (
          <div className="hidden lg:flex items-center gap-1">
            {AUDIO_MENU_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeAudioPanel === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectAudioPanel(active ? null : item.id)}
                  className={`px-3 py-1.5 rounded-lg flex flex-col items-center justify-center gap-0.5 border transition-colors min-w-[74px] ${
                    active
                      ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                      : 'bg-transparent border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="text-[11px] font-medium leading-none whitespace-nowrap">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Dropdown trigger button (always shown in Visual, shown < lg in Audio) */}
        <button
          type="button"
          onClick={() => setMenuOpen((o) => !o)}
          aria-expanded={menuOpen}
          aria-label="Menyu"
          className={`px-2 sm:px-3 py-1.5 rounded-lg border flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 transition-colors ${
            section === 'audio' ? 'lg:hidden' : ''
          } ${
            menuOpen ||
            (section === 'audio' && activeAudioPanel !== null) ||
            (section === 'vizual' && activeVisualPanel !== null)
              ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
              : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-primary)]'
          }`}
        >
          {menuOpen ? (
            <X className="w-4 h-4 shrink-0" />
          ) : section === 'vizual' ? (
            <Sliders className="w-4 h-4 shrink-0" />
          ) : (
            <Menu className="w-4 h-4 shrink-0" />
          )}
          <span className="text-[10px] sm:text-xs font-semibold leading-none whitespace-nowrap hidden min-[220px]:inline">
            Menyu
          </span>
        </button>

        {/* Upward Dropdown Menu */}
        {menuOpen && (
          <div
            role="menu"
            className="absolute bottom-full left-0 mb-2 w-48 max-w-[90vw] bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-1.5 shadow-2xl flex flex-col gap-1 z-50"
          >
            {section === 'audio'
              ? AUDIO_MENU_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activeAudioPanel === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onSelectAudioPanel(active ? null : item.id);
                        setMenuOpen(false);
                      }}
                      className={`w-full px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-2.5 text-left transition-colors ${
                        active
                          ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-semibold'
                          : 'text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })
              : VISUAL_MENU_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activeVisualPanel === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onSelectVisualPanel(active ? null : item.id);
                        setMenuOpen(false);
                      }}
                      className={`w-full px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-2.5 text-left transition-colors ${
                        active
                          ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-semibold'
                          : 'text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
          </div>
        )}
      </div>

      {/* Center: Clickable Marquee Track Title */}
      <button
        ref={titleContainerRef}
        type="button"
        onClick={onClickTrackTitle}
        title="Pleylistdə bu mahnını aç"
        className="flex-1 min-w-0 overflow-hidden px-1.5 sm:px-3 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border-subtle)] hover:border-[var(--accent)] text-left transition-colors relative"
      >
        {/* Hidden single-line span to measure real text width */}
        <span
          ref={titleMeasureRef}
          aria-hidden="true"
          className="invisible absolute whitespace-nowrap text-xs sm:text-sm font-medium pointer-events-none"
        >
          {trackTitle}
        </span>

        {needsMarquee ? (
          <div className="overflow-hidden w-full">
            <div className="animate-track-marquee text-xs sm:text-sm font-medium text-[var(--text-primary)]">
              <span className="pr-8 whitespace-nowrap">{trackTitle}</span>
              <span className="pr-8 whitespace-nowrap">{trackTitle}</span>
            </div>
          </div>
        ) : (
          <span className="block truncate text-xs sm:text-sm font-medium text-[var(--text-primary)]">
            {trackTitle}
          </span>
        )}
      </button>

      {/* Right: Prev / Play-Pause / Next */}
      <div className="flex items-center gap-0.5 sm:gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onPrev}
          aria-label="Əvvəlki trek"
          className="p-1.5 sm:p-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors"
        >
          <SkipBack className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
        </button>

        <button
          type="button"
          onClick={onTogglePlay}
          aria-label={isPlaying ? 'Dayandır' : 'Oynat'}
          className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] flex items-center justify-center transition-colors shrink-0"
        >
          {isPlaying ? (
            <Pause className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current" />
          ) : (
            <Play className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current ml-0.5" />
          )}
        </button>

        <button
          type="button"
          onClick={onNext}
          aria-label="Növbəti trek"
          className="p-1.5 sm:p-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors"
        >
          <SkipForward className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
        </button>
      </div>
    </footer>
  );
};
