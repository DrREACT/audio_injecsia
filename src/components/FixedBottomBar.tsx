import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  AudioWaveform,
  Code2,
  Eye,
  HelpCircle,
  Moon,
  Music2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Video,
} from 'lucide-react';
import { FitSingleRow } from './ui/FitSingleRow';
import { WaveformScrubBar } from './ui/WaveformScrubBar';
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
  waveform?: number[];
  waveformSeed?: string;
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
  { id: 'library', label: 'Musiqi Kitabxanası', icon: Music2 },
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
  waveform,
  waveformSeed,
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
  const footerRef = useRef<HTMLElement | null>(null);
  const titleContainerRef = useRef<HTMLButtonElement | null>(null);
  const titleMeasureRef = useRef<HTMLSpanElement | null>(null);

  // Publish exact fixed bottom bar height to CSS variable --bottom-bar-h so <main> never overlaps
  useLayoutEffect(() => {
    const footerEl = footerRef.current;
    if (!footerEl) return;
    const syncHeight = () => {
      const h = Math.ceil(footerEl.getBoundingClientRect().height);
      if (h > 0) {
        document.documentElement.style.setProperty('--bottom-bar-h', `${h}px`);
      }
    };
    syncHeight();
    const ro = new ResizeObserver(syncHeight);
    ro.observe(footerEl);
    return () => {
      ro.disconnect();
    };
  }, []);

  // Measure track title against available left column width — activate smooth marquee when squeezed
  useEffect(() => {
    const checkOverflow = () => {
      const box = titleContainerRef.current;
      const text = titleMeasureRef.current;
      if (!box || !text) return;
      setNeedsMarquee(text.scrollWidth > box.clientWidth + 2);
    };
    checkOverflow();
    const ro = new ResizeObserver(checkOverflow);
    if (titleContainerRef.current) ro.observe(titleContainerRef.current);
    return () => ro.disconnect();
  }, [trackTitle]);

  return (
    <footer
      ref={footerRef}
      aria-label="Birləşdirilmiş idarəetmə paneli"
      className="fixed bottom-0 left-0 right-0 z-40 w-full flex flex-col select-none bg-[var(--bg-surface)] pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_rgba(0,0,0,0.22)]"
    >
      {/* Strictly Single-Row Auxiliary Sub-Dock: Left = Track Title (auto-marquee) · Right = Analyzed Sound-Map Waveform Progress */}
      <div className="w-full bg-[var(--bg-elevated)] border-t border-[var(--border-subtle)] px-1.5 sm:px-3 lg:px-5 py-1 flex flex-row flex-nowrap items-center gap-1.5 sm:gap-4 min-w-0">
        {/* Left: Track Title (Clickable to open active playlist tab) */}
        <button
          ref={titleContainerRef}
          type="button"
          onClick={onClickTrackTitle}
          title="Pleylistdə bu mahnını aç"
          aria-label={`Oxuyan trek: ${trackTitle}. Pleylistə keçmək üçün klikləyin`}
          className="h-6 sm:h-7 w-[36%] min-w-0 shrink-0 overflow-hidden flex items-center text-left relative cursor-pointer rounded px-1 hover:bg-[var(--bg-surface)]/50 transition-colors"
        >
          <span
            ref={titleMeasureRef}
            aria-hidden="true"
            className="invisible absolute whitespace-nowrap text-[10px] sm:text-xs font-semibold pointer-events-none"
          >
            {trackTitle}
          </span>

          {needsMarquee ? (
            <div className="overflow-hidden w-full">
              <div className="animate-track-marquee text-[10px] sm:text-xs font-semibold text-[var(--accent)]">
                <span className="pr-8 whitespace-nowrap">{trackTitle}</span>
                <span className="pr-8 whitespace-nowrap">{trackTitle}</span>
              </div>
            </div>
          ) : (
            <span className="block truncate w-full text-[10px] sm:text-xs font-semibold text-[var(--accent)]">
              {trackTitle}
            </span>
          )}
        </button>

        {/* Right: SoundCloud / Poweramp Analyzed Waveform Sound-Map Progress + Clocks */}
        <div className="flex-1 min-w-0 flex flex-row flex-nowrap items-center gap-1 sm:gap-2">
          <span className="text-[9px] sm:text-[11px] text-[var(--text-muted)] tabular-nums shrink-0 hidden min-[220px]:inline w-7 sm:w-9 text-right">
            {formatClock(currentTime)}
          </span>
          <div className="flex-1 min-w-[36px]">
            <WaveformScrubBar
              compact
              value={duration > 0 ? currentTime : 0}
              max={duration > 0 ? duration : 0}
              waveform={waveform}
              seedKey={waveformSeed || trackTitle}
              disabled={duration <= 0}
              ariaLabel="Səs xəritəsi irəliləyiş çubuğu"
              onChange={onSeek}
            />
          </div>
          <span className="text-[9px] sm:text-[11px] text-[var(--text-muted)] tabular-nums shrink-0 hidden min-[220px]:inline w-7 sm:w-9">
            {formatClock(duration)}
          </span>
        </div>
      </div>

      {/* Strictly Single-Row Unified Fixed Bottom Bar (Proportionally Scaled down to 150px!) */}
      <div className="w-full bg-[var(--bg-surface)] border-t border-[var(--border-subtle)] px-1.5 sm:px-3 lg:px-5 py-1.5">
        <FitSingleRow gapPx={8} minScale={0.2}>
          <div className="w-full flex flex-row flex-nowrap items-center justify-between gap-2 sm:gap-3 whitespace-nowrap">
            {/* Zone 1: Wordmark + audio/vizual Switcher + Theme + Info */}
            <div className="flex flex-row flex-nowrap items-center gap-1.5 sm:gap-2 shrink-0">
              <span className="font-bold tracking-tight text-xs sm:text-sm text-[var(--text-primary)] whitespace-nowrap">
                Audio INJECSIA
              </span>

              <nav
                aria-label="Əsas bölmələr"
                className="flex items-center gap-0.5 bg-[var(--bg-canvas)] p-0.5 rounded-lg border border-[var(--border-subtle)] shrink-0"
              >
                <button
                  type="button"
                  onClick={() => onChangeSection('audio')}
                  className={`px-2 sm:px-2.5 py-1 rounded-md text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap ${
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
                  className={`px-2 sm:px-2.5 py-1 rounded-md text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap ${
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
                  <Sun className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Moon className="w-4 h-4" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={onOpenInfo}
                aria-label="Məlumat və qaydalar"
                title="Məlumat"
                className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] dj-led-btn shrink-0"
              >
                <HelpCircle className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {/* Zone 2: Section Subpanel Toolbar Buttons */}
            <div
              role="toolbar"
              aria-label={section === 'audio' ? 'Audio bölmələri' : 'Vizualizasiya bölmələri'}
              className="flex flex-row flex-nowrap items-center gap-1 sm:gap-1.5 shrink-0"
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
                        <Icon className="w-4 h-4" aria-hidden="true" />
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
                        <Icon className="w-4 h-4" aria-hidden="true" />
                      </button>
                    );
                  })}
            </div>

            {/* Zone 3: Transport Controls (Prev / Play-Pause / Next) */}
            <div className="flex flex-row flex-nowrap items-center gap-1 sm:gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onPrev}
                aria-label="Əvvəlki trek"
                title="Əvvəlki trek"
                className="p-1.5 sm:p-2 rounded-lg text-[var(--text-primary)] dj-led-btn"
              >
                <SkipBack className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onTogglePlay}
                aria-label={isPlaying ? 'Dayandır' : 'Oynat'}
                title={isPlaying ? 'Dayandır' : 'Oynat'}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] flex items-center justify-center transition-colors shrink-0 shadow-[0_0_12px_var(--accent-soft)]"
              >
                {isPlaying ? (
                  <Pause className="w-4 h-4 fill-current" />
                ) : (
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                )}
              </button>

              <button
                type="button"
                onClick={onNext}
                aria-label="Növbəti trek"
                title="Növbəti trek"
                className="p-1.5 sm:p-2 rounded-lg text-[var(--text-primary)] dj-led-btn"
              >
                <SkipForward className="w-4 h-4" />
              </button>
            </div>
          </div>
        </FitSingleRow>
      </div>
    </footer>
  );
};
