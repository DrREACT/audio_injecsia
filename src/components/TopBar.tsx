import React from 'react';
import { HelpCircle, Moon, Sun } from 'lucide-react';
import type { AppSection, ThemeMode } from '../types/visualizer';

interface TopBarProps {
  section: AppSection;
  theme: ThemeMode;
  onChangeSection: (section: AppSection) => void;
  onToggleTheme: () => void;
  onOpenInfo: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  section,
  theme,
  onChangeSection,
  onToggleTheme,
  onOpenInfo,
}) => {
  return (
    <header className="h-12 sm:h-13 shrink-0 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 sm:px-4 lg:px-6 flex items-center justify-between gap-2 sm:gap-4 z-40">
      {/* Zone 1: Brand Wordmark + 2 Section Tabs (audio, vizual) */}
      <div className="flex items-center gap-2 sm:gap-4 min-w-0">
        <span className="font-bold tracking-tight text-xs sm:text-base lg:text-lg text-[var(--text-primary)] whitespace-nowrap truncate">
          Audio INJECSIA
        </span>

        <nav
          aria-label="Əsas bölmələr"
          className="flex items-center gap-0.5 sm:gap-1 bg-[var(--bg-canvas)] p-0.5 sm:p-1 rounded-lg border border-[var(--border-subtle)] shrink-0"
        >
          <button
            type="button"
            onClick={() => onChangeSection('audio')}
            className={`px-2 sm:px-3 py-1 rounded-md text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap ${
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
            className={`px-2 sm:px-3 py-1 rounded-md text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap ${
              section === 'vizual'
                ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            vizual
          </button>
        </nav>
      </div>

      {/* Zone 2: Theme Toggle (Night/Day) + Icon-only Info */}
      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Gündüz rejiminə keç' : 'Gecə rejiminə keç'}
          title={theme === 'dark' ? 'Gündüz rejimi' : 'Gecə rejimi'}
          className="p-1.5 sm:p-2 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] transition-colors"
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
          className="p-1.5 sm:p-2 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] transition-colors"
        >
          <HelpCircle className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </header>
  );
};
