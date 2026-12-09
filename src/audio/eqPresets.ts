import type { EqBandCount, EqPresetItem } from '../types/visualizer';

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

/**
 * Interpolates a 10-point spectral anchor curve (spanning 5Hz..20kHz) smoothly onto 16, 32, or 64 bands.
 */
function interpolateCurve(anchors10: number[], count: number): number[] {
  const out: number[] = [];
  const lastIdx = anchors10.length - 1;
  for (let i = 0; i < count; i++) {
    const pos = (i / (count - 1)) * lastIdx;
    const i0 = Math.floor(pos);
    const i1 = Math.min(lastIdx, i0 + 1);
    const frac = pos - i0;
    const mu = (1 - Math.cos(frac * Math.PI)) / 2;
    const val = anchors10[i0] * (1 - mu) + anchors10[i1] * mu;
    out.push(Math.round(val * 10) / 10);
  }
  return out;
}

interface EqAnchorDef {
  id: string;
  name: string;
  preamp?: number;
  lowGain?: number;
  highGain?: number;
  // 10 anchor points spanning 5Hz -> 20kHz
  curve: [number, number, number, number, number, number, number, number, number, number];
}

const RAW_PRESET_DEFS: EqAnchorDef[] = [
  { id: 'eq-flat', name: 'Flat (Düz)', curve: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  // Essential Classic Player Presets (Poweramp / Winamp / AIMP / jetAudio / Dolby)
  { id: 'eq-loudness', name: 'Loudness (Hi-Fi)', preamp: -1, lowGain: 2, highGain: 1.5, curve: [4.5, 6, 4.5, 2, -1.5, -2, 0.5, 3, 5, 4] },
  { id: 'eq-poweramp-sig', name: 'Poweramp Signature', preamp: -1.5, lowGain: 2, highGain: 1, curve: [5, 6.5, 4.5, 1.5, -1, 0.5, 2, 4, 5.5, 4] },
  { id: 'eq-v-shape', name: 'V-Shape Hi-Fi', preamp: -1.5, curve: [5, 6, 4, 0.5, -3, -2.5, 0.5, 3.5, 6, 5.5] },
  { id: 'eq-full-bass', name: 'Full Bass (Tam Bas)', preamp: -2, lowGain: 3, curve: [7, 7.5, 6.5, 4.5, 1, -1, -1.5, -1, 0, 0] },
  { id: 'eq-full-bass-treble', name: 'Full Bass & Treble', preamp: -2, lowGain: 2.5, highGain: 2.5, curve: [6, 6.5, 5, 1.5, -2.5, -2, 1.5, 4.5, 6.5, 6] },
  { id: 'eq-full-treble', name: 'Full Treble (Tam Zil)', preamp: -1, highGain: 3, curve: [-3, -3, -2, -1, 0, 1.5, 4, 6.5, 7.5, 7] },
  { id: 'eq-soft', name: 'Soft (Yumşaq)', curve: [1.5, 2, 1.5, 0.5, 0, -1, -1.5, -2, -2.5, -3] },
  { id: 'eq-soft-bass', name: 'Soft Bass', lowGain: 1.5, curve: [4, 4.5, 3.5, 1.5, 0, -0.5, -1, -1.5, -2, -2.5] },
  { id: 'eq-soft-treble', name: 'Soft Treble', highGain: 1.5, curve: [-1.5, -1, -0.5, 0, 0.5, 1.5, 2.5, 4, 4.5, 4] },
  { id: 'eq-live', name: 'Live (Canlı Səhnə)', curve: [-2, -1, 1.5, 2.5, 3, 3.5, 3, 2, 2.5, 2] },
  { id: 'eq-live-concert', name: 'Live Concert (Konsert)', curve: [2, 3.5, 2.5, 1, 0.5, 2, 3.5, 4, 3, 2] },
  { id: 'eq-hall', name: 'Concert Hall (Zal)', curve: [3, 4, 3, 1.5, 0, 1, 2.5, 3.5, 3, 2] },
  { id: 'eq-stadium', name: 'Stadium (Stadion)', preamp: -1, curve: [5, 5.5, 4, 2, 0.5, 2, 3.5, 4.5, 3.5, 2] },
  { id: 'eq-headphones', name: 'Headphones (Qulaqlıq)', curve: [2.5, 4, 3.5, 1.5, -0.5, 1, 2.5, 4, 5, 4.5] },
  { id: 'eq-iem', name: 'In-Ear Monitor (IEM)', curve: [2, 3.5, 2, 0.5, 0, 1.5, 2.5, 2, 3, 4] },
  { id: 'eq-studio-ref', name: 'Studio Reference', curve: [0, 0.5, 0.5, 0, 0, 0.5, 1, 1, 0.5, 0] },
  { id: 'eq-car-audio', name: 'Car Audio (Avtomobil)', preamp: -1.5, lowGain: 2, curve: [5.5, 6, 4.5, 1.5, -1.5, 0, 2, 4, 4.5, 3] },
  { id: 'eq-small-speakers', name: 'Small Speakers / Phone', preamp: -1, curve: [-6, -4, 1, 3.5, 3, 2.5, 3, 4, 3.5, 2] },
  { id: 'eq-presence', name: 'Presence (İştirak)', curve: [0, 0.5, 0, 0, 1, 3, 5, 4, 2.5, 1.5] },
  { id: 'eq-deep', name: 'Deep (Dərin)', lowGain: 2.5, curve: [6.5, 7, 5, 2, -1, -1.5, -1, 0.5, 1, 0.5] },
  { id: 'eq-bright', name: 'Bright & Crisp (Parlaq)', highGain: 2, curve: [-1, 0, 0, 0.5, 1, 2.5, 4.5, 6, 6.5, 6] },
  { id: 'eq-cinema', name: 'Cinema / Movie (Kino)', preamp: -1.5, lowGain: 2, curve: [6, 5.5, 3.5, 1, 1.5, 3.5, 3.5, 3, 4, 3.5] },
  { id: 'eq-gaming-fps', name: 'Gaming FPS (Addım Səsi)', curve: [-4, -3, -1, 1, 3, 5, 6, 5.5, 4, 2] },

  // Bass & Treble Utility Presets
  { id: 'eq-bass-boost', name: 'Bass Boost', lowGain: 2, curve: [5.5, 6.5, 6, 4.5, 2, 0, 0, 0.5, 1, 1] },
  { id: 'eq-sub-slam', name: 'Sub-Bass Slam (5Hz+)', lowGain: 3.5, preamp: -1.5, curve: [9, 8.5, 7, 4, 0, -1, 0, 1, 1.5, 1] },
  { id: 'eq-bass-cut', name: 'Bass Reducer', curve: [-6, -5.5, -4.5, -3, -1, 0, 0, 0.5, 1, 1] },
  { id: 'eq-treble-boost', name: 'Treble Boost', highGain: 2, curve: [0, 0, 0, 0, 0.5, 1.5, 3, 5, 6.5, 7] },
  { id: 'eq-treble-cut', name: 'Treble Reducer', curve: [0, 0, 0, 0.5, 0, -1, -2.5, -4.5, -6, -7] },

  // Genre Presets
  { id: 'eq-acoustic', name: 'Acoustic', curve: [1.5, 3, 2.5, 1, 1.5, 2, 2.5, 3.5, 3, 2] },
  { id: 'eq-alternative', name: 'Alternative', curve: [2.5, 3.5, 2, -0.5, -1.5, 1, 3, 4, 4.5, 3] },
  { id: 'eq-ambient', name: 'Ambient / Chill', curve: [2, 3, 2, 1, 0.5, 1, 2, 3, 4, 4.5] },
  { id: 'eq-blues', name: 'Blues', curve: [2, 3.5, 2.5, 1, 1.5, 2.5, 2, 1.5, 2.5, 3] },
  { id: 'eq-classical', name: 'Classical', curve: [2, 3, 2.5, 1, -0.5, -1, 0.5, 2.5, 3.5, 4] },
  { id: 'eq-club', name: 'Club', curve: [2, 4.5, 5, 3, 1, 1.5, 2.5, 3.5, 3, 2] },
  { id: 'eq-country', name: 'Country', curve: [1.5, 2.5, 2, 1, 1.5, 2, 2.5, 3, 2.5, 2] },
  { id: 'eq-dance', name: 'Dance', curve: [4, 6, 4.5, 1.5, -1, 1, 3, 4.5, 4, 2.5] },
  { id: 'eq-deep-house', name: 'Deep House', lowGain: 1.5, curve: [5, 6.5, 5, 2, -1.5, 0.5, 1.5, 3, 3.5, 2] },
  { id: 'eq-dnb', name: 'Drum & Bass', preamp: -1.5, lowGain: 2, curve: [6.5, 7, 5, 1.5, -1, 1, 3, 5, 5.5, 4] },
  { id: 'eq-dubstep', name: 'Dubstep', lowGain: 2.5, preamp: -1, curve: [7.5, 7, 5.5, 2, -2, -0.5, 2, 4.5, 5, 3] },
  { id: 'eq-edm', name: 'EDM Festival', curve: [5, 6, 4, 1, -1.5, 0.5, 2.5, 4.5, 5.5, 4] },
  { id: 'eq-electronic', name: 'Electronic', curve: [4, 5, 3, 0.5, -1.5, 1, 2.5, 4, 5, 4.5] },
  { id: 'eq-folk', name: 'Folk', curve: [1, 2, 1.5, 0.5, 1, 2.5, 3, 2, 1.5, 1] },
  { id: 'eq-funk', name: 'Funk & Groove', curve: [3, 4.5, 3.5, 1, -1, 1.5, 3.5, 3, 2.5, 2] },
  { id: 'eq-grunge', name: 'Grunge', curve: [3, 4, 2, -1, -2, 1, 3.5, 4, 3, 2] },
  { id: 'eq-hiphop', name: 'Hip-Hop', lowGain: 2, curve: [6.5, 6, 4.5, 2, -1, 0.5, 1.5, 2.5, 3.5, 2.5] },
  { id: 'eq-indie', name: 'Indie', curve: [1.5, 2.5, 1.5, 0.5, 0, 1.5, 3, 3.5, 3, 2] },
  { id: 'eq-jazz', name: 'Jazz', curve: [2, 3, 2, 1, -1, 1.5, 2.5, 2, 3, 3.5] },
  { id: 'eq-latin', name: 'Latin', curve: [3, 4, 2.5, 0, -1, 1.5, 3, 3.5, 4, 3.5] },
  { id: 'eq-lofi', name: 'Lo-Fi Chill', curve: [2.5, 4, 3, 1.5, 0.5, -1, -2, -3.5, -5, -6] },
  { id: 'eq-lounge', name: 'Lounge', curve: [-1.5, 1, 2.5, 2, 1, 1.5, 1, 0, 1.5, 2] },
  { id: 'eq-metal', name: 'Heavy Metal', curve: [3.5, 4.5, 3, -1, -3, -1.5, 2.5, 4.5, 5, 3.5] },
  { id: 'eq-new-age', name: 'New Age', curve: [1.5, 2.5, 2, 1, 0.5, 1, 2, 3, 4, 4.5] },
  { id: 'eq-orchestra', name: 'Orchestra', curve: [2.5, 3.5, 2, 0.5, 0, 1, 2, 3.5, 4, 4.5] },
  { id: 'eq-party', name: 'Party', curve: [4.5, 5, 3.5, 1, 0, 0.5, 1.5, 3, 4.5, 5] },
  { id: 'eq-phonk', name: 'Phonk / Drift', preamp: -1.5, lowGain: 2.5, curve: [7.5, 7, 5, 1, -1.5, 1.5, 3, 2.5, 1.5, 0.5] },
  { id: 'eq-piano', name: 'Piano Solo', curve: [1, 2.5, 2, 1.5, 2, 2.5, 3, 2.5, 2, 1.5] },
  { id: 'eq-pop', name: 'Pop', curve: [-1, 1.5, 3, 3.5, 2, 0, 1.5, 3, 3.5, 2] },
  { id: 'eq-psytrance', name: 'Psytrance', preamp: -1, curve: [5, 5.5, 3, -1, -2, 1, 3.5, 5.5, 6, 4.5] },
  { id: 'eq-punk', name: 'Punk Rock', curve: [2.5, 3.5, 2, 0, -1, 1.5, 4, 5, 4.5, 3] },
  { id: 'eq-rnb', name: 'R&B / Soul', curve: [4, 5.5, 4, 1.5, -1, 1, 2.5, 3, 3.5, 3] },
  { id: 'eq-reggae', name: 'Reggae / Dub', curve: [4.5, 5.5, 3, -1, -2, 1.5, 3, 3.5, 2.5, 1.5] },
  { id: 'eq-rock', name: 'Rock', curve: [3.5, 4.5, 2.5, -0.5, -2, 0.5, 2.5, 4, 4.5, 3.5] },
  { id: 'eq-soft-rock', name: 'Soft Rock', curve: [2, 2.5, 1.5, 0.5, -0.5, 1, 2.5, 3, 2.5, 2] },
  { id: 'eq-spoken', name: 'Spoken / Podcast', curve: [-5, -4, -2, 0.5, 3, 4.5, 4, 2, -1, -2] },
  { id: 'eq-synthwave', name: 'Synthwave / Retro', curve: [3.5, 5, 3.5, 1, -0.5, 1.5, 3.5, 4.5, 4, 3] },
  { id: 'eq-techno', name: 'Techno', lowGain: 1.5, curve: [5.5, 6, 4, 1, -1.5, 1, 3, 4.5, 5, 4] },
  { id: 'eq-trance', name: 'Trance', curve: [4, 5, 3.5, 0.5, -1, 1.5, 3.5, 5, 5.5, 4.5] },
  { id: 'eq-trap', name: 'Trap / 808', preamp: -2, lowGain: 3, curve: [8, 7.5, 5.5, 1.5, -1.5, 0, 2, 4, 5, 3.5] },
  { id: 'eq-vocal', name: 'Vocal Clarity', curve: [-3, -2, -1, 1, 3.5, 5, 4.5, 2.5, 1, 0] },
  { id: 'eq-warm', name: 'Warm Vintage', curve: [2.5, 4, 3.5, 2, 1, 0, -1, -2, -3, -3.5] },
  { id: 'eq-late-night', name: 'Late Night', preamp: -2, curve: [-2, 1.5, 2.5, 2, 1.5, 2, 2, 1, 0.5, 0] },
];

export const BUILTIN_EQ_PRESETS: EqPresetItem[] = RAW_PRESET_DEFS.map((def) => ({
  id: def.id,
  name: def.name,
  preamp: def.preamp ?? 0,
  lowGain: def.lowGain ?? 0,
  highGain: def.highGain ?? 0,
  bands16: interpolateCurve(def.curve, 16),
  bands32: interpolateCurve(def.curve, 32),
  bands64: interpolateCurve(def.curve, 64),
}));

export function getPresetBandsForCount(preset: EqPresetItem, count: EqBandCount): number[] {
  if (count === 16) return [...preset.bands16];
  if (count === 64) return [...preset.bands64];
  return [...preset.bands32];
}
