import React, { useMemo, useState } from 'react';
import { Search, Star } from 'lucide-react';
import type { AutoCycleSettings, EngineId, VisualizerPreset } from '../types/visualizer';

interface VisualBrowserPanelProps {
  presets: VisualizerPreset[];
  activePresetId: string;
  autoCycle: AutoCycleSettings;
  onSelectPreset: (preset: VisualizerPreset) => void;
  onToggleFavorite: (id: string) => void;
  onUpdateAutoCycle: (next: AutoCycleSettings) => void;
}

type SortBy = 'name-asc' | 'name-desc' | 'favorites';

const ENGINE_OPTIONS: { id: EngineId | 'all'; label: string }[] = [
  { id: 'all', label: 'Hamısı' },
  { id: 'milkdrop', label: 'MilkDrop (.milk)' },
  { id: 'classic', label: 'Winamp / AIMP / Poweramp' },
  { id: 'glsl', label: 'GLSL Shader' },
  { id: 'spatial3d', label: '3D Spatial' },
  { id: 'script', label: 'JS Skript' },
];

export const VisualBrowserPanel: React.FC<VisualBrowserPanelProps> = ({
  presets,
  activePresetId,
  autoCycle,
  onSelectPreset,
  onToggleFavorite,
  onUpdateAutoCycle,
}) => {
  const [engineFilter, setEngineFilter] = useState<EngineId | 'all'>('all');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortBy>('favorites');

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
    <div className="flex-1 min-h-0 flex flex-col p-3 gap-3 text-xs overflow-hidden">
      {/* Engine Selector */}
      <div>
        <label className="block text-[var(--text-muted)] mb-1">Vizualizasiya Mühərriki</label>
        <select
          value={engineFilter}
          onChange={(e) => setEngineFilter(e.target.value as EngineId | 'all')}
          className="w-full bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-lg px-2.5 py-2 text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
        >
          {ENGINE_OPTIONS.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.label}
            </option>
          ))}
        </select>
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
        <select
          aria-label="Sıralama"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as SortBy)}
          className="sm:col-span-5 bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-lg px-2 py-1.5 text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
        >
          <option value="favorites">Favoritlər öndə</option>
          <option value="name-asc">Ad (A → Z)</option>
          <option value="name-desc">Ad (Z → A)</option>
        </select>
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

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[11px] text-[var(--text-muted)] mb-1">Keçid Şərti</label>
            <select
              value={autoCycle.trigger}
              onChange={(e) =>
                onUpdateAutoCycle({
                  ...autoCycle,
                  trigger: e.target.value as AutoCycleSettings['trigger'],
                })
              }
              className="w-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded px-2 py-1 text-[var(--text-primary)]"
            >
              <option value="time">Vaxt intervalına görə</option>
              <option value="track">Trek dəyişdikdə</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] text-[var(--text-muted)] mb-1">Ardıcıllıq</label>
            <select
              value={autoCycle.order}
              onChange={(e) =>
                onUpdateAutoCycle({
                  ...autoCycle,
                  order: e.target.value as AutoCycleSettings['order'],
                })
              }
              className="w-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded px-2 py-1 text-[var(--text-primary)]"
            >
              <option value="sequential">Ardıcıl</option>
              <option value="random">Təsadüfi (Random)</option>
            </select>
          </div>
        </div>

        {autoCycle.trigger === 'time' && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-1.5">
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
