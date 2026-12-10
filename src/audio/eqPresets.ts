import type { EqBandCount, EqPresetItem } from '../types/visualizer';
import { EQ_PRESETS_16 } from './eqPresets16';
import { EQ_PRESETS_32 } from './eqPresets32';
import { EQ_PRESETS_64 } from './eqPresets64';

export interface EqBandPresetEntry {
  id: string;
  name: string;
  preamp: number;
  lowGain: number;
  highGain: number;
  bands: number[];
}

/**
 * Generates logarithmically spaced center frequencies from 5 Hz to 20,000 Hz.
 */
export function generateEqFrequencies(bandCount: EqBandCount): number[] {
  const minFreq = 5;
  const maxFreq = 20000;
  const freqs: number[] = [];
  for (let i = 0; i < bandCount; i++) {
    const t = i / (bandCount - 1);
    const hz = minFreq * Math.pow(maxFreq / minFreq, t);
    if (hz < 20) {
      freqs.push(Math.round(hz * 10) / 10);
    } else if (hz < 1000) {
      freqs.push(Math.round(hz));
    } else {
      freqs.push(Math.round(hz / 10) * 10);
    }
  }
  return freqs;
}

export function formatEqFreq(hz: number): string {
  if (hz >= 1000) {
    const k = hz / 1000;
    return Number.isInteger(k) ? `${k}k` : `${k.toFixed(1)}k`;
  }
  return `${hz}`;
}

const map16 = new Map(EQ_PRESETS_16.map((p) => [p.id, p]));
const map32 = new Map(EQ_PRESETS_32.map((p) => [p.id, p]));
const map64 = new Map(EQ_PRESETS_64.map((p) => [p.id, p]));

export const BUILTIN_EQ_PRESETS: EqPresetItem[] = EQ_PRESETS_32.map((p32) => {
  const p16 = map16.get(p32.id) || p32;
  const p64 = map64.get(p32.id) || p32;
  return {
    id: p32.id,
    name: p32.name,
    preamp: p32.preamp,
    preamp16: p16.preamp,
    preamp32: p32.preamp,
    preamp64: p64.preamp,
    lowGain: p32.lowGain,
    highGain: p32.highGain,
    bands16: [...p16.bands],
    bands32: [...p32.bands],
    bands64: [...p64.bands],
  };
});

export function getPresetBandsForCount(preset: EqPresetItem, count: EqBandCount): number[] {
  if (count === 16) return [...preset.bands16];
  if (count === 64) return [...preset.bands64];
  return [...preset.bands32];
}

export function getPresetPreampForCount(preset: EqPresetItem, count: EqBandCount): number {
  if (count === 16) return preset.preamp16 ?? preset.preamp;
  if (count === 64) return preset.preamp64 ?? preset.preamp;
  return preset.preamp32 ?? preset.preamp;
}
