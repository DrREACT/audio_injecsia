import React, { useMemo, useState } from 'react';
import { RotateCcw, Search, Star } from 'lucide-react';
import { CustomSelect } from './ui/CustomSelect';
import type { AutoCycleSettings, EngineId, VisualizerPreset } from '../types/visualizer';

export type VisualSortBy = 'name-asc' | 'name-desc' | 'favorites';

interface VisualBrowserPanelProps {
  presets: VisualizerPreset[];
  activePresetId: string;
  autoCycle: AutoCycleSettings;
  engineFilter: EngineId | 'all';
  sortBy: VisualSortBy;
  onChangeEngineFilter: (eng: EngineId | 'all') => void;
  onChangeSortBy: (sort: VisualSortBy) => void;
  onSelectPreset: (preset: VisualizerPreset) => void;
  onToggleFavorite: (id: string) => void;
  onUpdateAutoCycle: (next: AutoCycleSettings) => void;
  onResetBrowser: () => void;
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
  onChangeEngineFilter,
  onChangeSortBy,
  onSelectPreset,
  onToggleFavorite,
  onUpdateAutoCycle,
  onResetBrowser,
}) => {
  const [search, setSearch] = useState('');

  const engineOptionsWithCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of presets) {
      counts.set(p.engine, (counts.get(p.engine) || 0) + 1);
    }
    return ENGINE_BASE_OPTIONS.map((opt) => {
      const cnt = opt.value === 'all' ? presets.length : counts.get(opt.value) || 0;
      return {
        value: opt.value,
        label: `${opt.label} (${cnt})`,
      };
    });
  }, [presets]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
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
  }, [presets, engineFilter, search, sortBy]);

  return (
    <div className="flex-1 min-h-0 flex flex-col p-2 sm:p-3 gap-2.5 sm:gap-3 text-xs overflow-hidden">
      {/* Engine Selector + Reset */}
      <div className="flex flex-wrap items-end gap-1.5 sm:gap-2">
        <div className="flex-1 min-w-[110px]">
          <div className="flex items-center justify-between mb-1 gap-2">
            <label className="text-[var(--text-muted)] truncate">Mühərrik</label>
            <span className="text-[10px] tabular-nums text-[var(--text-muted)] shrink-0">
              {filtered.length} / {presets.length}
            </span>
          </div>
          <CustomSelect
            ariaLabel="Vizualizasiya mühərriki"
            value={engineFilter}
            options={engineOptionsWithCounts}
            onChange={(v) => onChangeEngineFilter(v as EngineId | 'all')}
          />
        </div>
        <button
          type="button"
          onClick={() => {
            setSearch('');
            onResetBrowser();
          }}
          title="Vizualizasiya filtrlərini və avtokeçidi sıfırla"
          className="px-2 py-1.5 rounded-lg font-semibold bg-[var(--accent-soft)] hover:bg-[var(--accent)] text-[var(--accent)] hover:text-[var(--accent-fg)] border border-[var(--accent)]/45 hover:border-[var(--accent)] transition-colors flex items-center gap-1 shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="hidden min-[210px]:inline">Sıfırla</span>
        </button>
      </div>

      {/* Search + Sort */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
        <div className="sm:col-span-7 relative">
          <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Preset axtar..."
            className="w-full bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-lg pl-8 pr-2.5 py-1.5 text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
          />
        </div>
        <div className="sm:col-span-5">
          <CustomSelect
            ariaLabel="Sıralama"
            value={sortBy}
            options={[
              { value: 'favorites', label: 'Favoritlər öndə' },
              { value: 'name-asc', label: 'Ad (A → Z)' },
              { value: 'name-desc', label: 'Ad (Z → A)' },
            ]}
            onChange={(v) => onChangeSortBy(v as VisualSortBy)}
          />
        </div>
      </div>

      {/* Auto-Cycle Configuration */}
      <div className="bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-xl p-3 space-y-2.5 shrink-0">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-[var(--text-primary)]">Avtokeçid Ayarları</span>
          <button
            type="button"
            onClick={() => onUpdateAutoCycle({ ...autoCycle, enabled: !autoCycle.enabled })}
            className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
              autoCycle.enabled
                ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)]'
            }`}
          >
            {autoCycle.enabled ? 'Aktivdir' : 'Deaktivdir'}
          </button>
        </div>

        <div className="grid grid-cols-1 min-[260px]:grid-cols-2 gap-2">
          <div>
            <label className="block text-[11px] text-[var(--text-muted)] mb-1">Keçid Şərti</label>
            <CustomSelect
              ariaLabel="Avtokeçid şərti"
              compact
              value={autoCycle.trigger}
              options={[
                { value: 'time', label: 'Vaxt intervalı' },
                { value: 'track', label: 'Trek dəyişdikdə' },
              ]}
              onChange={(v) =>
                onUpdateAutoCycle({
                  ...autoCycle,
                  trigger: v as AutoCycleSettings['trigger'],
                })
              }
            />
          </div>

          <div>
            <label className="block text-[11px] text-[var(--text-muted)] mb-1">Ardıcıllıq</label>
            <CustomSelect
              ariaLabel="Avtokeçid ardıcıllığı"
              compact
              value={autoCycle.order}
              options={[
                { value: 'sequential', label: 'Ardıcıl' },
                { value: 'random', label: 'Təsadüfi (Random)' },
              ]}
              onChange={(v) =>
                onUpdateAutoCycle({
                  ...autoCycle,
                  order: v as AutoCycleSettings['order'],
                })
              }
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
              <span className="text-[11px] text-[var(--text-muted)]">san (min 10)</span>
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
