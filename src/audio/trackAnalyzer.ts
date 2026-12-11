import type { AudioTrack, TrackAudioFingerprint, TrackId3Tags } from '../types/visualizer';
import { computeAudioFingerprint, parseAllId3Tags } from './id3Tags';
import { loadAllCachedCoversFromDb, saveCachedCoverToDb } from './trackStorage';

export interface TrackAnalysisResult {
  duration: number;
  bpm: number;
  musicalKey: string;
  gainDb: number;
  waveform: number[];
  id3?: TrackId3Tags;
  fingerprint?: TrackAudioFingerprint;
}

const STORAGE_ANALYSIS_CACHE_KEY = 'injecsia_track_analysis_v3';
const MAX_ANALYZE_BYTES = 50 * 1024 * 1024; // 50 MB guard for safe browser memory

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;

// Krumhansl-Schmuckler tonal key profiles
const MAJOR_PROFILE = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const MINOR_PROFILE = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];

let sharedDecodeCtx: AudioContext | null = null;
const memoryCoverCache = new Map<string, { coverArtUrl: string; coverArtMime?: string }>();

function getDecodeContext(): AudioContext {
  if (!sharedDecodeCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    sharedDecodeCtx = new AudioCtx();
  }
  return sharedDecodeCtx;
}

function getCacheSignature(track: AudioTrack): string {
  const cleanUrl = track.url.startsWith('blob:') ? 'blob' : track.url.split('?')[0];
  return `${track.title}|${track.origin}|${track.fileSize || 0}|${cleanUrl}`;
}

function loadAnalysisCache(): Record<string, TrackAnalysisResult> {
  try {
    const raw = localStorage.getItem(STORAGE_ANALYSIS_CACHE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, TrackAnalysisResult>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveAnalysisCache(sig: string, result: TrackAnalysisResult): void {
  try {
    const cache = loadAnalysisCache();
    // Strip large coverArtUrl (> 18 KB) from localStorage cache so quota stays healthy
    let compactId3 = result.id3;
    if (compactId3?.coverArtUrl && compactId3.coverArtUrl.length > 18000) {
      const { coverArtUrl: _omit, ...rest } = compactId3;
      compactId3 = rest;
    }
    cache[sig] = { ...result, id3: compactId3 };
    const keys = Object.keys(cache);
    if (keys.length > 120) {
      for (const oldKey of keys.slice(0, keys.length - 120)) {
        delete cache[oldKey];
      }
    }
    localStorage.setItem(STORAGE_ANALYSIS_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // ignore storage quota
  }
}

function normalizeCoverMime(mime?: string, url?: string): string | undefined {
  if (url?.startsWith('data:image/jpg;')) {
    return url.replace('data:image/jpg;', 'data:image/jpeg;');
  }
  return url;
}

export async function hydrateCoverCacheFromDb(): Promise<number> {
  const rows = await loadAllCachedCoversFromDb();
  for (const row of rows) {
    if (row.sig && row.coverArtUrl) {
      memoryCoverCache.set(row.sig, {
        coverArtUrl: normalizeCoverMime(row.coverArtMime, row.coverArtUrl) || row.coverArtUrl,
        coverArtMime: row.coverArtMime === 'image/jpg' ? 'image/jpeg' : row.coverArtMime,
      });
    }
  }
  return rows.length;
}

export function getCachedCoverForTrack(track: AudioTrack): string | undefined {
  const sig = getCacheSignature(track);
  return memoryCoverCache.get(sig)?.coverArtUrl;
}

export function getCachedTrackAnalysis(track: AudioTrack): TrackAnalysisResult | null {
  const sig = getCacheSignature(track);
  const cache = loadAnalysisCache();
  const hit = cache[sig];
  if (
    hit &&
    typeof hit.duration === 'number' &&
    typeof hit.bpm === 'number' &&
    typeof hit.musicalKey === 'string' &&
    typeof hit.gainDb === 'number' &&
    Array.isArray(hit.waveform) &&
    hit.waveform.length > 0
  ) {
    const memCover = memoryCoverCache.get(sig);
    if (memCover && hit.id3) {
      return {
        ...hit,
        id3: {
          ...hit.id3,
          coverArtUrl: memCover.coverArtUrl || normalizeCoverMime(hit.id3.coverArtMime, hit.id3.coverArtUrl),
          coverArtMime: memCover.coverArtMime || hit.id3.coverArtMime,
        },
      };
    }
    if (hit.id3?.coverArtUrl) {
      return {
        ...hit,
        id3: {
          ...hit.id3,
          coverArtUrl: normalizeCoverMime(hit.id3.coverArtMime, hit.id3.coverArtUrl),
          coverArtMime: hit.id3.coverArtMime === 'image/jpg' ? 'image/jpeg' : hit.id3.coverArtMime,
        },
      };
    }
    return hit;
  }
  return null;
}

function computeWaveformPeaks(buffer: AudioBuffer, binCount = 96): number[] {
  const channels = Math.max(1, buffer.numberOfChannels);
  const totalLen = buffer.length;
  if (totalLen <= 0) {
    return new Array(binCount).fill(20);
  }

  const raw = new Float32Array(binCount);
  let maxVal = 0.001;

  for (let b = 0; b < binCount; b++) {
    const start = Math.floor((b / binCount) * totalLen);
    const end = Math.max(start + 1, Math.floor(((b + 1) / binCount) * totalLen));
    const span = end - start;
    const stride = Math.max(1, Math.floor(span / 48));

    let peak = 0;
    let sumSq = 0;
    let count = 0;

    for (let ch = 0; ch < channels; ch++) {
      const data = buffer.getChannelData(ch);
      for (let i = start; i < end; i += stride) {
        const v = Math.abs(data[i]);
        if (v > peak) peak = v;
        sumSq += v * v;
        count++;
      }
    }

    const rms = count > 0 ? Math.sqrt(sumSq / count) : 0;
    const combined = peak * 0.58 + rms * 0.72;
    raw[b] = combined;
    if (combined > maxVal) maxVal = combined;
  }

  const out: number[] = new Array(binCount);
  for (let b = 0; b < binCount; b++) {
    const norm = Math.pow(Math.min(1, raw[b] / maxVal), 0.85);
    out[b] = Math.max(8, Math.min(100, Math.round(8 + norm * 92)));
  }
  return out;
}

function mixToMonoSlice(buffer: AudioBuffer, maxSeconds = 75): { mono: Float32Array; sampleRate: number } {
  const sr = buffer.sampleRate;
  const totalLen = buffer.length;
  const maxSamples = Math.min(totalLen, Math.floor(sr * maxSeconds));
  const startSample = totalLen > maxSamples ? Math.floor((totalLen - maxSamples) * 0.25) : 0;

  const mono = new Float32Array(maxSamples);
  const channels = buffer.numberOfChannels;
  const scale = 1 / Math.max(1, channels);
  for (let ch = 0; ch < channels; ch++) {
    const data = buffer.getChannelData(ch);
    for (let i = 0; i < maxSamples; i++) {
      mono[i] += data[startSample + i] * scale;
    }
  }
  return { mono, sampleRate: sr };
}

function computeIntegratedGainDb(buffer: AudioBuffer): number {
  const channels = buffer.numberOfChannels;
  const sr = buffer.sampleRate;
  const hop = Math.max(256, Math.floor(sr * 0.1));
  const len = buffer.length;
  const frameEnergies: number[] = [];

  for (let start = 0; start < len; start += hop) {
    const end = Math.min(len, start + hop);
    const count = end - start;
    if (count <= 0) break;
    let sumSq = 0;
    for (let ch = 0; ch < channels; ch++) {
      const data = buffer.getChannelData(ch);
      for (let i = start; i < end; i += 2) {
        const v = data[i];
        sumSq += v * v;
      }
    }
    const avg = sumSq / (channels * Math.max(1, count / 2));
    if (avg > 1e-6) {
      frameEnergies.push(avg);
    }
  }

  if (frameEnergies.length === 0) return -36.0;
  const meanEnergy = frameEnergies.reduce((a, b) => a + b, 0) / frameEnergies.length;
  const gate = meanEnergy * 0.1;
  let gatedSum = 0;
  let gatedCount = 0;
  for (let i = 0; i < frameEnergies.length; i++) {
    if (frameEnergies[i] >= gate) {
      gatedSum += frameEnergies[i];
      gatedCount++;
    }
  }
  const finalEnergy = gatedCount > 0 ? gatedSum / gatedCount : meanEnergy;
  const db = 10 * Math.log10(Math.max(1e-7, finalEnergy));
  return Math.round(Math.max(-36, Math.min(0, db)) * 10) / 10;
}

function estimateBpm(mono: Float32Array, sampleRate: number): number {
  const frameSize = Math.max(256, Math.floor(sampleRate * 0.023));
  const hopSize = Math.max(128, Math.floor(sampleRate * 0.0116));
  const envRate = sampleRate / hopSize;
  const frameCount = Math.floor((mono.length - frameSize) / hopSize);
  if (frameCount < 100) return 120;

  const energies = new Float32Array(frameCount);
  let lp = 0;
  const alpha = 0.14;
  for (let f = 0; f < frameCount; f++) {
    const offset = f * hopSize;
    let sum = 0;
    for (let i = 0; i < frameSize; i += 2) {
      const s = mono[offset + i];
      lp += alpha * (s - lp);
      sum += lp * lp;
    }
    energies[f] = Math.sqrt(sum / (frameSize / 2));
  }

  const flux = new Float32Array(frameCount);
  let meanFlux = 0;
  for (let f = 1; f < frameCount; f++) {
    const diff = energies[f] - energies[f - 1];
    flux[f] = diff > 0 ? diff : 0;
    meanFlux += flux[f];
  }
  meanFlux /= frameCount;
  for (let f = 0; f < frameCount; f++) {
    flux[f] = Math.max(0, flux[f] - meanFlux * 0.6);
  }

  let bestBpm = 120;
  let bestScore = -Infinity;
  const bpmScores: { bpm: number; score: number }[] = [];

  for (let bpm = 64; bpm <= 186; bpm += 1) {
    const lag = Math.round((60 * envRate) / bpm);
    if (lag <= 2 || lag >= frameCount / 2) continue;

    let corr = 0;
    const limit = frameCount - lag;
    for (let i = 0; i < limit; i++) {
      corr += flux[i] * flux[i + lag];
    }
    const lag2 = lag * 2;
    if (lag2 < frameCount) {
      let corr2 = 0;
      const limit2 = frameCount - lag2;
      for (let i = 0; i < limit2; i++) {
        corr2 += flux[i] * flux[i + lag2];
      }
      corr += corr2 * 0.35;
    }
    const tempoPrior = 1 - 0.18 * Math.pow((bpm - 118) / 70, 2);
    const weighted = (corr / limit) * tempoPrior;
    bpmScores.push({ bpm, score: weighted });
    if (weighted > bestScore) {
      bestScore = weighted;
      bestBpm = bpm;
    }
  }

  if (bestBpm < 82) {
    const dbl = bpmScores.find((x) => Math.abs(x.bpm - bestBpm * 2) <= 1);
    if (dbl && dbl.score >= bestScore * 0.78) {
      bestBpm = dbl.bpm;
    }
  }

  return Math.round(bestBpm);
}

function estimateMusicalKey(mono: Float32Array, sampleRate: number): string {
  const chroma = new Float64Array(12);
  const midiNotes: { pc: number; omega: number }[] = [];
  for (let midi = 36; midi <= 71; midi++) {
    const freq = 440 * Math.pow(2, (midi - 69) / 12);
    if (freq < sampleRate * 0.42) {
      midiNotes.push({
        pc: midi % 12,
        omega: (2 * Math.PI * freq) / sampleRate,
      });
    }
  }

  const winLen = Math.min(4096, mono.length);
  if (winLen < 1024) return 'C maj';
  const step = Math.max(winLen, Math.floor(mono.length / 22));
  const cosCache = midiNotes.map((n) => 2 * Math.cos(n.omega));

  for (let start = 0; start + winLen <= mono.length; start += step) {
    let e = 0;
    for (let i = 0; i < winLen; i += 4) {
      const v = mono[start + i];
      e += v * v;
    }
    if (e < 0.001) continue;

    for (let p = 0; p < midiNotes.length; p++) {
      const coeff = cosCache[p];
      let s1 = 0;
      let s2 = 0;
      for (let i = 0; i < winLen; i++) {
        const s0 = mono[start + i] + coeff * s1 - s2;
        s2 = s1;
        s1 = s0;
      }
      const power = Math.max(0, s1 * s1 + s2 * s2 - coeff * s1 * s2);
      chroma[midiNotes[p].pc] += Math.sqrt(power);
    }
  }

  let chromaSum = 0;
  for (let i = 0; i < 12; i++) chromaSum += chroma[i];
  if (chromaSum <= 1e-6) return 'C maj';
  for (let i = 0; i < 12; i++) chroma[i] /= chromaSum;

  const meanChroma = 1 / 12;
  const correlate = (profile: number[], rootShift: number) => {
    const pMean = profile.reduce((a, b) => a + b, 0) / 12;
    let num = 0;
    let denA = 0;
    let denB = 0;
    for (let i = 0; i < 12; i++) {
      const c = chroma[(i + rootShift) % 12] - meanChroma;
      const p = profile[i] - pMean;
      num += c * p;
      denA += c * c;
      denB += p * p;
    }
    return num / Math.max(1e-9, Math.sqrt(denA * denB));
  };

  let bestKey = 'C maj';
  let bestCorr = -Infinity;
  for (let root = 0; root < 12; root++) {
    const majCorr = correlate(MAJOR_PROFILE, root);
    if (majCorr > bestCorr) {
      bestCorr = majCorr;
      bestKey = `${NOTE_NAMES[root]} maj`;
    }
    const minCorr = correlate(MINOR_PROFILE, root);
    if (minCorr > bestCorr) {
      bestCorr = minCorr;
      bestKey = `${NOTE_NAMES[root]} min`;
    }
  }
  return bestKey;
}

export async function fetchTrackId3Tags(track: AudioTrack, signal?: AbortSignal): Promise<TrackId3Tags | undefined> {
  const sig = getCacheSignature(track);
  const memHit = memoryCoverCache.get(sig);
  if (track.id3?.coverArtUrl && Object.keys(track.id3.rawFrames || {}).length > 0) {
    return {
      ...track.id3,
      coverArtUrl: normalizeCoverMime(track.id3.coverArtMime, track.id3.coverArtUrl),
    };
  }
  if (memHit && track.id3 && Object.keys(track.id3.rawFrames || {}).length > 0) {
    return {
      ...track.id3,
      coverArtUrl: memHit.coverArtUrl,
      coverArtMime: memHit.coverArtMime,
    };
  }
  const res = await fetch(track.url, { signal, mode: 'cors' });
  if (!res.ok) return track.id3;
  const buf = await res.arrayBuffer();
  const parsed = parseAllId3Tags(buf);
  if (parsed?.coverArtUrl) {
    memoryCoverCache.set(sig, {
      coverArtUrl: parsed.coverArtUrl,
      coverArtMime: parsed.coverArtMime,
    });
    void saveCachedCoverToDb(sig, parsed.coverArtUrl, parsed.coverArtMime);
  }
  if (track.id3 && parsed) {
    return {
      ...parsed,
      ...track.id3,
      coverArtUrl: track.id3.coverArtUrl || parsed.coverArtUrl,
      coverArtMime: track.id3.coverArtMime || parsed.coverArtMime,
      rawFrames: { ...(parsed.rawFrames || {}), ...(track.id3.rawFrames || {}) },
    };
  }
  return parsed || track.id3;
}

export async function analyzeTrackAudio(
  track: AudioTrack,
  signal?: AbortSignal
): Promise<TrackAnalysisResult | null> {
  const sig = getCacheSignature(track);
  const cached = getCachedTrackAnalysis(track);
  if (cached) {
    if (!cached.id3?.coverArtUrl) {
      const mem = memoryCoverCache.get(sig);
      if (mem) {
        return {
          ...cached,
          id3: { ...(cached.id3 || {}), ...(track.id3 || {}), ...mem },
        };
      }
      // Re-extract cover only if omitted by old localStorage strip
      try {
        const res = await fetch(track.url, { signal, mode: 'cors' });
        if (res.ok) {
          const id3Only = parseAllId3Tags(await res.arrayBuffer());
          if (id3Only?.coverArtUrl) {
            memoryCoverCache.set(sig, {
              coverArtUrl: id3Only.coverArtUrl,
              coverArtMime: id3Only.coverArtMime,
            });
            void saveCachedCoverToDb(sig, id3Only.coverArtUrl, id3Only.coverArtMime);
            return {
              ...cached,
              id3: {
                ...(id3Only || {}),
                ...(cached.id3 || {}),
                ...(track.id3 || {}),
                coverArtUrl: track.id3?.coverArtUrl || id3Only.coverArtUrl,
                coverArtMime: track.id3?.coverArtMime || id3Only.coverArtMime,
              },
            };
          }
        }
      } catch {
        // ignore transient cover fetch failure
      }
    }
    if (track.id3) {
      return {
        ...cached,
        id3: {
          ...(cached.id3 || {}),
          ...track.id3,
          coverArtUrl: track.id3.coverArtUrl || cached.id3?.coverArtUrl,
        },
      };
    }
    return cached;
  }

  if (track.fileSize && track.fileSize > MAX_ANALYZE_BYTES) {
    return null;
  }

  const res = await fetch(track.url, { signal, mode: 'cors' });
  if (!res.ok) return null;
  const buf = await res.arrayBuffer();
  if (buf.byteLength > MAX_ANALYZE_BYTES || signal?.aborted) return null;

  // Extract ID3v1 + ID3v2 before decodeAudioData (which may detach buf)
  const parsedId3 = parseAllId3Tags(buf);
  const mergedId3: TrackId3Tags | undefined = parsedId3 || track.id3
    ? {
        ...(parsedId3 || {}),
        ...(track.id3 || {}),
        coverArtUrl: track.id3?.coverArtUrl || parsedId3?.coverArtUrl,
        coverArtMime: track.id3?.coverArtMime || parsedId3?.coverArtMime,
        rawFrames: { ...(parsedId3?.rawFrames || {}), ...(track.id3?.rawFrames || {}) },
      }
    : undefined;

  if (mergedId3?.coverArtUrl) {
    memoryCoverCache.set(sig, {
      coverArtUrl: mergedId3.coverArtUrl,
      coverArtMime: mergedId3.coverArtMime,
    });
    void saveCachedCoverToDb(sig, mergedId3.coverArtUrl, mergedId3.coverArtMime);
  }

  const ctx = getDecodeContext();
  const decoded = await ctx.decodeAudioData(buf);
  if (signal?.aborted) return null;

  const duration = Number.isFinite(decoded.duration) ? decoded.duration : 0;
  const gainDb = computeIntegratedGainDb(decoded);
  const waveform = computeWaveformPeaks(decoded, 96);
  const { mono, sampleRate } = mixToMonoSlice(decoded, 65);
  const bpm = estimateBpm(mono, sampleRate);
  const musicalKey = estimateMusicalKey(mono, sampleRate);
  const fingerprint = computeAudioFingerprint(decoded);

  const result: TrackAnalysisResult = {
    duration,
    bpm,
    musicalKey,
    gainDb,
    waveform,
    id3: mergedId3,
    fingerprint,
  };
  saveAnalysisCache(sig, result);
  return result;
}
