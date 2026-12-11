import React, { useEffect, useMemo, useState } from 'react';
import { Mic, MicOff, Radio, RefreshCw, RotateCcw, Sparkles, X } from 'lucide-react';
import { DjCrossfader } from './ui/DjCrossfader';
import { FitSingleRow } from './ui/FitSingleRow';
import { HardwareBankSelector, HardwareSwitchPad, HardwareToggleGroup } from './ui/HardwareToggleControl';
import { RotaryKnob } from './ui/RotaryKnob';
import type {
  MicSettings,
  SynthPattern,
  SynthScale,
  SynthSettings,
} from '../types/visualizer';

interface ExtrasPanelProps {
  synthRunning: boolean;
  micRunning: boolean;
  synthSettings: SynthSettings;
  micSettings: MicSettings;
  onToggleSynth: () => void;
  onUpdateSynth: (next: SynthSettings) => void;
  onToggleMic: () => void;
  onUpdateMic: (next: MicSettings) => void;
  onResetExtras: () => void;
  onClose: () => void;
}

export const ExtrasPanel: React.FC<ExtrasPanelProps> = ({
  synthRunning,
  micRunning,
  synthSettings,
  micSettings,
  onToggleSynth,
  onUpdateSynth,
  onToggleMic,
  onUpdateMic,
  onResetExtras,
  onClose,
}) => {
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);

  const loadDevices = async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return;
    try {
      const list = await navigator.mediaDevices.enumerateDevices();
      setDevices(list.filter((d) => d.kind === 'audioinput'));
    } catch {
      // ignore permission restrictions
    }
  };

  useEffect(() => {
    void loadDevices();
  }, [micRunning]);

  const deviceOptions = useMemo(
    () => [
      { value: 'default', label: 'Sistem Default Mikrofonu', badge: 'SYS' },
      ...devices.map((d, idx) => ({
        value: d.deviceId || `mic-${idx}`,
        label: d.label || `Mikrofon #${idx + 1}`,
        badge: `IN ${idx + 1}`,
      })),
    ],
    [devices]
  );

  return (
    <section
      aria-label="Əlavə audio mənbələri (Sintezator və Mikrofon)"
      className="h-full flex flex-col bg-[var(--bg-canvas)] overflow-y-auto p-2 sm:p-4"
    >
      <div className="max-w-5xl w-full mx-auto bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-3 sm:p-5 flex flex-col gap-4">
        {/* Universal Single-Row Header: [Icon + Title] ... [Sıfırla] [X] */}
        <div className="pb-3 border-b border-[var(--border-subtle)]">
          <FitSingleRow gapPx={8} minScale={0.2}>
            <div className="w-full flex items-center justify-between gap-2 whitespace-nowrap">
              <div className="flex items-center gap-2 shrink-0">
                <Sparkles className="w-4 h-4 text-[var(--accent)] shrink-0" />
                <h2 className="text-sm sm:text-base font-bold text-[var(--text-primary)]">
                  Əlavə — Sintezator & Mikrofon Tənzimləmələri
                </h2>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={onResetExtras}
                  title="Sintezator və mikrofon ayarlarını sıfırla"
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-[var(--accent-soft)] hover:bg-[var(--accent)] text-[var(--accent)] hover:text-[var(--accent-fg)] border border-[var(--accent)]/45 hover:border-[var(--accent)] transition-colors flex items-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Sıfırla</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Əlavə panelini bağla"
                  title="Bağla"
                  className="p-1.5 rounded-lg bg-rose-600/15 hover:bg-rose-600 text-rose-500 hover:text-white border border-rose-500/45 hover:border-rose-500 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </FitSingleRow>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
          {/* Synthesizer Card */}
          <div className="bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-bold text-sm text-[var(--text-primary)]">
                <Radio className="w-4 h-4 text-[var(--accent)]" />
                <span>Daxili Groove Sintezator</span>
              </div>
              <button
                type="button"
                onClick={onToggleSynth}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                  synthRunning
                    ? 'bg-rose-600 text-white'
                    : 'bg-[var(--accent)] text-[var(--accent-fg)]'
                }`}
              >
                {synthRunning ? 'Dayandır' : 'İşə Sal'}
              </button>
            </div>

            <div className="space-y-2.5">
              <div>
                <div className="text-[11px] text-[var(--text-muted)] mb-1">Ritm Şablonu</div>
                <HardwareToggleGroup<SynthPattern>
                  ariaLabel="Ritm şablonu"
                  value={synthSettings.pattern}
                  onChange={(v) => onUpdateSynth({ ...synthSettings, pattern: v })}
                  options={[
                    { value: 'four-on-floor', label: '4/4 Club' },
                    { value: 'breakbeat', label: 'Break' },
                    { value: 'acid-arp', label: 'Acid Arp' },
                    { value: 'dub-bass', label: 'Dub Bass' },
                    { value: 'ambient-pulse', label: 'Ambient' },
                  ]}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <div className="text-[11px] text-[var(--text-muted)] mb-1">Dalğa Forması</div>
                  <HardwareToggleGroup<OscillatorType>
                    ariaLabel="Dalğa forması"
                    value={synthSettings.waveform}
                    onChange={(v) => onUpdateSynth({ ...synthSettings, waveform: v })}
                    options={[
                      { value: 'sawtooth', label: 'Saw' },
                      { value: 'square', label: 'Sqr' },
                      { value: 'triangle', label: 'Tri' },
                      { value: 'sine', label: 'Sin' },
                    ]}
                  />
                </div>

                <div>
                  <div className="text-[11px] text-[var(--text-muted)] mb-1">Musiqi Qamması</div>
                  <HardwareToggleGroup<SynthScale>
                    ariaLabel="Musiqi qamması"
                    value={synthSettings.scale}
                    onChange={(v) => onUpdateSynth({ ...synthSettings, scale: v })}
                    options={[
                      { value: 'minor', label: 'Minor' },
                      { value: 'dorian', label: 'Dorian' },
                      { value: 'pentatonic', label: 'Penta' },
                      { value: 'phrygian', label: 'Phryg' },
                    ]}
                  />
                </div>
              </div>

              <DjCrossfader
                label="Temp (BPM)"
                value={synthSettings.bpm}
                min={60}
                max={190}
                step={1}
                defaultValue={124}
                unit="BPM"
                onChange={(v) => onUpdateSynth({ ...synthSettings, bpm: Math.round(v) })}
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
              <RotaryKnob
                label="Cutoff"
                value={synthSettings.cutoff}
                min={150}
                max={7500}
                step={50}
                defaultValue={1800}
                unit="Hz"
                bipolar={false}
                size={52}
                formatValue={(v) => `${Math.round(v)} Hz`}
                onChange={(v) => onUpdateSynth({ ...synthSettings, cutoff: v })}
              />
              <RotaryKnob
                label="Rezonans (Q)"
                value={synthSettings.resonance}
                min={0.5}
                max={15}
                step={0.5}
                defaultValue={3.5}
                unit=""
                bipolar={false}
                size={52}
                onChange={(v) => onUpdateSynth({ ...synthSettings, resonance: v })}
              />
              <RotaryKnob
                label="Sub-Bass"
                value={Math.round(synthSettings.subLevel * 100)}
                min={0}
                max={100}
                step={2}
                defaultValue={65}
                unit="%"
                bipolar={false}
                size={52}
                onChange={(v) => onUpdateSynth({ ...synthSettings, subLevel: v / 100 })}
              />
              <RotaryKnob
                label="Swing"
                value={Math.round(synthSettings.swing * 100)}
                min={0}
                max={45}
                step={1}
                defaultValue={0}
                unit="%"
                bipolar={false}
                size={52}
                onChange={(v) => onUpdateSynth({ ...synthSettings, swing: v / 100 })}
              />
            </div>
          </div>

          {/* Microphone Card */}
          <div className="bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-bold text-sm text-[var(--text-primary)]">
                {micRunning ? (
                  <MicOff className="w-4 h-4 text-rose-500" />
                ) : (
                  <Mic className="w-4 h-4 text-[var(--accent)]" />
                )}
                <span>Mikrofon & Line-In Girişi</span>
              </div>
              <button
                type="button"
                onClick={onToggleMic}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                  micRunning
                    ? 'bg-rose-600 text-white'
                    : 'bg-[var(--accent)] text-[var(--accent-fg)]'
                }`}
              >
                {micRunning ? 'Bağla' : 'Mikrofonu Aç'}
              </button>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] text-[var(--text-muted)]">Giriş Cihazı</span>
                <button
                  type="button"
                  onClick={() => void loadDevices()}
                  className="text-[11px] text-[var(--accent)] flex items-center gap-1 hover:underline"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Yenilə</span>
                </button>
              </div>
              <HardwareBankSelector
                ariaLabel="Mikrofon giriş cihazı"
                bankLabel="MIC IN"
                value={micSettings.deviceId}
                options={deviceOptions}
                onChange={(v) => onUpdateMic({ ...micSettings, deviceId: v })}
              />
            </div>

            <DjCrossfader
              label="Mikrofon Gücləndirməsi (Gain)"
              value={Math.round(micSettings.gain * 100)}
              unit="%"
              min={10}
              max={300}
              step={5}
              defaultValue={100}
              onChange={(v) => onUpdateMic({ ...micSettings, gain: v / 100 })}
            />

            <DjCrossfader
              label="Səs-küy Qapısı (Noise Gate)"
              value={micSettings.noiseGateDb}
              unit="dB"
              min={-80}
              max={-10}
              step={1}
              defaultValue={-55}
              onChange={(v) => onUpdateMic({ ...micSettings, noiseGateDb: v })}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              <HardwareSwitchPad
                active={micSettings.echoCancellation}
                label="Exo Ləğvi (AEC)"
                onToggle={() =>
                  onUpdateMic({ ...micSettings, echoCancellation: !micSettings.echoCancellation })
                }
              />

              <HardwareSwitchPad
                active={micSettings.noiseSuppression}
                label="Küy Azaltma (NS)"
                onToggle={() =>
                  onUpdateMic({ ...micSettings, noiseSuppression: !micSettings.noiseSuppression })
                }
              />

              <HardwareSwitchPad
                active={micSettings.autoGainControl}
                label="Avto Gain (AGC)"
                onToggle={() =>
                  onUpdateMic({ ...micSettings, autoGainControl: !micSettings.autoGainControl })
                }
              />

              <HardwareSwitchPad
                active={micSettings.monitorToSpeakers}
                label="Dinamikə Ver"
                title="Qulaqlıq olmadan aktiv etmək akustik əks-səda (feedback) yarada bilər"
                onToggle={() =>
                  onUpdateMic({ ...micSettings, monitorToSpeakers: !micSettings.monitorToSpeakers })
                }
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
