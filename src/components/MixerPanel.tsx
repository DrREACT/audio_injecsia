import React from 'react';
import { AudioWaveform, RotateCcw, Volume2, VolumeX, X } from 'lucide-react';
import type { MixerState } from '../types/visualizer';

interface MixerPanelProps {
  mixer: MixerState;
  vuLeft: number;
  vuRight: number;
  onUpdateMixer: (partial: Partial<MixerState>) => void;
  onResetMixer: () => void;
  onClose: () => void;
}

export const MixerPanel: React.FC<MixerPanelProps> = ({
  mixer,
  vuLeft,
  vuRight,
  onUpdateMixer,
  onResetMixer,
  onClose,
}) => {
  return (
    <section
      aria-label="Mikşer paneli"
      className="h-full flex flex-col bg-[var(--bg-canvas)] overflow-y-auto p-2 sm:p-4 lg:p-6"
    >
      <div className="max-w-7xl w-full mx-auto bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-3 sm:p-5 flex flex-col gap-5">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2">
            <AudioWaveform className="w-4 h-4 text-[var(--accent)] shrink-0" />
            <h2 className="text-sm sm:text-base font-bold text-[var(--text-primary)]">
              Pro Audio Mikşer & DSP Prosessoru
            </h2>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onResetMixer}
              className="px-2.5 py-1 rounded-lg text-xs font-medium bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-subtle)] hover:border-[var(--accent)] flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sıfırla</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Mikşeri bağla"
              className="p-1.5 rounded-lg bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Live L/R Stereo VU Meters */}
        <div className="bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-xl p-3 space-y-2">
          <div className="flex items-center gap-2 text-xs">
            <span className="w-8 font-semibold text-[var(--text-muted)]">SOL</span>
            <div className="flex-1 h-2.5 bg-[var(--bg-elevated)] rounded-full overflow-hidden">
              <div
                className="h-full bg-[var(--accent)] transition-all duration-75"
                style={{ width: `${Math.min(100, Math.round(vuLeft * 100))}%` }}
              />
            </div>
            <span className="w-10 text-right tabular-nums text-[var(--text-secondary)]">
              {Math.round(vuLeft * 100)}%
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="w-8 font-semibold text-[var(--text-muted)]">SAĞ</span>
            <div className="flex-1 h-2.5 bg-[var(--bg-elevated)] rounded-full overflow-hidden">
              <div
                className="h-full bg-[var(--accent)] transition-all duration-75"
                style={{ width: `${Math.min(100, Math.round(vuRight * 100))}%` }}
              />
            </div>
            <span className="w-10 text-right tabular-nums text-[var(--text-secondary)]">
              {Math.round(vuRight * 100)}%
            </span>
          </div>
        </div>

        {/* Grid of Mixer Sections */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 text-xs">
          {/* 1. Master & Channels */}
          <div className="bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-xl p-3.5 space-y-3">
            <div className="flex items-center justify-between font-semibold text-[var(--text-primary)]">
              <span>Əsas Çıxış & Mənbələr</span>
              <button
                type="button"
                onClick={() => onUpdateMixer({ muted: !mixer.muted })}
                className="p-1 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)]"
                aria-label={mixer.muted ? 'Səsi aç' : 'Səsi kəs'}
              >
                {mixer.muted ? (
                  <VolumeX className="w-3.5 h-3.5 text-rose-500" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5 text-[var(--accent)]" />
                )}
              </button>
            </div>

            <MixerSlider
              label="Master Səs"
              value={Math.round(mixer.masterVolume * 100)}
              unit="%"
              min={0}
              max={100}
              step={1}
              onChange={(v) => onUpdateMixer({ masterVolume: v / 100, muted: v === 0 })}
            />
            <MixerSlider
              label="Giriş Trim (Gain)"
              value={mixer.inputTrim}
              unit="x"
              min={0.2}
              max={2.0}
              step={0.05}
              onChange={(v) => onUpdateMixer({ inputTrim: v })}
            />
            <MixerSlider
              label="Audio Fayl Kanalı"
              value={Math.round(mixer.fileLevel * 100)}
              unit="%"
              min={0}
              max={150}
              step={1}
              onChange={(v) => onUpdateMixer({ fileLevel: v / 100 })}
            />
            <MixerSlider
              label="Sintezator Kanalı"
              value={Math.round(mixer.synthLevel * 100)}
              unit="%"
              min={0}
              max={150}
              step={1}
              onChange={(v) => onUpdateMixer({ synthLevel: v / 100 })}
            />
            <MixerSlider
              label="Mikrofon Kanalı"
              value={Math.round(mixer.micLevel * 100)}
              unit="%"
              min={0}
              max={150}
              step={1}
              onChange={(v) => onUpdateMixer({ micLevel: v / 100 })}
            />
          </div>

          {/* 2. Stereo Field & Transport Pitch/Crossfade */}
          <div className="bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-xl p-3.5 space-y-3">
            <div className="font-semibold text-[var(--text-primary)]">
              Stereo Sahə, Sürət & Keçid
            </div>

            <MixerSlider
              label="Balans (L / R)"
              value={Math.round(mixer.pan * 100)}
              unit="%"
              min={-100}
              max={100}
              step={2}
              onChange={(v) => onUpdateMixer({ pan: v / 100 })}
            />
            <MixerSlider
              label="Stereo Genişlik"
              value={Math.round(mixer.stereoWidth * 100)}
              unit="%"
              min={0}
              max={200}
              step={5}
              onChange={(v) => onUpdateMixer({ stereoWidth: v / 100 })}
            />
            <MixerSlider
              label="Oxutma Sürəti (Pitch)"
              value={mixer.playbackRate}
              unit="x"
              min={0.5}
              max={2.0}
              step={0.05}
              onChange={(v) => onUpdateMixer({ playbackRate: v })}
            />
            <MixerSlider
              label="Crossfade (Keçid)"
              value={mixer.crossfadeSec}
              unit="s"
              min={0}
              max={10}
              step={0.5}
              onChange={(v) => onUpdateMixer({ crossfadeSec: v })}
            />

            <div className="flex flex-wrap gap-2 pt-1">
              <label className="flex items-center gap-1.5 cursor-pointer bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-lg px-2.5 py-1.5">
                <input
                  type="checkbox"
                  checked={mixer.mono}
                  onChange={(e) => onUpdateMixer({ mono: e.target.checked })}
                  className="accent-[var(--accent)]"
                />
                <span>Mono</span>
              </label>

              <label className="flex items-center gap-1.5 cursor-pointer bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-lg px-2.5 py-1.5">
                <input
                  type="checkbox"
                  checked={mixer.swapLR}
                  onChange={(e) => onUpdateMixer({ swapLR: e.target.checked })}
                  className="accent-[var(--accent)]"
                />
                <span>L/R Dəyiş</span>
              </label>

              <label className="flex items-center gap-1.5 cursor-pointer bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-lg px-2.5 py-1.5">
                <input
                  type="checkbox"
                  checked={mixer.limiterEnabled}
                  onChange={(e) => onUpdateMixer({ limiterEnabled: e.target.checked })}
                  className="accent-[var(--accent)]"
                />
                <span>Limiter</span>
              </label>
            </div>
          </div>

          {/* 3. 3-Band DJ Isolator & Dynamics */}
          <div className="bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-xl p-3.5 space-y-3">
            <div className="font-semibold text-[var(--text-primary)]">
              DJ İzolyator & Kompressor
            </div>

            <MixerSlider
              label="Low Kill / Boost"
              value={mixer.isolatorLow}
              unit="dB"
              min={-24}
              max={12}
              step={0.5}
              onChange={(v) => onUpdateMixer({ isolatorLow: v })}
            />
            <MixerSlider
              label="Mid Kill / Boost"
              value={mixer.isolatorMid}
              unit="dB"
              min={-24}
              max={12}
              step={0.5}
              onChange={(v) => onUpdateMixer({ isolatorMid: v })}
            />
            <MixerSlider
              label="High Kill / Boost"
              value={mixer.isolatorHigh}
              unit="dB"
              min={-24}
              max={12}
              step={0.5}
              onChange={(v) => onUpdateMixer({ isolatorHigh: v })}
            />
            <MixerSlider
              label="Kompressor Həddi"
              value={mixer.compThreshold}
              unit="dB"
              min={-50}
              max={0}
              step={1}
              onChange={(v) => onUpdateMixer({ compThreshold: v })}
            />
            <MixerSlider
              label="Kompressor Nisbəti"
              value={mixer.compRatio}
              unit=":1"
              min={1}
              max={20}
              step={0.5}
              onChange={(v) => onUpdateMixer({ compRatio: v })}
            />
          </div>

          {/* 4. Reverb & Stereo Delay FX */}
          <div className="bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-xl p-3.5 space-y-3">
            <div className="font-semibold text-[var(--text-primary)]">
              Reverb (Exo) & Stereo Delay
            </div>

            <MixerSlider
              label="Reverb (Məkan) Miksi"
              value={Math.round(mixer.reverbMix * 100)}
              unit="%"
              min={0}
              max={100}
              step={1}
              onChange={(v) => onUpdateMixer({ reverbMix: v / 100 })}
            />
            <MixerSlider
              label="Reverb Sönməsi (Decay)"
              value={mixer.reverbDecay}
              unit="s"
              min={0.3}
              max={4.0}
              step={0.1}
              onChange={(v) => onUpdateMixer({ reverbDecay: v })}
            />
            <MixerSlider
              label="Delay (Əks-səda) Miksi"
              value={Math.round(mixer.delayMix * 100)}
              unit="%"
              min={0}
              max={100}
              step={1}
              onChange={(v) => onUpdateMixer({ delayMix: v / 100 })}
            />
            <MixerSlider
              label="Delay Vaxtı"
              value={mixer.delayTimeMs}
              unit="ms"
              min={40}
              max={900}
              step={10}
              onChange={(v) => onUpdateMixer({ delayTimeMs: v })}
            />
            <MixerSlider
              label="Delay Geri Qayıtma"
              value={Math.round(mixer.delayFeedback * 100)}
              unit="%"
              min={0}
              max={85}
              step={1}
              onChange={(v) => onUpdateMixer({ delayFeedback: v / 100 })}
            />
          </div>
        </div>
      </div>
    </section>
  );
};

interface MixerSliderProps {
  label: string;
  value: number;
  unit: string;
  min: number;
  max: number;
  step: number;
  onChange: (val: number) => void;
}

const MixerSlider: React.FC<MixerSliderProps> = ({
  label,
  value,
  unit,
  min,
  max,
  step,
  onChange,
}) => (
  <div className="space-y-1">
    <div className="flex justify-between gap-2">
      <span className="text-[var(--text-secondary)] truncate">{label}</span>
      <span className="font-semibold text-[var(--accent)] tabular-nums shrink-0">
        {Number.isInteger(step) ? value : value.toFixed(2)} {unit}
      </span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="studio-range w-full"
    />
  </div>
);
