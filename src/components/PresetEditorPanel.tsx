import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  Code2,
  Download,
  FilePlus2,
  FolderOpen,
  RotateCcw,
  Save,
  Sliders,
  Sparkles,
} from 'lucide-react';
import { isMilkIniText } from '../engines/MilkDropEngine';
import { SUITE_MODES } from '../engines/SuiteVisualEngines';
import { CustomSelect } from './ui/CustomSelect';
import { DjCrossfader } from './ui/DjCrossfader';
import type {
  AudioMotionPresetConfig,
  ClassicMode,
  ClassicPresetConfig,
  EngineDiagnostic,
  EngineId,
  MilkRendererMode,
  RavStyleMode,
  ReactAudioVisualizeConfig,
  SpatialPresetConfig,
  SpatialSceneMode,
  SuiteEngineId,
  SuiteVisualPresetConfig,
  VisualizerPreset,
  WaveJsAnimationName,
  WaveJsLayerConfig,
  WaveJsPresetConfig,
  WaveSurferDisplayMode,
  WaveSurferPresetConfig,
} from '../types/visualizer';

const SUITE_ENGINE_SET = new Set<string>(Object.keys(SUITE_MODES));
function isSuiteEngineId(engine: EngineId): engine is SuiteEngineId {
  return SUITE_ENGINE_SET.has(engine);
}

const WAVEJS_TYPES: { value: WaveJsAnimationName; label: string }[] = [
  { value: 'Arcs', label: 'Arcs (Qövslər)' },
  { value: 'Circles', label: 'Circles (Dairələr)' },
  { value: 'Cubes', label: 'Cubes (Kublar)' },
  { value: 'Flower', label: 'Flower (Çiçək)' },
  { value: 'Glob', label: 'Glob (Kürə)' },
  { value: 'Lines', label: 'Lines (Xətlər)' },
  { value: 'Shine', label: 'Shine (Şüalar)' },
  { value: 'Square', label: 'Square (Kvadrat)' },
  { value: 'Turntable', label: 'Turntable (Fırlanan Halqa)' },
  { value: 'Wave', label: 'Wave (Dalğa)' },
];

function toHexColor(color: string | undefined, fallback: string): string {
  if (!color) return fallback;
  const trimmed = color.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed;
  return fallback;
}

interface PresetEditorPanelProps {
  preset: VisualizerPreset;
  code: string;
  liveAutoApply: boolean;
  diagnostic: EngineDiagnostic | null;
  milkRendererMode: MilkRendererMode;
  onChangeMilkRendererMode: (mode: MilkRendererMode) => void;
  onChangeCode: (next: string) => void;
  onToggleLiveAutoApply: () => void;
  onApplyCode: () => void;
  onResetPreset: () => void;
  onUpdateCurrentPreset: () => void;
  onSaveAsNewPreset: (name: string) => void;
  onCreateNewPreset: (templateKind: EngineId | 'milk-ini') => void;
  onImportFiles: (files: FileList) => void;
  onExportPreset: (target?: 'native' | 'milk-ini' | 'butterchurn-json') => void;
}

type EditorTab = 'code' | 'params';

function readMilkIniValue(ini: string, keys: string[], fallback: number): number {
  for (const key of keys) {
    const rx = new RegExp(`^${key}\\s*=\\s*([-+]?[0-9]*\\.?[0-9]+)`, 'mi');
    const m = ini.match(rx);
    if (m) return Number(m[1]);
  }
  return fallback;
}

function writeMilkIniValue(ini: string, key: string, value: number): string {
  const rx = new RegExp(`^(${key}\\s*=\\s*)([-+]?[0-9]*\\.?[0-9]+)`, 'mi');
  if (rx.test(ini)) {
    return ini.replace(rx, `$1${value}`);
  }
  return `${ini.trimEnd()}\n${key}=${value}`;
}

export const PresetEditorPanel: React.FC<PresetEditorPanelProps> = ({
  preset,
  code,
  liveAutoApply,
  diagnostic,
  milkRendererMode,
  onChangeMilkRendererMode,
  onChangeCode,
  onToggleLiveAutoApply,
  onApplyCode,
  onResetPreset,
  onUpdateCurrentPreset,
  onSaveAsNewPreset,
  onCreateNewPreset,
  onImportFiles,
  onExportPreset,
}) => {
  const [tab, setTab] = useState<EditorTab>('code');
  const [showSaveMenu, setShowSaveMenu] = useState(false);
  const [showNewMenu, setShowNewMenu] = useState(false);
  const [showSaveAsPrompt, setShowSaveAsPrompt] = useState(false);
  const [newNameInput, setNewNameInput] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const toolbarRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!showNewMenu && !showSaveMenu) return;
    const onDown = (e: MouseEvent) => {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target as Node)) {
        setShowNewMenu(false);
        setShowSaveMenu(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowNewMenu(false);
        setShowSaveMenu(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [showNewMenu, showSaveMenu]);

  const lineCount = useMemo(() => Math.max(1, code.split('\n').length), [code]);
  const isIni = useMemo(
    () => preset.engine === 'milkdrop' && isMilkIniText(code),
    [preset.engine, code]
  );

  const parsedClassic = useMemo<ClassicPresetConfig | null>(() => {
    if (preset.engine !== 'classic') return null;
    try {
      const obj = JSON.parse(code) as Partial<ClassicPresetConfig>;
      if (obj && typeof obj === 'object') {
        return {
          engine: 'classic',
          name: obj.name || preset.name,
          mode: obj.mode || 'winamp-bars',
          barCount: Number(obj.barCount ?? 48),
          sensitivity: Number(obj.sensitivity ?? 1.3),
          smoothing: Number(obj.smoothing ?? 0.72),
          peakFalloff: Number(obj.peakFalloff ?? 1.4),
          mirror: Boolean(obj.mirror ?? true),
          glow: Number(obj.glow ?? 10),
          primaryColor: obj.primaryColor || '#06b6d4',
          secondaryColor: obj.secondaryColor || '#10b981',
          accentColor: obj.accentColor || '#f97316',
          backgroundColor: obj.backgroundColor || '#090c12',
          lineWidth: Number(obj.lineWidth ?? 2.5),
          rotationSpeed: Number(obj.rotationSpeed ?? 0.4),
        };
      }
    } catch {
      // typing
    }
    return preset.parsedClassic ?? null;
  }, [code, preset]);

  const parsedSpatial = useMemo<SpatialPresetConfig | null>(() => {
    if (preset.engine !== 'spatial3d') return null;
    try {
      const obj = JSON.parse(code) as Partial<SpatialPresetConfig>;
      if (obj && typeof obj === 'object') {
        return {
          engine: 'spatial3d',
          name: obj.name || preset.name,
          scene: obj.scene || 'terrain-mesh',
          density: Number(obj.density ?? 26),
          speed: Number(obj.speed ?? 1.2),
          reactivity: Number(obj.reactivity ?? 1.4),
          fov: Number(obj.fov ?? 380),
          particleSize: Number(obj.particleSize ?? 2.5),
          primaryColor: obj.primaryColor || '#10b981',
          secondaryColor: obj.secondaryColor || '#06b6d4',
          backgroundColor: obj.backgroundColor || '#07090f',
          wireframe: Boolean(obj.wireframe ?? true),
          bloom: Number(obj.bloom ?? 10),
        };
      }
    } catch {
      // typing
    }
    return preset.parsedSpatial ?? null;
  }, [code, preset]);

  const milkParams = useMemo(() => {
    if (preset.engine !== 'milkdrop') return null;
    if (isIni) {
      return {
        zoom: readMilkIniValue(code, ['zoom'], 1.0),
        rot: readMilkIniValue(code, ['rot'], 0.0),
        decay: readMilkIniValue(code, ['fDecay', 'decay'], 0.98),
        gamma: readMilkIniValue(code, ['fGammaAdj', 'gammaadj'], 1.5),
        warp: readMilkIniValue(code, ['warp'], 0.01),
        waveAlpha: readMilkIniValue(code, ['fWaveAlpha', 'wave_a'], 1.0),
        waveScale: readMilkIniValue(code, ['fWaveScale', 'wavescale'], 1.0),
        echoZoom: readMilkIniValue(code, ['fVideoEchoZoom', 'videoechozoom'], 1.0),
        echoAlpha: readMilkIniValue(code, ['fVideoEchoAlpha', 'videoechoalpha'], 0.0),
      };
    }
    try {
      const obj = JSON.parse(code) as { baseVals?: Record<string, number> };
      const bv = obj?.baseVals || {};
      return {
        zoom: Number(bv.zoom ?? 1.0),
        rot: Number(bv.rot ?? 0.0),
        decay: Number(bv.decay ?? 0.98),
        gamma: Number(bv.gammaadj ?? 1.5),
        warp: Number(bv.warp ?? 0.01),
        waveAlpha: Number(bv.wave_a ?? 1.0),
        waveScale: Number(bv.wavescale ?? 1.0),
        echoZoom: Number(bv.videoechozoom ?? 1.0),
        echoAlpha: Number(bv.videoechoalpha ?? 0.0),
      };
    } catch {
      return null;
    }
  }, [code, isIni, preset.engine]);

  const updateMilkParam = (jsonKey: string, iniKey: string, val: number) => {
    if (isIni) {
      onChangeCode(writeMilkIniValue(code, iniKey, val));
      return;
    }
    try {
      const obj = JSON.parse(code) as Record<string, unknown>;
      const bv = (obj.baseVals as Record<string, unknown>) || {};
      onChangeCode(
        JSON.stringify({ ...obj, baseVals: { ...bv, [jsonKey]: val } }, null, 2)
      );
    } catch {
      // ignore
    }
  };

  const updateClassicField = <K extends keyof ClassicPresetConfig>(
    key: K,
    val: ClassicPresetConfig[K]
  ) => {
    if (!parsedClassic) return;
    onChangeCode(JSON.stringify({ ...parsedClassic, [key]: val }, null, 2));
  };

  const parsedWaveSurfer = useMemo<WaveSurferPresetConfig | null>(() => {
    if (preset.engine !== 'wavesurfer') return null;
    try {
      const obj = JSON.parse(code) as Partial<WaveSurferPresetConfig>;
      if (obj && typeof obj === 'object') {
        return {
          engine: 'wavesurfer',
          name: obj.name || preset.name,
          mode: (obj.mode as WaveSurferDisplayMode) || 'bars',
          waveColor: obj.waveColor || '#1e293b',
          progressColor: obj.progressColor || '#06b6d4',
          cursorColor: obj.cursorColor || '#f97316',
          backgroundColor: obj.backgroundColor || '#070b12',
          barWidth: Number(obj.barWidth ?? 4),
          barGap: Number(obj.barGap ?? 2),
          barRadius: Number(obj.barRadius ?? 3),
          barHeight: Number(obj.barHeight ?? 1.15),
          normalize: Boolean(obj.normalize ?? true),
          glow: Number(obj.glow ?? 12),
          reactivity: Number(obj.reactivity ?? 1.2),
          splitChannels: Boolean(obj.splitChannels ?? false),
        };
      }
    } catch {
      // typing
    }
    return preset.parsedWaveSurfer ?? null;
  }, [code, preset]);

  const parsedAudioMotion = useMemo<AudioMotionPresetConfig | null>(() => {
    if (preset.engine !== 'audiomotion') return null;
    try {
      const obj = JSON.parse(code) as Partial<AudioMotionPresetConfig>;
      if (obj && typeof obj === 'object') {
        return {
          engine: 'audiomotion',
          name: obj.name || preset.name,
          mode: Number(obj.mode ?? 3),
          gradient: obj.gradient || 'prism',
          radial: Boolean(obj.radial ?? false),
          radialInvert: Boolean(obj.radialInvert ?? false),
          radius: Number(obj.radius ?? 0.35),
          spinSpeed: Number(obj.spinSpeed ?? 0),
          mirror: (obj.mirror === -1 || obj.mirror === 1 ? obj.mirror : 0) as -1 | 0 | 1,
          reflexRatio: Number(obj.reflexRatio ?? 0.28),
          reflexAlpha: Number(obj.reflexAlpha ?? 0.35),
          ledBars: Boolean(obj.ledBars ?? true),
          lumiBars: Boolean(obj.lumiBars ?? false),
          outlineBars: Boolean(obj.outlineBars ?? false),
          roundBars: Boolean(obj.roundBars ?? false),
          alphaBars: Boolean(obj.alphaBars ?? false),
          showPeaks: Boolean(obj.showPeaks ?? true),
          peakLine: Boolean(obj.peakLine ?? false),
          showScaleX: Boolean(obj.showScaleX ?? true),
          frequencyScale: obj.frequencyScale || 'log',
          channelLayout: obj.channelLayout || 'single',
          smoothing: Number(obj.smoothing ?? 0.72),
          barSpace: Number(obj.barSpace ?? 0.25),
          minFreq: Number(obj.minFreq ?? 20),
          maxFreq: Number(obj.maxFreq ?? 20000),
          bgAlpha: Number(obj.bgAlpha ?? 0.92),
          showBgColor: Boolean(obj.showBgColor ?? true),
          backgroundColor: obj.backgroundColor || '#06090f',
        };
      }
    } catch {
      // typing
    }
    return preset.parsedAudioMotion ?? null;
  }, [code, preset]);

  const parsedWaveJs = useMemo<WaveJsPresetConfig | null>(() => {
    if (preset.engine !== 'wavejs') return null;
    try {
      const obj = JSON.parse(code) as Partial<WaveJsPresetConfig>;
      if (obj && typeof obj === 'object') {
        const layers = Array.isArray(obj.animations) && obj.animations.length > 0
          ? obj.animations
          : [{ type: 'Turntable' as WaveJsAnimationName, count: 36, lineWidth: 2, lineColor: '#22d3ee', fillColor: '#10b981', frequencyBand: 'mids' as const }];
        return {
          engine: 'wavejs',
          name: obj.name || preset.name,
          backgroundColor: obj.backgroundColor || '#05080f',
          trailAlpha: Number(obj.trailAlpha ?? 0.28),
          rotateSpeed: Number(obj.rotateSpeed ?? 0.35),
          glow: Number(obj.glow ?? 14),
          animations: layers,
        };
      }
    } catch {
      // typing
    }
    return preset.parsedWaveJs ?? null;
  }, [code, preset]);

  const parsedRav = useMemo<ReactAudioVisualizeConfig | null>(() => {
    if (preset.engine !== 'react-audio-visualize') return null;
    try {
      const obj = JSON.parse(code) as Partial<ReactAudioVisualizeConfig>;
      if (obj && typeof obj === 'object') {
        return {
          engine: 'react-audio-visualize',
          name: obj.name || preset.name,
          styleMode: (obj.styleMode as RavStyleMode) || 'live-bars',
          barWidth: Number(obj.barWidth ?? 4),
          gap: Number(obj.gap ?? 2),
          barRadius: Number(obj.barRadius ?? 50),
          barColor: obj.barColor || '#38bdf8',
          barColorSecondary: obj.barColorSecondary || '#10b981',
          backgroundColor: obj.backgroundColor || '#05080f',
          smoothing: Number(obj.smoothing ?? 0.48),
          sensitivity: Number(obj.sensitivity ?? 1.35),
          glow: Number(obj.glow ?? 12),
          mirror: Boolean(obj.mirror ?? true),
        };
      }
    } catch {
      // typing
    }
    return preset.parsedRav ?? null;
  }, [code, preset]);

  const parsedSuite = useMemo<SuiteVisualPresetConfig | null>(() => {
    if (!isSuiteEngineId(preset.engine)) return null;
    try {
      const obj = JSON.parse(code) as Partial<SuiteVisualPresetConfig>;
      if (obj && typeof obj === 'object') {
        const defaultMode = SUITE_MODES[preset.engine][0]?.value || 'default';
        return {
          engine: preset.engine,
          name: obj.name || preset.name,
          mode: obj.mode || defaultMode,
          barCount: Number(obj.barCount ?? 64),
          sensitivity: Number(obj.sensitivity ?? 1.4),
          smoothing: Number(obj.smoothing ?? 0.65),
          speed: Number(obj.speed ?? 1.0),
          glow: Number(obj.glow ?? 14),
          mirror: Boolean(obj.mirror ?? false),
          primaryColor: obj.primaryColor || '#22d3ee',
          secondaryColor: obj.secondaryColor || '#10b981',
          accentColor: obj.accentColor || '#f59e0b',
          backgroundColor: obj.backgroundColor || '#05080f',
          lineWidth: Number(obj.lineWidth ?? 2.5),
          trailAlpha: Number(obj.trailAlpha ?? 0.9),
        };
      }
    } catch {
      // typing
    }
    return preset.parsedSuite ?? null;
  }, [code, preset]);

  const parsedWebvs = useMemo<Record<string, unknown> | null>(() => {
    if (preset.engine !== 'webvs') return null;
    try {
      const obj = JSON.parse(code) as Record<string, unknown>;
      return obj && typeof obj === 'object' ? obj : null;
    } catch {
      return null;
    }
  }, [code, preset.engine]);

  const updateSpatialField = <K extends keyof SpatialPresetConfig>(
    key: K,
    val: SpatialPresetConfig[K]
  ) => {
    if (!parsedSpatial) return;
    onChangeCode(JSON.stringify({ ...parsedSpatial, [key]: val }, null, 2));
  };

  const updateWaveSurferField = <K extends keyof WaveSurferPresetConfig>(
    key: K,
    val: WaveSurferPresetConfig[K]
  ) => {
    if (!parsedWaveSurfer) return;
    onChangeCode(JSON.stringify({ ...parsedWaveSurfer, [key]: val }, null, 2));
  };

  const updateAudioMotionField = <K extends keyof AudioMotionPresetConfig>(
    key: K,
    val: AudioMotionPresetConfig[K]
  ) => {
    if (!parsedAudioMotion) return;
    onChangeCode(JSON.stringify({ ...parsedAudioMotion, [key]: val }, null, 2));
  };

  const updateWaveJsField = <K extends keyof WaveJsPresetConfig>(
    key: K,
    val: WaveJsPresetConfig[K]
  ) => {
    if (!parsedWaveJs) return;
    onChangeCode(JSON.stringify({ ...parsedWaveJs, [key]: val }, null, 2));
  };

  const updateWaveJsFirstLayer = <K extends keyof WaveJsLayerConfig>(
    key: K,
    val: WaveJsLayerConfig[K]
  ) => {
    if (!parsedWaveJs) return;
    const nextLayers = [...parsedWaveJs.animations];
    nextLayers[0] = { ...(nextLayers[0] || { type: 'Turntable' }), [key]: val };
    onChangeCode(JSON.stringify({ ...parsedWaveJs, animations: nextLayers }, null, 2));
  };

  const updateRavField = <K extends keyof ReactAudioVisualizeConfig>(
    key: K,
    val: ReactAudioVisualizeConfig[K]
  ) => {
    if (!parsedRav) return;
    onChangeCode(JSON.stringify({ ...parsedRav, [key]: val }, null, 2));
  };

  const updateSuiteField = <K extends keyof SuiteVisualPresetConfig>(
    key: K,
    val: SuiteVisualPresetConfig[K]
  ) => {
    if (!parsedSuite) return;
    onChangeCode(JSON.stringify({ ...parsedSuite, [key]: val }, null, 2));
  };

  const handleSaveAsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newNameInput.trim();
    if (!trimmed) return;
    onSaveAsNewPreset(trimmed);
    setNewNameInput('');
    setShowSaveAsPrompt(false);
    setShowSaveMenu(false);
  };

  const insertSnippet = (snippet: string) => {
    onChangeCode(`${code.trimEnd()}\n\n${snippet}`);
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".milk,.json,.glsl,.frag,.fs,.shader,.js,.vis,.ini,.txt,.avs,.dll"
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            onImportFiles(e.target.files);
          }
          e.target.value = '';
        }}
      />

      {/* Action Toolbar: Upload, Download, New, Save Dropdown, Reset */}
      <div
        ref={toolbarRef}
        className="px-3 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-input)] flex flex-wrap items-center gap-1.5 shrink-0"
      >
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="px-2 py-1 rounded-md text-xs font-medium bg-[var(--bg-elevated)] hover:border-[var(--accent)] border border-[var(--border-subtle)] text-[var(--text-primary)] flex items-center gap-1"
        >
          <FolderOpen className="w-3.5 h-3.5 text-[var(--accent)]" />
          <span>Yüklə</span>
        </button>

        <button
          type="button"
          onClick={() => onExportPreset(isIni ? 'milk-ini' : 'native')}
          className="px-2 py-1 rounded-md text-xs font-medium bg-[var(--bg-elevated)] hover:border-[var(--accent)] border border-[var(--border-subtle)] text-[var(--text-primary)] flex items-center gap-1"
        >
          <Download className="w-3.5 h-3.5 text-[var(--accent)]" />
          <span>Endir</span>
        </button>

        {/* Create New Preset Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setShowNewMenu((v) => !v);
              setShowSaveMenu(false);
            }}
            className="px-2 py-1 rounded-md text-xs font-medium bg-[var(--bg-elevated)] hover:border-[var(--accent)] border border-[var(--border-subtle)] text-[var(--text-primary)] flex items-center gap-1"
          >
            <FilePlus2 className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>Yeni</span>
            <ChevronDown className="w-3 h-3" />
          </button>

          {showNewMenu && (
            <div className="absolute left-0 top-full mt-1 w-56 max-h-72 overflow-y-auto bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg p-1 shadow-2xl z-40 text-xs">
              {(
                [
                  { id: 'milk-ini', label: 'Yeni .milk (INI)' },
                  { id: 'webvs', label: 'Yeni Webvs AVS (.webvs.json)' },
                  { id: 'wavejs', label: 'Yeni Wave.js (.wavejs.json)' },
                  { id: 'react-audio-visualize', label: 'Yeni react-audio-visualize' },
                  { id: 'audiomotion', label: 'Yeni AudioMotion (.am.json)' },
                  { id: 'wavesurfer', label: 'Yeni WaveSurfer (.ws.json)' },
                  { id: 'glsl', label: 'Yeni GLSL Shader' },
                  { id: 'classic', label: 'Yeni Klassik Spektr' },
                  { id: 'spatial3d', label: 'Yeni 3D Səhnə' },
                  { id: 'script', label: 'Yeni JS Skript' },
                  { id: 'libvisual', label: 'Yeni Libvisual (.libvis.json)' },
                  { id: 'glava', label: 'Yeni GLava (.glava.json)' },
                  { id: 'vsxu', label: 'Yeni VSXu (.vsxu.json)' },
                  { id: 'magic', label: 'Yeni Magic Visuals (.magic.json)' },
                  { id: 'vsdc', label: 'Yeni VSDC Spectrum (.vsdc.json)' },
                  { id: 'renderforest', label: 'Yeni Renderforest (.rf.json)' },
                  { id: 'winamp', label: 'Yeni Winamp Vis (.winamp.json)' },
                  { id: 'mediamonkey', label: 'Yeni MediaMonkey (.mm.json)' },
                  { id: 'potplayer', label: 'Yeni PotPlayer (.pot.json)' },
                  { id: 'vlc', label: 'Yeni VLC Vis (.vlc.json)' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onCreateNewPreset(item.id);
                    setShowNewMenu(false);
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded hover:bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Save Dropdown (Update Current / Save As New) */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setShowSaveMenu((v) => !v);
              setShowNewMenu(false);
            }}
            className="px-2 py-1 rounded-md text-xs font-semibold bg-[var(--accent)] text-[var(--accent-fg)] flex items-center gap-1"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Yadda Saxla</span>
            <ChevronDown className="w-3 h-3" />
          </button>

          {showSaveMenu && (
            <div className="absolute left-0 top-full mt-1 w-52 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg p-1.5 shadow-2xl z-40 text-xs space-y-1">
              <button
                type="button"
                onClick={() => {
                  onUpdateCurrentPreset();
                  setShowSaveMenu(false);
                }}
                className="w-full text-left px-2.5 py-1.5 rounded hover:bg-[var(--bg-elevated)] text-[var(--text-primary)] font-medium"
              >
                Mövcud Preseti Dəyiş
              </button>
              <button
                type="button"
                onClick={() => {
                  setNewNameInput(`${preset.name} (Kopya)`);
                  setShowSaveAsPrompt(true);
                }}
                className="w-full text-left px-2.5 py-1.5 rounded hover:bg-[var(--bg-elevated)] text-[var(--accent)] font-semibold"
              >
                Yeni Kimi Yadda Saxla...
              </button>
              {preset.engine === 'milkdrop' && (
                <>
                  <div className="border-t border-[var(--border-subtle)] my-1" />
                  <button
                    type="button"
                    onClick={() => {
                      onExportPreset('milk-ini');
                      setShowSaveMenu(false);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
                  >
                    Fayl: .milk (INI) Endir
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onExportPreset('butterchurn-json');
                      setShowSaveMenu(false);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
                  >
                    Fayl: .milk.json Endir
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onResetPreset}
          title="İlkin vəziyyətə qaytar"
          className="px-2 py-1 rounded-md text-xs font-semibold bg-[var(--accent-soft)] hover:bg-[var(--accent)] text-[var(--accent)] hover:text-[var(--accent-fg)] border border-[var(--accent)]/45 hover:border-[var(--accent)] transition-colors flex items-center gap-1"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Sıfırla</span>
        </button>
      </div>

      {/* Save-As Inline Prompt */}
      {showSaveAsPrompt && (
        <form
          onSubmit={handleSaveAsSubmit}
          className="px-3 py-2 bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] flex items-center gap-2 shrink-0"
        >
          <input
            type="text"
            value={newNameInput}
            onChange={(e) => setNewNameInput(e.target.value)}
            placeholder="Yeni preset adı..."
            className="flex-1 min-w-0 bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded px-2 py-1 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
          />
          <button
            type="submit"
            className="px-2.5 py-1 rounded text-xs font-semibold bg-[var(--accent)] text-[var(--accent-fg)]"
          >
            Saxla
          </button>
          <button
            type="button"
            onClick={() => setShowSaveAsPrompt(false)}
            className="px-2 py-1 rounded text-xs text-[var(--text-muted)]"
          >
            Ləğv
          </button>
        </form>
      )}

      {/* Sub-tabs: Code vs Parameters + Live Apply / Apply Button */}
      <div className="px-3 py-2 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1 bg-[var(--bg-input)] p-0.5 rounded-lg border border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={() => setTab('code')}
            className={`px-2.5 py-1 rounded text-xs font-medium flex items-center gap-1 ${
              tab === 'code'
                ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                : 'text-[var(--text-muted)]'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>Kod</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('params')}
            className={`px-2.5 py-1 rounded text-xs font-medium flex items-center gap-1 ${
              tab === 'params'
                ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                : 'text-[var(--text-muted)]'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Parametrlər</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleLiveAutoApply}
            className={`px-2 py-1 rounded text-[11px] font-medium border flex items-center gap-1 ${
              liveAutoApply
                ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-muted)]'
            }`}
          >
            <Sparkles className="w-3 h-3" />
            <span>{liveAutoApply ? 'Canlı: Açıq' : 'Canlı: Bağlı'}</span>
          </button>

          {!liveAutoApply && (
            <button
              type="button"
              onClick={onApplyCode}
              className="px-2.5 py-1 rounded text-xs font-semibold bg-[var(--accent)] text-[var(--accent-fg)] flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Tətbiq et</span>
            </button>
          )}
        </div>
      </div>

      {/* MilkDrop Engine Mode Selector (Auto / ProjectM v4.1.8 WASM / Butterchurn) */}
      {preset.engine === 'milkdrop' && (
        <div className="px-3 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 flex items-center justify-between gap-2 shrink-0 text-xs">
          <span className="text-[var(--text-secondary)] font-medium whitespace-nowrap">
            MilkDrop Mühərriki:
          </span>
          <div className="w-56 max-w-full">
            <CustomSelect
              ariaLabel="MilkDrop Mühərriki"
              value={milkRendererMode}
              onChange={(val) => onChangeMilkRendererMode(val as MilkRendererMode)}
              options={[
                { value: 'auto', label: 'Avtomatik (.milk → ProjectM WASM)' },
                { value: 'projectm', label: 'ProjectM v4.1.8 WASM (.milk)' },
                { value: 'butterchurn', label: 'Butterchurn WebGL2 (JSON / Converter)' },
              ]}
            />
          </div>
        </div>
      )}

      {/* Diagnostic Banner */}
      {diagnostic && !diagnostic.ok && (
        <div
          role="alert"
          className="px-3 py-2 bg-rose-500/15 border-b border-rose-500/40 text-xs text-rose-400 flex items-start gap-2 shrink-0"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="min-w-0 flex-1 break-words text-[11px]">
            {diagnostic.line ? `Sətir ${diagnostic.line}: ` : ''}
            {diagnostic.message}
          </div>
        </div>
      )}

      {diagnostic && diagnostic.ok && diagnostic.message && preset.engine === 'milkdrop' && (
        <div className="px-3 py-1.5 bg-[var(--accent-soft)] border-b border-[var(--border-subtle)] text-[11px] text-[var(--accent)] flex items-center gap-2 shrink-0">
          <Sparkles className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{diagnostic.message}</span>
        </div>
      )}

      {/* Body */}
      {tab === 'code' ? (
        <div className="flex-1 min-h-0 flex flex-col p-2.5 gap-1.5">
          <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)] px-1">
            <span className="truncate">
              {preset.name} · {preset.originTag}
            </span>
            <div className="flex items-center gap-2 shrink-0">
              {code.trim().startsWith('{') && (
                <button
                  type="button"
                  onClick={() => {
                    try {
                      onChangeCode(JSON.stringify(JSON.parse(code), null, 2));
                    } catch {
                      // ignore
                    }
                  }}
                  className="hover:text-[var(--text-primary)] underline"
                >
                  Formatla
                </button>
              )}
              <span className="tabular-nums">{lineCount} sətir</span>
            </div>
          </div>

          <textarea
            value={code}
            onChange={(e) => onChangeCode(e.target.value)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                e.preventDefault();
                onApplyCode();
              }
            }}
            spellCheck={false}
            aria-label="Vizualizasiya preset kodu"
            className="flex-1 min-h-[160px] w-full bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-subtle)] focus:border-[var(--accent)] rounded-lg p-3 text-xs leading-relaxed resize-none outline-none"
          />
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5 text-xs">
          {preset.engine === 'classic' && parsedClassic && (
            <>
              <div>
                <label className="block text-[var(--text-muted)] mb-1">Pleyer Stil Rejimi</label>
                <CustomSelect
                  ariaLabel="Pleyer Stil Rejimi"
                  value={parsedClassic.mode}
                  onChange={(val) => updateClassicField('mode', val as ClassicMode)}
                  options={[
                    { value: 'winamp-bars', label: 'Winamp Classic Fire Bars' },
                    { value: 'aimp-vu-mirror', label: 'AIMP Analog VU & Mirror' },
                    { value: 'jetaudio-ribbon', label: 'jetAudio Horizon Ribbon' },
                    { value: 'poweramp-radial', label: 'Poweramp Radial Beat Ring' },
                    { value: 'oscilloscope-xy', label: 'Dual Oscilloscope & XY Vector' },
                  ]}
                />
              </div>
              <ParamSlider label="Zolaq sayı" value={parsedClassic.barCount} min={12} max={128} step={2} onChange={(v) => updateClassicField('barCount', v)} />
              <ParamSlider label="Həssaslıq" value={parsedClassic.sensitivity} min={0.4} max={3.0} step={0.05} onChange={(v) => updateClassicField('sensitivity', v)} />
              <ParamSlider label="Hamarlama" value={parsedClassic.smoothing} min={0.1} max={0.92} step={0.02} onChange={(v) => updateClassicField('smoothing', v)} />
              <ParamSlider label="Pik düşmə sürəti" value={parsedClassic.peakFalloff} min={0.2} max={4.0} step={0.1} onChange={(v) => updateClassicField('peakFalloff', v)} />
              <ParamSlider label="Parıltı (Glow)" value={parsedClassic.glow} min={0} max={32} step={1} onChange={(v) => updateClassicField('glow', v)} />
              <ParamSlider label="Xətt qalınlığı" value={parsedClassic.lineWidth} min={1} max={8} step={0.5} onChange={(v) => updateClassicField('lineWidth', v)} />
              <ParamSlider label="Fırlanma sürəti" value={parsedClassic.rotationSpeed} min={-2} max={2} step={0.05} onChange={(v) => updateClassicField('rotationSpeed', v)} />

              <label className="flex items-center justify-between bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-lg px-3 py-2 cursor-pointer">
                <span>Güzgü əksi (Mirror)</span>
                <input
                  type="checkbox"
                  checked={parsedClassic.mirror}
                  onChange={(e) => updateClassicField('mirror', e.target.checked)}
                  className="accent-[var(--accent)]"
                />
              </label>

              <div className="grid grid-cols-2 gap-2.5">
                <ColorPicker label="Əsas Rəng" value={parsedClassic.primaryColor} onChange={(v) => updateClassicField('primaryColor', v)} />
                <ColorPicker label="İkinci Rəng" value={parsedClassic.secondaryColor} onChange={(v) => updateClassicField('secondaryColor', v)} />
                <ColorPicker label="Vurğu Rəngi" value={parsedClassic.accentColor} onChange={(v) => updateClassicField('accentColor', v)} />
                <ColorPicker label="Arxa Fon" value={parsedClassic.backgroundColor} onChange={(v) => updateClassicField('backgroundColor', v)} />
              </div>
            </>
          )}

          {preset.engine === 'spatial3d' && parsedSpatial && (
            <>
              <div>
                <label className="block text-[var(--text-muted)] mb-1">3D Səhnə</label>
                <CustomSelect
                  ariaLabel="3D Səhnə"
                  value={parsedSpatial.scene}
                  onChange={(val) => updateSpatialField('scene', val as SpatialSceneMode)}
                  options={[
                    { value: 'terrain-mesh', label: '3D Audio Terrain Mesh' },
                    { value: 'warp-tunnel', label: '3D Hyperdrive Beat Tunnel' },
                    { value: 'harmonic-sphere', label: '3D Harmonic Fibonacci Sphere' },
                    { value: 'cymatic-grid', label: '3D Cymatic Wave Matrix' },
                  ]}
                />
              </div>
              <ParamSlider label="Sıxlıq" value={parsedSpatial.density} min={10} max={48} step={2} onChange={(v) => updateSpatialField('density', v)} />
              <ParamSlider label="Sürət" value={parsedSpatial.speed} min={0.2} max={3.5} step={0.1} onChange={(v) => updateSpatialField('speed', v)} />
              <ParamSlider label="Audio Reaktivlik" value={parsedSpatial.reactivity} min={0.3} max={3.0} step={0.05} onChange={(v) => updateSpatialField('reactivity', v)} />
              <ParamSlider label="Kamera FOV" value={parsedSpatial.fov} min={200} max={700} step={10} onChange={(v) => updateSpatialField('fov', v)} />
              <ParamSlider label="Hissəcik ölçüsü" value={parsedSpatial.particleSize} min={1} max={7} step={0.2} onChange={(v) => updateSpatialField('particleSize', v)} />
              <ParamSlider label="Bloom parıltısı" value={parsedSpatial.bloom} min={0} max={28} step={1} onChange={(v) => updateSpatialField('bloom', v)} />

              <label className="flex items-center justify-between bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-lg px-3 py-2 cursor-pointer">
                <span>Karkas xətləri (Wireframe)</span>
                <input
                  type="checkbox"
                  checked={parsedSpatial.wireframe}
                  onChange={(e) => updateSpatialField('wireframe', e.target.checked)}
                  className="accent-[var(--accent)]"
                />
              </label>

              <div className="grid grid-cols-2 gap-2.5">
                <ColorPicker label="Əsas Rəng" value={parsedSpatial.primaryColor} onChange={(v) => updateSpatialField('primaryColor', v)} />
                <ColorPicker label="İkinci Rəng" value={parsedSpatial.secondaryColor} onChange={(v) => updateSpatialField('secondaryColor', v)} />
                <ColorPicker label="Arxa Fon" value={parsedSpatial.backgroundColor} onChange={(v) => updateSpatialField('backgroundColor', v)} />
              </div>
            </>
          )}

          {preset.engine === 'milkdrop' && milkParams && (
            <div className="space-y-3">
              <p className="text-[var(--text-muted)]">
                MilkDrop parametrləri ({isIni ? '.milk INI' : 'Butterchurn JSON'}) birbaşa yenilənir:
              </p>
              <ParamSlider label="Zoom" value={milkParams.zoom} min={0.9} max={1.15} step={0.005} onChange={(v) => updateMilkParam('zoom', 'zoom', v)} />
              <ParamSlider label="Fırlanma (rot)" value={milkParams.rot} min={-0.15} max={0.15} step={0.005} onChange={(v) => updateMilkParam('rot', 'rot', v)} />
              <ParamSlider label="Sönmə (decay)" value={milkParams.decay} min={0.85} max={1.0} step={0.002} onChange={(v) => updateMilkParam('decay', 'fDecay', v)} />
              <ParamSlider label="Gamma" value={milkParams.gamma} min={0.5} max={3.0} step={0.05} onChange={(v) => updateMilkParam('gammaadj', 'fGammaAdj', v)} />
              <ParamSlider label="Warp" value={milkParams.warp} min={0} max={1.5} step={0.02} onChange={(v) => updateMilkParam('warp', 'warp', v)} />
              <ParamSlider label="Dalğa Miqyası" value={milkParams.waveScale} min={0.1} max={4.0} step={0.05} onChange={(v) => updateMilkParam('wavescale', 'fWaveScale', v)} />
              <ParamSlider label="Dalğa Şəffaflığı" value={milkParams.waveAlpha} min={0} max={2.0} step={0.05} onChange={(v) => updateMilkParam('wave_a', 'fWaveAlpha', v)} />
              <ParamSlider label="Video Echo Zoom" value={milkParams.echoZoom} min={0.5} max={2.0} step={0.02} onChange={(v) => updateMilkParam('videoechozoom', 'fVideoEchoZoom', v)} />
              <ParamSlider label="Video Echo Alpha" value={milkParams.echoAlpha} min={0} max={1.0} step={0.02} onChange={(v) => updateMilkParam('videoechoalpha', 'fVideoEchoAlpha', v)} />
            </div>
          )}

          {preset.engine === 'wavesurfer' && parsedWaveSurfer && (
            <>
              <div>
                <label className="block text-[var(--text-muted)] mb-1">WaveSurfer Rejimi</label>
                <CustomSelect
                  ariaLabel="WaveSurfer rejimi"
                  value={parsedWaveSurfer.mode}
                  onChange={(val) => updateWaveSurferField('mode', val as WaveSurferDisplayMode)}
                  options={[
                    { value: 'bars', label: 'Neon Barlar' },
                    { value: 'mirror-wave', label: 'Güzgü Stereo Dalğa' },
                    { value: 'neon-ribbon', label: 'Neon Lent (Ribbon)' },
                    { value: 'radial-wave', label: 'Dairəvi (Radial)' },
                  ]}
                />
              </div>
              <ParamSlider label="Sütun eni" value={parsedWaveSurfer.barWidth} min={1} max={14} step={0.5} onChange={(v) => updateWaveSurferField('barWidth', v)} />
              <ParamSlider label="Sütun boşluğu" value={parsedWaveSurfer.barGap} min={0} max={8} step={0.5} onChange={(v) => updateWaveSurferField('barGap', v)} />
              <ParamSlider label="Künc radiusu" value={parsedWaveSurfer.barRadius} min={0} max={10} step={0.5} onChange={(v) => updateWaveSurferField('barRadius', v)} />
              <ParamSlider label="Dalğa hündürlüyü" value={parsedWaveSurfer.barHeight} min={0.4} max={2.5} step={0.05} onChange={(v) => updateWaveSurferField('barHeight', v)} />
              <ParamSlider label="Parıltı (Glow)" value={parsedWaveSurfer.glow} min={0} max={28} step={1} onChange={(v) => updateWaveSurferField('glow', v)} />
              <ParamSlider label="Reaktivlik" value={parsedWaveSurfer.reactivity} min={0.4} max={2.5} step={0.05} onChange={(v) => updateWaveSurferField('reactivity', v)} />
              <label className="flex items-center justify-between bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-lg px-3 py-2 cursor-pointer">
                <span>Split Stereo Kanallar</span>
                <input
                  type="checkbox"
                  checked={parsedWaveSurfer.splitChannels}
                  onChange={(e) => updateWaveSurferField('splitChannels', e.target.checked)}
                  className="accent-[var(--accent)]"
                />
              </label>
              <div className="grid grid-cols-1 min-[220px]:grid-cols-2 gap-2">
                <ColorPicker label="Dalğa" value={parsedWaveSurfer.waveColor} onChange={(v) => updateWaveSurferField('waveColor', v)} />
                <ColorPicker label="Oxunmuş" value={parsedWaveSurfer.progressColor} onChange={(v) => updateWaveSurferField('progressColor', v)} />
                <ColorPicker label="Kursor" value={parsedWaveSurfer.cursorColor} onChange={(v) => updateWaveSurferField('cursorColor', v)} />
                <ColorPicker label="Arxa Fon" value={parsedWaveSurfer.backgroundColor} onChange={(v) => updateWaveSurferField('backgroundColor', v)} />
              </div>
            </>
          )}

          {preset.engine === 'audiomotion' && parsedAudioMotion && (
            <>
              <div>
                <label className="block text-[var(--text-muted)] mb-1">Oktava / Spektr Rejimi</label>
                <CustomSelect
                  ariaLabel="AudioMotion rejimi"
                  value={String(parsedAudioMotion.mode)}
                  onChange={(val) => updateAudioMotionField('mode', Number(val))}
                  options={[
                    { value: '0', label: '0 — Diskret Tezliklər' },
                    { value: '2', label: '2 — 1/12 Oktava (İncə)' },
                    { value: '3', label: '3 — 1/8 Oktava' },
                    { value: '4', label: '4 — 1/6 Oktava' },
                    { value: '5', label: '5 — 1/4 Oktava' },
                    { value: '6', label: '6 — 1/3 Oktava (Studio)' },
                    { value: '8', label: '8 — 1 Oktava' },
                    { value: '10', label: '10 — Əyri Qrafik (Area)' },
                  ]}
                />
              </div>
              <div>
                <label className="block text-[var(--text-muted)] mb-1">Qradiyent</label>
                <CustomSelect
                  ariaLabel="AudioMotion qradiyenti"
                  value={parsedAudioMotion.gradient}
                  onChange={(val) => updateAudioMotionField('gradient', val)}
                  options={[
                    { value: 'prism', label: 'Prism' },
                    { value: 'rainbow', label: 'Rainbow' },
                    { value: 'classic', label: 'Classic' },
                    { value: 'orangered', label: 'OrangeRed' },
                    { value: 'steelblue', label: 'SteelBlue' },
                  ]}
                />
              </div>
              <ParamSlider label="Əks Etdirmə (Reflex)" value={parsedAudioMotion.reflexRatio} min={0} max={0.8} step={0.02} onChange={(v) => updateAudioMotionField('reflexRatio', v)} />
              <ParamSlider label="Hamarlama" value={parsedAudioMotion.smoothing} min={0} max={0.95} step={0.02} onChange={(v) => updateAudioMotionField('smoothing', v)} />
              <ParamSlider label="Sütun Aralığı" value={parsedAudioMotion.barSpace} min={0} max={0.8} step={0.05} onChange={(v) => updateAudioMotionField('barSpace', v)} />
              <ParamSlider label="Radial Fırlanma" value={parsedAudioMotion.spinSpeed ?? 0} min={-8} max={8} step={0.5} onChange={(v) => updateAudioMotionField('spinSpeed', v)} />
              <div className="grid grid-cols-1 min-[220px]:grid-cols-2 gap-2">
                <label className="flex items-center justify-between bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-lg px-2.5 py-1.5 cursor-pointer">
                  <span>Radial</span>
                  <input type="checkbox" checked={parsedAudioMotion.radial} onChange={(e) => updateAudioMotionField('radial', e.target.checked)} className="accent-[var(--accent)]" />
                </label>
                <label className="flex items-center justify-between bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-lg px-2.5 py-1.5 cursor-pointer">
                  <span>LED Bar</span>
                  <input type="checkbox" checked={parsedAudioMotion.ledBars} onChange={(e) => updateAudioMotionField('ledBars', e.target.checked)} className="accent-[var(--accent)]" />
                </label>
                <label className="flex items-center justify-between bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-lg px-2.5 py-1.5 cursor-pointer">
                  <span>Lumi</span>
                  <input type="checkbox" checked={parsedAudioMotion.lumiBars} onChange={(e) => updateAudioMotionField('lumiBars', e.target.checked)} className="accent-[var(--accent)]" />
                </label>
                <label className="flex items-center justify-between bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-lg px-2.5 py-1.5 cursor-pointer">
                  <span>Pik Xətt</span>
                  <input type="checkbox" checked={parsedAudioMotion.showPeaks} onChange={(e) => updateAudioMotionField('showPeaks', e.target.checked)} className="accent-[var(--accent)]" />
                </label>
              </div>
              <ColorPicker label="Arxa Fon" value={parsedAudioMotion.backgroundColor || '#06090f'} onChange={(v) => updateAudioMotionField('backgroundColor', v)} />
            </>
          )}

          {preset.engine === 'wavejs' && parsedWaveJs && (
            <>
              <div>
                <label className="block text-[var(--text-muted)] mb-1">Wave.js Animasiya Növü (Lay #1)</label>
                <CustomSelect
                  ariaLabel="Wave.js Animasiya Növü"
                  value={parsedWaveJs.animations[0]?.type || 'Turntable'}
                  onChange={(val) => updateWaveJsFirstLayer('type', val as WaveJsAnimationName)}
                  options={WAVEJS_TYPES}
                />
              </div>
              <div>
                <label className="block text-[var(--text-muted)] mb-1">Tezlik Diapazonu</label>
                <CustomSelect
                  ariaLabel="Wave.js Tezlik Diapazonu"
                  value={parsedWaveJs.animations[0]?.frequencyBand || 'mids'}
                  onChange={(val) =>
                    updateWaveJsFirstLayer('frequencyBand', val as 'base' | 'lows' | 'mids' | 'highs')
                  }
                  options={[
                    { value: 'base', label: 'Sub Bass (base)' },
                    { value: 'lows', label: 'Alçaq Tezliklər (lows)' },
                    { value: 'mids', label: 'Orta Tezliklər (mids)' },
                    { value: 'highs', label: 'Zil Tezliklər (highs)' },
                  ]}
                />
              </div>
              <ParamSlider label="Element Sayı (count)" value={Number(parsedWaveJs.animations[0]?.count ?? 36)} min={8} max={128} step={2} onChange={(v) => updateWaveJsFirstLayer('count', v)} />
              <ParamSlider label="Xətt Qalınlığı" value={Number(parsedWaveJs.animations[0]?.lineWidth ?? 2.5)} min={1} max={10} step={0.5} onChange={(v) => updateWaveJsFirstLayer('lineWidth', v)} />
              <ParamSlider label="İz Şəffaflığı (Trail)" value={parsedWaveJs.trailAlpha} min={0.05} max={1.0} step={0.05} onChange={(v) => updateWaveJsField('trailAlpha', v)} />
              <ParamSlider label="Fırlanma Sürəti" value={parsedWaveJs.rotateSpeed} min={-3} max={3} step={0.05} onChange={(v) => updateWaveJsField('rotateSpeed', v)} />
              <ParamSlider label="Parıltı (Glow)" value={parsedWaveJs.glow} min={0} max={36} step={1} onChange={(v) => updateWaveJsField('glow', v)} />
              <div className="grid grid-cols-1 min-[220px]:grid-cols-2 gap-2">
                <ColorPicker label="Xətt Rəngi" value={toHexColor(parsedWaveJs.animations[0]?.lineColor, '#22d3ee')} onChange={(v) => updateWaveJsFirstLayer('lineColor', v)} />
                <ColorPicker label="Dolğu Rəngi" value={toHexColor(parsedWaveJs.animations[0]?.fillColor, '#10b981')} onChange={(v) => updateWaveJsFirstLayer('fillColor', v)} />
                <ColorPicker label="Arxa Fon" value={toHexColor(parsedWaveJs.backgroundColor, '#05080f')} onChange={(v) => updateWaveJsField('backgroundColor', v)} />
              </div>
              {parsedWaveJs.animations.length > 1 && (
                <p className="text-[11px] text-[var(--text-muted)]">
                  Qeyd: Bu presetdə {parsedWaveJs.animations.length} lay var; bütün layları Kod bölməsindən redaktə edə bilərsiniz.
                </p>
              )}
            </>
          )}

          {preset.engine === 'react-audio-visualize' && parsedRav && (
            <>
              <div>
                <label className="block text-[var(--text-muted)] mb-1">Görünüş Rejimi</label>
                <CustomSelect
                  ariaLabel="react-audio-visualize rejimi"
                  value={parsedRav.styleMode}
                  onChange={(val) => updateRavField('styleMode', val as RavStyleMode)}
                  options={[
                    { value: 'live-bars', label: 'Live Audio Pill Bars' },
                    { value: 'waveform-envelope', label: 'Waveform Envelope' },
                    { value: 'dual-bars', label: 'Dual Mirror Bars' },
                    { value: 'circular-bars', label: 'Circular Ring Bars' },
                  ]}
                />
              </div>
              <ParamSlider label="Sütun Eni" value={parsedRav.barWidth} min={1} max={16} step={1} onChange={(v) => updateRavField('barWidth', v)} />
              <ParamSlider label="Sütun Boşluğu" value={parsedRav.gap} min={0} max={12} step={1} onChange={(v) => updateRavField('gap', v)} />
              <ParamSlider label="Künc Radiusu" value={parsedRav.barRadius} min={0} max={50} step={2} onChange={(v) => updateRavField('barRadius', v)} />
              <ParamSlider label="Həssaslıq" value={parsedRav.sensitivity} min={0.4} max={3.5} step={0.05} onChange={(v) => updateRavField('sensitivity', v)} />
              <ParamSlider label="Hamarlama" value={parsedRav.smoothing} min={0} max={0.92} step={0.02} onChange={(v) => updateRavField('smoothing', v)} />
              <ParamSlider label="Parıltı (Glow)" value={parsedRav.glow} min={0} max={32} step={1} onChange={(v) => updateRavField('glow', v)} />
              <label className="flex items-center justify-between bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-lg px-3 py-2 cursor-pointer">
                <span>Mərkəz Güzgüsü (Mirror)</span>
                <input
                  type="checkbox"
                  checked={parsedRav.mirror}
                  onChange={(e) => updateRavField('mirror', e.target.checked)}
                  className="accent-[var(--accent)]"
                />
              </label>
              <div className="grid grid-cols-1 min-[220px]:grid-cols-2 gap-2">
                <ColorPicker label="Əsas Rəng" value={toHexColor(parsedRav.barColor, '#38bdf8')} onChange={(v) => updateRavField('barColor', v)} />
                <ColorPicker label="İkinci Rəng" value={toHexColor(parsedRav.barColorSecondary, '#10b981')} onChange={(v) => updateRavField('barColorSecondary', v)} />
                <ColorPicker label="Arxa Fon" value={toHexColor(parsedRav.backgroundColor, '#05080f')} onChange={(v) => updateRavField('backgroundColor', v)} />
              </div>
            </>
          )}

          {isSuiteEngineId(preset.engine) && parsedSuite && (
            <>
              <div>
                <label className="block text-[var(--text-muted)] mb-1">Vizualizasiya Rejimi</label>
                <CustomSelect
                  ariaLabel="Suite vizualizasiya rejimi"
                  value={parsedSuite.mode}
                  onChange={(val) => updateSuiteField('mode', val)}
                  options={SUITE_MODES[preset.engine]}
                />
              </div>
              <ParamSlider label="Zolaq / Element Sayı" value={parsedSuite.barCount} min={12} max={160} step={2} onChange={(v) => updateSuiteField('barCount', v)} />
              <ParamSlider label="Həssaslıq" value={parsedSuite.sensitivity} min={0.3} max={3.5} step={0.05} onChange={(v) => updateSuiteField('sensitivity', v)} />
              <ParamSlider label="Hamarlama" value={parsedSuite.smoothing} min={0} max={0.94} step={0.02} onChange={(v) => updateSuiteField('smoothing', v)} />
              <ParamSlider label="Hərəkət Sürəti" value={parsedSuite.speed} min={-3} max={4} step={0.05} onChange={(v) => updateSuiteField('speed', v)} />
              <ParamSlider label="Parıltı (Glow)" value={parsedSuite.glow} min={0} max={36} step={1} onChange={(v) => updateSuiteField('glow', v)} />
              <ParamSlider label="Xətt Qalınlığı" value={parsedSuite.lineWidth} min={1} max={10} step={0.5} onChange={(v) => updateSuiteField('lineWidth', v)} />
              <ParamSlider label="Kadr Təmizləmə (Trail)" value={parsedSuite.trailAlpha} min={0.05} max={1.0} step={0.05} onChange={(v) => updateSuiteField('trailAlpha', v)} />
              <label className="flex items-center justify-between bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-lg px-3 py-2 cursor-pointer">
                <span>Simmetrik Güzgü (Mirror)</span>
                <input
                  type="checkbox"
                  checked={parsedSuite.mirror}
                  onChange={(e) => updateSuiteField('mirror', e.target.checked)}
                  className="accent-[var(--accent)]"
                />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <ColorPicker label="Əsas" value={toHexColor(parsedSuite.primaryColor, '#22d3ee')} onChange={(v) => updateSuiteField('primaryColor', v)} />
                <ColorPicker label="İkinci" value={toHexColor(parsedSuite.secondaryColor, '#10b981')} onChange={(v) => updateSuiteField('secondaryColor', v)} />
                <ColorPicker label="Vurğu" value={toHexColor(parsedSuite.accentColor, '#f59e0b')} onChange={(v) => updateSuiteField('accentColor', v)} />
                <ColorPicker label="Arxa Fon" value={toHexColor(parsedSuite.backgroundColor, '#05080f')} onChange={(v) => updateSuiteField('backgroundColor', v)} />
              </div>
            </>
          )}

          {preset.engine === 'webvs' && parsedWebvs && (
            <div className="space-y-3">
              <label className="flex items-center justify-between bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-lg px-3 py-2 cursor-pointer">
                <span>Hər kadrda fonu təmizlə (clearFrame)</span>
                <input
                  type="checkbox"
                  checked={Boolean(parsedWebvs.clearFrame)}
                  onChange={(e) =>
                    onChangeCode(
                      JSON.stringify({ ...parsedWebvs, clearFrame: e.target.checked }, null, 2)
                    )
                  }
                  className="accent-[var(--accent)]"
                />
              </label>
              <div className="bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-lg p-3 space-y-1.5 text-[11px] text-[var(--text-secondary)]">
                <div className="font-semibold text-[var(--text-primary)]">
                  Webvs AVS Komponent Zənciri ({Array.isArray(parsedWebvs.components) ? parsedWebvs.components.length : 0})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {Array.isArray(parsedWebvs.components) &&
                    parsedWebvs.components.map((c, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[10px]"
                      >
                        {String((c as { type?: string }).type || 'Component')}
                      </span>
                    ))}
                </div>
                <p className="text-[var(--text-muted)] pt-1">
                  AVS EEL2 ifadələrini (init / frame / beat / point) və komponent effektlərini Kod bölməsindən redaktə edin.
                </p>
              </div>
            </div>
          )}

          {(preset.engine === 'glsl' || preset.engine === 'script') && (
            <div className="space-y-3">
              <p className="text-[var(--text-muted)]">
                Hazır audio-reaktiv kod bloklarını redaktora əlavə edin:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {preset.engine === 'glsl' ? (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        insertSnippet('// Bas zərbəsi ilə rəng parıltısı\n// col += vec3(0.1, 0.8, 0.5) * iBeat * 0.4;')
                      }
                      className="px-2.5 py-1.5 rounded bg-[var(--bg-input)] border border-[var(--border-subtle)] hover:border-[var(--accent)]"
                    >
                      + iBeat Parıltısı
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        insertSnippet('// FFT spektr oxunuşu\n// float fftVal = texture(iChannel0, vec2(uv.x, 0.25)).r;')
                      }
                      className="px-2.5 py-1.5 rounded bg-[var(--bg-input)] border border-[var(--border-subtle)] hover:border-[var(--accent)]"
                    >
                      + FFT iChannel0
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        insertSnippet('// Zərbə zamanı ekran flaşı\n// if (audio.beat) { ctx.fillStyle = "rgba(16,185,129,0.12)"; ctx.fillRect(0,0,size.width,size.height); }')
                      }
                      className="px-2.5 py-1.5 rounded bg-[var(--bg-input)] border border-[var(--border-subtle)] hover:border-[var(--accent)]"
                    >
                      + Beat Flaş Bloku
                    </button>
                  </>
                )}
              </div>
              <div className="bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-lg p-3 space-y-1 text-[11px] text-[var(--text-secondary)]">
                {preset.engine === 'glsl' ? (
                  <>
                    <div><strong className="text-[var(--accent)]">iResolution</strong>: Kanvas ölçüsü (vec3)</div>
                    <div><strong className="text-[var(--accent)]">iTime / iBass / iMid / iTreble / iBeat</strong>: float</div>
                    <div><strong className="text-[var(--accent)]">iChannel0</strong>: FFT (y=0.25) & Dalğa (y=0.75)</div>
                  </>
                ) : (
                  <>
                    <div><strong className="text-[var(--accent)]">audio.frequencyData / timeDomainData</strong>: Uint8Array</div>
                    <div><strong className="text-[var(--accent)]">audio.bass / mid / treble / beat / bpm</strong></div>
                    <div><strong className="text-[var(--accent)]">size.width / size.height</strong></div>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const ParamSlider: React.FC<{
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (val: number) => void;
}> = ({ label, value, min, max, step, onChange }) => (
  <DjCrossfader
    label={label}
    value={value}
    min={min}
    max={max}
    step={step}
    defaultValue={min < 0 && max > 0 ? 0 : min}
    variant={min < 0 && max > 0 ? 'crossfader' : 'fader'}
    onChange={onChange}
  />
);

const ColorPicker: React.FC<{
  label: string;
  value: string;
  onChange: (val: string) => void;
}> = ({ label, value, onChange }) => (
  <label className="flex items-center justify-between bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-lg px-2.5 py-1.5 cursor-pointer">
    <span className="text-[var(--text-secondary)] truncate">{label}</span>
    <input
      type="color"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-6 h-6 bg-transparent border-0 cursor-pointer"
    />
  </label>
);
