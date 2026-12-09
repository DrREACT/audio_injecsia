import React, { useMemo } from 'react';
import { AudioWaveform, RotateCcw, Volume2, VolumeX, X } from 'lucide-react';
import { DEFAULT_MIXER_STATE } from '../audio/AudioEngine';
import { CustomSelect } from './ui/CustomSelect';
import { RotaryKnob } from './ui/RotaryKnob';
import type { ChannelRoutingMode, MixerState } from '../types/visualizer';

interface MixerPresetDef {
  id: string;
  name: string;
  values: Partial<MixerState>;
}

export const MIXER_PRESETS: MixerPresetDef[] = [
  { id: 'mx-clean', name: 'Standart (Saf / Təmiz)', values: { ...DEFAULT_MIXER_STATE } },
  {
    id: 'mx-dj-club',
    name: 'DJ Club Punch',
    values: {
      subBassEnhance: 4.5,
      clarityExciter: 3.0,
      stereoWidth: 1.25,
      compEnabled: true,
      compThreshold: -14,
      compRatio: 3.5,
      limiterEnabled: true,
    },
  },
  {
    id: 'mx-warm-master',
    name: 'Mastering Warmth',
    values: {
      subBassEnhance: 2.5,
      clarityExciter: 1.5,
      stereoWidth: 1.15,
      compEnabled: true,
      compThreshold: -18,
      compRatio: 2.2,
      compAttackMs: 18,
      compReleaseMs: 260,
      compMakeupDb: 2.0,
      limiterEnabled: true,
    },
  },
  {
    id: 'mx-slow-reverb',
    name: 'Slowed + Reverb (-2 ST)',
    values: {
      playbackRate: 0.86,
      preservesPitch: true,
      pitchSemitones: -2,
      reverbMix: 0.42,
      reverbDecay: 2.8,
      subBassEnhance: 2.0,
    },
  },
  {
    id: 'mx-nightcore',
    name: 'Nightcore (+3 ST / 1.18x)',
    values: {
      playbackRate: 1.18,
      preservesPitch: true,
      pitchSemitones: 3,
      clarityExciter: 2.5,
    },
  },
  {
    id: 'mx-vinyl',
    name: 'Vinyl Turntable (Sürət + Ton Bağlı)',
    values: {
      playbackRate: 0.94,
      preservesPitch: false,
      pitchSemitones: 0,
      subBassEnhance: 2.0,
      clarityExciter: -1.5,
    },
  },
  {
    id: 'mx-wide-arena',
    name: 'Wide Arena (Geniş Səhnə)',
    values: {
      stereoWidth: 1.65,
      reverbMix: 0.28,
      reverbDecay: 2.4,
      delayMix: 0.14,
      delayTimeMs: 320,
    },
  },
  {
    id: 'mx-broadcast',
    name: 'Radio Broadcast',
    values: {
      compEnabled: true,
      compThreshold: -22,
      compRatio: 5.5,
      compAttackMs: 6,
      compReleaseMs: 160,
      compMakeupDb: 4.5,
      limiterEnabled: true,
    },
  },
];

interface MixerPanelProps {
  mixer: MixerState;
  activeMixerPresetId: string;
  vuLeft: number;
  vuRight: number;
  peakDbL: number;
  peakDbR: number;
  onUpdateMixer: (partial: Partial<MixerState>) => void;
  onSelectMixerPreset: (presetId: string, values: Partial<MixerState>) => void;
  onResetMixer: () => void;
  onClose: () => void;
}

export const MixerPanel: React.FC<MixerPanelProps> = ({
  mixer,
  activeMixerPresetId,
  vuLeft,
  vuRight,
  peakDbL,
  peakDbR,
  onUpdateMixer,
  onSelectMixerPreset,
  onResetMixer,
  onClose,
}) => {
  const presetOptions = useMemo(() => {
    const base = MIXER_PRESETS.map((p) => ({ value: p.id, label: p.name }));
    return activeMixerPresetId === 'custom'
      ? [{ value: 'custom', label: 'Fərdi Mikşer Ayarları' }, ...base]
      : base;
  }, [activeMixerPresetId]);

  const channelOptions: { value: ChannelRoutingMode; label: string }[] = [
    { value: 'stereo', label: 'Stereo (Standart)' },
    { value: 'mono', label: 'Mono (L+R Cəmi)' },
    { value: 'swap', label: 'L / R Kanalları Dəyiş' },
    { value: 'left-only', label: 'Yalnız Sol Kanal (L)' },
    { value: 'right-only', label: 'Yalnız Sağ Kanal (R)' },
  ];

  const isClipL = peakDbL >= -0.5;
  const isClipR = peakDbR >= -0.5;

  return (
    <section
      aria-label="Mikşer paneli"
      className="h-full flex flex-col bg-[var(--bg-canvas)] overflow-y-auto p-2 sm:p-4"
    >
      <div className="max-w-[1600px] w-full mx-auto bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-3 sm:p-5 flex flex-col gap-4">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2 min-w-0">
            <AudioWaveform className="w-4 h-4 text-[var(--accent)] shrink-0" />
            <h2 className="text-sm sm:text-base font-bold text-[var(--text-primary)] truncate">
              Pro Audio Mikşer & DSP Prosessoru
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <div className="w-48 sm:w-56">
              <CustomSelect
                ariaLabel="Mikşer preseti"
                value={activeMixerPresetId}
                options={presetOptions}
                compact
                onChange={(id) => {
                  const found = MIXER_PRESETS.find((p) => p.id === id);
                  if (found) onSelectMixerPreset(found.id, found.values);
                }}
              />
            </div>

            <button
              type="button"
              onClick={onResetMixer}
              title="Mikşeri sıfırla"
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

        {/* Live L/R Stereo VU & dBFS Peak Meters */}
        <div className="bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-xl p-3 space-y-2">
          <div className="flex items-center gap-2 text-xs">
            <span className="w-8 font-semibold text-[var(--text-muted)]">SOL</span>
            <div className="flex-1 h-2.5 bg-[var(--bg-elevated)] rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-75 ${isClipL ? 'bg-rose-500' : 'bg-[var(--accent)]'}`}
                style={{ width: `${Math.min(100, Math.round(vuLeft * 100))}%` }}
              />
            </div>
            <span className={`w-16 text-right tabular-nums text-[11px] ${isClipL ? 'text-rose-500 font-bold' : 'text-[var(--text-secondary)]'}`}>
              {peakDbL.toFixed(1)} dB
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="w-8 font-semibold text-[var(--text-muted)]">SAĞ</span>
            <div className="flex-1 h-2.5 bg-[var(--bg-elevated)] rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-75 ${isClipR ? 'bg-rose-500' : 'bg-[var(--accent)]'}`}
                style={{ width: `${Math.min(100, Math.round(vuRight * 100))}%` }}
              />
            </div>
            <span className={`w-16 text-right tabular-nums text-[11px] ${isClipR ? 'text-rose-500 font-bold' : 'text-[var(--text-secondary)]'}`}>
              {peakDbR.toFixed(1)} dB
            </span>
          </div>
        </div>

        {/* 6 Pro Mixer Modules Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 text-xs">
          {/* 1. Master & Source Channel Levels */}
          <div className="bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-xl p-3.5 space-y-3">
            <div className="flex items-center justify-between font-semibold text-[var(--text-primary)]">
              <span>1. Əsas Çıxış & Mənbə Kanalları</span>
              <button
                type="button"
                onClick={() => onUpdateMixer({ muted: !mixer.muted })}
                className="p-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)]"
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
              label="Giriş Trim (Input Gain)"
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

          {/* 2. Temp (Tempo) & Tonallıq (Pitch / Key) & Crossfade */}
          <div className="bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-xl p-3.5 space-y-3">
            <div className="font-semibold text-[var(--text-primary)]">
              2. Temp, Tonallıq (Pitch) & Crossfade
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <RotaryKnob
                label="Temp (Sürət)"
                value={mixer.playbackRate}
                min={0.5}
                max={2.0}
                step={0.01}
                defaultValue={1.0}
                bipolar={false}
                size={56}
                formatValue={(v) => `${v.toFixed(2)}x`}
                onChange={(v) => onUpdateMixer({ playbackRate: v })}
              />
              <RotaryKnob
                label="Tonallıq (Yarımton)"
                value={mixer.pitchSemitones}
                min={-12}
                max={12}
                step={1}
                defaultValue={0}
                unit="ST"
                size={56}
                onChange={(v) => onUpdateMixer({ pitchSemitones: Math.round(v) })}
              />
            </div>

            <MixerSlider
              label="İncə Tonallıq (Fine Tune)"
              value={mixer.pitchFineCents}
              unit="cent"
              min={-50}
              max={50}
              step={1}
              onChange={(v) => onUpdateMixer({ pitchFineCents: v })}
            />

            <MixerSlider
              label="Crossfade (Treklər arası)"
              value={mixer.crossfadeSec}
              unit="s"
              min={0}
              max={10}
              step={0.5}
              onChange={(v) => onUpdateMixer({ crossfadeSec: v })}
            />

            <label className="flex items-center justify-between bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg px-3 py-2 cursor-pointer">
              <span>Temp dəyişəndə tonallığı qoru</span>
              <input
                type="checkbox"
                checked={mixer.preservesPitch}
                onChange={(e) => onUpdateMixer({ preservesPitch: e.target.checked })}
                className="accent-[var(--accent)]"
              />
            </label>
          </div>

          {/* 3. DJ Sweep Filter & Sub/Clarity Enhancers */}
          <div className="bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-xl p-3.5 space-y-3">
            <div className="font-semibold text-[var(--text-primary)]">
              3. DJ Filtr & Ton Gücləndirici
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1">
              <RotaryKnob
                label="DJ LPF / HPF"
                value={Math.round(mixer.djFilter * 100)}
                min={-100}
                max={100}
                step={2}
                defaultValue={0}
                size={54}
                formatValue={(v) =>
                  Math.abs(v) <= 2 ? 'OFF' : v < 0 ? `LPF ${Math.abs(v)}%` : `HPF ${v}%`
                }
                onChange={(v) => onUpdateMixer({ djFilter: v / 100 })}
              />
              <RotaryKnob
                label="Sub-Bass (55Hz)"
                value={mixer.subBassEnhance}
                min={0}
                max={12}
                step={0.5}
                defaultValue={0}
                unit="dB"
                bipolar={false}
                size={54}
                onChange={(v) => onUpdateMixer({ subBassEnhance: v })}
              />
              <RotaryKnob
                label="Aydınlıq (Air)"
                value={mixer.clarityExciter}
                min={-6}
                max={12}
                step={0.5}
                defaultValue={0}
                unit="dB"
                size={54}
                onChange={(v) => onUpdateMixer({ clarityExciter: v })}
              />
            </div>

            <MixerSlider
              label="DJ Filtr Rezonansı (Q)"
              value={mixer.djFilterQ}
              unit="Q"
              min={0.5}
              max={12}
              step={0.2}
              onChange={(v) => onUpdateMixer({ djFilterQ: v })}
            />
          </div>

          {/* 4. 3-Band DJ Isolator */}
          <div className="bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-xl p-3.5 space-y-3">
            <div className="font-semibold text-[var(--text-primary)]">
              4. 3-Band DJ İzolyator
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1">
              <RotaryKnob
                label="Low (Bas)"
                value={mixer.isolatorLow}
                min={-24}
                max={12}
                step={0.5}
                defaultValue={0}
                unit="dB"
                size={56}
                onChange={(v) => onUpdateMixer({ isolatorLow: v })}
              />
              <RotaryKnob
                label="Mid (Orta)"
                value={mixer.isolatorMid}
                min={-24}
                max={12}
                step={0.5}
                defaultValue={0}
                unit="dB"
                size={56}
                onChange={(v) => onUpdateMixer({ isolatorMid: v })}
              />
              <RotaryKnob
                label="High (Zil)"
                value={mixer.isolatorHigh}
                min={-24}
                max={12}
                step={0.5}
                defaultValue={0}
                unit="dB"
                size={56}
                onChange={(v) => onUpdateMixer({ isolatorHigh: v })}
              />
            </div>

            <div className="flex flex-wrap gap-1.5 pt-1">
              <button
                type="button"
                onClick={() =>
                  onUpdateMixer({ isolatorLow: mixer.isolatorLow <= -20 ? 0 : -24 })
                }
                className={`flex-1 py-1.5 rounded-lg font-semibold border ${
                  mixer.isolatorLow <= -20
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent'
                    : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                Kill Low
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateMixer({ isolatorMid: mixer.isolatorMid <= -20 ? 0 : -24 })
                }
                className={`flex-1 py-1.5 rounded-lg font-semibold border ${
                  mixer.isolatorMid <= -20
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent'
                    : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                Kill Mid
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateMixer({ isolatorHigh: mixer.isolatorHigh <= -20 ? 0 : -24 })
                }
                className={`flex-1 py-1.5 rounded-lg font-semibold border ${
                  mixer.isolatorHigh <= -20
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent'
                    : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                Kill High
              </button>
            </div>
          </div>

          {/* 5. Stereo Field, Channel Routing & Phase */}
          <div className="bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-xl p-3.5 space-y-3">
            <div className="font-semibold text-[var(--text-primary)]">
              5. Stereo Sahə, Kanal & Faza
            </div>

            <div>
              <label className="block text-[var(--text-muted)] mb-1">Kanal Yönləndirməsi</label>
              <CustomSelect
                ariaLabel="Kanal rejimi"
                value={mixer.channelMode}
                options={channelOptions}
                onChange={(v) => onUpdateMixer({ channelMode: v as ChannelRoutingMode })}
              />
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
              label="Stereo Genişlik (M/S)"
              value={Math.round(mixer.stereoWidth * 100)}
              unit="%"
              min={0}
              max={200}
              step={5}
              onChange={(v) => onUpdateMixer({ stereoWidth: v / 100 })}
            />

            <div className="grid grid-cols-2 gap-2">
              <label className="flex items-center justify-between bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg px-2.5 py-1.5 cursor-pointer">
                <span>Ø Sol Faza</span>
                <input
                  type="checkbox"
                  checked={mixer.invertPhaseL}
                  onChange={(e) => onUpdateMixer({ invertPhaseL: e.target.checked })}
                  className="accent-[var(--accent)]"
                />
              </label>
              <label className="flex items-center justify-between bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg px-2.5 py-1.5 cursor-pointer">
                <span>Ø Sağ Faza</span>
                <input
                  type="checkbox"
                  checked={mixer.invertPhaseR}
                  onChange={(e) => onUpdateMixer({ invertPhaseR: e.target.checked })}
                  className="accent-[var(--accent)]"
                />
              </label>
            </div>
          </div>

          {/* 6. Dynamics (Compressor + Limiter) & Reverb/Delay */}
          <div className="bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-xl p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[var(--text-primary)]">
                6. Dinamika & Məkan FX
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onUpdateMixer({ compEnabled: !mixer.compEnabled })}
                  className={`px-2 py-0.5 rounded text-[11px] font-semibold border ${
                    mixer.compEnabled
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent'
                      : 'bg-[var(--bg-surface)] text-[var(--text-muted)] border-[var(--border-subtle)]'
                  }`}
                >
                  Comp {mixer.compEnabled ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateMixer({ limiterEnabled: !mixer.limiterEnabled })}
                  className={`px-2 py-0.5 rounded text-[11px] font-semibold border ${
                    mixer.limiterEnabled
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent'
                      : 'bg-[var(--bg-surface)] text-[var(--text-muted)] border-[var(--border-subtle)]'
                  }`}
                >
                  Limit {mixer.limiterEnabled ? 'ON' : 'OFF'}
                </button>
              </div>
            </div>

            {mixer.compEnabled && (
              <div className="space-y-2 border-b border-[var(--border-subtle)] pb-2.5">
                <MixerSlider
                  label="Comp Həddi (Threshold)"
                  value={mixer.compThreshold}
                  unit="dB"
                  min={-50}
                  max={0}
                  step={1}
                  onChange={(v) => onUpdateMixer({ compThreshold: v })}
                />
                <MixerSlider
                  label="Comp Nisbəti (Ratio)"
                  value={mixer.compRatio}
                  unit=":1"
                  min={1}
                  max={20}
                  step={0.5}
                  onChange={(v) => onUpdateMixer({ compRatio: v })}
                />
                <div className="grid grid-cols-2 gap-2">
                  <MixerSlider
                    label="Attack"
                    value={mixer.compAttackMs}
                    unit="ms"
                    min={1}
                    max={100}
                    step={1}
                    onChange={(v) => onUpdateMixer({ compAttackMs: v })}
                  />
                  <MixerSlider
                    label="Release"
                    value={mixer.compReleaseMs}
                    unit="ms"
                    min={40}
                    max={800}
                    step={10}
                    onChange={(v) => onUpdateMixer({ compReleaseMs: v })}
                  />
                </div>
                <MixerSlider
                  label="Makeup Gain"
                  value={mixer.compMakeupDb}
                  unit="dB"
                  min={0}
                  max={18}
                  step={0.5}
                  onChange={(v) => onUpdateMixer({ compMakeupDb: v })}
                />
              </div>
            )}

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
              label="Reverb Sönməsi"
              value={mixer.reverbDecay}
              unit="s"
              min={0.3}
              max={4.0}
              step={0.1}
              onChange={(v) => onUpdateMixer({ reverbDecay: v })}
            />
            <MixerSlider
              label="Stereo Delay Miksi"
              value={Math.round(mixer.delayMix * 100)}
              unit="%"
              min={0}
              max={100}
              step={1}
              onChange={(v) => onUpdateMixer({ delayMix: v / 100 })}
            />
            <div className="grid grid-cols-2 gap-2">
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
                label="Feedback"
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
