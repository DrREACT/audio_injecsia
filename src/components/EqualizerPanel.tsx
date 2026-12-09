import React, { useMemo, useState } from 'react';
import { Plus, Power, RotateCcw, SlidersHorizontal, Trash2, X } from 'lucide-react';
import { formatEqFreq, generateEqFrequencies } from '../audio/eqPresets';
import type { EqBandCount, EqPresetItem } from '../types/visualizer';

interface EqualizerPanelProps {
  bandCount: EqBandCount;
  gains: number[];
  preamp: number;
  lowGain: number;
  highGain: number;
  bypass: boolean;
  presets: EqPresetItem[];
  activePresetId: string;
  onChangeBandCount: (count: EqBandCount) => void;
  onChangeBandGain: (index: number, value: number) => void;
  onChangePreamp: (val: number) => void;
  onChangeLowGain: (val: number) => void;
  onChangeHighGain: (val: number) => void;
  onToggleBypass: () => void;
  onSelectPreset: (preset: EqPresetItem) => void;
  onSaveCustomPreset: (name: string) => void;
  onDeleteCustomPreset: (id: string) => void;
  onResetFlat: () => void;
  onClose: () => void;
}

export const EqualizerPanel: React.FC<EqualizerPanelProps> = ({
  bandCount,
  gains,
  preamp,
  lowGain,
  highGain,
  bypass,
  presets,
  activePresetId,
  onChangeBandCount,
  onChangeBandGain,
  onChangePreamp,
  onChangeLowGain,
  onChangeHighGain,
  onToggleBypass,
  onSelectPreset,
  onSaveCustomPreset,
  onDeleteCustomPreset,
  onResetFlat,
  onClose,
}) => {
  const [newPresetName, setNewPresetName] = useState('');
  const [showNewForm, setShowNewForm] = useState(false);

  const frequencies = useMemo(() => generateEqFrequencies(bandCount), [bandCount]);
  const selectedPreset = presets.find((p) => p.id === activePresetId);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newPresetName.trim();
    if (!trimmed) return;
    onSaveCustomPreset(trimmed);
    setNewPresetName('');
    setShowNewForm(false);
  };

  return (
    <section
      aria-label="Ekvalazer paneli"
      className="h-full flex flex-col bg-[var(--bg-canvas)] overflow-y-auto p-2 sm:p-4 lg:p-6"
    >
      <div className="max-w-7xl w-full mx-auto bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-3 sm:p-5 flex flex-col gap-4">
        {/* Header with Close Button */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2 min-w-0">
            <SlidersHorizontal className="w-4 h-4 text-[var(--accent)] shrink-0" />
            <h2 className="text-sm sm:text-base font-bold text-[var(--text-primary)] truncate">
              Ekvalazer ({bandCount} Zolaq · 5Hz–20kHz)
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleBypass}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold border flex items-center gap-1.5 transition-colors ${
                !bypass
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border-[var(--border-subtle)]'
              }`}
            >
              <Power className="w-3.5 h-3.5" />
              <span>{bypass ? 'Söndürülüb' : 'Aktiv'}</span>
            </button>

            <button
              type="button"
              onClick={onResetFlat}
              className="px-2.5 py-1 rounded-lg text-xs font-medium bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-subtle)] hover:border-[var(--accent)] flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sıfırla</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Ekvalazeri bağla"
              className="p-1.5 rounded-lg bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Controls Bar: Band Count (16 / 32 / 64) + 36+ Presets + Add Custom */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 bg-[var(--bg-input)] p-1 rounded-lg border border-[var(--border-subtle)]">
            {([16, 32, 64] as EqBandCount[]).map((cnt) => (
              <button
                key={cnt}
                type="button"
                onClick={() => onChangeBandCount(cnt)}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold tabular-nums transition-colors ${
                  bandCount === cnt
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {cnt} Band
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 flex-1 min-w-[140px] justify-end">
            <select
              aria-label="EQ Preseti"
              value={activePresetId}
              onChange={(e) => {
                const found = presets.find((p) => p.id === e.target.value);
                if (found) onSelectPreset(found);
              }}
              className="bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-lg px-2.5 py-1.5 text-xs text-[var(--text-primary)] max-w-full sm:max-w-[230px] outline-none focus:border-[var(--accent)]"
            >
              {presets.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.isCustom ? '★ ' : ''}
                  {p.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setShowNewForm((s) => !s)}
              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[var(--bg-elevated)] hover:border-[var(--accent)] border border-[var(--border-subtle)] text-[var(--text-primary)] flex items-center gap-1 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>Fərdi Preset</span>
            </button>

            {selectedPreset?.isCustom && (
              <button
                type="button"
                onClick={() => onDeleteCustomPreset(selectedPreset.id)}
                aria-label="Fərdi preseti sil"
                className="p-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-rose-500 hover:bg-rose-500/10"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* New Custom Preset Form */}
        {showNewForm && (
          <form
            onSubmit={handleSave}
            className="flex flex-wrap items-center gap-2 bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-lg p-2.5"
          >
            <input
              type="text"
              value={newPresetName}
              onChange={(e) => setNewPresetName(e.target.value)}
              placeholder="Yeni preset adı..."
              className="flex-1 min-w-[120px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-md px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
            />
            <button
              type="submit"
              className="px-3 py-1.5 rounded-md text-xs font-semibold bg-[var(--accent)] text-[var(--accent-fg)]"
            >
              Yadda Saxla
            </button>
          </form>
        )}

        {/* Preamp + Low Shelf + High Shelf Master Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-xl p-3">
          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-[var(--text-secondary)]">Preamp (Ön Gücləndirmə)</span>
              <span className="font-semibold text-[var(--accent)] tabular-nums">
                {preamp > 0 ? `+${preamp.toFixed(1)}` : preamp.toFixed(1)} dB
              </span>
            </div>
            <input
              type="range"
              min={-15}
              max={15}
              step={0.5}
              value={preamp}
              aria-label="Preamp"
              onChange={(e) => onChangePreamp(Number(e.target.value))}
              className="studio-range w-full"
            />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-[var(--text-secondary)]">Alçaq Tezliklər (Low Shelf)</span>
              <span className="font-semibold text-[var(--accent)] tabular-nums">
                {lowGain > 0 ? `+${lowGain.toFixed(1)}` : lowGain.toFixed(1)} dB
              </span>
            </div>
            <input
              type="range"
              min={-12}
              max={12}
              step={0.5}
              value={lowGain}
              aria-label="Alçaq tezliklər"
              onChange={(e) => onChangeLowGain(Number(e.target.value))}
              className="studio-range w-full"
            />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-[var(--text-secondary)]">Yüksək Tezliklər (High Shelf)</span>
              <span className="font-semibold text-[var(--accent)] tabular-nums">
                {highGain > 0 ? `+${highGain.toFixed(1)}` : highGain.toFixed(1)} dB
              </span>
            </div>
            <input
              type="range"
              min={-12}
              max={12}
              step={0.5}
              value={highGain}
              aria-label="Yüksək tezliklər"
              onChange={(e) => onChangeHighGain(Number(e.target.value))}
              className="studio-range w-full"
            />
          </div>
        </div>

        {/* Scrollable 16 / 32 / 64 Band Sliders */}
        <div className="overflow-x-auto pb-2">
          <div
            className="grid gap-1.5 min-w-max"
            style={{ gridTemplateColumns: `repeat(${frequencies.length}, minmax(34px, 1fr))` }}
          >
            {frequencies.map((hz, idx) => {
              const val = gains[idx] ?? 0;
              return (
                <div
                  key={`${bandCount}-${hz}-${idx}`}
                  className="flex flex-col items-center gap-1.5 bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-lg py-2 px-0.5"
                >
                  <span className="text-[10px] font-semibold text-[var(--accent)] tabular-nums">
                    {val > 0 ? `+${val.toFixed(1)}` : val.toFixed(1)}
                  </span>

                  <div className="h-28 flex items-center justify-center">
                    <input
                      type="range"
                      min={-12}
                      max={12}
                      step={0.5}
                      value={val}
                      aria-label={`${formatEqFreq(hz)} Hz`}
                      onChange={(e) => onChangeBandGain(idx, Number(e.target.value))}
                      className="studio-range w-24 -rotate-90 origin-center"
                    />
                  </div>

                  <span className="text-[10px] text-[var(--text-muted)] tabular-nums whitespace-nowrap">
                    {formatEqFreq(hz)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
