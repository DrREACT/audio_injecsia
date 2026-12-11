import React, { useMemo } from 'react';
import { Star } from 'lucide-react';
import {
  HardwareBankSelector,
  HardwareSwitchPad,
  HardwareToggleGroup,
} from './ui/HardwareToggleControl';
import type { AutoCycleSettings, EngineId, VisualizerPreset } from '../types/visualizer';

export type VisualSortBy = 'name-asc' | 'name-desc' | 'favorites';

interface VisualBrowserPanelProps {
  presets: VisualizerPreset[];
  activePresetId: string;
  autoCycle: AutoCycleSettings;
  engineFilter: EngineId | 'all';
  sortBy: VisualSortBy;
  searchQuery: string;
  onChangeEngineFilter: (eng: EngineId | 'all') => void;
  onChangeSortBy: (sort: VisualSortBy) => void;
  onSelectPreset: (preset: VisualizerPreset) => void;
  onToggleFavorite: (id: string) => void;
  onUpdateAutoCycle: (next: AutoCycleSettings) => void;
}

const ENGINE_BASE_OPTIONS: { value: EngineId | 'all'; label: string }[] = [
  { value: 'all', label: 'Hamısı (Bütün Mühərriklər)' },
  { value: 'milkdrop', label: 'MilkDrop (.milk / ProjectM / Butterchurn)' },
  { value: 'webvs', label: 'Webvs (Winamp AVS WebGL)' },
  { value: 'wavejs', label: 'Wave.js (@foobar404/wave)' },
  { value: 'react-audio-visualize', label: 'react-audio-visualize' },
  { value: 'audiomotion', label: 'AudioMotion-Analyzer' },
  { value: 'wavesurfer', label: 'WaveSurfer.js' },
  { value: 'glsl', label: 'GLSL Fragment Shader' },
  { value: 'spatial3d', label: '3D Spatial' },
  { value: 'classic', label: 'Klassik Pleyer (Winamp/AIMP/Poweramp)' },
  { value: 'script', label: 'JS Skript (Canvas2D)' },
  { value: 'libvisual', label: 'Libvisual Suite' },
  { value: 'glava', label: 'GLava Desktop Spectrum' },
  { value: 'vsxu', label: 'VSXu Audio Modular' },
  { value: 'magic', label: 'Magic Music Visuals' },
  { value: 'vsdc', label: 'VSDC Audio Spectrum' },
  { value: 'renderforest', label: 'Renderforest Audio Visual' },
  { value: 'winamp', label: 'Winamp Classic Vis' },
  { value: 'mediamonkey', label: 'MediaMonkey Vis' },
  { value: 'potplayer', label: 'PotPlayer Vis' },
  { value: 'vlc', label: 'VLC Audio Vis' },
];

export const VisualBrowserPanel: React.FC<VisualBrowserPanelProps> = ({
  presets,
  activePresetId,
  autoCycle,
  engineFilter,
  sortBy,
  searchQuery,
  onChangeEngineFilter,
  onChangeSortBy,
  onSelectPreset,
  onToggleFavorite,
  onUpdateAutoCycle,
}) => {
  const engineOptionsWithCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of presets) {
      counts.set(p.engine, (counts.get(p.engine) || 0) + 1);
    }
    return ENGINE_BASE_OPTIONS.map((opt) => {
      const cnt = opt.value === 'all' ? presets.length : counts.get(opt.value) || 0;
      return {
        value: opt.value,
        label: opt.label,
        badge: String(cnt),
      };
    });
  }, [presets]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = presets.filter((p) => {
      if (engineFilter !== 'all' && p.engine !== engineFilter) return false;
      if (q && !p.name.toLowerCase().includes(q) && !p.originTag.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      if (sortBy === 'favorites') {
        const fa = a.isFavorite ? 1 : 0;
        const fb = b.isFavorite ? 1 : 0;
        if (fa !== fb) return fb - fa;
        return a.name.localeCompare(b.name);
      }
      if (sortBy === 'name-desc') return b.name.localeCompare(a.name);
      return a.name.localeCompare(b.name);
    });
    return sorted;
  }, [presets, engineFilter, searchQuery, sortBy]);

  return (
    <div className="flex-1 min-h-0 flex flex-col p-2 sm:p-3 gap-2.5 text-xs overflow-hidden">
      {/* Engine Hardware Selector */}
      <div>
        <div className="flex items-center justify-between mb-1 gap-2">
          <span className="text-[11px] text-[var(--text-muted)]">Vizual Mühərrik</span>
          <span className="text-[10px] tabular-nums text-[var(--text-muted)]">
            {filtered.length} / {presets.length}
          </span>
        </div>
        <HardwareBankSelector
          ariaLabel="Vizualizasiya mühərriki"
          bankLabel="ENGINE"
          value={engineFilter}
          options={engineOptionsWithCounts}
          onChange={(v) => onChangeEngineFilter(v as EngineId | 'all')}
        />
      </div>

      {/* Sort Hardware Toggles */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] text-[var(--text-muted)] shrink-0">Sıralama</span>
        <HardwareToggleGroup<VisualSortBy>
          ariaLabel="Sıralama"
          value={sortBy}
          onChange={onChangeSortBy}
          options={[
            { value: 'favorites', label: '★ Favorit' },
            { value: 'name-asc', label: 'A → Z' },
            { value: 'name-desc', label: 'Z → A' },
          ]}
        />
      </div>

      {/* Auto-Cycle Hardware Module */}
      <div className="bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-xl p-2.5 space-y-2 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <span className="font-semibold text-[var(--text-primary)]">Avtokeçid Ayarları</span>
          <HardwareSwitchPad
            active={autoCycle.enabled}
            label={autoCycle.enabled ? 'Aktivdir' : 'Deaktiv'}
            onToggle={() => onUpdateAutoCycle({ ...autoCycle, enabled: !autoCycle.enabled })}
          />
        </div>

        <div className="grid grid-cols-1 min-[260px]:grid-cols-2 gap-2">
          <div>
            <div className="text-[10px] text-[var(--text-muted)] mb-1">Keçid Şərti</div>
            <HardwareToggleGroup<AutoCycleSettings['trigger']>
              ariaLabel="Avtokeçid şərti"
              value={autoCycle.trigger}
              onChange={(v) => onUpdateAutoCycle({ ...autoCycle, trigger: v })}
              options={[
                { value: 'time', label: 'Vaxt' },
                { value: 'track', label: 'Trek' },
              ]}
            />
          </div>

          <div>
            <div className="text-[10px] text-[var(--text-muted)] mb-1">Ardıcıllıq</div>
            <HardwareToggleGroup<AutoCycleSettings['order']>
              ariaLabel="Avtokeçid ardıcıllığı"
              value={autoCycle.order}
              onChange={(v) => onUpdateAutoCycle({ ...autoCycle, order: v })}
              options={[
                { value: 'sequential', label: 'Ardıcıl' },
                { value: 'random', label: 'Təsadüfi' },
              ]}
            />
          </div>
        </div>

        {autoCycle.trigger === 'time' && (
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <div className="flex items-center gap-1">
              {[15, 30, 60].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => onUpdateAutoCycle({ ...autoCycle, intervalSec: sec })}
                  className={`px-2 py-1 rounded text-[11px] font-medium tabular-nums ${
                    autoCycle.intervalSec === sec
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-semibold'
                      : 'bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)]'
                  }`}
                >
                  {sec}s
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1">
              <input
                type="number"
                min={10}
                max={600}
                value={autoCycle.intervalSec}
                onChange={(e) => {
                  const num = Math.max(10, Number(e.target.value) || 10);
                  onUpdateAutoCycle({ ...autoCycle, intervalSec: num });
                }}
                aria-label="Avtokeçid vaxtı (minimum 10 saniyə)"
                className="w-16 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded px-2 py-1 text-[11px] tabular-nums text-[var(--text-primary)]"
              />
              <span className="text-[11px] text-[var(--text-muted)]">san</span>
            </div>
          </div>
        )}
      </div>

      {/* Preset List */}
      <div className="flex-1 min-h-0 overflow-y-auto border border-[var(--border-subtle)] rounded-xl bg-[var(--bg-input)] divide-y divide-[var(--border-subtle)]">
        {filtered.length === 0 ? (
          <div className="p-6 text-center text-[var(--text-muted)]">
            Uyğun preset tapılmadı.
          </div>
        ) : (
          filtered.map((p) => {
            const active = p.id === activePresetId;
            return (
              <div
                key={p.id}
                className={`flex items-center justify-between gap-2 px-3 py-2 transition-colors ${
                  active ? 'bg-[var(--accent-soft)]' : 'hover:bg-[var(--bg-elevated)]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectPreset(p)}
                  className="flex-1 min-w-0 text-left"
                >
                  <div
                    className={`truncate font-medium ${
                      active ? 'text-[var(--accent)] font-bold' : 'text-[var(--text-primary)]'
                    }`}
                  >
                    {p.name}
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)] truncate">
                    {p.originTag}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleFavorite(p.id)}
                  aria-label="Favorit"
                  className={`p-1.5 rounded-md ${
                    p.isFavorite
                      ? 'text-[var(--accent)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Star className={`w-3.5 h-3.5 ${p.isFavorite ? 'fill-current' : ''}`} />
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
