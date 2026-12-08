import React from 'react';
import { Eye, Film, FolderPlus, HelpCircle, Music2 } from 'lucide-react';
import type { PlayerMode } from '../types/visualizer';

interface TopBarProps {
  mode: PlayerMode;
  onChangeMode: (mode: PlayerMode) => void;
  onOpenAudioPicker: () => void;
  onOpenInfo: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  mode,
  onChangeMode,
  onOpenAudioPicker,
  onOpenInfo,
}) => {
  return (
    <header className="h-14 shrink-0 border-b border-[#232b38] bg-[#11161f] px-4 lg:px-6 flex items-center justify-between gap-8">
      {/* Zone 1: Brand Wordmark */}
      <div className="flex items-center shrink-0">
        <span className="font-display text-lg font-bold tracking-tight text-[#f0f6fc] whitespace-nowrap">
          AuraVis Studio
        </span>
      </div>

      {/* Zone 2: Clean Single-Line Navigation Modes */}
      <nav
        aria-label="İş rejimi"
        className="flex items-center gap-1 bg-[#090c12] p-1 rounded-lg border border-[#232b38]"
      >
        <button
          type="button"
          onClick={() => onChangeMode('player')}
          className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
            mode === 'player'
              ? 'bg-[#171e29] text-[#f0f6fc] border border-[#2d3748]'
              : 'text-[#8b949e] hover:text-[#e6edf3]'
          }`}
        >
          <Music2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Audio Pleyer</span>
        </button>

        <button
          type="button"
          onClick={() => onChangeMode('studio')}
          className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
            mode === 'studio'
              ? 'bg-[#f0883e] text-[#090c12] font-semibold'
              : 'text-[#8b949e] hover:text-[#e6edf3]'
          }`}
        >
          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Görüntü (Studiyası)</span>
        </button>

        <button
          type="button"
          onClick={() => onChangeMode('theater')}
          className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
            mode === 'theater'
              ? 'bg-[#38bdf8] text-[#090c12] font-semibold'
              : 'text-[#8b949e] hover:text-[#e6edf3]'
          }`}
        >
          <Film className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Video Ekranı</span>
        </button>
      </nav>

      {/* Zone 3: Primary Action + Help */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenInfo}
          aria-label="İstifadə qaydaları və dəstəklənən formatlar"
          className="px-3 py-1.5 rounded-lg text-xs font-medium text-[#c9d1d9] hover:text-[#f0f6fc] hover:bg-[#171e29] border border-[#232b38] transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5"
        >
          <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Formatlar & İnfo</span>
        </button>

        <button
          type="button"
          onClick={onOpenAudioPicker}
          className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#f0883e] hover:bg-[#f59a58] text-[#090c12] transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5"
        >
          <FolderPlus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Audio Yüklə</span>
        </button>
      </div>
    </header>
  );
};
