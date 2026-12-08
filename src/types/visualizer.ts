export type EngineId =
  | 'milkdrop'
  | 'glsl'
  | 'classic'
  | 'spatial3d'
  | 'script';

export type PresetSourceFormat =
  | 'milk'
  | 'butterchurn-json'
  | 'glsl'
  | 'classic-json'
  | 'spatial3d-json'
  | 'js-script';

export type PlayerMode = 'player' | 'studio' | 'theater';

export type RepeatMode = 'off' | 'all' | 'one';

export type AudioSourceKind = 'file' | 'synth' | 'mic';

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
  fileSize?: number;
  mimeType?: string;
}

export interface AudioTelemetry {
  bass: number;
  mid: number;
  treble: number;
  rms: number;
  peak: number;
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
  beat: boolean;
  bpm: number;
  elapsed: number;
  delta: number;
}

export interface VideoExportSettings {
  fps: 30 | 60;
  resolution: 'canvas' | '720p' | '1080p';
  videoBitsPerSecond: number;
  formatPreference: 'auto' | 'webm-vp9' | 'webm-vp8' | 'mp4';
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
