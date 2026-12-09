import React, { useMemo, useState } from 'react';
import { Plus, Power, RotateCcw, SlidersHorizontal, Trash2, X } from 'lucide-react';
import { formatEqFreq, generateEqFrequencies } from '../audio/eqPresets';
import { CustomSelect } from './ui/CustomSelect';
import { RotaryKnob } from './ui/RotaryKnob';
import { VerticalFader } from './ui/VerticalFader';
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

  const presetOptions = useMemo(() => {
    const base = presets.map((p) => ({
      value: p.id,
      label: `${p.isCustom ? '★ ' : ''}${p.name}`,
    }));
    if (activePresetId === 'custom') {
      return [{ value: 'custom', label: 'Fərdi (Dəyişdirilmiş)' }, ...base];
    }
    return base;
  }, [presets, activePresetId]);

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
      className="h-full flex flex-col bg-[var(--bg-canvas)] overflow-hidden p-2 sm:p-4"
    >
      <div className="max-w-[1600px] w-full flex-1 min-h-0 mx-auto bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-3 sm:p-4 flex flex-col gap-3">
        {/* Header with Active/Bypass, Reset, Close */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[var(--border-subtle)] shrink-0">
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
              title="Ekvalazeri sıfırla (Flat)"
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

        {/* Controls Bar: Band Count (16 / 32 / 64) + CustomSelect Presets + Add Custom */}
        <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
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

          <div className="flex flex-wrap items-center gap-1.5 flex-1 min-w-[160px] justify-end">
            <div className="w-full sm:w-64">
              <CustomSelect
                ariaLabel="Ekvalazer preseti seçin"
                value={activePresetId}
                options={presetOptions}
                searchable
                onChange={(val) => {
                  const found = presets.find((p) => p.id === val);
                  if (found) onSelectPreset(found);
                }}
              />
            </div>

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
            className="flex flex-wrap items-center gap-2 bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-lg p-2.5 shrink-0"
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

        {/* Circular Rotary Knobs for Preamp, Low Shelf, High Shelf */}
        <div className="grid grid-cols-3 gap-2 sm:gap-4 bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-xl py-2.5 px-2 sm:px-6 shrink-0">
          <RotaryKnob
            label="Preamp (Ön Güc)"
            value={preamp}
            min={-15}
            max={15}
            step={0.5}
            defaultValue={0}
            size={56}
            onChange={onChangePreamp}
          />
          <RotaryKnob
            label="Alçaq Tezliklər"
            value={lowGain}
            min={-12}
            max={12}
            step={0.5}
            defaultValue={0}
            size={56}
            onChange={onChangeLowGain}
          />
          <RotaryKnob
            label="Yüksək Tezliklər"
            value={highGain}
            min={-12}
            max={12}
            step={0.5}
            defaultValue={0}
            size={56}
            onChange={onChangeHighGain}
          />
        </div>

        {/* Full-Height & Full-Width Responsive EQ Band Matrix (Zero empty space below bands!) */}
        <div className="flex-1 min-h-[170px] overflow-x-auto overflow-y-hidden">
          <div className="h-full min-w-full w-max flex items-stretch gap-1">
            {frequencies.map((hz, idx) => {
              const val = gains[idx] ?? 0;
              return (
                <div
                  key={`${bandCount}-${hz}-${idx}`}
                  className={`flex-1 flex flex-col items-center justify-between gap-1.5 bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-lg py-2 px-1 ${
                    bandCount === 64
                      ? 'min-w-[26px]'
                      : bandCount === 32
                        ? 'min-w-[32px]'
                        : 'min-w-[40px]'
                  }`}
                >
                  <span className="text-[10px] font-semibold text-[var(--accent)] tabular-nums shrink-0">
                    {val > 0 ? `+${val.toFixed(1)}` : val.toFixed(1)}
                  </span>

                  <VerticalFader
                    value={val}
                    min={-12}
                    max={12}
                    step={0.5}
                    defaultValue={0}
                    ariaLabel={`${formatEqFreq(hz)} Hz`}
                    onChange={(nextVal) => onChangeBandGain(idx, nextVal)}
                  />

                  <span className="text-[9px] sm:text-[10px] text-[var(--text-muted)] tabular-nums whitespace-nowrap shrink-0">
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
