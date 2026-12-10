export type EngineId =
  | 'milkdrop'
  | 'glsl'
  | 'classic'
  | 'spatial3d'
  | 'script';

export type MilkRendererMode = 'auto' | 'projectm' | 'butterchurn';
export type MilkActiveBackend = 'projectm' | 'butterchurn';

export type PresetSourceFormat =
  | 'milk'
  | 'butterchurn-json'
  | 'glsl'
  | 'classic-json'
  | 'spatial3d-json'
  | 'js-script';

export type AppSection = 'audio' | 'vizual';
export type AudioSubPanel = 'eq' | 'mixer' | 'library' | 'extras' | null;
export type VisualSubPanel = 'editor' | 'browser' | 'video' | null;
export type ThemeMode = 'dark' | 'light';

export type RepeatMode = 'off' | 'all' | 'one';
export type AudioSourceKind = 'file' | 'synth' | 'mic';

export type EqBandCount = 16 | 32 | 64;

export interface EqPresetItem {
  id: string;
  name: string;
  isCustom?: boolean;
  preamp: number;
  lowGain: number;
  highGain: number;
  bands16: number[];
  bands32: number[];
  bands64: number[];
}

export type ChannelRoutingMode = 'stereo' | 'mono' | 'swap' | 'left-only' | 'right-only';

export interface MixerState {
  masterVolume: number;
  muted: boolean;
  inputTrim: number;
  fileLevel: number;
  synthLevel: number;
  micLevel: number;
  pan: number; // -1 to 1
  stereoWidth: number; // 0 (mono) to 2 (extra wide)
  channelMode: ChannelRoutingMode;
  invertPhaseL: boolean;
  invertPhaseR: boolean;
  // Tempo & Pitch (Tonallıq)
  playbackRate: number; // 0.5 to 2.0
  preservesPitch: boolean;
  pitchSemitones: number; // -12 to +12
  pitchFineCents: number; // -50 to +50
  crossfadeSec: number; // 0 to 10
  // DJ Sweep Filter & Tone Enhancers
  djFilter: number; // -1 (LPF) .. 0 (Off) .. +1 (HPF)
  djFilterQ: number; // 0.5 to 12
  subBassEnhance: number; // 0 to 12 dB @ 55Hz
  clarityExciter: number; // 0 to 12 dB @ 12kHz
  // 3-Band DJ Isolator
  isolatorLow: number; // -24 to +12 dB
  isolatorMid: number; // -24 to +12 dB
  isolatorHigh: number; // -24 to +12 dB
  // Dynamics (Compressor + Limiter)
  compEnabled: boolean;
  compThreshold: number; // -50 to 0 dB
  compRatio: number; // 1 to 20
  compAttackMs: number; // 1 to 100 ms
  compReleaseMs: number; // 40 to 800 ms
  compMakeupDb: number; // 0 to 18 dB
  limiterEnabled: boolean;
  // Spatial / Time FX
  reverbMix: number; // 0 to 1
  reverbDecay: number; // 0.3 to 4.0 sec
  delayMix: number; // 0 to 1
  delayTimeMs: number; // 40 to 900 ms
  delayFeedback: number; // 0 to 0.85
}

export type SynthPattern = 'four-on-floor' | 'breakbeat' | 'ambient-pulse' | 'acid-arp' | 'dub-bass';
export type SynthScale = 'minor' | 'dorian' | 'pentatonic' | 'phrygian';

export interface SynthSettings {
  bpm: number;
  waveform: OscillatorType;
  pattern: SynthPattern;
  cutoff: number;
  resonance: number;
  subLevel: number;
  scale: SynthScale;
  swing: number; // 0 to 0.5
}

export interface MicSettings {
  deviceId: string;
  gain: number; // 0 to 3
  noiseGateDb: number; // -80 to -10
  echoCancellation: boolean;
  noiseSuppression: boolean;
  autoGainControl: boolean;
  monitorToSpeakers: boolean;
}

export type ClassicMode =
  | 'winamp-bars'
  | 'aimp-vu-mirror'
  | 'jetaudio-ribbon'
  | 'poweramp-radial'
  | 'oscilloscope-xy';

export type SpatialSceneMode =
  | 'terrain-mesh'
  | 'warp-tunnel'
  | 'harmonic-sphere'
  | 'cymatic-grid';

export interface ClassicPresetConfig {
  engine: 'classic';
  name: string;
  mode: ClassicMode;
  barCount: number;
  sensitivity: number;
  smoothing: number;
  peakFalloff: number;
  mirror: boolean;
  glow: number;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
  lineWidth: number;
  rotationSpeed: number;
}

export interface SpatialPresetConfig {
  engine: 'spatial3d';
  name: string;
  scene: SpatialSceneMode;
  density: number;
  speed: number;
  reactivity: number;
  fov: number;
  particleSize: number;
  primaryColor: string;
  secondaryColor: string;
  backgroundColor: string;
  wireframe: boolean;
  bloom: number;
}

export interface VisualizerPreset {
  id: string;
  name: string;
  engine: EngineId;
  format: PresetSourceFormat;
  originTag: string;
  description: string;
  code: string;
  parsedMilk?: Record<string, unknown>;
  parsedClassic?: ClassicPresetConfig;
  parsedSpatial?: SpatialPresetConfig;
  isCustom?: boolean;
  isFavorite?: boolean;
}

export interface AudioTrack {
  id: string;
  title: string;
  artist: string;
  duration: number;
  url: string;
  sourceTab: 'default' | 'user';
  origin: 'default' | 'file' | 'url';
  addedAt: number;
  fileSize?: number;
  mimeType?: string;
}

export interface AutoCycleSettings {
  enabled: boolean;
  trigger: 'time' | 'track';
  intervalSec: number; // minimum 10
  order: 'sequential' | 'random';
}

export interface AudioTelemetry {
  bass: number;
  mid: number;
  treble: number;
  rms: number;
  peak: number;
  vuLeft: number;
  vuRight: number;
  peakDbL: number;
  peakDbR: number;
  beatDetected: boolean;
  estimatedBpm: number;
  fps: number;
}

export interface AudioAnalysisFrame {
  frequencyData: Uint8Array;
  timeDomainData: Uint8Array;
  sampleRate: number;
  bass: number;
  mid: number;
  treble: number;
  rms: number;
  peak: number;
  vuLeft: number;
  vuRight: number;
  peakDbL: number;
  peakDbR: number;
  beat: boolean;
  bpm: number;
  elapsed: number;
  delta: number;
}

export type VideoAspectRatio = 'canvas' | '16:9' | '9:16' | '1:1' | '4:3' | '21:9' | '4:5';

export interface VideoExportSettings {
  fps: 24 | 30 | 60;
  aspectRatio: VideoAspectRatio;
  width: number;
  height: number;
  videoBitsPerSecond: number;
  formatPreference: string;
}

export interface ToastMessage {
  id: string;
  text: string;
  type: 'success' | 'warning' | 'error' | 'info';
}

export interface EngineDiagnostic {
  ok: boolean;
  message: string;
  line?: number;
}
