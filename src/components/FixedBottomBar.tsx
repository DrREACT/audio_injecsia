import React, { useEffect, useRef, useState } from 'react';
import {
  AudioWaveform,
  Code2,
  Eye,
  Library,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Sparkles,
  Video,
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
      aria-label="Sabit alt idarəetmə paneli"
      className="fixed bottom-0 left-0 right-0 z-40 flex flex-col"
    >
      {/* Thin Auxiliary Marquee Strip ABOVE the Fixed Bottom Bar's Top Border */}
      <button
        ref={titleContainerRef}
        type="button"
        onClick={onClickTrackTitle}
        title="Pleylistdə bu mahnını aç"
        aria-label={`Oxuyan trek: ${trackTitle}. Pleylistə keçmək üçün klikləyin`}
        className="h-6 w-full bg-[var(--bg-elevated)] hover:bg-[var(--bg-input)] border-t border-[var(--border-subtle)] px-2 sm:px-4 overflow-hidden flex items-center text-left transition-colors relative cursor-pointer"
      >
        <span
          ref={titleMeasureRef}
          aria-hidden="true"
          className="invisible absolute whitespace-nowrap text-[11px] font-medium pointer-events-none"
        >
          {trackTitle}
        </span>

        {needsMarquee ? (
          <div className="overflow-hidden w-full">
            <div className="animate-track-marquee text-[11px] font-medium text-[var(--accent)]">
              <span className="pr-10 whitespace-nowrap">{trackTitle}</span>
              <span className="pr-10 whitespace-nowrap">{trackTitle}</span>
            </div>
          </div>
        ) : (
          <span className="block truncate w-full text-center sm:text-left text-[11px] font-medium text-[var(--accent)]">
            {trackTitle}
          </span>
        )}
      </button>

      {/* Main Fixed Bottom Bar: Icon-Only Menu Buttons on Left + Transport Controls on Right */}
      <div className="h-12 sm:h-14 bg-[var(--bg-surface)] border-t border-[var(--border-subtle)] px-1.5 sm:px-4 flex items-center justify-between gap-1 sm:gap-4">
        <div
          role="toolbar"
          aria-label={section === 'audio' ? 'Audio bölmələri' : 'Vizualizasiya bölmələri'}
          className="flex items-center gap-1 sm:gap-2 min-w-0 overflow-x-auto"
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
                    className={`p-2 sm:p-2.5 rounded-lg border transition-colors shrink-0 ${
                      active
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent shadow-sm'
                        : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)] hover:border-[var(--accent)]'
                    }`}
                  >
                    <Icon className="w-4 h-4 sm:w-[18px] sm:h-[18px]" aria-hidden="true" />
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
                    className={`p-2 sm:p-2.5 rounded-lg border transition-colors shrink-0 ${
                      active
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent shadow-sm'
                        : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)] hover:border-[var(--accent)]'
                    }`}
                  >
                    <Icon className="w-4 h-4 sm:w-[18px] sm:h-[18px]" aria-hidden="true" />
                  </button>
                );
              })}
        </div>

        {/* Right: Prev / Play-Pause / Next */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onPrev}
            aria-label="Əvvəlki trek"
            title="Əvvəlki trek"
            className="p-1.5 sm:p-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors"
          >
            <SkipBack className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Dayandır' : 'Oynat'}
            title={isPlaying ? 'Dayandır' : 'Oynat'}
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
            title="Növbəti trek"
            className="p-1.5 sm:p-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors"
          >
            <SkipForward className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>
        </div>
      </div>
    </footer>
  );
};
