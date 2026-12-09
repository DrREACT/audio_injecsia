import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AudioEngine,
  DEFAULT_MIC_SETTINGS,
  DEFAULT_MIXER_STATE,
  DEFAULT_SYNTH_SETTINGS,
} from './audio/AudioEngine';
import { BUILTIN_EQ_PRESETS, getPresetBandsForCount } from './audio/eqPresets';
import { EqualizerPanel } from './components/EqualizerPanel';
import { ExtrasPanel } from './components/ExtrasPanel';
import { FixedBottomBar } from './components/FixedBottomBar';
import { InfoModal } from './components/InfoModal';
import { LibraryPanel, type LibraryTab } from './components/LibraryPanel';
import { MixerPanel } from './components/MixerPanel';
import { PresetEditorPanel } from './components/PresetEditorPanel';
import { TopBar } from './components/TopBar';
import { VideoRecorderPanel } from './components/VideoRecorderPanel';
import { VisualBrowserPanel } from './components/VisualBrowserPanel';
import { VisualDrawer } from './components/VisualDrawer';
import { VisualizerViewport } from './components/VisualizerViewport';
import { buildBuiltinPresets } from './presets/builtinPresets';
import {
  detectAndParsePresetFile,
  getExportPayload,
  isLikelyBinaryBuffer,
} from './presets/formatParser';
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
  MixerState,
  RepeatMode,
  SynthSettings,
  ThemeMode,
  ToastMessage,
  VideoExportSettings,
  VisualSubPanel,
  VisualizerPreset,
} from './types/visualizer';

const STORAGE_THEME_KEY = 'injecsia_theme_v2';
const STORAGE_CUSTOM_PRESETS_KEY = 'injecsia_custom_presets_v2';
const STORAGE_FAVORITES_KEY = 'injecsia_favorite_presets_v2';
const STORAGE_CUSTOM_EQ_KEY = 'injecsia_custom_eq_v2';

const AUDIO_EXTENSIONS = ['.mp3', '.wav', '.ogg', '.flac', '.m4a', '.aac', '.opus', '.webm'];

const DEFAULT_PROJECT_TRACKS: AudioTrack[] = [
  {
    id: 'def-neon-pulse',
    title: 'Neon Pulse (124 BPM)',
    artist: 'Audio INJECSIA Default',
    duration: 0,
    url: '/audio/neon_pulse_124bpm.wav',
    sourceTab: 'default',
    origin: 'default',
    addedAt: 1,
  },
  {
    id: 'def-deep-horizon',
    title: 'Deep Horizon (100 BPM)',
    artist: 'Audio INJECSIA Default',
    duration: 0,
    url: '/audio/deep_horizon_100bpm.wav',
    sourceTab: 'default',
    origin: 'default',
    addedAt: 2,
  },
  {
    id: 'def-cyber-break',
    title: 'Cyber Break (136 BPM)',
    artist: 'Audio INJECSIA Default',
    duration: 0,
    url: '/audio/cyber_break_136bpm.wav',
    sourceTab: 'default',
    origin: 'default',
    addedAt: 3,
  },
];

function isAudioFile(file: File): boolean {
  if (file.type.startsWith('audio/')) return true;
  const lower = file.name.toLowerCase();
  return AUDIO_EXTENSIONS.some((ext) => lower.endsWith(ext));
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
  const [section, setSection] = useState<AppSection>('audio');
  const [activeAudioPanel, setActiveAudioPanel] = useState<AudioSubPanel>(null);
  const [activeVisualPanel, setActiveVisualPanel] = useState<VisualSubPanel>(null);
  const [libraryTab, setLibraryTab] = useState<LibraryTab>('default');
  const [showInfoModal, setShowInfoModal] = useState(false);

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
  const [activePresetId, setActivePresetId] = useState<string>(() => presets[0]?.id || '');
  const activePreset = useMemo(
    () => presets.find((p) => p.id === activePresetId) ?? presets[0],
    [presets, activePresetId]
  );

  const [editorCode, setEditorCode] = useState<string>(() => activePreset?.code ?? '');
  const [liveAutoApply, setLiveAutoApply] = useState(true);
  const [applyTrigger, setApplyTrigger] = useState(0);
  const [diagnostic, setDiagnostic] = useState<EngineDiagnostic | null>(null);

  // Auto-Cycle Settings
  const [autoCycle, setAutoCycle] = useState<AutoCycleSettings>({
    enabled: false,
    trigger: 'time',
    intervalSec: 15,
    order: 'sequential',
  });

  // Video Export Settings & Live Recording State
  const [canvasSize, setCanvasSize] = useState<{ width: number; height: number }>({
    width: 1280,
    height: 720,
  });
  const [videoSettings, setVideoSettings] = useState<VideoExportSettings>({
    fps: 30,
    aspectRatio: 'canvas',
    width: 1280,
    height: 720,
    videoBitsPerSecond: 8_000_000,
    formatPreference: 'auto',
  });
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);

  // Audio Library & Playback State
  const [tracks, setTracks] = useState<AudioTrack[]>(DEFAULT_PROJECT_TRACKS);
  const [activeTrackId, setActiveTrackId] = useState<string | null>(
    DEFAULT_PROJECT_TRACKS[0]?.id ?? null
  );
  const [audioSource, setAudioSource] = useState<AudioSourceKind>('file');
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('all');
  const [shuffle, setShuffle] = useState(false);

  // Equalizer State (default 32 bands, 5Hz–20kHz, 36+ presets + custom)
  const [eqBandCount, setEqBandCount] = useState<EqBandCount>(32);
  const [customEqPresets, setCustomEqPresets] = useState<EqPresetItem[]>(loadSavedCustomEqPresets);
  const allEqPresets = useMemo(
    () => [...customEqPresets, ...BUILTIN_EQ_PRESETS],
    [customEqPresets]
  );
  const [activeEqPresetId, setActiveEqPresetId] = useState<string>(BUILTIN_EQ_PRESETS[0].id);
  const [eqGains, setEqGains] = useState<number[]>(() => [...BUILTIN_EQ_PRESETS[0].bands32]);
  const [eqPreamp, setEqPreamp] = useState(0);
  const [eqLowGain, setEqLowGain] = useState(0);
  const [eqHighGain, setEqHighGain] = useState(0);
  const [eqBypass, setEqBypass] = useState(false);

  // Mixer & Extras State
  const [mixer, setMixer] = useState<MixerState>({ ...DEFAULT_MIXER_STATE });
  const [vuMeter, setVuMeter] = useState<{ left: number; right: number }>({ left: 0, right: 0 });
  const [synthSettings, setSynthSettings] = useState<SynthSettings>({ ...DEFAULT_SYNTH_SETTINGS });
  const [micSettings, setMicSettings] = useState<MicSettings>({ ...DEFAULT_MIC_SETTINGS });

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

  // Sync Mixer DSP & PlaybackRate
  useEffect(() => {
    audioEngine.updateMixer(mixer);
    if (audioElRef.current) {
      audioElRef.current.playbackRate = mixer.playbackRate;
    }
  }, [audioEngine, mixer]);

  // Keep VU meters live when Mixer panel is open (since VisualizerViewport is unmounted then)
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
        setVuMeter({ left: frame.vuLeft, right: frame.vuRight });
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [audioEngine, section, activeAudioPanel]);

  // Sync Auto-apply editor code
  useEffect(() => {
    if (!liveAutoApply) return;
    const timer = window.setTimeout(() => {
      setApplyTrigger((n) => n + 1);
    }, 260);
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

  // Active Track helper
  const activeTrackIndex = useMemo(
    () => tracks.findIndex((t) => t.id === activeTrackId),
    [tracks, activeTrackId]
  );
  const activeTrack = activeTrackIndex >= 0 ? tracks[activeTrackIndex] : null;

  // Persistent <audio> event bindings + Crossfade envelope
  useEffect(() => {
    const el = audioElRef.current;
    if (!el) return;

    const onTime = () => {
      const t = el.currentTime || 0;
      const d = el.duration || 0;
      setCurrentTime(t);

      // Apply smooth crossfade attenuation near track edges when crossfadeSec > 0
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
      const dur = Number.isFinite(el.duration) ? el.duration : 0;
      setDuration(dur);
      if (activeTrackId) {
        setTracks((prev) =>
          prev.map((t) => (t.id === activeTrackId ? { ...t, duration: dur } : t))
        );
      }
    };

    const onEnded = () => {
      if (repeatMode === 'one') {
        el.currentTime = 0;
        void el.play();
        return;
      }
      if (tracks.length === 0) {
        setIsPlaying(false);
        return;
      }
      if (shuffle && tracks.length > 1) {
        let nextIdx = Math.floor(Math.random() * tracks.length);
        if (nextIdx === activeTrackIndex) nextIdx = (nextIdx + 1) % tracks.length;
        setActiveTrackId(tracks[nextIdx].id);
        return;
      }
      if (activeTrackIndex >= 0 && activeTrackIndex + 1 < tracks.length) {
        setActiveTrackId(tracks[activeTrackIndex + 1].id);
      } else if (repeatMode === 'all') {
        setActiveTrackId(tracks[0].id);
      } else {
        setIsPlaying(false);
      }
    };

    const onError = () => {
      setIsPlaying(false);
      notify('Audio mənbəyi oxuna bilmədi (fayl və ya URL CORS məhdudiyyəti).', 'error');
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
  }, [activeTrackId, activeTrackIndex, tracks, repeatMode, shuffle, mixer.crossfadeSec, notify]);

  // Sync <audio> src when activeTrackId changes
  useEffect(() => {
    const el = audioElRef.current;
    if (!el || !activeTrack || audioSource !== 'file') return;

    const resolvedSrc = new URL(activeTrack.url, window.location.href).href;
    if (el.src !== resolvedSrc) {
      el.crossOrigin = activeTrack.origin === 'url' ? 'anonymous' : null;
      el.src = activeTrack.url;
      el.playbackRate = mixer.playbackRate;
      setCurrentTime(0);
    }
    if (isPlaying) {
      audioEngine.attachAudioElement(el);
      void audioEngine
        .resumeContext()
        .then(() => el.play())
        .catch(() => {
          setIsPlaying(false);
        });
    }
  }, [activeTrack, audioSource, isPlaying, mixer.playbackRate, audioEngine]);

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

    audioEngine.attachAudioElement(el);
    await audioEngine.resumeContext();

    if (el.paused) {
      const resolvedSrc = new URL(activeTrack.url, window.location.href).href;
      if (el.src !== resolvedSrc) {
        el.crossOrigin = activeTrack.origin === 'url' ? 'anonymous' : null;
        el.src = activeTrack.url;
      }
      el.playbackRate = mixer.playbackRate;
      try {
        await el.play();
        setIsPlaying(true);
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Oxutma başladıla bilmədi.', 'error');
      }
    } else {
      el.pause();
      setIsPlaying(false);
    }
  }, [audioEngine, audioSource, activeTrack, mixer.playbackRate, synthSettings, notify]);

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

  const handlePlayTrack = async (trackId: string) => {
    const track = tracks.find((t) => t.id === trackId);
    const el = audioElRef.current;
    if (!track || !el) return;

    audioEngine.stopSynth();
    audioEngine.stopMicrophone();
    setAudioSource('file');
    setActiveTrackId(track.id);

    audioEngine.attachAudioElement(el);
    await audioEngine.resumeContext();
    el.crossOrigin = track.origin === 'url' ? 'anonymous' : null;
    el.src = track.url;
    el.playbackRate = mixer.playbackRate;
    try {
      await el.play();
      setIsPlaying(true);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Trek oxudula bilmədi.', 'error');
    }
  };

  const handlePrevTrack = () => {
    if (tracks.length === 0) return;
    if (currentTime > 3 && audioElRef.current) {
      audioElRef.current.currentTime = 0;
      return;
    }
    const idx = activeTrackIndex >= 0 ? activeTrackIndex : 0;
    const prevIdx = (idx - 1 + tracks.length) % tracks.length;
    void handlePlayTrack(tracks[prevIdx].id);
  };

  const handleNextTrack = () => {
    if (tracks.length === 0) return;
    const idx = activeTrackIndex >= 0 ? activeTrackIndex : 0;
    const nextIdx =
      shuffle && tracks.length > 1
        ? (idx + 1 + Math.floor(Math.random() * (tracks.length - 1))) % tracks.length
        : (idx + 1) % tracks.length;
    void handlePlayTrack(tracks[nextIdx].id);
  };

  const handleSetPlayNext = (trackId: string) => {
    if (trackId === activeTrackId) return;
    setTracks((prev) => {
      const targetIdx = prev.findIndex((t) => t.id === trackId);
      if (targetIdx < 0) return prev;
      const target = prev[targetIdx];
      const remaining = prev.filter((t) => t.id !== trackId);
      const currIdx = remaining.findIndex((t) => t.id === activeTrackId);
      const insertPos = currIdx >= 0 ? currIdx + 1 : 0;
      remaining.splice(insertPos, 0, target);
      return remaining;
    });
    notify('Mahnı növbəti oxunan kimi təyin edildi.', 'info');
  };

  const handleRemoveTrack = (trackId: string) => {
    setTracks((prev) => {
      const target = prev.find((t) => t.id === trackId);
      if (target && target.origin === 'file') {
        URL.revokeObjectURL(target.url);
      }
      const next = prev.filter((t) => t.id !== trackId);
      if (trackId === activeTrackId) {
        if (next.length === 0) {
          audioElRef.current?.pause();
          setIsPlaying(false);
          setCurrentTime(0);
          setDuration(0);
          setActiveTrackId(null);
        } else {
          setActiveTrackId(next[0].id);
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
    const newTrack: AudioTrack = {
      id: `url-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: derivedName,
      artist: 'URL Axını',
      duration: 0,
      url: cleanUrl,
      sourceTab: 'user',
      origin: 'url',
      addedAt: Date.now(),
    };
    setTracks((prev) => [...prev, newTrack]);
    setLibraryTab('user');
    notify(`"${derivedName}" İstifadəçi siyahısına əlavə olundu.`, 'success');
  };

  // Universal file ingestion (Audio files/folders OR Visualization presets)
  const handleIngestFiles = useCallback(
    async (fileList: FileList) => {
      const files = Array.from(fileList);
      const addedTracks: AudioTrack[] = [];

      for (const file of files) {
        if (isAudioFile(file)) {
          const url = URL.createObjectURL(file);
          addedTracks.push({
            id: `track-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            title: file.name.replace(/\.[^.]+$/, ''),
            artist: 'İstifadəçi Faylı',
            duration: 0,
            url,
            sourceTab: 'user',
            origin: 'file',
            addedAt: Date.now(),
            fileSize: file.size,
            mimeType: file.type || file.name.split('.').pop()?.toUpperCase(),
          });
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
          const { preset } = detectAndParsePresetFile(file.name, text);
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
        } catch (err) {
          notify(
            err instanceof Error ? err.message : `${file.name} oxuna bilmədi.`,
            'error'
          );
        }
      }

      if (addedTracks.length > 0) {
        setTracks((prev) => [...prev, ...addedTracks]);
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
    setEqPreamp(preset.preamp);
    setEqLowGain(preset.lowGain);
    setEqHighGain(preset.highGain);
  };

  const handleSaveCustomEqPreset = (name: string) => {
    const newPreset: EqPresetItem = {
      id: `eq-custom-${Date.now()}`,
      name,
      isCustom: true,
      preamp: eqPreamp,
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

  const handleExportPreset = (target?: 'native' | 'milk-ini' | 'butterchurn-json') => {
    try {
      const payload = getExportPayload(activePreset, editorCode, target);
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
          ? `${activeTrack.title} — ${activeTrack.artist}`
          : 'Audio seçilməyib';

  const dataAccent = isRecording ? 'orange' : section === 'audio' ? 'cyan' : 'emerald';

  return (
    <div
      data-accent={dataAccent}
      className="h-screen w-screen overflow-hidden flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)] pb-14 sm:pb-16"
    >
      <audio ref={audioElRef} preload="metadata" className="hidden" />

      <TopBar
        section={section}
        theme={theme}
        onChangeSection={setSection}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onOpenInfo={() => setShowInfoModal(true)}
      />

      {/* Main Content Area Between TopBar and FixedBottomBar */}
      <main className="flex-1 min-h-0 flex flex-col md:flex-row relative overflow-hidden">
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
                onResetFlat={() => handleSelectEqPreset(BUILTIN_EQ_PRESETS[0])}
                onClose={() => setActiveAudioPanel(null)}
              />
            )}

            {activeAudioPanel === 'mixer' && (
              <MixerPanel
                mixer={mixer}
                vuLeft={vuMeter.left}
                vuRight={vuMeter.right}
                onUpdateMixer={(partial) => setMixer((m) => ({ ...m, ...partial }))}
                onResetMixer={() => setMixer({ ...DEFAULT_MIXER_STATE })}
                onClose={() => setActiveAudioPanel(null)}
              />
            )}

            {activeAudioPanel === 'library' && (
              <LibraryPanel
                activeTab={libraryTab}
                tracks={tracks}
                activeTrackId={activeTrackId}
                currentTime={currentTime}
                duration={duration}
                shuffle={shuffle}
                repeatMode={repeatMode}
                onChangeTab={setLibraryTab}
                onPlayTrack={(id) => void handlePlayTrack(id)}
                onSetPlayNext={handleSetPlayNext}
                onRemoveTrack={handleRemoveTrack}
                onAddFiles={(fl) => void handleIngestFiles(fl)}
                onAddUrl={handleAddUrlTrack}
                onSeek={(time) => {
                  if (audioElRef.current) {
                    audioElRef.current.currentTime = time;
                    setCurrentTime(time);
                  }
                }}
                onToggleShuffle={() => setShuffle((s) => !s)}
                onCycleRepeat={() =>
                  setRepeatMode((r) => (r === 'off' ? 'all' : r === 'all' ? 'one' : 'off'))
                }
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
                onClose={() => setActiveVisualPanel(null)}
              >
                {activeVisualPanel === 'editor' && (
                  <PresetEditorPanel
                    preset={activePreset}
                    code={editorCode}
                    liveAutoApply={liveAutoApply}
                    diagnostic={diagnostic}
                    onChangeCode={setEditorCode}
                    onToggleLiveAutoApply={() => setLiveAutoApply((v) => !v)}
                    onApplyCode={() => setApplyTrigger((n) => n + 1)}
                    onResetPreset={() => {
                      setEditorCode(activePreset.code);
                      setApplyTrigger((n) => n + 1);
                      notify('Preset ilkin koduna qaytarıldı.', 'info');
                    }}
                    onUpdateCurrentPreset={handleUpdateCurrentPreset}
                    onSaveAsNewPreset={handleSaveAsNewPreset}
                    onCreateNewPreset={handleCreateNewPreset}
                    onImportFiles={(fl) => void handleIngestFiles(fl)}
                    onExportPreset={handleExportPreset}
                  />
                )}

                {activeVisualPanel === 'browser' && (
                  <VisualBrowserPanel
                    presets={presets}
                    activePresetId={activePreset.id}
                    autoCycle={autoCycle}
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
        activeAudioPanel={activeAudioPanel}
        activeVisualPanel={activeVisualPanel}
        trackTitle={activeTitle}
        isPlaying={isPlaying}
        onSelectAudioPanel={setActiveAudioPanel}
        onSelectVisualPanel={setActiveVisualPanel}
        onClickTrackTitle={() => {
          setSection('audio');
          setActiveAudioPanel('library');
          if (activeTrack) {
            setLibraryTab(activeTrack.sourceTab);
          }
        }}
        onPrev={handlePrevTrack}
        onTogglePlay={() => void handleTogglePlay()}
        onNext={handleNextTrack}
      />

      <InfoModal open={showInfoModal} onClose={() => setShowInfoModal(false)} />

      {/* Toast Stack */}
      <div
        aria-live="polite"
        className="fixed bottom-18 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-2 pointer-events-none max-w-[92vw]"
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
