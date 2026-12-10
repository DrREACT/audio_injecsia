import { DEFAULT_VISUAL_MANIFEST, type DefaultVisualManifestEntry } from 'virtual:default-visual-manifest';
import { parseMilkJsonSync } from '../engines/MilkDropEngine';
import type {
  AudioMotionPresetConfig,
  ClassicPresetConfig,
  ReactAudioVisualizeConfig,
  SpatialPresetConfig,
  SuiteVisualPresetConfig,
  VisualizerPreset,
  WaveJsPresetConfig,
  WaveSurferPresetConfig,
} from '../types/visualizer';

const SUITE_JSON_FORMATS = new Set([
  'libvisual-json',
  'glava-json',
  'vsxu-json',
  'magic-json',
  'vsdc-json',
  'renderforest-json',
  'winamp-json',
  'mediamonkey-json',
  'potplayer-json',
  'vlc-json',
]);

const codeCache = new Map<string, string>();

export function manifestEntryToPreset(entry: DefaultVisualManifestEntry): VisualizerPreset {
  return {
    id: entry.id,
    name: entry.name,
    engine: entry.engine,
    format: entry.format,
    originTag: entry.originTag,
    description: entry.description,
    url: entry.url,
    fileName: entry.fileName,
    code: codeCache.get(entry.url) || '',
  };
}

export function buildBuiltinPresets(): VisualizerPreset[] {
  return DEFAULT_VISUAL_MANIFEST.map(manifestEntryToPreset);
}

export async function fetchPublicVisualManifest(): Promise<VisualizerPreset[]> {
  try {
    const res = await fetch('/api/visual-presets', { cache: 'no-store' });
    if (res.ok) {
      const list = (await res.json()) as DefaultVisualManifestEntry[];
      if (Array.isArray(list)) {
        return list.map(manifestEntryToPreset);
      }
    }
  } catch {
    // Fallback to static build manifest
  }

  try {
    const res = await fetch('/visuals/manifest.json', { cache: 'no-store' });
    if (res.ok) {
      const list = (await res.json()) as DefaultVisualManifestEntry[];
      if (Array.isArray(list)) {
        return list.map(manifestEntryToPreset);
      }
    }
  } catch {
    // Fallback to embedded virtual manifest
  }

  return buildBuiltinPresets();
}

export function hydratePresetParsedFields(preset: VisualizerPreset, rawCode: string): VisualizerPreset {
  const updated: VisualizerPreset = { ...preset, code: rawCode };
  const trimmed = rawCode.trim();
  if (!trimmed) return updated;

  if (preset.format === 'butterchurn-json' && trimmed.startsWith('{')) {
    try {
      updated.parsedMilk = parseMilkJsonSync(trimmed);
    } catch {
      // leave undefined; editor/diagnostic will report syntax issue
    }
  } else if (preset.format === 'classic-json' && trimmed.startsWith('{')) {
    try {
      updated.parsedClassic = JSON.parse(trimmed) as ClassicPresetConfig;
    } catch {
      // ignore
    }
  } else if (preset.format === 'spatial3d-json' && trimmed.startsWith('{')) {
    try {
      updated.parsedSpatial = JSON.parse(trimmed) as SpatialPresetConfig;
    } catch {
      // ignore
    }
  } else if (preset.format === 'wavesurfer-json' && trimmed.startsWith('{')) {
    try {
      updated.parsedWaveSurfer = JSON.parse(trimmed) as WaveSurferPresetConfig;
    } catch {
      // ignore
    }
  } else if (preset.format === 'audiomotion-json' && trimmed.startsWith('{')) {
    try {
      updated.parsedAudioMotion = JSON.parse(trimmed) as AudioMotionPresetConfig;
    } catch {
      // ignore
    }
  } else if (preset.format === 'wavejs-json' && trimmed.startsWith('{')) {
    try {
      updated.parsedWaveJs = JSON.parse(trimmed) as WaveJsPresetConfig;
    } catch {
      // ignore
    }
  } else if (preset.format === 'rav-json' && trimmed.startsWith('{')) {
    try {
      updated.parsedRav = JSON.parse(trimmed) as ReactAudioVisualizeConfig;
    } catch {
      // ignore
    }
  } else if (SUITE_JSON_FORMATS.has(preset.format) && trimmed.startsWith('{')) {
    try {
      updated.parsedSuite = JSON.parse(trimmed) as SuiteVisualPresetConfig;
    } catch {
      // ignore
    }
  }
  return updated;
}

export async function ensurePresetHydrated(preset: VisualizerPreset): Promise<VisualizerPreset> {
  if (preset.code && preset.code.trim().length > 0) {
    if (
      (preset.format === 'butterchurn-json' && !preset.parsedMilk) ||
      (preset.format === 'classic-json' && !preset.parsedClassic) ||
      (preset.format === 'spatial3d-json' && !preset.parsedSpatial) ||
      (preset.format === 'wavesurfer-json' && !preset.parsedWaveSurfer) ||
      (preset.format === 'audiomotion-json' && !preset.parsedAudioMotion) ||
      (preset.format === 'wavejs-json' && !preset.parsedWaveJs) ||
      (preset.format === 'rav-json' && !preset.parsedRav) ||
      (SUITE_JSON_FORMATS.has(preset.format) && !preset.parsedSuite)
    ) {
      return hydratePresetParsedFields(preset, preset.code);
    }
    return preset;
  }

  if (!preset.url) return preset;

  const cached = codeCache.get(preset.url);
  if (cached) {
    return hydratePresetParsedFields(preset, cached);
  }

  const res = await fetch(preset.url, { cache: 'no-store' });
  if (!res.ok) {
    throw new Error(`Preset faylı yüklənmədi: HTTP ${res.status}`);
  }
  const text = await res.text();
  codeCache.set(preset.url, text);
  return hydratePresetParsedFields(preset, text);
}
