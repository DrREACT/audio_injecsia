import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Minus, Plus, Power, RotateCcw, SlidersHorizontal, Trash2, X } from 'lucide-react';
import { formatEqFreq, generateEqFrequencies } from '../audio/eqPresets';
import { FitSingleRow } from './ui/FitSingleRow';
import { HardwareBankSelector, HardwareSwitchPad, HardwareToggleGroup } from './ui/HardwareToggleControl';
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

const clampBandDb = (v: number): number => Math.round(Math.min(10, Math.max(-10, v)) * 10) / 10;

interface RepeatStepButtonProps {
  direction: 1 | -1;
  ariaLabel: string;
  compact: boolean;
  onStep: () => void;
}

const RepeatStepButton: React.FC<RepeatStepButtonProps> = ({
  direction,
  ariaLabel,
  compact,
  onStep,
}) => {
  const onStepRef = useRef(onStep);
  onStepRef.current = onStep;
  const timerRef = useRef<number | null>(null);
  const intervalRef = useRef<number | null>(null);

  const stopHold = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  useEffect(() => stopHold, []);

  return (
    <button
      type="button"
      aria-label={ariaLabel}
      title={direction > 0 ? '+0.1 dB (basılı saxla = sürətli)' : '-0.1 dB (basılı saxla = sürətli)'}
      onPointerDown={(e) => {
        e.preventDefault();
        stopHold();
        onStepRef.current();
        timerRef.current = window.setTimeout(() => {
          intervalRef.current = window.setInterval(() => {
            onStepRef.current();
          }, 55);
        }, 280);
      }}
      onPointerUp={stopHold}
      onPointerCancel={stopHold}
      onPointerLeave={stopHold}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onStepRef.current();
        }
      }}
      className={`w-full flex items-center justify-center rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--accent-soft)] hover:border-[var(--accent)]/60 text-[var(--text-secondary)] hover:text-[var(--accent)] active:scale-95 transition-colors shrink-0 select-none ${
        compact ? 'h-3.5' : 'h-4'
      }`}
    >
      {direction > 0 ? (
        <Plus className="w-2.5 h-2.5 stroke-[2.5]" />
      ) : (
        <Minus className="w-2.5 h-2.5 stroke-[2.5]" />
      )}
    </button>
  );
};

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
  const [isLandscape, setIsLandscape] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= window.innerHeight : true
  );
  const matrixWrapRef = useRef<HTMLDivElement | null>(null);
  const [matrixBox, setMatrixBox] = useState<{ w: number; h: number }>({ w: 900, h: 320 });

  useEffect(() => {
    const updateOrientation = () => {
      setIsLandscape(window.innerWidth >= window.innerHeight);
    };
    updateOrientation();
    window.addEventListener('resize', updateOrientation);
    return () => window.removeEventListener('resize', updateOrientation);
  }, []);

  useEffect(() => {
    const el = matrixWrapRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect && rect.width > 0 && rect.height > 0) {
        setMatrixBox({ w: rect.width, h: rect.height });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const frequencies = useMemo(() => generateEqFrequencies(bandCount), [bandCount]);
  const selectedPreset = presets.find((p) => p.id === activePresetId);

  const presetBankItems = useMemo(() => {
    const base = presets.map((p) => ({
      value: p.id,
      label: `${p.isCustom ? '★ ' : ''}${p.name}`,
      badge: p.isCustom ? 'USR' : 'DSP',
    }));
    if (activePresetId === 'custom') {
      return [{ value: 'custom', label: 'Fərdi (Dəyişdirilmiş)', badge: 'MOD' }, ...base];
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

  // Exact matrix geometry rules:
  // 16 band: 1 row x 16 cols everywhere
  // 32 band: portrait = 2 rows x 16 cols; landscape = 1 row x 32 cols
  // 64 band: portrait = 4 rows x 16 cols; landscape = 2 rows x 32 cols
  const { cols, rows } = useMemo(() => {
    if (bandCount === 16) return { cols: 16, rows: 1 };
    if (bandCount === 32) {
      return isLandscape ? { cols: 32, rows: 1 } : { cols: 16, rows: 2 };
    }
    return isLandscape ? { cols: 32, rows: 2 } : { cols: 16, rows: 4 };
  }, [bandCount, isLandscape]);

  const compactRow = rows >= 2;
  const naturalMinW = cols === 32 ? 780 : 450;
  const naturalMinH = rows === 4 ? 410 : rows === 2 ? 235 : 145;

  const scaleX = matrixBox.w < naturalMinW ? matrixBox.w / naturalMinW : 1;
  const scaleY = matrixBox.h < naturalMinH ? matrixBox.h / naturalMinH : 1;
  const matrixScale = Math.max(0.16, Math.min(scaleX, scaleY));
  const scaledInnerW = matrixScale < 1 ? matrixBox.w / matrixScale : matrixBox.w;
  const scaledInnerH = matrixScale < 1 ? matrixBox.h / matrixScale : matrixBox.h;

  // Keep live ref to latest gains so press-and-hold increments smoothly without stale closures
  const gainsRef = useRef(gains);
  gainsRef.current = gains;

  return (
    <section
      aria-label="Ekvalazer paneli"
      className="h-full flex flex-col bg-[var(--bg-canvas)] overflow-hidden p-1 sm:p-3"
    >
      <div className="max-w-[1680px] w-full flex-1 min-h-0 mx-auto bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-1.5 sm:p-3 flex flex-col gap-1.5 sm:gap-2 overflow-hidden">
        {/* Single-Row Header: [Icon + Title] ... [Active Switch] [Sıfırla] [X] */}
        <div className="pb-1.5 border-b border-[var(--border-subtle)] shrink-0">
          <FitSingleRow gapPx={8} minScale={0.2}>
            <div className="w-full flex items-center justify-between gap-2 whitespace-nowrap">
              <div className="flex items-center gap-1.5 shrink-0">
                <SlidersHorizontal className="w-4 h-4 text-[var(--accent)] shrink-0" />
                <h2 className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                  Ekvalazer ({bandCount} Zolaq · 5Hz–20kHz)
                </h2>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <HardwareSwitchPad
                  active={!bypass}
                  label={bypass ? 'Söndürülüb' : 'Aktiv'}
                  icon={<Power className="w-3.5 h-3.5 shrink-0" />}
                  onToggle={onToggleBypass}
                />

                <button
                  type="button"
                  onClick={onResetFlat}
                  title="Ekvalazeri sıfırla (Flat)"
                  className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-[var(--accent-soft)] hover:bg-[var(--accent)] text-[var(--accent)] hover:text-[var(--accent-fg)] border border-[var(--accent)]/45 hover:border-[var(--accent)] transition-colors flex items-center gap-1 shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                  <span>Sıfırla</span>
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Ekvalazeri bağla"
                  title="Bağla"
                  className="p-1.5 rounded-lg bg-rose-600/15 hover:bg-rose-600 text-rose-500 hover:text-white border border-rose-500/45 hover:border-rose-500 transition-colors shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </FitSingleRow>
        </div>

        {/* Single-Row DJ Controls Bar: [Band Mode Toggle] [Hardware Preset Selector + Save/Delete] */}
        <div className="shrink-0">
          <FitSingleRow gapPx={8} minScale={0.2}>
            <div className="w-full flex items-center justify-between gap-2 whitespace-nowrap">
              <HardwareToggleGroup<EqBandCount>
                ariaLabel="Ekvalazer zolaq sayı"
                value={bandCount}
                onChange={onChangeBandCount}
                options={[
                  { value: 16, label: '16 Band' },
                  { value: 32, label: '32 Band' },
                  { value: 64, label: '64 Band' },
                ]}
              />

              <div className="flex items-center gap-1.5 shrink-0">
                <HardwareBankSelector
                  ariaLabel="Ekvalazer preseti seçin"
                  bankLabel="EQ BANK"
                  value={activePresetId}
                  options={presetBankItems}
                  onChange={(val) => {
                    const found = presets.find((p) => p.id === val);
                    if (found) onSelectPreset(found);
                  }}
                />

                <button
                  type="button"
                  onClick={() => setShowNewForm((s) => !s)}
                  className="px-2 py-1.5 rounded-lg text-[11px] font-semibold dj-led-btn text-[var(--text-primary)] flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                  <span>Fərdi Preset</span>
                </button>

                {selectedPreset?.isCustom && (
                  <button
                    type="button"
                    onClick={() => onDeleteCustomPreset(selectedPreset.id)}
                    aria-label="Fərdi preseti sil"
                    title="Fərdi preseti sil"
                    className="p-1.5 rounded-lg dj-led-btn text-rose-500 hover:bg-rose-500/10 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </FitSingleRow>
        </div>

        {/* New Custom Preset Form */}
        {showNewForm && (
          <form
            onSubmit={handleSave}
            className="flex items-center gap-1.5 bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-lg p-1.5 shrink-0"
          >
            <input
              type="text"
              value={newPresetName}
              onChange={(e) => setNewPresetName(e.target.value)}
              placeholder="Yeni preset adı..."
              className="flex-1 min-w-0 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-md px-2 py-1 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
            />
            <button
              type="submit"
              className="px-3 py-1 rounded-md text-xs font-semibold bg-[var(--accent)] text-[var(--accent-fg)] shrink-0"
            >
              Yadda Saxla
            </button>
          </form>
        )}

        {/* Single-Row DJ Knobs Strip: Preamp, Alçaq Tezlik, Yüksək Tezlik */}
        <div className="bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-xl py-1 px-2 shrink-0">
          <FitSingleRow gapPx={12} minScale={0.22}>
            <div className="w-full flex items-center justify-around gap-4">
              <RotaryKnob
                label="Preamp"
                value={preamp}
                min={-10}
                max={10}
                step={0.1}
                defaultValue={0}
                size={46}
                onChange={(v) => onChangePreamp(clampBandDb(v))}
              />
              <RotaryKnob
                label="Alçaq Tezlik"
                value={lowGain}
                min={-10}
                max={10}
                step={0.1}
                defaultValue={0}
                size={46}
                onChange={(v) => onChangeLowGain(clampBandDb(v))}
              />
              <RotaryKnob
                label="Yüksək Tezlik"
                value={highGain}
                min={-10}
                max={10}
                step={0.1}
                defaultValue={0}
                size={46}
                onChange={(v) => onChangeHighGain(clampBandDb(v))}
              />
            </div>
          </FitSingleRow>
        </div>

        {/* Full-Area Zero-Scroll Proportionally Scaled EQ Band Matrix */}
        <div ref={matrixWrapRef} className="flex-1 min-h-0 w-full overflow-hidden relative">
          <div
            style={{
              width: `${scaledInnerW}px`,
              height: `${scaledInnerH}px`,
              transform: matrixScale < 1 ? `scale(${matrixScale})` : undefined,
              transformOrigin: 'top left',
              display: 'grid',
              gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
              gap: cols === 32 ? '2px' : '4px',
            }}
          >
            {frequencies.map((hz, idx) => {
              const rawVal = gains[idx] ?? 0;
              const val = clampBandDb(rawVal);
              return (
                <div
                  key={`${bandCount}-${hz}-${idx}`}
                  className={`flex flex-col items-center justify-between bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-md min-w-0 min-h-0 ${
                    compactRow ? 'py-0.5 px-0.5 gap-0.5' : 'py-1 px-0.5 gap-1'
                  }`}
                >
                  <button
                    type="button"
                    onDoubleClick={() => onChangeBandGain(idx, 0)}
                    title="2x klik = 0.0 dB sıfırla"
                    className={`font-semibold text-[var(--accent)] tabular-nums leading-none shrink-0 ${
                      cols === 32 ? 'text-[8px]' : 'text-[9px]'
                    }`}
                  >
                    {val > 0 ? `+${val.toFixed(1)}` : val.toFixed(1)}
                  </button>

                  <RepeatStepButton
                    direction={1}
                    compact={compactRow}
                    ariaLabel={`${formatEqFreq(hz)} Hz artır`}
                    onStep={() => onChangeBandGain(idx, clampBandDb((gainsRef.current[idx] ?? 0) + 0.1))}
                  />

                  <VerticalFader
                    value={val}
                    min={-10}
                    max={10}
                    step={0.1}
                    defaultValue={0}
                    compactHeight={compactRow}
                    showScale={!compactRow}
                    ariaLabel={`${formatEqFreq(hz)} Hz`}
                    onChange={(nextVal) => onChangeBandGain(idx, clampBandDb(nextVal))}
                  />

                  <RepeatStepButton
                    direction={-1}
                    compact={compactRow}
                    ariaLabel={`${formatEqFreq(hz)} Hz azalt`}
                    onStep={() => onChangeBandGain(idx, clampBandDb((gainsRef.current[idx] ?? 0) - 0.1))}
                  />

                  <span
                    className={`text-[var(--text-muted)] tabular-nums whitespace-nowrap leading-none shrink-0 ${
                      cols === 32 ? 'text-[7px]' : 'text-[8px]'
                    }`}
                  >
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
