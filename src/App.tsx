import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AudioEngine,
  DEFAULT_MIC_SETTINGS,
  DEFAULT_MIXER_STATE,
  DEFAULT_SYNTH_SETTINGS,
} from './audio/AudioEngine';
import { DEFAULT_AUDIO_MANIFEST } from 'virtual:default-audio-manifest';
import { extractFormatTag, isAudioFile } from './audio/audioFormats';
import {
  BUILTIN_EQ_PRESETS,
  getPresetBandsForCount,
  getPresetPreampForCount,
} from './audio/eqPresets';
import {
  isFingerprintMatch,
  parseTrackNumberValue,
  writeId3v2ToAudioBlob,
} from './audio/id3Tags';
import {
  analyzeTrackAudio,
  fetchTrackId3Tags,
  getCachedCoverForTrack,
  getCachedTrackAnalysis,
  hydrateCoverCacheFromDb,
} from './audio/trackAnalyzer';
import {
  getUserTrackBlobFromDb,
  loadUserFileTracksFromDb,
  removeUserFileTrackFromDb,
  saveUserFileTrackToDb,
  updateUserFileTrackMetadataInDb,
} from './audio/trackStorage';
import { EqualizerPanel } from './components/EqualizerPanel';
import { ExtrasPanel } from './components/ExtrasPanel';
import { FixedBottomBar } from './components/FixedBottomBar';
import { InfoModal } from './components/InfoModal';
import {
  DEFAULT_LIBRARY_FILTER,
  LibraryPanel,
  type LibraryFilterState,
  type LibrarySortDir,
  type LibrarySortField,
  type LibraryTab,
  type LibraryViewMode,
} from './components/LibraryPanel';
import { MIXER_PRESETS, MixerPanel } from './components/MixerPanel';
import { PresetEditorPanel } from './components/PresetEditorPanel';
import { TrackId3Modal } from './components/TrackId3Modal';
import { VideoRecorderPanel } from './components/VideoRecorderPanel';
import { VisualBrowserPanel, type VisualSortBy } from './components/VisualBrowserPanel';
import { VisualDrawer } from './components/VisualDrawer';
import { VisualizerViewport } from './components/VisualizerViewport';
import {
  buildBuiltinPresets,
  ensurePresetHydrated,
  fetchPublicVisualManifest,
} from './presets/builtinPresets';
import {
  detectAndParsePresetFile,
  getExportPayload,
  isLikelyBinaryBuffer,
} from './presets/formatParser';
import { SUITE_MODES } from './engines/SuiteVisualEngines';
import { VideoExporter } from './video/VideoExporter';
import type {
  AppSection,
  AudioSourceKind,
  AudioSubPanel,
  AudioTrack,
  AutoCycleSettings,
  EngineDiagnostic,
  EngineId,
  EqBandCount,
  EqPresetItem,
  MicSettings,
  MilkRendererMode,
  MixerState,
  PresetSourceFormat,
  RepeatMode,
  SuiteEngineId,
  SynthSettings,
  ThemeMode,
  ToastMessage,
  TrackAudioFingerprint,
  TrackId3Tags,
  VideoExportSettings,
  VisualSubPanel,
  VisualizerPreset,
} from './types/visualizer';

const SUITE_TEMPLATE_META: Record<SuiteEngineId, { format: PresetSourceFormat; originTag: string; label: string }> = {
  libvisual: { format: 'libvisual-json', originTag: 'Libvisual Suite JSON', label: 'Libvisual' },
  glava: { format: 'glava-json', originTag: 'GLava Suite JSON', label: 'GLava' },
  vsxu: { format: 'vsxu-json', originTag: 'VSXu Suite JSON', label: 'VSXu' },
  magic: { format: 'magic-json', originTag: 'Magic Music Visuals JSON', label: 'Magic' },
  vsdc: { format: 'vsdc-json', originTag: 'VSDC Audio Spectrum JSON', label: 'VSDC' },
  renderforest: { format: 'renderforest-json', originTag: 'Renderforest Audio Visual JSON', label: 'Renderforest' },
  winamp: { format: 'winamp-json', originTag: 'Winamp Classic Vis JSON', label: 'Winamp Vis' },
  mediamonkey: { format: 'mediamonkey-json', originTag: 'MediaMonkey Vis JSON', label: 'MediaMonkey' },
  potplayer: { format: 'potplayer-json', originTag: 'PotPlayer Vis JSON', label: 'PotPlayer' },
  vlc: { format: 'vlc-json', originTag: 'VLC Audio Vis JSON', label: 'VLC Vis' },
};

const STORAGE_THEME_KEY = 'injecsia_theme_v2';
const STORAGE_CUSTOM_PRESETS_KEY = 'injecsia_custom_presets_v2';
const STORAGE_FAVORITES_KEY = 'injecsia_favorite_presets_v2';
const STORAGE_CUSTOM_EQ_KEY = 'injecsia_custom_eq_v2';
const STORAGE_USER_URLS_KEY = 'injecsia_user_urls_v3';
const STORAGE_APP_SETTINGS_KEY = 'injecsia_app_settings_v3';
const STORAGE_PLAYLIST_ORDER_KEY = 'injecsia_playlist_order_v2';
const STORAGE_DEFAULT_FINGERPRINTS_KEY = 'injecsia_default_fp_v1';

interface PersistedPlaylistOrder {
  defaultOrder: string[];
  userOrder: string[];
  defaultManual?: boolean;
  userManual?: boolean;
}

function loadPlaylistOrder(): PersistedPlaylistOrder {
  try {
    const raw = localStorage.getItem(STORAGE_PLAYLIST_ORDER_KEY);
    if (!raw) return { defaultOrder: [], userOrder: [], defaultManual: false, userManual: false };
    const parsed = JSON.parse(raw) as Partial<PersistedPlaylistOrder>;
    return {
      defaultOrder: Array.isArray(parsed.defaultOrder) ? parsed.defaultOrder : [],
      userOrder: Array.isArray(parsed.userOrder) ? parsed.userOrder : [],
      defaultManual: Boolean(parsed.defaultManual),
      userManual: Boolean(parsed.userManual),
    };
  } catch {
    return { defaultOrder: [], userOrder: [], defaultManual: false, userManual: false };
  }
}

function savePlaylistOrderFromTracks(
  allTracks: AudioTrack[],
  manualOverrides?: { defaultManual?: boolean; userManual?: boolean }
): void {
  try {
    const prev = loadPlaylistOrder();
    const sortByOrder = (a: AudioTrack, b: AudioTrack) =>
      (a.customOrder ?? a.addedAt) - (b.customOrder ?? b.addedAt);
    const payload: PersistedPlaylistOrder = {
      defaultOrder: allTracks
        .filter((t) => t.sourceTab === 'default')
        .sort(sortByOrder)
        .map((t) => t.id),
      userOrder: allTracks
        .filter((t) => t.sourceTab === 'user')
        .sort(sortByOrder)
        .map((t) => t.id),
      defaultManual: manualOverrides?.defaultManual ?? prev.defaultManual ?? false,
      userManual: manualOverrides?.userManual ?? prev.userManual ?? false,
    };
    localStorage.setItem(STORAGE_PLAYLIST_ORDER_KEY, JSON.stringify(payload));
  } catch {
    // ignore quota
  }
}

function sortTracksByDefaultId3Order(list: AudioTrack[]): AudioTrack[] {
  const sorted = [...list].sort((a, b) => {
    const na = parseTrackNumberValue(a.id3?.trackNumber);
    const nb = parseTrackNumberValue(b.id3?.trackNumber);
    if (na !== nb) return na - nb;
    return (a.addedAt ?? 0) - (b.addedAt ?? 0);
  });
  const rankMap = new Map<string, number>();
  sorted.forEach((t, idx) => rankMap.set(t.id, idx));
  return list.map((t) => ({ ...t, customOrder: rankMap.get(t.id) ?? t.customOrder ?? 0 }));
}

function applySavedOrderToTracks(
  list: AudioTrack[],
  savedIds: string[],
  useManualSavedOrder: boolean
): AudioTrack[] {
  if (!useManualSavedOrder || savedIds.length === 0) {
    return sortTracksByDefaultId3Order(list);
  }
  const rank = new Map<string, number>();
  savedIds.forEach((id, idx) => rank.set(id, idx));
  let fallbackIdx = savedIds.length;
  return list.map((t) => {
    const found = rank.get(t.id);
    if (found !== undefined) {
      return { ...t, customOrder: found };
    }
    if (typeof t.customOrder === 'number') return t;
    return { ...t, customOrder: fallbackIdx++ };
  });
}

function loadStoredDefaultFingerprints(): TrackAudioFingerprint[] {
  try {
    const raw = localStorage.getItem(STORAGE_DEFAULT_FINGERPRINTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as TrackAudioFingerprint[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function clampEqVal(val: number): number {
  return Math.round(Math.max(-10, Math.min(10, val)) * 10) / 10;
}

interface DefaultAudioManifestItem {
  fileName: string;
  title: string;
  url: string;
  fileSize?: number;
  format?: string;
  trackNumber?: number;
}

function mapManifestToTracks(items: DefaultAudioManifestItem[]): AudioTrack[] {
  const orderState = loadPlaylistOrder();
  const raw = items.map((item, idx) => {
    const fmt = item.format || extractFormatTag(item.fileName);
    const manifestTrackNum =
      typeof item.trackNumber === 'number' && Number.isFinite(item.trackNumber) && item.trackNumber > 0
        ? String(item.trackNumber)
        : undefined;
    const base: AudioTrack = {
      id: `def-${item.fileName}`,
      title: item.title,
      artist: 'Audio INJECSIA Default',
      duration: 0,
      url: item.url,
      sourceTab: 'default',
      origin: 'default',
      addedAt: idx + 1,
      customOrder: idx,
      fileSize: item.fileSize,
      mimeType: fmt,
      format: fmt,
      id3: manifestTrackNum ? { trackNumber: manifestTrackNum } : undefined,
    };
    const cached = getCachedTrackAnalysis(base);
    if (!cached) {
      const coverArtUrl = getCachedCoverForTrack(base);
      return coverArtUrl
        ? { ...base, id3: { ...(base.id3 || {}), coverArtUrl } }
        : base;
    }
    const mergedId3 = {
      ...(cached.id3 || {}),
      trackNumber: cached.id3?.trackNumber || manifestTrackNum,
      coverArtUrl: cached.id3?.coverArtUrl || getCachedCoverForTrack(base),
    };
    return {
      ...base,
      duration: cached.duration > 0 ? cached.duration : 0,
      bpm: cached.bpm,
      musicalKey: cached.musicalKey,
      gainDb: cached.gainDb,
      waveform: cached.waveform,
      id3: mergedId3,
      fingerprint: cached.fingerprint,
      analysisStatus: 'done' as const,
    };
  });
  return applySavedOrderToTracks(raw, orderState.defaultOrder, Boolean(orderState.defaultManual));
}

const INITIAL_DEFAULT_TRACKS: AudioTrack[] = mapManifestToTracks(DEFAULT_AUDIO_MANIFEST);

const DEFAULT_VIDEO_SETTINGS: VideoExportSettings = {
  fps: 30,
  aspectRatio: 'canvas',
  width: 1280,
  height: 720,
  videoBitsPerSecond: 8_000_000,
  formatPreference: 'auto',
};

const DEFAULT_AUTOCYCLE_SETTINGS: AutoCycleSettings = {
  enabled: false,
  trigger: 'time',
  intervalSec: 15,
  order: 'sequential',
};

interface PersistedAppSettings {
  section?: AppSection;
  activeAudioPanel?: AudioSubPanel;
  activeVisualPanel?: VisualSubPanel;
  libraryTab?: LibraryTab;
  activePresetId?: string;
  liveAutoApply?: boolean;
  milkRendererMode?: MilkRendererMode;
  autoCycle?: AutoCycleSettings;
  visualEngineFilter?: EngineId | 'all';
  visualSortBy?: VisualSortBy;
  videoSettings?: VideoExportSettings;
  repeatMode?: RepeatMode;
  shuffle?: boolean;
  librarySortField?: LibrarySortField;
  librarySortDir?: LibrarySortDir;
  libraryViewMode?: LibraryViewMode;
  libraryFilter?: LibraryFilterState;
  eqBandCount?: EqBandCount;
  activeEqPresetId?: string;
  eqGains?: number[];
  eqPreamp?: number;
  eqLowGain?: number;
  eqHighGain?: number;
  eqBypass?: boolean;
  mixer?: Partial<MixerState>;
  activeMixerPresetId?: string;
  synthSettings?: Partial<SynthSettings>;
  micSettings?: Partial<MicSettings>;
}

function loadPersistedSettings(): PersistedAppSettings {
  try {
    const raw = localStorage.getItem(STORAGE_APP_SETTINGS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as PersistedAppSettings;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function loadSavedUserUrlTracks(): AudioTrack[] {
  try {
    const raw = localStorage.getItem(STORAGE_USER_URLS_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw) as AudioTrack[];
    return Array.isArray(arr) ? arr.filter((t) => t && t.origin === 'url') : [];
  } catch {
    return [];
  }
}

function loadTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(STORAGE_THEME_KEY);
    return saved === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

function loadSavedFavorites(): Set<string> {
  try {
    const raw = localStorage.getItem(STORAGE_FAVORITES_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw) as string[];
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}

function loadSavedCustomPresets(): VisualizerPreset[] {
  try {
    const raw = localStorage.getItem(STORAGE_CUSTOM_PRESETS_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw) as VisualizerPreset[];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function loadSavedCustomEqPresets(): EqPresetItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_CUSTOM_EQ_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw) as EqPresetItem[];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function resampleCurve(values: number[], targetLen: number): number[] {
  if (values.length === targetLen) return [...values];
  if (values.length === 0) return new Array(targetLen).fill(0);
  const out: number[] = [];
  const last = values.length - 1;
  for (let i = 0; i < targetLen; i++) {
    const pos = targetLen <= 1 ? 0 : (i / (targetLen - 1)) * last;
    const i0 = Math.floor(pos);
    const i1 = Math.min(last, i0 + 1);
    const frac = pos - i0;
    const val = values[i0] * (1 - frac) + values[i1] * frac;
    out.push(Math.round(val * 10) / 10);
  }
  return out;
}

function syncPreservesPitch(el: HTMLAudioElement, enabled: boolean): void {
  const ext = el as HTMLAudioElement & {
    preservesPitch?: boolean;
    webkitPreservesPitch?: boolean;
    mozPreservesPitch?: boolean;
  };
  if ('preservesPitch' in ext) ext.preservesPitch = enabled;
  if ('webkitPreservesPitch' in ext) ext.webkitPreservesPitch = enabled;
  if ('mozPreservesPitch' in ext) ext.mozPreservesPitch = enabled;
}

function buildStarterTemplate(kind: EngineId | 'milk-ini'): {
  name: string;
  engine: EngineId;
  format: VisualizerPreset['format'];
  originTag: string;
  code: string;
} {
  const stamp = new Date().toLocaleTimeString('az-AZ', { hour: '2-digit', minute: '2-digit' });
  if (kind === 'milk-ini') {
    return {
      name: `Yeni MilkDrop (${stamp})`,
      engine: 'milkdrop',
      format: 'milk',
      originTag: 'MilkDrop .milk INI',
      code: `[preset00]
fDecay=0.980
fGammaAdj=1.70
fVideoEchoZoom=1.005
fVideoEchoAlpha=0.35
nWaveMode=0
fWaveAlpha=1.20
fWaveScale=1.15
zoom=1.015
rot=0.008
warp=0.04
per_frame_1=wave_r = 0.5 + 0.45 * sin(time * 1.4 + bass);
per_frame_2=wave_g = 0.5 + 0.45 * cos(time * 1.1 + mid);
per_frame_3=wave_b = 0.5 + 0.45 * sin(time * 1.9 + treb);
per_frame_4=zoom = 1.01 + bass * 0.03;`,
    };
  }
  if (kind === 'glsl') {
    return {
      name: `Yeni GLSL Shader (${stamp})`,
      engine: 'glsl',
      format: 'glsl',
      originTag: 'GLSL Shader',
      code: `// Uniformlar: iResolution, iTime, iBass, iMid, iTreble, iBeat, iChannel0
void mainImage(out vec4 fragColor, in vec2 fragCoord) {
  vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;
  float r = length(uv);
  float a = atan(uv.y, uv.x);
  float fft = texture(iChannel0, vec2(abs(a) / 3.14159, 0.25)).r;
  float ring = abs(r - (0.32 + fft * 0.28 + iBass * 0.12));
  float glow = 0.015 / (ring + 0.006);
  vec3 col = glow * vec3(0.06 + iBass * 0.8, 0.72 + iMid * 0.3, 0.55 + iTreble * 0.45);
  col += vec3(0.03, 0.05, 0.08);
  fragColor = vec4(col, 1.0);
}`,
    };
  }
  if (kind === 'classic') {
    return {
      name: `Yeni Klassik Spektr (${stamp})`,
      engine: 'classic',
      format: 'classic-json',
      originTag: 'Klassik Analizator',
      code: JSON.stringify(
        {
          engine: 'classic',
          name: `Yeni Klassik Spektr (${stamp})`,
          mode: 'winamp-bars',
          barCount: 48,
          sensitivity: 1.4,
          smoothing: 0.72,
          peakFalloff: 1.4,
          mirror: true,
          glow: 12,
          primaryColor: '#06b6d4',
          secondaryColor: '#10b981',
          accentColor: '#f97316',
          backgroundColor: '#07090f',
          lineWidth: 2.5,
          rotationSpeed: 0.25,
        },
        null,
        2
      ),
    };
  }
  if (kind === 'spatial3d') {
    return {
      name: `Yeni 3D Səhnə (${stamp})`,
      engine: 'spatial3d',
      format: 'spatial3d-json',
      originTag: '3D Spatial Engine',
      code: JSON.stringify(
        {
          engine: 'spatial3d',
          name: `Yeni 3D Səhnə (${stamp})`,
          scene: 'harmonic-sphere',
          density: 28,
          speed: 1.25,
          reactivity: 1.5,
          fov: 400,
          particleSize: 2.6,
          primaryColor: '#10b981',
          secondaryColor: '#06b6d4',
          backgroundColor: '#06080d',
          wireframe: true,
          bloom: 14,
        },
        null,
        2
      ),
    };
  }
  if (kind === 'wavesurfer') {
    return {
      name: `Yeni WaveSurfer (${stamp})`,
      engine: 'wavesurfer',
      format: 'wavesurfer-json',
      originTag: 'WaveSurfer.js',
      code: JSON.stringify(
        {
          engine: 'wavesurfer',
          name: `Yeni WaveSurfer (${stamp})`,
          mode: 'bars',
          waveColor: '#0ea5e9',
          progressColor: '#22d3ee',
          cursorColor: '#f8fafc',
          backgroundColor: '#060911',
          barWidth: 4,
          barGap: 2,
          barRadius: 3,
          barHeight: 1.0,
          normalize: true,
          glow: 14,
          reactivity: 1.25,
          splitChannels: false,
        },
        null,
        2
      ),
    };
  }
  if (kind === 'audiomotion') {
    return {
      name: `Yeni AudioMotion (${stamp})`,
      engine: 'audiomotion',
      format: 'audiomotion-json',
      originTag: 'audioMotion Analyzer',
      code: JSON.stringify(
        {
          engine: 'audiomotion',
          name: `Yeni AudioMotion (${stamp})`,
          mode: 6,
          gradient: 'prism',
          radial: false,
          mirror: 0,
          reflexRatio: 0.35,
          reflexAlpha: 0.25,
          ledBars: true,
          lumiBars: false,
          outlineBars: false,
          roundBars: true,
          alphaBars: false,
          showPeaks: true,
          peakLine: true,
          showScaleX: true,
          frequencyScale: 'log',
          channelLayout: 'single',
          smoothing: 0.72,
          barSpace: 0.2,
          minFreq: 20,
          maxFreq: 20000,
          bgAlpha: 0.92,
          showBgColor: true,
          backgroundColor: '#05080f',
        },
        null,
        2
      ),
    };
  }
  if (kind === 'webvs') {
    return {
      name: `Yeni Webvs AVS (${stamp})`,
      engine: 'webvs',
      format: 'webvs-json',
      originTag: 'Webvs AVS WebGL',
      code: JSON.stringify(
        {
          name: `Yeni Webvs AVS (${stamp})`,
          clearFrame: false,
          components: [
            { type: 'FadeOut', speed: 0.08 },
            {
              type: 'SuperScope',
              code: {
                init: 'n = 180;',
                perPoint: 'd = i / n; a = d * 6.28318 * 2 + t * 0.4; r = 0.35 + v * 0.35; x = cos(a) * r; y = sin(a) * r; red = 0.2 + d * 0.8; green = 0.85; blue = 1.0;',
              },
              colors: ['#22d3ee', '#10b981', '#a855f7'],
            },
          ],
        },
        null,
        2
      ),
    };
  }
  if (kind === 'wavejs') {
    return {
      name: `Yeni Wave.js (${stamp})`,
      engine: 'wavejs',
      format: 'wavejs-json',
      originTag: 'Wave.js (@foobar404/wave)',
      code: JSON.stringify(
        {
          engine: 'wavejs',
          name: `Yeni Wave.js (${stamp})`,
          backgroundColor: '#05080f',
          trailAlpha: 0.28,
          rotateSpeed: 0.4,
          glow: 14,
          animations: [
            {
              type: 'Turntable',
              count: 42,
              frequencyBand: 'mids',
              lineWidth: 2.5,
              lineColor: '#22d3ee',
              fillColor: '#10b981',
            },
          ],
        },
        null,
        2
      ),
    };
  }
  if (kind === 'react-audio-visualize') {
    return {
      name: `Yeni RAV Spektr (${stamp})`,
      engine: 'react-audio-visualize',
      format: 'rav-json',
      originTag: 'react-audio-visualize JSON',
      code: JSON.stringify(
        {
          engine: 'react-audio-visualize',
          name: `Yeni RAV Spektr (${stamp})`,
          styleMode: 'live-bars',
          barWidth: 4,
          gap: 2,
          barRadius: 50,
          barColor: '#38bdf8',
          barColorSecondary: '#10b981',
          backgroundColor: '#05080f',
          smoothing: 0.48,
          sensitivity: 1.35,
          glow: 12,
          mirror: true,
        },
        null,
        2
      ),
    };
  }
  if (kind !== 'script' && kind !== 'milkdrop' && kind in SUITE_TEMPLATE_META) {
    const suiteId = kind as SuiteEngineId;
    const meta = SUITE_TEMPLATE_META[suiteId];
    return {
      name: `Yeni ${meta.label} (${stamp})`,
      engine: suiteId,
      format: meta.format,
      originTag: meta.originTag,
      code: JSON.stringify(
        {
          engine: suiteId,
          name: `Yeni ${meta.label} (${stamp})`,
          mode: SUITE_MODES[suiteId][0]?.value || 'default',
          barCount: 64,
          sensitivity: 1.4,
          smoothing: 0.65,
          speed: 1.0,
          glow: 14,
          mirror: false,
          primaryColor: '#22d3ee',
          secondaryColor: '#10b981',
          accentColor: '#f59e0b',
          backgroundColor: '#05080f',
          lineWidth: 2.5,
          trailAlpha: 0.9,
        },
        null,
        2
      ),
    };
  }
  return {
    name: `Yeni JS Skript (${stamp})`,
    engine: 'script',
    format: 'js-script',
    originTag: 'JS Skript',
    code: `function renderFrame(ctx, audio, size) {
  ctx.fillStyle = 'rgba(6, 9, 14, 0.28)';
  ctx.fillRect(0, 0, size.width, size.height);
  const cx = size.width / 2;
  const cy = size.height / 2;
  const bars = 64;
  const radius = Math.min(cx, cy) * 0.42 + audio.bass * 24;
  for (let i = 0; i < bars; i++) {
    const idx = Math.floor((i / bars) * (audio.frequencyData.length * 0.55));
    const amp = audio.frequencyData[idx] / 255;
    const angle = (i / bars) * Math.PI * 2 + audio.elapsed * 0.5;
    const x1 = cx + Math.cos(angle) * radius;
    const y1 = cy + Math.sin(angle) * radius;
    const x2 = cx + Math.cos(angle) * (radius + amp * 110);
    const y2 = cy + Math.sin(angle) * (radius + amp * 110);
    ctx.strokeStyle = 'hsl(' + ((i * 5 + audio.elapsed * 40) % 360) + ', 85%, 58%)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
}`,
  };
}

export default function App() {
  const initialSettings = useMemo(() => loadPersistedSettings(), []);

  const audioEngineRef = useRef<AudioEngine | null>(null);
  if (!audioEngineRef.current) {
    audioEngineRef.current = new AudioEngine();
  }
  const audioEngine = audioEngineRef.current;

  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const canvasElRef = useRef<HTMLCanvasElement | null>(null);
  const videoExporterRef = useRef<VideoExporter | null>(null);

  // Theme & Global Section Navigation
  const [theme, setTheme] = useState<ThemeMode>(loadTheme);
  const [section, setSection] = useState<AppSection>(() =>
    initialSettings.section === 'vizual' ? 'vizual' : 'audio'
  );
  const [activeAudioPanel, setActiveAudioPanel] = useState<AudioSubPanel>(
    () => initialSettings.activeAudioPanel ?? null
  );
  const [activeVisualPanel, setActiveVisualPanel] = useState<VisualSubPanel>(
    () => initialSettings.activeVisualPanel ?? null
  );
  const [libraryTab, setLibraryTab] = useState<LibraryTab>(() =>
    initialSettings.libraryTab === 'user' ? 'user' : 'default'
  );
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [inspectingTrackId, setInspectingTrackId] = useState<string | null>(null);
  const [visualSearch, setVisualSearch] = useState('');
  const defaultFingerprintsRef = useRef<TrackAudioFingerprint[]>(loadStoredDefaultFingerprints());

  // Visualization Presets & Editor
  const [presets, setPresets] = useState<VisualizerPreset[]>(() => {
    const favs = loadSavedFavorites();
    const customs = loadSavedCustomPresets();
    const builtins = buildBuiltinPresets();
    const mergedMap = new Map<string, VisualizerPreset>();
    for (const p of [...customs, ...builtins]) {
      if (!mergedMap.has(p.id)) {
        mergedMap.set(p.id, { ...p, isFavorite: favs.has(p.id) });
      }
    }
    return Array.from(mergedMap.values());
  });
  const [activePresetId, setActivePresetId] = useState<string>(() => {
    const candidate = initialSettings.activePresetId;
    if (candidate && presets.some((p) => p.id === candidate)) {
      return candidate;
    }
    const startupDefault = presets.find((p) => p.id === 'fs-milkdrop-injecsia_v1_3_7_milk');
    return startupDefault?.id || presets[0]?.id || '';
  });
  const activePreset = useMemo(
    () => presets.find((p) => p.id === activePresetId) ?? presets[0],
    [presets, activePresetId]
  );

  const [editorCode, setEditorCode] = useState<string>(() => activePreset?.code ?? '');
  const [liveAutoApply, setLiveAutoApply] = useState<boolean>(
    () => initialSettings.liveAutoApply ?? true
  );
  const [milkRendererMode, setMilkRendererMode] = useState<MilkRendererMode>(() => {
    const m = initialSettings.milkRendererMode;
    return m === 'projectm' || m === 'butterchurn' ? m : 'auto';
  });
  const [applyTrigger, setApplyTrigger] = useState(0);
  const [diagnostic, setDiagnostic] = useState<EngineDiagnostic | null>(null);

  // Browser Filters & Auto-Cycle Settings
  const [visualEngineFilter, setVisualEngineFilter] = useState<EngineId | 'all'>(
    () => initialSettings.visualEngineFilter ?? 'all'
  );
  const [visualSortBy, setVisualSortBy] = useState<VisualSortBy>(
    () => initialSettings.visualSortBy ?? 'name-asc'
  );
  const [autoCycle, setAutoCycle] = useState<AutoCycleSettings>(() => ({
    ...DEFAULT_AUTOCYCLE_SETTINGS,
    ...(initialSettings.autoCycle ?? {}),
  }));

  // Video Export Settings & Live Recording State
  const [canvasSize, setCanvasSize] = useState<{ width: number; height: number }>({
    width: 1280,
    height: 720,
  });
  const [videoSettings, setVideoSettings] = useState<VideoExportSettings>(() => ({
    ...DEFAULT_VIDEO_SETTINGS,
    ...(initialSettings.videoSettings ?? {}),
  }));
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);

  // Audio Library & Playback State
  const [tracks, setTracks] = useState<AudioTrack[]>(() => {
    const orderState = loadPlaylistOrder();
    const userUrls = applySavedOrderToTracks(
      loadSavedUserUrlTracks(),
      orderState.userOrder,
      Boolean(orderState.userManual)
    );
    return [...INITIAL_DEFAULT_TRACKS, ...userUrls];
  });
  const [activeTrackId, setActiveTrackId] = useState<string | null>(() => {
    const firstDefault = [...INITIAL_DEFAULT_TRACKS].sort(
      (a, b) => (a.customOrder ?? 0) - (b.customOrder ?? 0)
    )[0];
    return firstDefault?.id ?? null;
  });
  const tracksRef = useRef<AudioTrack[]>(tracks);
  tracksRef.current = tracks;
  const defaultSignatureRef = useRef<string>(
    JSON.stringify(DEFAULT_AUDIO_MANIFEST.map((i) => [i.url, i.fileSize ?? 0]))
  );
  const visualSignatureRef = useRef<string>(
    presets
      .filter((p) => !p.isCustom && p.url)
      .map((p) => `${p.id}|${p.url}`)
      .join(',')
  );
  const activePresetIdRef = useRef<string>(activePresetId);
  activePresetIdRef.current = activePresetId;
  const bufferModeRef = useRef<boolean>(false);

  const [audioSource, setAudioSource] = useState<AudioSourceKind>('file');
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>(
    () => initialSettings.repeatMode ?? 'all'
  );
  const [shuffle, setShuffle] = useState<boolean>(() => initialSettings.shuffle ?? false);
  const [librarySortField, setLibrarySortField] = useState<LibrarySortField>(
    () => initialSettings.librarySortField ?? 'custom'
  );
  const [librarySortDir, setLibrarySortDir] = useState<LibrarySortDir>(
    () => initialSettings.librarySortDir ?? 'asc'
  );
  const [libraryViewMode, setLibraryViewMode] = useState<LibraryViewMode>(
    () => initialSettings.libraryViewMode ?? 'default'
  );
  const [libraryFilter, setLibraryFilter] = useState<LibraryFilterState>(() => ({
    ...DEFAULT_LIBRARY_FILTER,
    ...(initialSettings.libraryFilter ?? {}),
  }));

  // Equalizer State (default 32 bands, 5Hz–20kHz, 77+ presets + custom, range -10..+10 dB)
  const [eqBandCount, setEqBandCount] = useState<EqBandCount>(() => {
    const bc = initialSettings.eqBandCount;
    return bc === 16 || bc === 32 || bc === 64 ? bc : 32;
  });
  const [customEqPresets, setCustomEqPresets] = useState<EqPresetItem[]>(loadSavedCustomEqPresets);
  const allEqPresets = useMemo(
    () => [...customEqPresets, ...BUILTIN_EQ_PRESETS],
    [customEqPresets]
  );
  const [activeEqPresetId, setActiveEqPresetId] = useState<string>(
    () => initialSettings.activeEqPresetId ?? BUILTIN_EQ_PRESETS[0].id
  );
  const [eqGains, setEqGains] = useState<number[]>(() => {
    const targetCount: EqBandCount =
      initialSettings.eqBandCount === 16 ||
      initialSettings.eqBandCount === 32 ||
      initialSettings.eqBandCount === 64
        ? initialSettings.eqBandCount
        : 32;
    if (Array.isArray(initialSettings.eqGains) && initialSettings.eqGains.length > 0) {
      const base =
        initialSettings.eqGains.length === targetCount
          ? [...initialSettings.eqGains]
          : resampleCurve(initialSettings.eqGains, targetCount);
      return base.map(clampEqVal);
    }
    return getPresetBandsForCount(BUILTIN_EQ_PRESETS[0], targetCount).map(clampEqVal);
  });
  const [eqPreamp, setEqPreamp] = useState<number>(() =>
    clampEqVal(initialSettings.eqPreamp ?? 0)
  );
  const [eqLowGain, setEqLowGain] = useState<number>(() =>
    clampEqVal(initialSettings.eqLowGain ?? 0)
  );
  const [eqHighGain, setEqHighGain] = useState<number>(() =>
    clampEqVal(initialSettings.eqHighGain ?? 0)
  );
  const [eqBypass, setEqBypass] = useState<boolean>(() => initialSettings.eqBypass ?? false);

  // Mixer & Extras State (default Master 100%)
  const [mixer, setMixer] = useState<MixerState>(() => {
    const saved = initialSettings.mixer ?? {};
    const isLegacyCleanMaster =
      saved.masterVolume === 0.9 &&
      (!initialSettings.activeMixerPresetId || initialSettings.activeMixerPresetId === 'mx-clean');
    return {
      ...DEFAULT_MIXER_STATE,
      ...saved,
      masterVolume: isLegacyCleanMaster ? 1.0 : (saved.masterVolume ?? DEFAULT_MIXER_STATE.masterVolume),
    };
  });
  const [activeMixerPresetId, setActiveMixerPresetId] = useState<string>(
    () => initialSettings.activeMixerPresetId ?? MIXER_PRESETS[0].id
  );
  const [vuMeter, setVuMeter] = useState<{
    left: number;
    right: number;
    peakDbL: number;
    peakDbR: number;
  }>({
    left: 0,
    right: 0,
    peakDbL: -60,
    peakDbR: -60,
  });
  const [synthSettings, setSynthSettings] = useState<SynthSettings>(() => ({
    ...DEFAULT_SYNTH_SETTINGS,
    ...(initialSettings.synthSettings ?? {}),
  }));
  const [micSettings, setMicSettings] = useState<MicSettings>(() => ({
    ...DEFAULT_MIC_SETTINGS,
    ...(initialSettings.micSettings ?? {}),
  }));

  // Notifications
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const notify = useCallback(
    (text: string, type: ToastMessage['type'] = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, text, type }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  // Auto-discover files in public/audio via Vite middleware or static manifest
  const refreshDefaultAudioFolder = useCallback(
    async (showFeedback = false) => {
      try {
        let res = await fetch('/api/default-audio', { cache: 'no-store' });
        if (!res.ok) {
          res = await fetch('/audio/manifest.json', { cache: 'no-store' });
        }
        if (!res.ok) return;
        const data = (await res.json()) as DefaultAudioManifestItem[];
        if (!Array.isArray(data)) return;

        const nextSig = JSON.stringify(data.map((i) => [i.url, i.fileSize ?? 0]));
        const changed = nextSig !== defaultSignatureRef.current;
        if (!changed && !showFeedback) {
          return;
        }
        defaultSignatureRef.current = nextSig;

        const prevDefaultUrls = new Set(
          tracksRef.current.filter((t) => t.sourceTab === 'default').map((t) => t.url)
        );
        const discovered = mapManifestToTracks(data);
        const newFilesCount = discovered.filter((t) => !prevDefaultUrls.has(t.url)).length;

        setTracks((prev) => {
          const prevByUrl = new Map<string, AudioTrack>();
          for (const t of prev) {
            prevByUrl.set(t.url, t);
          }
          const userTracks = prev.filter((t) => t.sourceTab === 'user');
          const hydratedDefaults = discovered.map((t) => {
            const old = prevByUrl.get(t.url);
            return {
              ...t,
              duration: old && old.duration > 0 ? old.duration : t.duration,
              bpm: old?.bpm ?? t.bpm,
              musicalKey: old?.musicalKey ?? t.musicalKey,
              gainDb: old?.gainDb ?? t.gainDb,
              waveform: old?.waveform ?? t.waveform,
              id3: old?.id3 ?? t.id3,
              fingerprint: old?.fingerprint ?? t.fingerprint,
              customOrder: old?.customOrder ?? t.customOrder,
              analysisStatus: old?.analysisStatus ?? t.analysisStatus,
            };
          });
          return [...hydratedDefaults, ...userTracks];
        });

        setActiveTrackId((currId) => {
          const existsInDiscovered = currId ? discovered.some((t) => t.id === currId) : false;
          const existsInUser = currId
            ? tracksRef.current.some((t) => t.sourceTab === 'user' && t.id === currId)
            : false;
          if (!currId || (!existsInDiscovered && !existsInUser)) {
            return (
              discovered[0]?.id ??
              tracksRef.current.find((t) => t.sourceTab === 'user')?.id ??
              null
            );
          }
          return currId;
        });

        if (showFeedback) {
          notify(`Default qovluğu yeniləndi: ${discovered.length} trek tapıldı.`, 'success');
        } else if (changed && newFilesCount > 0) {
          notify(`public/audio qovluğunda ${newFilesCount} yeni audio fayl aşkarlandı.`, 'info');
        }
      } catch {
        if (showFeedback) {
          notify('Default qovluğu oxuna bilmədi.', 'warning');
        }
      }
    },
    [notify]
  );

  const refreshVisualPresetsFolder = useCallback(async () => {
    try {
      const discovered = await fetchPublicVisualManifest();
      const nextSig = discovered.map((p) => `${p.id}|${p.url || ''}`).join(',');
      if (nextSig === visualSignatureRef.current) return;
      const prevIds = new Set(
        visualSignatureRef.current
          .split(',')
          .filter(Boolean)
          .map((s) => s.split('|')[0])
      );
      visualSignatureRef.current = nextSig;
      const addedCount = discovered.filter((p) => !prevIds.has(p.id)).length;

      setPresets((prev) => {
        const prevById = new Map(prev.map((p) => [p.id, p]));
        const customs = prev.filter((p) => p.isCustom);
        const mergedBuiltins = discovered.map((entry) => {
          const existing = prevById.get(entry.id);
          if (existing && existing.url === entry.url && existing.code) {
            return { ...entry, ...existing, isFavorite: existing.isFavorite };
          }
          return { ...entry, isFavorite: existing?.isFavorite ?? false };
        });
        const map = new Map<string, VisualizerPreset>();
        for (const p of [...customs, ...mergedBuiltins]) {
          if (!map.has(p.id)) map.set(p.id, p);
        }
        return Array.from(map.values());
      });

      if (addedCount > 0) {
        notify(`public/visuals qovluğunda ${addedCount} yeni vizualizasiya preseti aşkarlandı.`, 'info');
      }
    } catch {
      // ignore transient folder poll failure
    }
  }, [notify]);

  // Lazy-hydrate active preset file from /visuals/... on demand
  useEffect(() => {
    if (!activePreset || activePreset.code || !activePreset.url) return;
    let cancelled = false;
    void ensurePresetHydrated(activePreset)
      .then((hydrated) => {
        if (cancelled) return;
        setPresets((prev) => prev.map((p) => (p.id === hydrated.id ? { ...p, ...hydrated } : p)));
        if (activePresetIdRef.current === hydrated.id) {
          setEditorCode(hydrated.code);
          setApplyTrigger((n) => n + 1);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          notify(
            err instanceof Error ? err.message : 'Vizualizasiya preseti yüklənə bilmədi.',
            'error'
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [activePreset, notify]);

  // On mount: hydrate IndexedDB cover cache + discover default audio & visual folders + load stored user files
  useEffect(() => {
    let active = true;
    void hydrateCoverCacheFromDb().then((count) => {
      if (!active || count === 0) return;
      setTracks((prev) =>
        prev.map((t) => {
          if (t.id3?.coverArtUrl) return t;
          const cachedCover = getCachedCoverForTrack(t);
          return cachedCover
            ? { ...t, id3: { ...(t.id3 || {}), coverArtUrl: cachedCover } }
            : t;
        })
      );
    });
    void refreshDefaultAudioFolder(false);
    void refreshVisualPresetsFolder();
    void loadUserFileTracksFromDb().then((storedFiles) => {
      if (!active || storedFiles.length === 0) return;
      const orderState = loadPlaylistOrder();
      setTracks((prev) => {
        const existingIds = new Set(prev.map((t) => t.id));
        const uniqueStored = applySavedOrderToTracks(
          storedFiles
            .filter((t) => !existingIds.has(t.id))
            .map((t) => {
              const cached = getCachedTrackAnalysis(t);
              const cachedCover = cached?.id3?.coverArtUrl || getCachedCoverForTrack(t);
              return cached
                ? {
                    ...t,
                    duration: t.duration > 0 ? t.duration : cached.duration,
                    bpm: t.bpm ?? cached.bpm,
                    musicalKey: t.musicalKey || cached.musicalKey,
                    gainDb: t.gainDb ?? cached.gainDb,
                    waveform: t.waveform ?? cached.waveform,
                    id3: {
                      ...(cached.id3 || {}),
                      ...(t.id3 || {}),
                      coverArtUrl: t.id3?.coverArtUrl || cachedCover,
                    },
                    fingerprint: t.fingerprint ?? cached.fingerprint,
                    analysisStatus: 'done' as const,
                  }
                : cachedCover
                  ? { ...t, id3: { ...(t.id3 || {}), coverArtUrl: cachedCover } }
                  : t;
            }),
          orderState.userOrder,
          Boolean(orderState.userManual)
        );
        return uniqueStored.length > 0 ? [...prev, ...uniqueStored] : prev;
      });
    });
    return () => {
      active = false;
    };
  }, [refreshDefaultAudioFolder, refreshVisualPresetsFolder]);

  // Live watch public/audio and public/visuals via lightweight polling + focus/visibility + tab open
  useEffect(() => {
    const onFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        void refreshDefaultAudioFolder(false);
        void refreshVisualPresetsFolder();
      }
    };
    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void refreshDefaultAudioFolder(false);
        void refreshVisualPresetsFolder();
      }
    }, 3000);
    return () => {
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
      window.clearInterval(timer);
    };
  }, [refreshDefaultAudioFolder, refreshVisualPresetsFolder]);

  useEffect(() => {
    if (section === 'audio' && activeAudioPanel === 'library' && libraryTab === 'default') {
      void refreshDefaultAudioFolder(false);
    }
  }, [section, activeAudioPanel, libraryTab, refreshDefaultAudioFolder]);

  // Sequential background track analysis (Key, BPM, Gain dB)
  const analyzingTrackIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (analyzingTrackIdRef.current) return;
    const activeCandidate = tracks.find(
      (t) => t.id === activeTrackId && t.analysisStatus !== 'done' && t.analysisStatus !== 'error'
    );
    const nextTarget =
      activeCandidate ??
      tracks.find(
        (t) =>
          t.analysisStatus !== 'done' &&
          t.analysisStatus !== 'error' &&
          t.analysisStatus !== 'pending'
      );
    if (!nextTarget) return;

    analyzingTrackIdRef.current = nextTarget.id;
    const ctrl = new AbortController();

    setTracks((prev) =>
      prev.map((t) => (t.id === nextTarget.id ? { ...t, analysisStatus: 'pending' } : t))
    );

    void analyzeTrackAudio(nextTarget, ctrl.signal)
      .then((res) => {
        if (res && nextTarget.sourceTab === 'default' && res.fingerprint) {
          const exists = defaultFingerprintsRef.current.some((fp) =>
            isFingerprintMatch(fp, res.fingerprint!)
          );
          if (!exists) {
            defaultFingerprintsRef.current = [...defaultFingerprintsRef.current, res.fingerprint];
            try {
              localStorage.setItem(
                STORAGE_DEFAULT_FINGERPRINTS_KEY,
                JSON.stringify(defaultFingerprintsRef.current.slice(-200))
              );
            } catch {
              // ignore storage quota
            }
          }
        }
        if (res && nextTarget.id === activeTrackId && res.duration > 0) {
          setDuration((d) => (d > 0 ? d : res.duration));
        }
        setTracks((prev) => {
          const updated = prev.map((t) => {
            if (t.id !== nextTarget.id) return t;
            if (!res) return { ...t, analysisStatus: 'error' as const };
            return {
              ...t,
              duration: t.duration > 0 ? t.duration : res.duration,
              bpm: t.bpm ?? res.bpm,
              musicalKey: t.musicalKey || res.musicalKey,
              gainDb: t.gainDb ?? res.gainDb,
              waveform: t.waveform ?? res.waveform,
              id3: res.id3
                ? {
                    ...res.id3,
                    ...(t.id3 || {}),
                    trackNumber: res.id3.trackNumber || t.id3?.trackNumber,
                    coverArtUrl: t.id3?.coverArtUrl || res.id3.coverArtUrl,
                    coverArtMime: t.id3?.coverArtMime || res.id3.coverArtMime,
                  }
                : t.id3,
              fingerprint: t.fingerprint ?? res.fingerprint,
              analysisStatus: 'done' as const,
            };
          });
          // If Default tab hasn't been manually reordered/shuffled, keep its customOrder aligned to ID3 trackNumber
          const orderState = loadPlaylistOrder();
          if (nextTarget.sourceTab === 'default' && !orderState.defaultManual) {
            const defSorted = sortTracksByDefaultId3Order(
              updated.filter((t) => t.sourceTab === 'default')
            );
            const rankMap = new Map(defSorted.map((t) => [t.id, t.customOrder]));
            return updated.map((t) =>
              t.sourceTab === 'default' ? { ...t, customOrder: rankMap.get(t.id) ?? t.customOrder } : t
            );
          }
          return updated;
        });
      })
      .catch(() => {
        setTracks((prev) =>
          prev.map((t) => (t.id === nextTarget.id ? { ...t, analysisStatus: 'error' } : t))
        );
      })
      .finally(() => {
        analyzingTrackIdRef.current = null;
      });
  }, [tracks, activeTrackId]);

  // Ensure embedded APIC artwork is hydrated promptly when Card view is open or on analyzed tracks missing coverArtUrl
  const attemptedCoverFetchIdsRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    const missing = tracks.find(
      (t) =>
        t.origin !== 'url' &&
        !t.id3?.coverArtUrl &&
        !attemptedCoverFetchIdsRef.current.has(t.id) &&
        (libraryViewMode === 'card' || t.analysisStatus === 'done')
    );
    if (!missing) return;
    attemptedCoverFetchIdsRef.current.add(missing.id);
    const ctrl = new AbortController();
    void fetchTrackId3Tags(missing, ctrl.signal)
      .then((id3) => {
        if (!id3?.coverArtUrl) return;
        setTracks((prev) =>
          prev.map((t) =>
            t.id === missing.id
              ? {
                  ...t,
                  id3: {
                    ...(t.id3 || {}),
                    ...id3,
                    coverArtUrl: id3.coverArtUrl,
                    coverArtMime: id3.coverArtMime,
                  },
                }
              : t
          )
        );
      })
      .catch(() => {
        // ignore transient cover fetch errors
      });
  }, [tracks, libraryViewMode]);

  // Persist user URL tracks in localStorage
  useEffect(() => {
    try {
      const urlTracks = tracks.filter((t) => t.sourceTab === 'user' && t.origin === 'url');
      localStorage.setItem(STORAGE_USER_URLS_KEY, JSON.stringify(urlTracks));
    } catch {
      // ignore storage quota
    }
  }, [tracks]);

  // Persist all user settings to localStorage whenever modified
  useEffect(() => {
    const payload: PersistedAppSettings = {
      section,
      activeAudioPanel,
      activeVisualPanel,
      libraryTab,
      activePresetId,
      liveAutoApply,
      milkRendererMode,
      autoCycle,
      visualEngineFilter,
      visualSortBy,
      videoSettings,
      repeatMode,
      shuffle,
      librarySortField,
      librarySortDir,
      libraryViewMode,
      libraryFilter,
      eqBandCount,
      activeEqPresetId,
      eqGains,
      eqPreamp,
      eqLowGain,
      eqHighGain,
      eqBypass,
      mixer,
      activeMixerPresetId,
      synthSettings,
      micSettings,
    };
    try {
      localStorage.setItem(STORAGE_APP_SETTINGS_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage quota
    }
  }, [
    section,
    activeAudioPanel,
    activeVisualPanel,
    libraryTab,
    activePresetId,
    liveAutoApply,
    milkRendererMode,
    autoCycle,
    visualEngineFilter,
    visualSortBy,
    videoSettings,
    repeatMode,
    shuffle,
    librarySortField,
    librarySortDir,
    libraryViewMode,
    libraryFilter,
    eqBandCount,
    activeEqPresetId,
    eqGains,
    eqPreamp,
    eqLowGain,
    eqHighGain,
    eqBypass,
    mixer,
    activeMixerPresetId,
    synthSettings,
    micSettings,
  ]);

  // Sync HTML dark class & persist theme
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(STORAGE_THEME_KEY, theme);
    } catch {
      // ignore storage quota
    }
  }, [theme]);

  // Sync Equalizer configuration to Web Audio DSP chain
  useEffect(() => {
    audioEngine.setEqConfiguration(eqBandCount, eqGains, eqPreamp, eqLowGain, eqHighGain, eqBypass);
  }, [audioEngine, eqBandCount, eqGains, eqPreamp, eqLowGain, eqHighGain, eqBypass]);

  // Sync Mixer DSP, PlaybackRate & preservesPitch
  useEffect(() => {
    audioEngine.updateMixer(mixer);
    if (audioElRef.current) {
      audioElRef.current.playbackRate = mixer.playbackRate;
      syncPreservesPitch(audioElRef.current, mixer.preservesPitch);
    }
    if (bufferModeRef.current) {
      audioEngine.setBufferPlaybackRate(mixer.playbackRate);
    }
  }, [audioEngine, mixer]);

  // Keep VU & Peak dBFS meters live when Mixer panel is open
  useEffect(() => {
    if (section !== 'audio' || activeAudioPanel !== 'mixer') return;
    let rafId = 0;
    let lastUpdate = performance.now();
    const start = lastUpdate;
    const tick = (now: number) => {
      if (now - lastUpdate >= 40) {
        const delta = (now - lastUpdate) / 1000;
        lastUpdate = now;
        const frame = audioEngine.sampleFrame((now - start) / 1000, delta);
        setVuMeter({
          left: frame.vuLeft,
          right: frame.vuRight,
          peakDbL: frame.peakDbL,
          peakDbR: frame.peakDbR,
        });
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [audioEngine, section, activeAudioPanel]);

  // Screen lock / background tab AudioContext resilience
  useEffect(() => {
    const handleVisibilityOrFocus = () => {
      if (isPlaying) {
        void audioEngine.resumeContext();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', handleVisibilityOrFocus);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleVisibilityOrFocus);
    };
  }, [audioEngine, isPlaying]);

  // Sync Auto-apply editor code
  useEffect(() => {
    if (!liveAutoApply) return;
    const timer = window.setTimeout(() => {
      setApplyTrigger((n) => n + 1);
    }, 150);
    return () => clearTimeout(timer);
  }, [editorCode, liveAutoApply]);

  const advancePreset = useCallback(
    (order: AutoCycleSettings['order']) => {
      setPresets((curr) => {
        if (curr.length <= 1) return curr;
        const currentIdx = curr.findIndex((p) => p.id === activePresetId);
        let nextIdx = (currentIdx + 1) % curr.length;
        if (order === 'random') {
          nextIdx = Math.floor(Math.random() * curr.length);
          if (nextIdx === currentIdx) nextIdx = (currentIdx + 1) % curr.length;
        }
        const next = curr[nextIdx];
        if (next) {
          setActivePresetId(next.id);
          setEditorCode(next.code);
          setDiagnostic(null);
        }
        return curr;
      });
    },
    [activePresetId]
  );

  // Auto-cycle on Time Interval (minimum 10s)
  const visualizerVisible = section === 'vizual' || (section === 'audio' && activeAudioPanel === null);
  useEffect(() => {
    if (!autoCycle.enabled || autoCycle.trigger !== 'time' || !visualizerVisible) return;
    const ms = Math.max(10, autoCycle.intervalSec) * 1000;
    const timer = window.setInterval(() => {
      advancePreset(autoCycle.order);
    }, ms);
    return () => clearInterval(timer);
  }, [autoCycle.enabled, autoCycle.trigger, autoCycle.intervalSec, autoCycle.order, visualizerVisible, advancePreset]);

  // Auto-cycle on Track Change
  const prevTrackIdForCycleRef = useRef<string | null>(activeTrackId);
  useEffect(() => {
    if (prevTrackIdForCycleRef.current !== activeTrackId) {
      prevTrackIdForCycleRef.current = activeTrackId;
      if (autoCycle.enabled && autoCycle.trigger === 'track' && isPlaying) {
        advancePreset(autoCycle.order);
      }
    }
  }, [activeTrackId, autoCycle.enabled, autoCycle.trigger, autoCycle.order, isPlaying, advancePreset]);

  // Active Track & Strict Tab-Isolated Playback Scope (matching visible library sort order)
  const activeTrack = useMemo(
    () => tracks.find((t) => t.id === activeTrackId) ?? null,
    [tracks, activeTrackId]
  );

  const inspectingTrack = useMemo(
    () => (inspectingTrackId ? tracks.find((t) => t.id === inspectingTrackId) ?? null : null),
    [tracks, inspectingTrackId]
  );

  const playbackScopeTracks = useMemo(() => {
    const targetTab = activeTrack?.sourceTab ?? libraryTab;
    const scoped = tracks.filter((t) => t.sourceTab === targetTab);
    const dir = librarySortDir === 'asc' ? 1 : -1;
    return [...scoped].sort((a, b) => {
      switch (librarySortField) {
        case 'name':
          return dir * a.title.localeCompare(b.title);
        case 'duration':
          return dir * ((a.duration || 0) - (b.duration || 0));
        case 'artist':
          return dir * (a.id3?.artist || a.artist).localeCompare(b.id3?.artist || b.artist);
        case 'album':
          return dir * (a.id3?.album || '').localeCompare(b.id3?.album || '');
        case 'bpm':
          return dir * ((a.bpm || 0) - (b.bpm || 0));
        case 'key':
          return dir * (a.musicalKey || '').localeCompare(b.musicalKey || '');
        case 'added':
          return dir * (a.addedAt - b.addedAt);
        case 'custom':
        default: {
          const oa = a.customOrder ?? a.addedAt;
          const ob = b.customOrder ?? b.addedAt;
          return dir * (oa - ob);
        }
      }
    });
  }, [tracks, activeTrack, libraryTab, librarySortField, librarySortDir]);

  const advanceAfterEnded = useCallback(() => {
    const el = audioElRef.current;
    if (repeatMode === 'one') {
      if (bufferModeRef.current) {
        audioEngine.seekBufferPlayback(0, true, mixer.playbackRate, () => advanceAfterEndedRef.current());
        return;
      }
      if (el) {
        el.currentTime = 0;
        void el.play();
      }
      return;
    }
    if (playbackScopeTracks.length === 0) {
      setIsPlaying(false);
      return;
    }
    const scopeIdx = playbackScopeTracks.findIndex((t) => t.id === activeTrackId);
    if (shuffle && librarySortField !== 'custom' && playbackScopeTracks.length > 1) {
      let nextIdx = Math.floor(Math.random() * playbackScopeTracks.length);
      if (nextIdx === scopeIdx) nextIdx = (nextIdx + 1) % playbackScopeTracks.length;
      setActiveTrackId(playbackScopeTracks[nextIdx].id);
      return;
    }
    if (scopeIdx >= 0 && scopeIdx + 1 < playbackScopeTracks.length) {
      setActiveTrackId(playbackScopeTracks[scopeIdx + 1].id);
    } else if (repeatMode === 'all') {
      setActiveTrackId(playbackScopeTracks[0].id);
    } else {
      setIsPlaying(false);
    }
  }, [
    audioEngine,
    activeTrackId,
    playbackScopeTracks,
    repeatMode,
    shuffle,
    librarySortField,
    mixer.playbackRate,
  ]);

  const advanceAfterEndedRef = useRef(advanceAfterEnded);
  advanceAfterEndedRef.current = advanceAfterEnded;

  const tryPlayViaBufferFallback = useCallback(
    async (track: AudioTrack): Promise<boolean> => {
      try {
        const dur = await audioEngine.loadAndPlayBufferFromUrl(
          track.url,
          mixer.playbackRate,
          () => advanceAfterEndedRef.current()
        );
        bufferModeRef.current = true;
        setDuration(dur);
        setCurrentTime(0);
        setTracks((prev) => prev.map((t) => (t.id === track.id ? { ...t, duration: dur } : t)));
        setIsPlaying(true);
        return true;
      } catch {
        bufferModeRef.current = false;
        return false;
      }
    },
    [audioEngine, mixer.playbackRate]
  );

  // Sync currentTime progress when Web Audio buffer fallback is playing
  useEffect(() => {
    if (!isPlaying || !bufferModeRef.current) return;
    const id = window.setInterval(() => {
      if (bufferModeRef.current) {
        setCurrentTime(audioEngine.getBufferCurrentTime());
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [audioEngine, isPlaying, activeTrackId]);

  // Persistent <audio> event bindings + Crossfade envelope + Isolated Track Advance
  useEffect(() => {
    const el = audioElRef.current;
    if (!el) return;

    const onTime = () => {
      if (bufferModeRef.current) return;
      const t = el.currentTime || 0;
      const d = el.duration || 0;
      setCurrentTime(t);

      // Smooth crossfade envelope near track edges when crossfadeSec > 0
      if (mixer.crossfadeSec > 0 && Number.isFinite(d) && d > mixer.crossfadeSec * 1.2) {
        const fadeInDur = Math.min(1.8, mixer.crossfadeSec * 0.5);
        let fadeVol = 1;
        if (t < fadeInDur) {
          fadeVol = Math.max(0.05, t / fadeInDur);
        } else if (d - t < mixer.crossfadeSec) {
          fadeVol = Math.max(0.02, (d - t) / mixer.crossfadeSec);
        }
        el.volume = Math.min(1, Math.max(0, fadeVol));
      } else {
        el.volume = 1;
      }
    };

    const onMeta = () => {
      if (bufferModeRef.current) return;
      const dur = Number.isFinite(el.duration) ? el.duration : 0;
      setDuration(dur);
      if (activeTrackId) {
        setTracks((prev) =>
          prev.map((t) => (t.id === activeTrackId ? { ...t, duration: dur } : t))
        );
      }
    };

    const onEnded = () => {
      if (bufferModeRef.current) return;
      advanceAfterEndedRef.current();
    };

    const onError = () => {
      if (bufferModeRef.current) return;
      const currTrack = tracksRef.current.find((t) => t.id === activeTrackId);
      if (currTrack && isPlaying) {
        void tryPlayViaBufferFallback(currTrack).then((ok) => {
          if (!ok) {
            setIsPlaying(false);
            const fmt = currTrack.mimeType || extractFormatTag(currTrack.url);
            notify(
              `"${currTrack.title}" (${fmt}) bu brauzerdə dekodlana bilmədi və ya CORS məhdudiyyəti var.`,
              'error'
            );
          }
        });
      } else {
        setIsPlaying(false);
      }
    };

    el.addEventListener('timeupdate', onTime);
    el.addEventListener('loadedmetadata', onMeta);
    el.addEventListener('ended', onEnded);
    el.addEventListener('error', onError);
    return () => {
      el.removeEventListener('timeupdate', onTime);
      el.removeEventListener('loadedmetadata', onMeta);
      el.removeEventListener('ended', onEnded);
      el.removeEventListener('error', onError);
    };
  }, [activeTrackId, mixer.crossfadeSec, isPlaying, notify, tryPlayViaBufferFallback]);

  // Sync <audio> src when activeTrack changes
  useEffect(() => {
    const el = audioElRef.current;
    if (!el || !activeTrack || audioSource !== 'file') return;

    const resolvedSrc = new URL(activeTrack.url, window.location.href).href;
    if (el.src !== resolvedSrc) {
      audioEngine.stopBufferPlayback();
      bufferModeRef.current = false;
      el.crossOrigin = activeTrack.origin === 'url' ? 'anonymous' : null;
      el.src = activeTrack.url;
      el.playbackRate = mixer.playbackRate;
      syncPreservesPitch(el, mixer.preservesPitch);
      el.load();
      setCurrentTime(0);
    }
    if (isPlaying && !bufferModeRef.current) {
      audioEngine.attachAudioElement(el);
      void audioEngine
        .resumeContext()
        .then(() => el.play())
        .catch(async () => {
          const ok = await tryPlayViaBufferFallback(activeTrack);
          if (!ok) setIsPlaying(false);
        });
    }
  }, [
    activeTrack,
    audioSource,
    isPlaying,
    mixer.playbackRate,
    mixer.preservesPitch,
    audioEngine,
    tryPlayViaBufferFallback,
  ]);

  // Dispose engines & exporters on unmount
  useEffect(() => {
    return () => {
      videoExporterRef.current?.dispose();
      audioEngine.dispose();
    };
  }, [audioEngine]);

  // Recording duration timer
  useEffect(() => {
    if (!isRecording) {
      setRecordSeconds(0);
      return;
    }
    const timer = window.setInterval(() => {
      setRecordSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [isRecording]);

  const handleTogglePlay = useCallback(async () => {
    if (audioSource === 'synth') {
      audioEngine.stopSynth();
      setAudioSource('file');
      setIsPlaying(false);
      notify('Sintezator dayandırıldı.', 'info');
      return;
    }
    if (audioSource === 'mic') {
      audioEngine.stopMicrophone();
      setAudioSource('file');
      setIsPlaying(false);
      notify('Mikrofon girişi bağlandı.', 'info');
      return;
    }

    const el = audioElRef.current;
    if (!el || !activeTrack) {
      audioEngine.startSynth(synthSettings);
      setAudioSource('synth');
      setIsPlaying(true);
      notify(`Sintezator işə salındı (${synthSettings.bpm} BPM).`, 'info');
      return;
    }

    if (bufferModeRef.current && audioEngine.isBufferActive()) {
      await audioEngine.resumeContext();
      if (isPlaying) {
        const pos = audioEngine.pauseBufferPlayback();
        setCurrentTime(pos);
        setIsPlaying(false);
      } else {
        audioEngine.resumeBufferPlayback(mixer.playbackRate, () => advanceAfterEndedRef.current());
        setIsPlaying(true);
      }
      return;
    }

    audioEngine.attachAudioElement(el);
    await audioEngine.resumeContext();

    if (el.paused) {
      const resolvedSrc = new URL(activeTrack.url, window.location.href).href;
      if (el.src !== resolvedSrc) {
        el.crossOrigin = activeTrack.origin === 'url' ? 'anonymous' : null;
        el.src = activeTrack.url;
        el.load();
      }
      el.playbackRate = mixer.playbackRate;
      syncPreservesPitch(el, mixer.preservesPitch);
      try {
        await el.play();
        setIsPlaying(true);
      } catch (err) {
        const ok = await tryPlayViaBufferFallback(activeTrack);
        if (!ok) {
          notify(err instanceof Error ? err.message : 'Oxutma başladıla bilmədi.', 'error');
        }
      }
    } else {
      el.pause();
      setIsPlaying(false);
    }
  }, [
    audioEngine,
    audioSource,
    activeTrack,
    isPlaying,
    mixer.playbackRate,
    mixer.preservesPitch,
    synthSettings,
    notify,
    tryPlayViaBufferFallback,
  ]);

  const handlePlayTrack = useCallback(
    async (trackId: string) => {
      const track = tracks.find((t) => t.id === trackId);
      const el = audioElRef.current;
      if (!track || !el) return;

      audioEngine.stopSynth();
      audioEngine.stopMicrophone();
      audioEngine.stopBufferPlayback();
      bufferModeRef.current = false;
      setAudioSource('file');
      setActiveTrackId(track.id);

      audioEngine.attachAudioElement(el);
      await audioEngine.resumeContext();
      el.crossOrigin = track.origin === 'url' ? 'anonymous' : null;
      el.src = track.url;
      el.playbackRate = mixer.playbackRate;
      syncPreservesPitch(el, mixer.preservesPitch);
      el.load();
      try {
        await el.play();
        setIsPlaying(true);
      } catch (err) {
        const ok = await tryPlayViaBufferFallback(track);
        if (!ok) {
          notify(
            err instanceof Error ? err.message : 'Trek bu brauzer formatında oxudula bilmədi.',
            'error'
          );
        }
      }
    },
    [
      tracks,
      audioEngine,
      mixer.playbackRate,
      mixer.preservesPitch,
      notify,
      tryPlayViaBufferFallback,
    ]
  );

  const handlePrevTrack = useCallback(() => {
    if (playbackScopeTracks.length === 0) return;
    if (currentTime > 3) {
      if (bufferModeRef.current && audioEngine.isBufferActive()) {
        audioEngine.seekBufferPlayback(0, isPlaying, mixer.playbackRate, () =>
          advanceAfterEndedRef.current()
        );
        setCurrentTime(0);
        return;
      }
      if (audioElRef.current) {
        audioElRef.current.currentTime = 0;
        return;
      }
    }
    const idx = playbackScopeTracks.findIndex((t) => t.id === activeTrackId);
    const safeIdx = idx >= 0 ? idx : 0;
    const prevIdx = (safeIdx - 1 + playbackScopeTracks.length) % playbackScopeTracks.length;
    void handlePlayTrack(playbackScopeTracks[prevIdx].id);
  }, [
    playbackScopeTracks,
    currentTime,
    activeTrackId,
    handlePlayTrack,
    audioEngine,
    isPlaying,
    mixer.playbackRate,
  ]);

  const handleNextTrack = useCallback(() => {
    if (playbackScopeTracks.length === 0) return;
    const idx = playbackScopeTracks.findIndex((t) => t.id === activeTrackId);
    const safeIdx = idx >= 0 ? idx : 0;
    const nextIdx =
      shuffle && librarySortField !== 'custom' && playbackScopeTracks.length > 1
        ? (safeIdx + 1 + Math.floor(Math.random() * (playbackScopeTracks.length - 1))) %
          playbackScopeTracks.length
        : (safeIdx + 1) % playbackScopeTracks.length;
    void handlePlayTrack(playbackScopeTracks[nextIdx].id);
  }, [playbackScopeTracks, activeTrackId, shuffle, librarySortField, handlePlayTrack]);

  // MediaSession API for screen-lock controls & OS background audio priority
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    const ms = navigator.mediaSession;
    try {
      if ('MediaMetadata' in window) {
        const metaTitle =
          audioSource === 'synth'
            ? `Sintezator (${synthSettings.bpm} BPM)`
            : audioSource === 'mic'
              ? 'Canlı Mikrofon Girişi'
              : activeTrack?.id3?.title || activeTrack?.title || 'Audio INJECSIA';
        const metaArtist =
          audioSource === 'file'
            ? activeTrack?.id3?.artist || activeTrack?.artist || 'Audio INJECSIA'
            : 'Canlı Audio Mühərriki';
        const artwork =
          audioSource === 'file' && activeTrack?.id3?.coverArtUrl
            ? [{ src: activeTrack.id3.coverArtUrl }]
            : undefined;
        ms.metadata = new MediaMetadata({
          title: metaTitle,
          artist: metaArtist,
          album: activeTrack?.id3?.album || 'Audio INJECSIA',
          artwork,
        });
      }
      ms.playbackState = isPlaying ? 'playing' : 'paused';
    } catch {
      // ignore unsupported MediaMetadata
    }

    const bindHandler = (
      action: MediaSessionAction,
      handler: MediaSessionActionHandler | null
    ) => {
      try {
        ms.setActionHandler(action, handler);
      } catch {
        // unsupported action on this platform
      }
    };

    bindHandler('play', () => void handleTogglePlay());
    bindHandler('pause', () => void handleTogglePlay());
    bindHandler('previoustrack', handlePrevTrack);
    bindHandler('nexttrack', handleNextTrack);
    bindHandler('seekto', (details) => {
      if (details.seekTime === undefined) return;
      if (bufferModeRef.current && audioEngine.isBufferActive()) {
        audioEngine.seekBufferPlayback(details.seekTime, isPlaying, mixer.playbackRate, () =>
          advanceAfterEndedRef.current()
        );
        setCurrentTime(details.seekTime);
      } else if (audioElRef.current) {
        audioElRef.current.currentTime = details.seekTime;
        setCurrentTime(details.seekTime);
      }
    });

    return () => {
      bindHandler('play', null);
      bindHandler('pause', null);
      bindHandler('previoustrack', null);
      bindHandler('nexttrack', null);
      bindHandler('seekto', null);
    };
  }, [
    audioSource,
    activeTrack,
    synthSettings.bpm,
    isPlaying,
    handleTogglePlay,
    handlePrevTrack,
    handleNextTrack,
  ]);

  // Global keyboard shortcuts (Space = play/pause, V = toggle audio/vizual)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'TEXTAREA' ||
          target.tagName === 'INPUT' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        void handleTogglePlay();
      } else if (e.key === 'v' || e.key === 'V') {
        e.preventDefault();
        setSection((s) => (s === 'audio' ? 'vizual' : 'audio'));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleTogglePlay]);

  const isDefaultTamperMatch = useCallback(
    (track: AudioTrack): boolean => {
      if (track.sourceTab !== 'user') return false;
      const defaultTracks = tracksRef.current.filter((t) => t.sourceTab === 'default');
      if (track.fingerprint) {
        for (const def of defaultTracks) {
          if (def.fingerprint && isFingerprintMatch(track.fingerprint, def.fingerprint)) {
            return true;
          }
        }
        for (const fp of defaultFingerprintsRef.current) {
          if (isFingerprintMatch(track.fingerprint, fp)) {
            return true;
          }
        }
      }
      // Secondary guard: exact fileSize + normalized title against Default catalog
      if (track.fileSize && track.fileSize > 0) {
        const normTitle = track.title.toLowerCase().trim();
        for (const def of defaultTracks) {
          if (
            def.fileSize === track.fileSize &&
            (normTitle === def.title.toLowerCase().trim() ||
              Math.abs((def.duration || 0) - (track.duration || 0)) < 1.2)
          ) {
            return true;
          }
        }
      }
      return false;
    },
    []
  );

  const handleReorderTrack = useCallback(
    (tab: LibraryTab, fromId: string, toId: string) => {
      if (fromId === toId) return;
      setTracks((prev) => {
        const tabList = prev
          .filter((t) => t.sourceTab === tab)
          .sort((a, b) => (a.customOrder ?? a.addedAt) - (b.customOrder ?? b.addedAt));
        const fromIdx = tabList.findIndex((t) => t.id === fromId);
        const toIdx = tabList.findIndex((t) => t.id === toId);
        if (fromIdx < 0 || toIdx < 0) return prev;
        const reordered = [...tabList];
        const [moved] = reordered.splice(fromIdx, 1);
        reordered.splice(toIdx, 0, moved);
        const rankMap = new Map<string, number>();
        reordered.forEach((item, i) => rankMap.set(item.id, i));
        const nextTracks = prev.map((t) =>
          t.sourceTab === tab ? { ...t, customOrder: rankMap.get(t.id) ?? t.customOrder } : t
        );
        savePlaylistOrderFromTracks(
          nextTracks,
          tab === 'default' ? { defaultManual: true } : { userManual: true }
        );
        for (const t of nextTracks) {
          if (t.sourceTab === 'user' && t.origin === 'file') {
            void updateUserFileTrackMetadataInDb(t);
          }
        }
        return nextTracks;
      });
      setLibrarySortField('custom');
      setLibrarySortDir('asc');
    },
    []
  );

  const handleToggleShuffle = useCallback(() => {
    setShuffle((prevShuffle) => {
      const nextShuffle = !prevShuffle;
      if (nextShuffle) {
        setTracks((curr) => {
          const tabList = curr.filter((t) => t.sourceTab === libraryTab);
          if (tabList.length <= 1) return curr;
          const shuffled = [...tabList];
          for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
          }
          const rankMap = new Map<string, number>();
          shuffled.forEach((item, idx) => rankMap.set(item.id, idx));
          const updated = curr.map((t) =>
            t.sourceTab === libraryTab
              ? { ...t, customOrder: rankMap.get(t.id) ?? t.customOrder }
              : t
          );
          savePlaylistOrderFromTracks(
            updated,
            libraryTab === 'default' ? { defaultManual: true } : { userManual: true }
          );
          return updated;
        });
        setLibrarySortField('custom');
        setLibrarySortDir('asc');
        notify('Pleylist təsadüfi ardıcıllıqla qarışdırıldı.', 'info');
      } else {
        // Deactivating shuffle immediately restores the ID3 track-number default order
        setTracks((curr) => {
          const tabSorted = sortTracksByDefaultId3Order(
            curr.filter((t) => t.sourceTab === libraryTab)
          );
          const rankMap = new Map(tabSorted.map((item) => [item.id, item.customOrder]));
          const updated = curr.map((t) =>
            t.sourceTab === libraryTab
              ? { ...t, customOrder: rankMap.get(t.id) ?? t.customOrder }
              : t
          );
          savePlaylistOrderFromTracks(
            updated,
            libraryTab === 'default' ? { defaultManual: false } : { userManual: false }
          );
          return updated;
        });
        setLibrarySortField('custom');
        setLibrarySortDir('asc');
        notify('Qarışıq rejim söndürüldü, siyahı ID3 default sırasına qaytarıldı.', 'info');
      }
      return nextShuffle;
    });
  }, [libraryTab, notify]);

  const handleSaveId3Tags = useCallback(
    async (trackId: string, nextTags: TrackId3Tags): Promise<boolean> => {
      const target = tracksRef.current.find((t) => t.id === trackId);
      if (!target) return false;
      if (isDefaultTamperMatch(target)) {
        return false;
      }

      const nextTitle = nextTags.title?.trim() || target.title;
      const nextArtist = nextTags.artist?.trim() || target.artist;
      const nextKey = nextTags.initialKey?.trim() || target.musicalKey;
      const parsedBpm = Number(nextTags.bpm);
      const nextBpm = Number.isFinite(parsedBpm) && parsedBpm > 0 ? parsedBpm : target.bpm;

      const updatedBase: AudioTrack = {
        ...target,
        title: nextTitle,
        artist: nextArtist,
        musicalKey: nextKey,
        bpm: nextBpm,
        id3: {
          ...target.id3,
          ...nextTags,
          title: nextTitle,
          artist: nextArtist,
          versionTag: nextTags.versionTag || 'ID3v2.3',
        },
      };

      if (target.origin === 'file') {
        try {
          const storedBlob = await getUserTrackBlobFromDb(trackId);
          const sourceBlob =
            storedBlob ?? (await fetch(target.url).then((r) => (r.ok ? r.blob() : null)));
          let nextUrl = target.url;
          let finalBlob = sourceBlob ?? undefined;
          let nextSize = target.fileSize;

          if (sourceBlob) {
            const rewritten = await writeId3v2ToAudioBlob(sourceBlob, updatedBase.id3!);
            finalBlob = rewritten;
            nextSize = rewritten.size;
            nextUrl = URL.createObjectURL(rewritten);
            if (target.url.startsWith('blob:')) {
              setTimeout(() => URL.revokeObjectURL(target.url), 3000);
            }
          }

          const finalTrack: AudioTrack = {
            ...updatedBase,
            url: nextUrl,
            fileSize: nextSize,
          };
          await updateUserFileTrackMetadataInDb(finalTrack, finalBlob);
          setTracks((prev) => prev.map((t) => (t.id === trackId ? finalTrack : t)));
          notify(`"${nextTitle}" ID3 teqləri yadda saxlanıldı.`, 'success');
          return true;
        } catch (err) {
          notify(
            err instanceof Error ? err.message : 'ID3 teqləri fayla yazıla bilmədi.',
            'error'
          );
          return false;
        }
      }

      setTracks((prev) => prev.map((t) => (t.id === trackId ? updatedBase : t)));
      notify(`"${nextTitle}" məlumatları yeniləndi.`, 'success');
      return true;
    },
    [isDefaultTamperMatch, notify]
  );

  const handleDownloadTrack = useCallback(
    async (track: AudioTrack) => {
      try {
        const cleanTitle = (track.title || 'audio').replace(/[\\/:*?"<>|]+/g, '_').trim();
        const extRaw = (track.format || track.mimeType || 'mp3')
          .toLowerCase()
          .replace(/^audio\//, '')
          .replace(/[^a-z0-9]/g, '');
        const ext = extRaw && extRaw.length <= 5 ? extRaw : 'mp3';
        const fileName = `${cleanTitle}.${ext}`;

        let downloadBlob: Blob | null = null;
        if (track.origin === 'file') {
          downloadBlob = await getUserTrackBlobFromDb(track.id);
        }
        if (!downloadBlob) {
          const res = await fetch(track.url);
          if (res.ok) {
            downloadBlob = await res.blob();
          }
        }

        if (downloadBlob) {
          const objUrl = URL.createObjectURL(downloadBlob);
          const a = document.createElement('a');
          a.href = objUrl;
          a.download = fileName;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          setTimeout(() => URL.revokeObjectURL(objUrl), 3000);
          notify(`Endirilir: ${fileName}`, 'success');
          return;
        }

        const fallbackLink = document.createElement('a');
        fallbackLink.href = track.url;
        fallbackLink.download = fileName;
        document.body.appendChild(fallbackLink);
        fallbackLink.click();
        document.body.removeChild(fallbackLink);
      } catch (err) {
        notify(
          err instanceof Error ? err.message : 'Fayl endirilərkən xəta baş verdi.',
          'error'
        );
      }
    },
    [notify]
  );

  const handleRemoveTrack = (trackId: string) => {
    setTracks((prev) => {
      const target = prev.find((t) => t.id === trackId);
      if (target && target.origin === 'file') {
        URL.revokeObjectURL(target.url);
        void removeUserFileTrackFromDb(trackId);
      }
      const next = prev.filter((t) => t.id !== trackId);
      savePlaylistOrderFromTracks(next);
      if (trackId === activeTrackId) {
        const sameTabNext = next.filter((t) =>
          target ? t.sourceTab === target.sourceTab : true
        );
        const fallbackNext = sameTabNext[0] ?? next[0] ?? null;
        if (!fallbackNext) {
          audioElRef.current?.pause();
          setIsPlaying(false);
          setCurrentTime(0);
          setDuration(0);
          setActiveTrackId(null);
        } else {
          setActiveTrackId(fallbackNext.id);
        }
      }
      return next;
    });
  };

  const handleAddUrlTrack = (url: string, title?: string) => {
    const cleanUrl = url.trim();
    if (!/^https?:\/\/.+/i.test(cleanUrl)) {
      notify('Düzgün http:// və ya https:// audio linki daxil edin.', 'warning');
      return;
    }
    const derivedName =
      title ||
      cleanUrl.split('/').pop()?.split('?')[0]?.replace(/\.[^.]+$/, '') ||
      'URL Audio Axını';
    const nextOrder =
      tracksRef.current
        .filter((t) => t.sourceTab === 'user')
        .reduce((max, t) => Math.max(max, t.customOrder ?? 0), -1) + 1;
    const newTrack: AudioTrack = {
      id: `url-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: derivedName,
      artist: 'URL Axını',
      duration: 0,
      url: cleanUrl,
      sourceTab: 'user',
      origin: 'url',
      addedAt: Date.now(),
      customOrder: nextOrder,
    };
    setTracks((prev) => {
      const next = [...prev, newTrack];
      savePlaylistOrderFromTracks(next);
      return next;
    });
    setLibraryTab('user');
    notify(`"${derivedName}" İstifadəçi siyahısına əlavə olundu.`, 'success');
  };

  // Universal file ingestion (Audio files/folders OR Visualization presets)
  const handleIngestFiles = useCallback(
    async (fileList: FileList) => {
      const files = Array.from(fileList);
      const addedTracks: AudioTrack[] = [];
      let nextOrder =
        tracksRef.current
          .filter((t) => t.sourceTab === 'user')
          .reduce((max, t) => Math.max(max, t.customOrder ?? 0), -1) + 1;

      for (const file of files) {
        if (isAudioFile(file)) {
          const url = URL.createObjectURL(file);
          const fmt = extractFormatTag(file.name);
          const newTrack: AudioTrack = {
            id: `track-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            title: file.name.replace(/\.[^.]+$/, ''),
            artist: 'İstifadəçi Faylı',
            duration: 0,
            url,
            sourceTab: 'user',
            origin: 'file',
            addedAt: Date.now(),
            customOrder: nextOrder++,
            fileSize: file.size,
            mimeType: file.type || fmt,
            format: fmt,
          };
          addedTracks.push(newTrack);
          void saveUserFileTrackToDb(newTrack, file);
          continue;
        }

        // Otherwise treat as visualization preset
        try {
          const buf = await file.arrayBuffer();
          if (isLikelyBinaryBuffer(buf)) {
            notify(
              `"${file.name}" kompilasiya edilmiş binar plagindir (.dll/.avs/.so). Brauzer mühitində icra edilmir.`,
              'warning'
            );
            continue;
          }
          const text = new TextDecoder('utf-8').decode(buf);
          const { preset, warning } = await detectAndParsePresetFile(file.name, text);
          const savedPreset: VisualizerPreset = { ...preset, isCustom: true };
          setPresets((prev) => {
            const next = [savedPreset, ...prev];
            try {
              localStorage.setItem(
                STORAGE_CUSTOM_PRESETS_KEY,
                JSON.stringify(next.filter((p) => p.isCustom).slice(0, 40))
              );
            } catch {
              // ignore quota
            }
            return next;
          });
          setActivePresetId(savedPreset.id);
          setEditorCode(savedPreset.code);
          setDiagnostic(null);
          setSection('vizual');
          notify(`"${savedPreset.name}" (${savedPreset.originTag}) yükləndi!`, 'success');
          if (warning) {
            notify(warning, 'info');
          }
        } catch (err) {
          notify(
            err instanceof Error ? err.message : `${file.name} oxuna bilmədi.`,
            'error'
          );
        }
      }

      if (addedTracks.length > 0) {
        setTracks((prev) => {
          const next = [...prev, ...addedTracks];
          savePlaylistOrderFromTracks(next);
          return next;
        });
        setLibraryTab('user');
        notify(`${addedTracks.length} audio fayl İstifadəçi siyahısına əlavə olundu.`, 'success');
      }
    },
    [notify]
  );

  // Equalizer Handlers
  const handleChangeEqBandCount = (nextCount: EqBandCount) => {
    setEqBandCount(nextCount);
    const presetObj = allEqPresets.find((p) => p.id === activeEqPresetId);
    if (presetObj) {
      setEqGains(getPresetBandsForCount(presetObj, nextCount));
      setEqPreamp(getPresetPreampForCount(presetObj, nextCount));
    } else {
      setEqGains((prev) => resampleCurve(prev, nextCount));
    }
  };

  const handleChangeEqBandGain = (index: number, value: number) => {
    setEqGains((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
    setActiveEqPresetId('custom');
  };

  const handleSelectEqPreset = (preset: EqPresetItem) => {
    setActiveEqPresetId(preset.id);
    setEqGains(getPresetBandsForCount(preset, eqBandCount));
    setEqPreamp(getPresetPreampForCount(preset, eqBandCount));
    setEqLowGain(preset.lowGain);
    setEqHighGain(preset.highGain);
  };

  const handleSaveCustomEqPreset = (name: string) => {
    const newPreset: EqPresetItem = {
      id: `eq-custom-${Date.now()}`,
      name,
      isCustom: true,
      preamp: eqPreamp,
      preamp16: eqPreamp,
      preamp32: eqPreamp,
      preamp64: eqPreamp,
      lowGain: eqLowGain,
      highGain: eqHighGain,
      bands16: eqBandCount === 16 ? [...eqGains] : resampleCurve(eqGains, 16),
      bands32: eqBandCount === 32 ? [...eqGains] : resampleCurve(eqGains, 32),
      bands64: eqBandCount === 64 ? [...eqGains] : resampleCurve(eqGains, 64),
    };
    setCustomEqPresets((prev) => {
      const next = [newPreset, ...prev];
      try {
        localStorage.setItem(STORAGE_CUSTOM_EQ_KEY, JSON.stringify(next));
      } catch {
        // ignore quota
      }
      return next;
    });
    setActiveEqPresetId(newPreset.id);
    notify(`"${name}" EQ preseti saxlanıldı.`, 'success');
  };

  const handleDeleteCustomEqPreset = (id: string) => {
    setCustomEqPresets((prev) => {
      const next = prev.filter((p) => p.id !== id);
      try {
        localStorage.setItem(STORAGE_CUSTOM_EQ_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
    if (activeEqPresetId === id) {
      handleSelectEqPreset(BUILTIN_EQ_PRESETS[0]);
    }
    notify('Fərdi EQ preseti silindi.', 'info');
  };

  // Extras Handlers (Synth & Mic)
  const handleToggleSynth = () => {
    if (audioSource === 'synth') {
      audioEngine.stopSynth();
      setAudioSource('file');
      setIsPlaying(false);
      notify('Sintezator dayandırıldı.', 'info');
    } else {
      audioElRef.current?.pause();
      audioEngine.stopMicrophone();
      audioEngine.startSynth(synthSettings);
      setAudioSource('synth');
      setIsPlaying(true);
      notify(`Sintezator işə salındı (${synthSettings.bpm} BPM).`, 'success');
    }
  };

  const handleUpdateSynth = (next: SynthSettings) => {
    setSynthSettings(next);
    audioEngine.updateSynthSettings(next);
  };

  const handleToggleMic = async () => {
    if (audioSource === 'mic') {
      audioEngine.stopMicrophone();
      setAudioSource('file');
      setIsPlaying(false);
      notify('Mikrofon girişi bağlandı.', 'info');
      return;
    }
    try {
      audioElRef.current?.pause();
      audioEngine.stopSynth();
      await audioEngine.startMicrophone(micSettings);
      setAudioSource('mic');
      setIsPlaying(true);
      notify('Canlı mikrofon girişi qoşuldu.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Mikrofon icazəsi alınmadı.', 'error');
    }
  };

  const handleUpdateMic = (next: MicSettings) => {
    const deviceChanged = next.deviceId !== micSettings.deviceId;
    const constraintsChanged =
      next.echoCancellation !== micSettings.echoCancellation ||
      next.noiseSuppression !== micSettings.noiseSuppression ||
      next.autoGainControl !== micSettings.autoGainControl;
    setMicSettings(next);
    audioEngine.updateMicSettings(next);
    if (audioSource === 'mic' && (deviceChanged || constraintsChanged)) {
      void audioEngine.startMicrophone(next).catch((err) => {
        notify(err instanceof Error ? err.message : 'Mikrofon yenilənə bilmədi.', 'error');
      });
    }
  };

  const handleResetExtras = () => {
    const defSynth = { ...DEFAULT_SYNTH_SETTINGS };
    const defMic = { ...DEFAULT_MIC_SETTINGS };
    setSynthSettings(defSynth);
    setMicSettings(defMic);
    audioEngine.updateSynthSettings(defSynth);
    audioEngine.updateMicSettings(defMic);
    notify('Sintezator və mikrofon ayarları sıfırlandı.', 'info');
  };

  // Visualization Preset Handlers
  const persistCustomPresets = (list: VisualizerPreset[]) => {
    try {
      localStorage.setItem(
        STORAGE_CUSTOM_PRESETS_KEY,
        JSON.stringify(list.filter((p) => p.isCustom).slice(0, 40))
      );
    } catch {
      // ignore
    }
  };

  const handleSelectPreset = useCallback((preset: VisualizerPreset) => {
    setActivePresetId(preset.id);
    setEditorCode(preset.code);
    setDiagnostic(null);
    if (!preset.code && preset.url) {
      void ensurePresetHydrated(preset).then((hydrated) => {
        setPresets((prev) => prev.map((p) => (p.id === hydrated.id ? { ...p, ...hydrated } : p)));
        if (activePresetIdRef.current === hydrated.id) {
          setEditorCode(hydrated.code);
          setApplyTrigger((n) => n + 1);
        }
      });
    }
  }, []);

  const handleToggleFavorite = (id: string) => {
    setPresets((prev) => {
      const next = prev.map((p) => (p.id === id ? { ...p, isFavorite: !p.isFavorite } : p));
      const favIds = next.filter((p) => p.isFavorite).map((p) => p.id);
      try {
        localStorage.setItem(STORAGE_FAVORITES_KEY, JSON.stringify(favIds));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleCreateNewPreset = (templateKind: EngineId | 'milk-ini') => {
    const tpl = buildStarterTemplate(templateKind);
    const created: VisualizerPreset = {
      id: `custom-${Date.now()}`,
      name: tpl.name,
      engine: tpl.engine,
      format: tpl.format,
      originTag: tpl.originTag,
      description: 'İstifadəçi tərəfindən yaradılmış yeni preset.',
      code: tpl.code,
      isCustom: true,
    };
    setPresets((prev) => {
      const next = [created, ...prev];
      persistCustomPresets(next);
      return next;
    });
    setActivePresetId(created.id);
    setEditorCode(created.code);
    setDiagnostic(null);
    notify(`"${created.name}" yaradıldı.`, 'success');
  };

  const handleUpdateCurrentPreset = () => {
    const updated: VisualizerPreset = {
      ...activePreset,
      code: editorCode,
      isCustom: true,
    };
    setPresets((prev) => {
      const next = prev.map((p) => (p.id === activePreset.id ? updated : p));
      persistCustomPresets(next);
      return next;
    });
    notify(`"${activePreset.name}" yeniləndi və yadda saxlanıldı.`, 'success');
  };

  const handleSaveAsNewPreset = (name: string) => {
    const cloned: VisualizerPreset = {
      ...activePreset,
      id: `custom-${Date.now()}`,
      name,
      code: editorCode,
      isCustom: true,
      isFavorite: false,
    };
    setPresets((prev) => {
      const next = [cloned, ...prev];
      persistCustomPresets(next);
      return next;
    });
    setActivePresetId(cloned.id);
    notify(`"${name}" yeni preset kimi yadda saxlanıldı.`, 'success');
  };

  const handleExportPreset = async (target?: 'native' | 'milk-ini' | 'butterchurn-json') => {
    try {
      const hydrated =
        !editorCode && activePreset.url ? await ensurePresetHydrated(activePreset) : activePreset;
      const sourceCode = editorCode || hydrated.code;
      const payload = await getExportPayload(hydrated, sourceCode, target);
      const blob = new Blob([payload.content], { type: payload.mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = payload.filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      notify(`Endirildi: ${payload.filename}`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'İxrac zamanı xəta.', 'error');
    }
  };

  // Video Recording Toggle (shared between Canvas REC overlay and VideoRecorderPanel)
  const handleToggleRecordVideo = async () => {
    if (!videoExporterRef.current) {
      videoExporterRef.current = new VideoExporter();
    }
    const exporter = videoExporterRef.current;

    if (isRecording) {
      try {
        const result = await exporter.stop();
        setIsRecording(false);
        const url = URL.createObjectURL(result.blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `injecsia-${activePreset.name.replace(/[^a-zA-Z0-9_-]+/g, '_')}.${result.extension}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        const sizeMb = (result.blob.size / (1024 * 1024)).toFixed(2);
        notify(`Video hazırlandı və endirildi (${sizeMb} MB · .${result.extension})`, 'success');
      } catch (err) {
        setIsRecording(false);
        notify(err instanceof Error ? err.message : 'Video dayandırılarkən xəta.', 'error');
      }
      return;
    }

    const canvas = canvasElRef.current;
    if (!canvas) {
      notify('Vizualizasiya kanvası hazır deyil.', 'warning');
      return;
    }

    try {
      await audioEngine.resumeContext();
      const audioStream = audioEngine.getRecordingAudioStream();
      const effectiveSettings: VideoExportSettings =
        videoSettings.aspectRatio === 'canvas'
          ? { ...videoSettings, width: canvasSize.width, height: canvasSize.height }
          : videoSettings;
      exporter.start(canvas, audioStream, effectiveSettings);
      setIsRecording(true);
      notify(
        `Video yazılması başladı (${effectiveSettings.width}×${effectiveSettings.height}, ${effectiveSettings.fps} FPS)`,
        'info'
      );
    } catch (err) {
      setIsRecording(false);
      notify(
        err instanceof Error ? err.message : 'Video yazılması başlada bilmədi.',
        'error'
      );
    }
  };

  const handleCanvasReady = useCallback((canvas: HTMLCanvasElement | null) => {
    canvasElRef.current = canvas;
  }, []);

  const handleCanvasResize = useCallback((size: { width: number; height: number }) => {
    setCanvasSize(size);
  }, []);

  const activeTitle =
    audioSource === 'synth'
      ? `Sintezator (${synthSettings.bpm} BPM · ${synthSettings.pattern})`
      : audioSource === 'mic'
        ? 'Canlı Mikrofon Girişi'
        : activeTrack
          ? [
              activeTrack.title,
              activeTrack.musicalKey || null,
              typeof activeTrack.bpm === 'number' && activeTrack.bpm > 0
                ? `${activeTrack.bpm} BPM`
                : null,
            ]
              .filter(Boolean)
              .join(' · ')
          : 'Audio seçilməyib';

  const handleSeek = useCallback(
    (time: number) => {
      if (bufferModeRef.current && audioEngine.isBufferActive()) {
        audioEngine.seekBufferPlayback(time, isPlaying, mixer.playbackRate, () =>
          advanceAfterEndedRef.current()
        );
        setCurrentTime(time);
        return;
      }
      if (audioElRef.current) {
        audioElRef.current.currentTime = time;
        setCurrentTime(time);
      }
    },
    [audioEngine, isPlaying, mixer.playbackRate]
  );

  const dataAccent = isRecording ? 'orange' : section === 'audio' ? 'cyan' : 'emerald';

  return (
    <div
      data-accent={dataAccent}
      className="h-[100dvh] w-screen overflow-hidden flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]"
    >
      <audio ref={audioElRef} preload="metadata" className="hidden" />

      {/* Main Content Area Directly Above Fixed Bottom Bar (Dynamic Padding Prevents Overlap!) */}
      <main className="flex-1 min-h-0 flex flex-col md:flex-row relative overflow-hidden pb-[var(--bottom-bar-h,104px)]">
        {section === 'audio' && activeAudioPanel !== null ? (
          <div className="flex-1 min-h-0 overflow-hidden">
            {activeAudioPanel === 'eq' && (
              <EqualizerPanel
                bandCount={eqBandCount}
                gains={eqGains}
                preamp={eqPreamp}
                lowGain={eqLowGain}
                highGain={eqHighGain}
                bypass={eqBypass}
                presets={allEqPresets}
                activePresetId={activeEqPresetId}
                onChangeBandCount={handleChangeEqBandCount}
                onChangeBandGain={handleChangeEqBandGain}
                onChangePreamp={(v) => {
                  setEqPreamp(v);
                  setActiveEqPresetId('custom');
                }}
                onChangeLowGain={(v) => {
                  setEqLowGain(v);
                  setActiveEqPresetId('custom');
                }}
                onChangeHighGain={(v) => {
                  setEqHighGain(v);
                  setActiveEqPresetId('custom');
                }}
                onToggleBypass={() => setEqBypass((b) => !b)}
                onSelectPreset={handleSelectEqPreset}
                onSaveCustomPreset={handleSaveCustomEqPreset}
                onDeleteCustomPreset={handleDeleteCustomEqPreset}
                onResetFlat={() => {
                  setEqBypass(false);
                  handleSelectEqPreset(BUILTIN_EQ_PRESETS[0]);
                  notify('Ekvalazer ilkin (Flat) vəziyyətə qaytarıldı.', 'info');
                }}
                onClose={() => setActiveAudioPanel(null)}
              />
            )}

            {activeAudioPanel === 'mixer' && (
              <MixerPanel
                mixer={mixer}
                activeMixerPresetId={activeMixerPresetId}
                vuLeft={vuMeter.left}
                vuRight={vuMeter.right}
                peakDbL={vuMeter.peakDbL}
                peakDbR={vuMeter.peakDbR}
                onUpdateMixer={(partial) => {
                  setMixer((m) => ({ ...m, ...partial }));
                  setActiveMixerPresetId('custom');
                }}
                onSelectMixerPreset={(presetId, values) => {
                  setActiveMixerPresetId(presetId);
                  setMixer({ ...DEFAULT_MIXER_STATE, ...values });
                }}
                onResetMixer={() => {
                  setMixer({ ...DEFAULT_MIXER_STATE });
                  setActiveMixerPresetId(MIXER_PRESETS[0].id);
                  notify('Mikşer standart (Saf) vəziyyətə qaytarıldı.', 'info');
                }}
                onClose={() => setActiveAudioPanel(null)}
              />
            )}

            {activeAudioPanel === 'library' && (
              <LibraryPanel
                activeTab={libraryTab}
                tracks={tracks}
                activeTrackId={activeTrackId}
                shuffle={shuffle}
                repeatMode={repeatMode}
                sortField={librarySortField}
                sortDir={librarySortDir}
                viewMode={libraryViewMode}
                filterState={libraryFilter}
                onChangeTab={setLibraryTab}
                onPlayTrack={(id) => void handlePlayTrack(id)}
                onRemoveTrack={handleRemoveTrack}
                onAddFiles={(fl) => void handleIngestFiles(fl)}
                onAddUrl={handleAddUrlTrack}
                onToggleShuffle={handleToggleShuffle}
                onCycleRepeat={() =>
                  setRepeatMode((r) => (r === 'off' ? 'all' : r === 'all' ? 'one' : 'off'))
                }
                onChangeSortField={setLibrarySortField}
                onToggleSortDir={() =>
                  setLibrarySortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
                }
                onChangeViewMode={setLibraryViewMode}
                onChangeFilterState={setLibraryFilter}
                onReorderTrack={handleReorderTrack}
                onOpenTrackInfo={(track) => setInspectingTrackId(track.id)}
                onDownloadTrack={(track) => void handleDownloadTrack(track)}
                onResetLibrarySettings={() => {
                  setShuffle(false);
                  setRepeatMode('all');
                  setLibrarySortField('custom');
                  setLibrarySortDir('asc');
                  setLibraryViewMode('default');
                  setLibraryFilter({ ...DEFAULT_LIBRARY_FILTER });
                  setTracks((curr) => {
                    const defSorted = sortTracksByDefaultId3Order(
                      curr.filter((t) => t.sourceTab === 'default')
                    );
                    const userSorted = sortTracksByDefaultId3Order(
                      curr.filter((t) => t.sourceTab === 'user')
                    );
                    const rankMap = new Map<string, number | undefined>([
                      ...defSorted.map((item) => [item.id, item.customOrder] as const),
                      ...userSorted.map((item) => [item.id, item.customOrder] as const),
                    ]);
                    const updated = curr.map((t) => ({
                      ...t,
                      customOrder: rankMap.get(t.id) ?? t.customOrder,
                    }));
                    savePlaylistOrderFromTracks(updated, { defaultManual: false, userManual: false });
                    return updated;
                  });
                  notify('Kitabxana sıralama (ID3 Default), filtr və oxutma ayarları sıfırlandı.', 'info');
                }}
                onClose={() => setActiveAudioPanel(null)}
              />
            )}

            {activeAudioPanel === 'extras' && (
              <ExtrasPanel
                synthRunning={audioSource === 'synth'}
                micRunning={audioSource === 'mic'}
                synthSettings={synthSettings}
                micSettings={micSettings}
                onToggleSynth={handleToggleSynth}
                onUpdateSynth={handleUpdateSynth}
                onToggleMic={() => void handleToggleMic()}
                onUpdateMic={handleUpdateMic}
                onResetExtras={handleResetExtras}
                onClose={() => setActiveAudioPanel(null)}
              />
            )}
          </div>
        ) : (
          <>
            <VisualizerViewport
              audioEngine={audioEngine}
              activePreset={activePreset}
              editorCode={editorCode}
              applyTrigger={applyTrigger}
              milkRendererMode={milkRendererMode}
              trackUrl={audioSource === 'file' ? activeTrack?.url : undefined}
              trackTime={audioSource === 'file' ? currentTime : 0}
              trackDuration={audioSource === 'file' ? duration : 0}
              isRecording={isRecording}
              recordSeconds={recordSeconds}
              onToggleRecord={() => void handleToggleRecordVideo()}
              onCanvasReady={handleCanvasReady}
              onCanvasResize={handleCanvasResize}
              onDiagnostic={setDiagnostic}
              onDropAnyFiles={(fl) => void handleIngestFiles(fl)}
              onNotify={notify}
            />

            {section === 'vizual' && activeVisualPanel !== null && (
              <VisualDrawer
                activePanel={activeVisualPanel}
                onSelectPanel={(p) => setActiveVisualPanel(p)}
                searchQuery={activeVisualPanel === 'browser' ? visualSearch : undefined}
                onChangeSearchQuery={
                  activeVisualPanel === 'browser' ? setVisualSearch : undefined
                }
                searchPlaceholder="Preset və ya format axtar..."
                onResetActivePanel={() => {
                  if (activeVisualPanel === 'editor') {
                    setEditorCode(activePreset.code);
                    setApplyTrigger((n) => n + 1);
                    notify('Preset ilkin koduna qaytarıldı.', 'info');
                  } else if (activeVisualPanel === 'browser') {
                    setVisualEngineFilter('all');
                    setVisualSortBy('name-asc');
                    setVisualSearch('');
                    setAutoCycle({ ...DEFAULT_AUTOCYCLE_SETTINGS });
                    notify('Vizualizasiya filtrləri və avtokeçid sıfırlandı.', 'info');
                  } else if (activeVisualPanel === 'video') {
                    setVideoSettings({ ...DEFAULT_VIDEO_SETTINGS });
                    notify('Video çəkiliş ayarları sıfırlandı.', 'info');
                  }
                }}
                onClose={() => setActiveVisualPanel(null)}
              >
                {activeVisualPanel === 'editor' && (
                  <PresetEditorPanel
                    preset={activePreset}
                    code={editorCode}
                    liveAutoApply={liveAutoApply}
                    diagnostic={diagnostic}
                    milkRendererMode={milkRendererMode}
                    onChangeMilkRendererMode={setMilkRendererMode}
                    onChangeCode={setEditorCode}
                    onToggleLiveAutoApply={() => setLiveAutoApply((v) => !v)}
                    onApplyCode={() => setApplyTrigger((n) => n + 1)}
                    onUpdateCurrentPreset={handleUpdateCurrentPreset}
                    onSaveAsNewPreset={handleSaveAsNewPreset}
                    onCreateNewPreset={handleCreateNewPreset}
                    onImportFiles={(fl) => void handleIngestFiles(fl)}
                    onExportPreset={(t) => void handleExportPreset(t)}
                  />
                )}

                {activeVisualPanel === 'browser' && (
                  <VisualBrowserPanel
                    presets={presets}
                    activePresetId={activePreset.id}
                    autoCycle={autoCycle}
                    engineFilter={visualEngineFilter}
                    sortBy={visualSortBy}
                    searchQuery={visualSearch}
                    onChangeEngineFilter={setVisualEngineFilter}
                    onChangeSortBy={setVisualSortBy}
                    onSelectPreset={handleSelectPreset}
                    onToggleFavorite={handleToggleFavorite}
                    onUpdateAutoCycle={setAutoCycle}
                  />
                )}

                {activeVisualPanel === 'video' && (
                  <VideoRecorderPanel
                    settings={videoSettings}
                    canvasSize={canvasSize}
                    isRecording={isRecording}
                    recordSeconds={recordSeconds}
                    onChangeSettings={setVideoSettings}
                    onToggleRecord={() => void handleToggleRecordVideo()}
                  />
                )}
              </VisualDrawer>
            )}
          </>
        )}
      </main>

      <FixedBottomBar
        section={section}
        theme={theme}
        activeAudioPanel={activeAudioPanel}
        activeVisualPanel={activeVisualPanel}
        trackTitle={activeTitle}
        waveform={audioSource === 'file' ? activeTrack?.waveform : undefined}
        waveformSeed={activeTrack?.id || activeTitle}
        currentTime={audioSource === 'file' ? currentTime : 0}
        duration={audioSource === 'file' ? duration : 0}
        isPlaying={isPlaying}
        onChangeSection={setSection}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onOpenInfo={() => setShowInfoModal(true)}
        onSelectAudioPanel={setActiveAudioPanel}
        onSelectVisualPanel={setActiveVisualPanel}
        onClickTrackTitle={() => {
          setSection('audio');
          setActiveAudioPanel('library');
          if (activeTrack) {
            setLibraryTab(activeTrack.sourceTab);
          }
        }}
        onSeek={handleSeek}
        onPrev={handlePrevTrack}
        onTogglePlay={() => void handleTogglePlay()}
        onNext={handleNextTrack}
      />

      <InfoModal open={showInfoModal} onClose={() => setShowInfoModal(false)} />

      {inspectingTrack && (
        <TrackId3Modal
          track={inspectingTrack}
          isDefaultTamperMatch={isDefaultTamperMatch}
          onSaveId3Tags={handleSaveId3Tags}
          onClose={() => setInspectingTrackId(null)}
        />
      )}

      {/* Toast Stack */}
      <div
        aria-live="polite"
        className="fixed bottom-[calc(var(--bottom-bar-h,104px)+12px)] left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-2 pointer-events-none max-w-[92vw]"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium border bg-[var(--bg-surface)]/95 backdrop-blur-md shadow-xl text-center ${
              t.type === 'error'
                ? 'border-rose-500 text-rose-500'
                : t.type === 'success'
                  ? 'border-emerald-500 text-emerald-500'
                  : t.type === 'warning'
                    ? 'border-amber-500 text-amber-500'
                    : 'border-[var(--border-subtle)] text-[var(--text-primary)]'
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>
    </div>
  );
}
