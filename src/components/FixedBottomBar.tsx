import React, { useEffect, useRef, useState } from 'react';
import {
  AudioWaveform,
  Code2,
  Eye,
  HelpCircle,
  Library,
  Moon,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Video,
} from 'lucide-react';
import { DjCrossfader } from './ui/DjCrossfader';
import type {
  AppSection,
  AudioSubPanel,
  ThemeMode,
  VisualSubPanel,
} from '../types/visualizer';

function formatClock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

interface FixedBottomBarProps {
  section: AppSection;
  theme: ThemeMode;
  activeAudioPanel: AudioSubPanel;
  activeVisualPanel: VisualSubPanel;
  trackTitle: string;
  currentTime: number;
  duration: number;
  isPlaying: boolean;
  onChangeSection: (section: AppSection) => void;
  onToggleTheme: () => void;
  onOpenInfo: () => void;
  onSelectAudioPanel: (panel: AudioSubPanel) => void;
  onSelectVisualPanel: (panel: VisualSubPanel) => void;
  onClickTrackTitle: () => void;
  onSeek: (time: number) => void;
  onPrev: () => void;
  onTogglePlay: () => void;
  onNext: () => void;
}

const AUDIO_ITEMS: {
  id: Exclude<AudioSubPanel, null>;
  label: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'eq', label: 'Ekvalazer', icon: SlidersHorizontal },
  { id: 'mixer', label: 'Mikşer', icon: AudioWaveform },
  { id: 'library', label: 'Kitabxana', icon: Library },
  { id: 'extras', label: 'Əlavə', icon: Sparkles },
];

const VISUAL_ITEMS: {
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
  theme,
  activeAudioPanel,
  activeVisualPanel,
  trackTitle,
  currentTime,
  duration,
  isPlaying,
  onChangeSection,
  onToggleTheme,
  onOpenInfo,
  onSelectAudioPanel,
  onSelectVisualPanel,
  onClickTrackTitle,
  onSeek,
  onPrev,
  onTogglePlay,
  onNext,
}) => {
  const [needsMarquee, setNeedsMarquee] = useState(false);
  const titleContainerRef = useRef<HTMLButtonElement | null>(null);
  const titleMeasureRef = useRef<HTMLSpanElement | null>(null);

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
      aria-label="Birləşdirilmiş idarəetmə paneli"
      className="shrink-0 z-40 w-full flex flex-col select-none bg-[var(--bg-surface)]"
    >
      {/* Attached Auxiliary Sub-Dock Directly Flush On Top of Unified Bottom Bar */}
      <div className="w-full bg-[var(--bg-elevated)] border-t border-[var(--border-subtle)] px-1.5 sm:px-4 py-1 flex flex-col gap-0.5">
        {/* Track Title Marquee Row */}
        <button
          ref={titleContainerRef}
          type="button"
          onClick={onClickTrackTitle}
          title="Pleylistdə bu mahnını aç"
          aria-label={`Oxuyan trek: ${trackTitle}. Pleylistə keçmək üçün klikləyin`}
          className="h-5 w-full overflow-hidden flex items-center text-left relative cursor-pointer"
        >
          <span
            ref={titleMeasureRef}
            aria-hidden="true"
            className="invisible absolute whitespace-nowrap text-[11px] font-semibold pointer-events-none"
          >
            {trackTitle}
          </span>

          {needsMarquee ? (
            <div className="overflow-hidden w-full">
              <div className="animate-track-marquee text-[11px] font-semibold text-[var(--accent)]">
                <span className="pr-10 whitespace-nowrap">{trackTitle}</span>
                <span className="pr-10 whitespace-nowrap">{trackTitle}</span>
              </div>
            </div>
          ) : (
            <span className="block truncate w-full text-center sm:text-left text-[11px] font-semibold text-[var(--accent)]">
              {trackTitle}
            </span>
          )}
        </button>

        {/* Interactive DjCrossfader Track Progress Scrub Bar */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 w-full min-w-0">
          <span className="text-[10px] text-[var(--text-muted)] tabular-nums shrink-0 hidden min-[180px]:inline w-7 sm:w-9 text-right">
            {formatClock(currentTime)}
          </span>
          <div className="flex-1 min-w-0">
            <DjCrossfader
              compact
              value={duration > 0 ? currentTime : 0}
              min={0}
              max={duration > 0 ? duration : 100}
              step={0.5}
              disabled={duration <= 0}
              ariaLabel="Trek vaxt irəliləyiş çubuğu"
              onChange={onSeek}
            />
          </div>
          <span className="text-[10px] text-[var(--text-muted)] tabular-nums shrink-0 hidden min-[180px]:inline w-7 sm:w-9">
            {formatClock(duration)}
          </span>
        </div>
      </div>

      {/* Main Unified Fixed Bottom Bar (Merged Brand, Section Switch, Theme, Info, Subpanels & Transport) */}
      <div className="w-full bg-[var(--bg-surface)] border-t border-[var(--border-subtle)] px-1.5 sm:px-3 lg:px-5 py-1.5 flex flex-wrap items-center justify-between gap-1.5 sm:gap-3">
        {/* Zone 1: Wordmark + audio/vizual Switcher + Theme + Info */}
        <div className="flex flex-wrap items-center gap-1 sm:gap-2 min-w-0">
          <span className="font-bold tracking-tight text-[11px] min-[240px]:text-xs sm:text-sm text-[var(--text-primary)] whitespace-nowrap truncate max-w-[115px] min-[260px]:max-w-none">
            <span className="hidden min-[260px]:inline">Audio </span>INJECSIA
          </span>

          <nav
            aria-label="Əsas bölmələr"
            className="flex items-center gap-0.5 bg-[var(--bg-canvas)] p-0.5 rounded-lg border border-[var(--border-subtle)] shrink-0"
          >
            <button
              type="button"
              onClick={() => onChangeSection('audio')}
              className={`px-1.5 sm:px-2.5 py-1 rounded-md text-[10px] sm:text-xs font-semibold transition-colors whitespace-nowrap ${
                section === 'audio'
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              audio
            </button>

            <button
              type="button"
              onClick={() => onChangeSection('vizual')}
              className={`px-1.5 sm:px-2.5 py-1 rounded-md text-[10px] sm:text-xs font-semibold transition-colors whitespace-nowrap ${
                section === 'vizual'
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              vizual
            </button>
          </nav>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Gündüz rejiminə keç' : 'Gecə rejiminə keç'}
            title={theme === 'dark' ? 'Gündüz rejimi' : 'Gecə rejimi'}
            className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] dj-led-btn shrink-0"
          >
            {theme === 'dark' ? (
              <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
            ) : (
              <Moon className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenInfo}
            aria-label="Məlumat və qaydalar"
            title="Məlumat"
            className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] dj-led-btn shrink-0"
          >
            <HelpCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Zone 2: Section Subpanel Toolbar Buttons */}
        <div
          role="toolbar"
          aria-label={section === 'audio' ? 'Audio bölmələri' : 'Vizualizasiya bölmələri'}
          className="flex flex-wrap items-center gap-1 sm:gap-1.5 min-w-0"
        >
          {section === 'audio'
            ? AUDIO_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeAudioPanel === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectAudioPanel(active ? null : item.id)}
                    aria-label={item.label}
                    aria-pressed={active}
                    title={item.label}
                    className={`p-1.5 sm:p-2 rounded-lg transition-colors shrink-0 dj-led-btn ${
                      active
                        ? 'dj-led-btn-active'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
                  </button>
                );
              })
            : VISUAL_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeVisualPanel === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectVisualPanel(active ? null : item.id)}
                    aria-label={item.label}
                    aria-pressed={active}
                    title={item.label}
                    className={`p-1.5 sm:p-2 rounded-lg transition-colors shrink-0 dj-led-btn ${
                      active
                        ? 'dj-led-btn-active'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
                  </button>
                );
              })}
        </div>

        {/* Zone 3: Transport Controls (Prev / Play-Pause / Next) */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0 ml-auto min-[420px]:ml-0">
          <button
            type="button"
            onClick={onPrev}
            aria-label="Əvvəlki trek"
            title="Əvvəlki trek"
            className="p-1.5 sm:p-2 rounded-lg text-[var(--text-primary)] dj-led-btn"
          >
            <SkipBack className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Dayandır' : 'Oynat'}
            title={isPlaying ? 'Dayandır' : 'Oynat'}
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] flex items-center justify-center transition-colors shrink-0 shadow-[0_0_12px_var(--accent-soft)]"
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
            title="Növbəti trek"
            className="p-1.5 sm:p-2 rounded-lg text-[var(--text-primary)] dj-led-btn"
          >
            <SkipForward className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>
        </div>
      </div>
    </footer>
  );
};
