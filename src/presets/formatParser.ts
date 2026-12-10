import {
  hasMilkHlslShaders,
  hasPowerampBarsKeys,
  isMilkIniText,
  parseMilkJsonSync,
  parseMilkPresetSourceAsync,
  serializeMilkToIni,
} from '../engines/MilkDropEngine';
import type {
  AudioMotionPresetConfig,
  ClassicPresetConfig,
  EngineId,
  PresetSourceFormat,
  ReactAudioVisualizeConfig,
  SpatialPresetConfig,
  SuiteEngineId,
  SuiteVisualPresetConfig,
  VisualizerPreset,
  WaveJsPresetConfig,
  WaveSurferPresetConfig,
} from '../types/visualizer';

const SUITE_META_MAP: Record<SuiteEngineId, { format: PresetSourceFormat; ext: string; origin: string }> = {
  libvisual: { format: 'libvisual-json', ext: 'libvis.json', origin: 'Libvisual Suite JSON' },
  glava: { format: 'glava-json', ext: 'glava.json', origin: 'GLava Suite JSON' },
  vsxu: { format: 'vsxu-json', ext: 'vsxu.json', origin: 'VSXu Suite JSON' },
  magic: { format: 'magic-json', ext: 'magic.json', origin: 'Magic Music Visuals JSON' },
  vsdc: { format: 'vsdc-json', ext: 'vsdc.json', origin: 'VSDC Audio Spectrum JSON' },
  renderforest: { format: 'renderforest-json', ext: 'rf.json', origin: 'Renderforest Audio Visual JSON' },
  winamp: { format: 'winamp-json', ext: 'winamp.json', origin: 'Winamp Classic Vis JSON' },
  mediamonkey: { format: 'mediamonkey-json', ext: 'mm.json', origin: 'MediaMonkey Vis JSON' },
  potplayer: { format: 'potplayer-json', ext: 'pot.json', origin: 'PotPlayer Vis JSON' },
  vlc: { format: 'vlc-json', ext: 'vlc.json', origin: 'VLC Audio Vis JSON' },
};

export interface ParsedImportedPreset {
  preset: VisualizerPreset;
  warning?: string;
}

export function isLikelyBinaryBuffer(buf: ArrayBuffer): boolean {
  const bytes = new Uint8Array(buf.slice(0, 512));
  if (bytes.length === 0) return false;
  // PE/ELF/Mach-O/Null-byte executable or compiled binary heuristic
  if (bytes[0] === 0x4d && bytes[1] === 0x5a) return true; // MZ (.dll/.exe)
  if (bytes[0] === 0x7f && bytes[1] === 0x45 && bytes[2] === 0x4c && bytes[3] === 0x46) return true; // ELF (.so)
  let suspicious = 0;
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i];
    if (b === 0) return true;
    if (b < 9 || (b > 13 && b < 32)) suspicious++;
  }
  return suspicious / bytes.length > 0.15;
}

function parseClassicIniFallback(raw: string, baseName: string): ClassicPresetConfig | null {
  // Parses generic .vis / .ini key=value settings from Winamp/AIMP/jetAudio text configs
  const map: Record<string, string> = {};
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith(';') || trimmed.startsWith('#') || trimmed.startsWith('[')) {
      continue;
    }
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx > 0) {
      const k = trimmed.slice(0, eqIdx).trim().toLowerCase();
      const v = trimmed.slice(eqIdx + 1).trim();
      map[k] = v;
    }
  }
  if (Object.keys(map).length === 0) return null;

  const modeHint = (map.mode || map.type || map.style || '').toLowerCase();
  let mode: ClassicPresetConfig['mode'] = 'winamp-bars';
  if (modeHint.includes('vu') || modeHint.includes('aimp')) mode = 'aimp-vu-mirror';
  else if (modeHint.includes('jet') || modeHint.includes('ribbon')) mode = 'jetaudio-ribbon';
  else if (modeHint.includes('rad') || modeHint.includes('poweramp')) mode = 'poweramp-radial';
  else if (modeHint.includes('osc') || modeHint.includes('scope')) mode = 'oscilloscope-xy';

  return {
    engine: 'classic',
    name: baseName,
    mode,
    barCount: Math.max(12, Math.min(128, Number(map.bars || map.barcount || 48) || 48)),
    sensitivity: Math.max(0.4, Math.min(3, Number(map.sensitivity || map.gain || 1.2) || 1.2)),
    smoothing: Math.max(0.1, Math.min(0.92, Number(map.smoothing || 0.72) || 0.72)),
    peakFalloff: Math.max(0.2, Math.min(4, Number(map.falloff || 1.3) || 1.3)),
    mirror: map.mirror === '1' || map.mirror === 'true',
    glow: Number(map.glow || 12) || 12,
    primaryColor: map.primarycolor || map.color1 || '#f0883e',
    secondaryColor: map.secondarycolor || map.color2 || '#38bdf8',
    accentColor: map.accentcolor || map.peakcolor || '#f43f5e',
    backgroundColor: map.backgroundcolor || map.bg || '#090c12',
    lineWidth: Number(map.linewidth || 2.5) || 2.5,
    rotationSpeed: Number(map.rotationspeed || 0.35) || 0.35,
  };
}

export async function detectAndParsePresetFile(
  filename: string,
  textContent: string
): Promise<ParsedImportedPreset> {
  const lower = filename.toLowerCase();
  const baseName =
    filename.replace(
      /\.(milk\.json|vis\.json|3d\.json|ws\.json|am\.json|webvs\.json|rav\.json|wavejs\.json|libvis\.json|glava\.json|vsxu\.json|magic\.json|vsdc\.json|rf\.json|winamp\.json|mm\.json|pot\.json|vlc\.json|viz\.js|[^.]+)$/i,
      ''
    ) || 'İmport Olunmuş Preset';
  const trimmed = textContent.trim();

  if (!trimmed) {
    throw new Error('Yüklənmiş fayl boşdur.');
  }

  // 1. Explicit GLSL / Shader files
  if (
    lower.endsWith('.glsl') ||
    lower.endsWith('.frag') ||
    lower.endsWith('.fs') ||
    lower.endsWith('.shader') ||
    /void\s+mainImage\s*\(|gl_FragColor|uniform\s+vec3\s+iResolution/.test(trimmed)
  ) {
    return {
      preset: {
        id: `custom-${Date.now()}`,
        name: baseName,
        engine: 'glsl',
        format: 'glsl',
        originTag: 'GLSL Shader Import',
        description: `${filename} faylından import olunmuş WebGL2 fragment shader.`,
        code: textContent,
        isCustom: true,
      },
    };
  }

  // 2. Explicit JavaScript Canvas2D script
  if (
    lower.endsWith('.js') ||
    lower.endsWith('.viz.js') ||
    /function\s+renderFrame\s*\(/.test(trimmed)
  ) {
    return {
      preset: {
        id: `custom-${Date.now()}`,
        name: baseName,
        engine: 'script',
        format: 'js-script',
        originTag: 'JS Script Import',
        description: `${filename} faylından import olunmuş canlı Canvas2D skripti.`,
        code: textContent,
        isCustom: true,
      },
    };
  }

  // 3. JSON-based presets (Butterchurn, Classic Spectrum, Spatial 3D, WaveSurfer, AudioMotion)
  if (trimmed.startsWith('{')) {
    const json = JSON.parse(trimmed) as Record<string, unknown>;
    if (json.engine === 'classic') {
      const cfg = json as unknown as ClassicPresetConfig;
      return {
        preset: {
          id: `custom-${Date.now()}`,
          name: String(cfg.name || baseName),
          engine: 'classic',
          format: 'classic-json',
          originTag: 'Classic Engine JSON',
          description: `${filename} — Klassik spektr / VU / ossiloskop konfiqurasiyası.`,
          code: JSON.stringify(cfg, null, 2),
          parsedClassic: cfg,
          isCustom: true,
        },
      };
    }

    if (json.engine === 'spatial3d') {
      const cfg = json as unknown as SpatialPresetConfig;
      return {
        preset: {
          id: `custom-${Date.now()}`,
          name: String(cfg.name || baseName),
          engine: 'spatial3d',
          format: 'spatial3d-json',
          originTag: '3D Spatial JSON',
          description: `${filename} — 3D Spatial vizualizasiya səhnəsi.`,
          code: JSON.stringify(cfg, null, 2),
          parsedSpatial: cfg,
          isCustom: true,
        },
      };
    }

    if (json.engine === 'wavesurfer' || lower.endsWith('.ws.json')) {
      const cfg = json as unknown as WaveSurferPresetConfig;
      return {
        preset: {
          id: `custom-${Date.now()}`,
          name: String(cfg.name || baseName),
          engine: 'wavesurfer',
          format: 'wavesurfer-json',
          originTag: 'WaveSurfer.js JSON',
          description: `${filename} — WaveSurfer.js dalğa forması preseti.`,
          code: JSON.stringify(cfg, null, 2),
          parsedWaveSurfer: cfg,
          isCustom: true,
        },
      };
    }

    if (json.engine === 'audiomotion' || lower.endsWith('.am.json')) {
      const cfg = json as unknown as AudioMotionPresetConfig;
      return {
        preset: {
          id: `custom-${Date.now()}`,
          name: String(cfg.name || baseName),
          engine: 'audiomotion',
          format: 'audiomotion-json',
          originTag: 'AudioMotion-Analyzer JSON',
          description: `${filename} — AudioMotion-Analyzer spektr preseti.`,
          code: JSON.stringify(cfg, null, 2),
          parsedAudioMotion: cfg,
          isCustom: true,
        },
      };
    }

    if (json.engine === 'webvs' || lower.endsWith('.webvs.json') || Array.isArray(json.components)) {
      return {
        preset: {
          id: `custom-${Date.now()}`,
          name: String((json.name as string) || baseName),
          engine: 'webvs',
          format: 'webvs-json',
          originTag: 'Webvs AVS WebGL',
          description: `${filename} — Winamp AVS / Webvs JSON preseti.`,
          code: JSON.stringify(json, null, 2),
          isCustom: true,
        },
      };
    }

    if (json.engine === 'react-audio-visualize' || lower.endsWith('.rav.json')) {
      const cfg = json as unknown as ReactAudioVisualizeConfig;
      return {
        preset: {
          id: `custom-${Date.now()}`,
          name: String(cfg.name || baseName),
          engine: 'react-audio-visualize',
          format: 'rav-json',
          originTag: 'react-audio-visualize JSON',
          description: `${filename} — react-audio-visualize spektr preseti.`,
          code: JSON.stringify(cfg, null, 2),
          parsedRav: cfg,
          isCustom: true,
        },
      };
    }

    if (json.engine === 'wavejs' || lower.endsWith('.wavejs.json') || Array.isArray(json.animations)) {
      const cfg = json as unknown as WaveJsPresetConfig;
      return {
        preset: {
          id: `custom-${Date.now()}`,
          name: String(cfg.name || baseName),
          engine: 'wavejs',
          format: 'wavejs-json',
          originTag: 'Wave.js (@foobar404/wave)',
          description: `${filename} — Wave.js animasiya preseti.`,
          code: JSON.stringify(cfg, null, 2),
          parsedWaveJs: cfg,
          isCustom: true,
        },
      };
    }

    const suiteEngineByExt = (Object.entries(SUITE_META_MAP) as [SuiteEngineId, { format: PresetSourceFormat; ext: string; origin: string }][]).find(
      ([engId, meta]) => json.engine === engId || lower.endsWith(`.${meta.ext}`)
    );
    if (suiteEngineByExt) {
      const [engId, meta] = suiteEngineByExt;
      const cfg = { ...(json as Record<string, unknown>), engine: engId } as unknown as SuiteVisualPresetConfig;
      return {
        preset: {
          id: `custom-${Date.now()}`,
          name: String(cfg.name || baseName),
          engine: engId,
          format: meta.format,
          originTag: meta.origin,
          description: `${filename} — ${meta.origin} preseti.`,
          code: JSON.stringify(cfg, null, 2),
          parsedSuite: cfg,
          isCustom: true,
        },
      };
    }

    // Default JSON -> Butterchurn / MilkDrop JSON
    const presetObj = parseMilkJsonSync(trimmed);
    return {
      preset: {
        id: `custom-${Date.now()}`,
        name: baseName,
        engine: 'milkdrop',
        format: 'butterchurn-json',
        originTag: 'Butterchurn / MilkDrop JSON',
        description: `${filename} — Butterchurn JSON vizualizasiya preseti.`,
        code: JSON.stringify(presetObj, null, 2),
        parsedMilk: presetObj,
        isCustom: true,
      },
    };
  }

  // 4. Classic Winamp / Poweramp / ProjectM .milk INI text (rendered directly via ProjectM v4.1.8 WASM)
  if (lower.endsWith('.milk') || isMilkIniText(trimmed)) {
    const isHlsl = hasMilkHlslShaders(trimmed);
    const hasBars = hasPowerampBarsKeys(trimmed);
    return {
      preset: {
        id: `custom-${Date.now()}`,
        name: baseName,
        engine: 'milkdrop',
        format: 'milk',
        originTag: isHlsl
          ? 'Poweramp / MilkDrop2 HLSL (.milk)'
          : '.milk INI (Winamp/Poweramp/ProjectM)',
        description: `${filename} — Orijinal .milk INI preseti (ProjectM v4.1.8 WASM mühərriki ilə işləyir).`,
        code: textContent,
        isCustom: true,
      },
      warning: hasBars
        ? 'Poweramp-a məxsus bars_* açarları ProjectM standartında nəzərə alınmır; digər EEL2/HLSL şaderlər aktivdir.'
        : undefined,
    };
  }

  // 5. Generic .vis / .ini / .txt text config fallback -> ClassicSpectrumEngine
  const classicFallback = parseClassicIniFallback(trimmed, baseName);
  if (classicFallback) {
    return {
      preset: {
        id: `custom-${Date.now()}`,
        name: baseName,
        engine: 'classic',
        format: 'classic-json',
        originTag: 'INI / VIS Konfiqurasiyası',
        description: `${filename} mətn konfiqurasiyasından Classic mühərrikinə uyğunlaşdırıldı.`,
        code: JSON.stringify(classicFallback, null, 2),
        parsedClassic: classicFallback,
        isCustom: true,
      },
    };
  }

  throw new Error(
    `"${filename}" faylının formatı tanınmadı. Dəstəklənən formatlar: .milk, .json, .webvs.json, .wavejs.json, .rav.json, .ws.json, .am.json, .glava.json, .libvis.json, .vsxu.json, .magic.json, .vsdc.json, .rf.json, .winamp.json, .mm.json, .pot.json, .vlc.json, .glsl, .frag, .fs, .js, .vis, .ini`
  );
}

export async function getExportPayload(
  preset: VisualizerPreset,
  editorCode: string,
  targetFormat?: 'native' | 'milk-ini' | 'butterchurn-json'
): Promise<{ content: string; filename: string; mimeType: string }> {
  const safeBase =
    preset.name.replace(/[^a-zA-Z0-9_\-\u0400-\u04FF\u0100-\u017F ]+/g, '_').trim() || 'preset';

  if (preset.engine === 'milkdrop') {
    if (targetFormat === 'milk-ini') {
      if (isMilkIniText(editorCode)) {
        return {
          content: editorCode,
          filename: `${safeBase}.milk`,
          mimeType: 'text/plain;charset=utf-8',
        };
      }
      const { presetObj } = await parseMilkPresetSourceAsync(editorCode);
      return {
        content: serializeMilkToIni(presetObj, preset.name),
        filename: `${safeBase}.milk`,
        mimeType: 'text/plain;charset=utf-8',
      };
    }

    if (targetFormat === 'butterchurn-json' || !isMilkIniText(editorCode)) {
      const { presetObj } = await parseMilkPresetSourceAsync(editorCode);
      return {
        content: JSON.stringify(presetObj, null, 2),
        filename: `${safeBase}.milk.json`,
        mimeType: 'application/json;charset=utf-8',
      };
    }

    return {
      content: editorCode,
      filename: `${safeBase}.milk`,
      mimeType: 'text/plain;charset=utf-8',
    };
  }

  const extMap: Record<EngineId, string> = {
    milkdrop: 'milk',
    glsl: 'glsl',
    classic: 'vis.json',
    spatial3d: '3d.json',
    script: 'viz.js',
    wavesurfer: 'ws.json',
    audiomotion: 'am.json',
    webvs: 'webvs.json',
    'react-audio-visualize': 'rav.json',
    wavejs: 'wavejs.json',
    libvisual: 'libvis.json',
    glava: 'glava.json',
    vsxu: 'vsxu.json',
    magic: 'magic.json',
    vsdc: 'vsdc.json',
    renderforest: 'rf.json',
    winamp: 'winamp.json',
    mediamonkey: 'mm.json',
    potplayer: 'pot.json',
    vlc: 'vlc.json',
  };

  const mimeMap: Record<PresetSourceFormat, string> = {
    milk: 'text/plain;charset=utf-8',
    'butterchurn-json': 'application/json;charset=utf-8',
    glsl: 'text/plain;charset=utf-8',
    'classic-json': 'application/json;charset=utf-8',
    'spatial3d-json': 'application/json;charset=utf-8',
    'js-script': 'text/javascript;charset=utf-8',
    'wavesurfer-json': 'application/json;charset=utf-8',
    'audiomotion-json': 'application/json;charset=utf-8',
    'webvs-json': 'application/json;charset=utf-8',
    'rav-json': 'application/json;charset=utf-8',
    'wavejs-json': 'application/json;charset=utf-8',
    'libvisual-json': 'application/json;charset=utf-8',
    'glava-json': 'application/json;charset=utf-8',
    'vsxu-json': 'application/json;charset=utf-8',
    'magic-json': 'application/json;charset=utf-8',
    'vsdc-json': 'application/json;charset=utf-8',
    'renderforest-json': 'application/json;charset=utf-8',
    'winamp-json': 'application/json;charset=utf-8',
    'mediamonkey-json': 'application/json;charset=utf-8',
    'potplayer-json': 'application/json;charset=utf-8',
    'vlc-json': 'application/json;charset=utf-8',
  };

  return {
    content: editorCode,
    filename: `${safeBase}.${extMap[preset.engine]}`,
    mimeType: mimeMap[preset.format] || 'text/plain;charset=utf-8',
  };
}
