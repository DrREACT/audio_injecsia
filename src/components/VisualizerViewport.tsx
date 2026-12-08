import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Camera,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  PanelRightClose,
  PanelRightOpen,
  PlayCircle,
  Search,
  Settings2,
  Square,
  Star,
  Video,
} from 'lucide-react';
import type { AudioEngine } from '../audio/AudioEngine';
import { ClassicSpectrumEngine } from '../engines/ClassicSpectrumEngine';
import { GlslShaderEngine } from '../engines/GlslShaderEngine';
import { MilkDropEngine } from '../engines/MilkDropEngine';
import { ScriptedCanvasEngine } from '../engines/ScriptedCanvasEngine';
import { Spatial3DEngine } from '../engines/Spatial3DEngine';
import { getSupportedVideoMimeTypes, VideoExporter } from '../video/VideoExporter';
import type {
  AudioTelemetry,
  EngineDiagnostic,
  EngineId,
  PlayerMode,
  VideoExportSettings,
  VisualizerPreset,
} from '../types/visualizer';

interface VisualizerViewportProps {
  audioEngine: AudioEngine;
  presets: VisualizerPreset[];
  activePreset: VisualizerPreset;
  editorCode: string;
  applyTrigger: number;
  mode: PlayerMode;
  autoCycle: boolean;
  onSelectPreset: (preset: VisualizerPreset) => void;
  onPrevPreset: () => void;
  onNextPreset: () => void;
  onToggleFavorite: (id: string) => void;
  onToggleAutoCycle: () => void;
  onToggleMode: (next: 'studio' | 'theater') => void;
  onDiagnostic: (diag: EngineDiagnostic) => void;
  onDropAnyFiles: (files: FileList) => void;
  onNotify: (msg: string, type: 'success' | 'warning' | 'error' | 'info') => void;
}

const ENGINE_LABELS: { id: EngineId | 'all'; label: string }[] = [
  { id: 'all', label: 'Hamısı' },
  { id: 'milkdrop', label: 'MilkDrop (.milk)' },
  { id: 'classic', label: 'Winamp / AIMP / Poweramp' },
  { id: 'glsl', label: 'GLSL Shader' },
  { id: 'spatial3d', label: '3D Spatial' },
  { id: 'script', label: 'JS Skript' },
];

export const VisualizerViewport: React.FC<VisualizerViewportProps> = ({
  audioEngine,
  presets,
  activePreset,
  editorCode,
  applyTrigger,
  mode,
  autoCycle,
  onSelectPreset,
  onPrevPreset,
  onNextPreset,
  onToggleFavorite,
  onToggleAutoCycle,
  onToggleMode,
  onDiagnostic,
  onDropAnyFiles,
  onNotify,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const milkRef = useRef<MilkDropEngine | null>(null);
  const glslRef = useRef<GlslShaderEngine | null>(null);
  const classicRef = useRef<ClassicSpectrumEngine | null>(null);
  const spatialRef = useRef<Spatial3DEngine | null>(null);
  const scriptRef = useRef<ScriptedCanvasEngine | null>(null);

  const videoExporterRef = useRef<VideoExporter | null>(null);

  const [engineFilter, setEngineFilter] = useState<EngineId | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showHud, setShowHud] = useState(true);
  const [contextLost, setContextLost] = useState(false);

  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [showVideoSettings, setShowVideoSettings] = useState(false);
  const [videoSettings, setVideoSettings] = useState<VideoExportSettings>({
    fps: 30,
    resolution: '720p',
    videoBitsPerSecond: 6_000_000,
    formatPreference: 'auto',
  });

  const [telemetry, setTelemetry] = useState<AudioTelemetry>({
    bass: 0,
    mid: 0,
    treble: 0,
    rms: 0,
    peak: 0,
    beatDetected: false,
    estimatedBpm: 0,
    fps: 60,
  });

  const supportedVideoFormats = useMemo(() => getSupportedVideoMimeTypes(), []);

  const filteredPresets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return presets.filter((p) => {
      if (engineFilter !== 'all' && p.engine !== engineFilter) return false;
      if (q && !p.name.toLowerCase().includes(q) && !p.originTag.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [presets, engineFilter, searchQuery]);

  // Determine canvas context group so WebGL and Canvas2D never share the same <canvas>
  const contextGroup =
    activePreset.engine === 'milkdrop'
      ? 'milkdrop'
      : activePreset.engine === 'glsl'
        ? 'glsl'
        : 'canvas2d';

  // Keep latest activePreset and editorCode refs for engine mounting
  const latestPresetRef = useRef(activePreset);
  const latestCodeRef = useRef(editorCode);
  latestPresetRef.current = activePreset;
  latestCodeRef.current = editorCode;

  // Initialize & dispose the active visualization engine whenever contextGroup or engine changes
  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    const width = Math.max(320, stage.clientWidth || 800);
    const height = Math.max(240, stage.clientHeight || 600);
    canvas.width = width;
    canvas.height = height;

    // Dispose any prior engines
    milkRef.current?.dispose();
    milkRef.current = null;
    glslRef.current?.dispose();
    glslRef.current = null;
    classicRef.current?.dispose();
    classicRef.current = null;
    spatialRef.current?.dispose();
    spatialRef.current = null;
    scriptRef.current?.dispose();
    scriptRef.current = null;

    let unsubscribeBus: (() => void) | null = null;
    const preset = latestPresetRef.current;
    const code = latestCodeRef.current;

    const handleContextLost = (ev: Event) => {
      ev.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);

    try {
      if (preset.engine === 'milkdrop') {
        const ctx = audioEngine.ensureContext();
        const engine = new MilkDropEngine(canvas, ctx, audioEngine.getAnalysisBus());
        engine.resize(width, height);
        milkRef.current = engine;
        unsubscribeBus = audioEngine.onBusReady((busNode) => {
          engine.connectAudio(busNode);
        });
        if (preset.parsedMilk && code.trim() === preset.code.trim()) {
          engine.loadPresetObject(preset.parsedMilk, 0.4);
          onDiagnostic({ ok: true, message: 'MilkDrop preseti aktivdir.' });
        } else {
          onDiagnostic(engine.loadFromSource(code, 0.4));
        }
      } else if (preset.engine === 'glsl') {
        const engine = new GlslShaderEngine(canvas);
        engine.resize(width, height);
        glslRef.current = engine;
        onDiagnostic(engine.loadShaderSource(code));
      } else if (preset.engine === 'classic') {
        const fallbackCfg = preset.parsedClassic ?? {
          engine: 'classic',
          name: preset.name,
          mode: 'winamp-bars',
          barCount: 48,
          sensitivity: 1.3,
          smoothing: 0.72,
          peakFalloff: 1.4,
          mirror: true,
          glow: 10,
          primaryColor: '#22c55e',
          secondaryColor: '#eab308',
          accentColor: '#ef4444',
          backgroundColor: '#090c12',
          lineWidth: 2.5,
          rotationSpeed: 0,
        };
        const engine = new ClassicSpectrumEngine(canvas, fallbackCfg);
        engine.resize(width, height);
        classicRef.current = engine;
        onDiagnostic(engine.loadConfig(code));
      } else if (preset.engine === 'spatial3d') {
        const fallbackSpatial = preset.parsedSpatial ?? {
          engine: 'spatial3d',
          name: preset.name,
          scene: 'terrain-mesh',
          density: 26,
          speed: 1.2,
          reactivity: 1.4,
          fov: 380,
          particleSize: 2.5,
          primaryColor: '#38bdf8',
          secondaryColor: '#f0883e',
          backgroundColor: '#07090f',
          wireframe: true,
          bloom: 10,
        };
        const engine = new Spatial3DEngine(canvas, fallbackSpatial);
        engine.resize(width, height);
        spatialRef.current = engine;
        onDiagnostic(engine.loadConfig(code));
      } else if (preset.engine === 'script') {
        const engine = new ScriptedCanvasEngine(canvas, (errMsg) => {
          onDiagnostic({ ok: false, message: `Skript xətası: ${errMsg}` });
        });
        engine.resize(width, height);
        scriptRef.current = engine;
        onDiagnostic(engine.loadScript(code));
      }
    } catch (err) {
      onDiagnostic({
        ok: false,
        message: err instanceof Error ? err.message : String(err),
      });
    }

    // ResizeObserver for seamless layout/fullscreen resizing
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(240, Math.floor(entry.contentRect.width));
        const h = Math.max(180, Math.floor(entry.contentRect.height));
        milkRef.current?.resize(w, h);
        glslRef.current?.resize(w, h);
        classicRef.current?.resize(w, h);
        spatialRef.current?.resize(w, h);
        scriptRef.current?.resize(w, h);
      }
    });
    resizeObserver.observe(stage);

    return () => {
      resizeObserver.disconnect();
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);
      unsubscribeBus?.();
      milkRef.current?.dispose();
      milkRef.current = null;
      glslRef.current?.dispose();
      glslRef.current = null;
      classicRef.current?.dispose();
      classicRef.current = null;
      spatialRef.current?.dispose();
      spatialRef.current = null;
      scriptRef.current?.dispose();
      scriptRef.current = null;
    };
  }, [contextGroup, activePreset.engine, audioEngine, onDiagnostic]);

  // Apply code/preset changes without tearing down WebGL context when staying in same engine
  useEffect(() => {
    const preset = activePreset;
    if (preset.engine === 'milkdrop' && milkRef.current) {
      if (preset.parsedMilk && editorCode.trim() === preset.code.trim()) {
        milkRef.current.loadPresetObject(preset.parsedMilk, 0.8);
        onDiagnostic({ ok: true, message: 'MilkDrop preseti yükləndi.' });
      } else {
        onDiagnostic(milkRef.current.loadFromSource(editorCode, 0.6));
      }
    } else if (preset.engine === 'glsl' && glslRef.current) {
      onDiagnostic(glslRef.current.loadShaderSource(editorCode));
    } else if (preset.engine === 'classic' && classicRef.current) {
      onDiagnostic(classicRef.current.loadConfig(editorCode));
    } else if (preset.engine === 'spatial3d' && spatialRef.current) {
      onDiagnostic(spatialRef.current.loadConfig(editorCode));
    } else if (preset.engine === 'script' && scriptRef.current) {
      onDiagnostic(scriptRef.current.loadScript(editorCode));
    }
  }, [activePreset.id, applyTrigger, editorCode, activePreset, onDiagnostic]);

  // Main high-FPS animation render loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let startTime = lastTime;
    let frameCounter = 0;
    let fpsAccumulator = 0;
    let displayedFps = 60;

    const loop = (now: number) => {
      const delta = Math.min(0.1, Math.max(0.001, (now - lastTime) / 1000));
      const elapsed = (now - startTime) / 1000;
      lastTime = now;

      const frame = audioEngine.sampleFrame(elapsed, delta);

      if (milkRef.current) {
        milkRef.current.render();
      } else if (glslRef.current) {
        glslRef.current.render(frame);
      } else if (classicRef.current) {
        classicRef.current.render(frame);
      } else if (spatialRef.current) {
        spatialRef.current.render(frame);
      } else if (scriptRef.current) {
        scriptRef.current.render(frame);
      }

      frameCounter += 1;
      fpsAccumulator += delta;
      if (fpsAccumulator >= 0.4) {
        displayedFps = Math.round(frameCounter / fpsAccumulator);
        frameCounter = 0;
        fpsAccumulator = 0;
        setTelemetry({
          bass: frame.bass,
          mid: frame.mid,
          treble: frame.treble,
          rms: frame.rms,
          peak: frame.peak,
          beatDetected: frame.beat,
          estimatedBpm: frame.bpm,
          fps: displayedFps,
        });
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [audioEngine]);

  // Fullscreen sync + F shortcut
  const toggleFullscreen = useCallback(async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Tam ekran rejimi açıla bilmədi.',
        'warning'
      );
    }
  }, [onNotify]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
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
      if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        void toggleFullscreen();
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      window.removeEventListener('keydown', onKey);
    };
  }, [toggleFullscreen]);

  // Recording timer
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

  // Cleanup VideoExporter on unmount
  useEffect(() => {
    return () => {
      videoExporterRef.current?.dispose();
    };
  }, []);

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
        a.download = `auravis-${activePreset.name.replace(/[^a-zA-Z0-9_-]+/g, '_')}.${result.extension}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        const sizeMb = (result.blob.size / (1024 * 1024)).toFixed(2);
        onNotify(`Video hazırlandı və endirildi (${sizeMb} MB · .${result.extension})`, 'success');
      } catch (err) {
        setIsRecording(false);
        onNotify(err instanceof Error ? err.message : 'Video dayandırılarkən xəta.', 'error');
      }
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) {
      onNotify('Kanvas hazır deyil.', 'error');
      return;
    }

    try {
      await audioEngine.resumeContext();
      const audioStream = audioEngine.getRecordingAudioStream();
      exporter.start(canvas, audioStream, videoSettings);
      setIsRecording(true);
      setShowVideoSettings(false);
      onNotify(
        `Video yazılması başladı (${videoSettings.resolution}, ${videoSettings.fps} FPS)`,
        'info'
      );
    } catch (err) {
      setIsRecording(false);
      onNotify(
        err instanceof Error ? err.message : 'Video yazılması başlada bilmədi.',
        'error'
      );
    }
  };

  const handleSnapshot = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) {
        onNotify('Şəkil çəkilə bilmədi.', 'error');
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `auravis-frame-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      onNotify('Kadr PNG olaraq endirildi.', 'success');
    }, 'image/png');
  };

  const recMins = Math.floor(recordSeconds / 60);
  const recSecs = (recordSeconds % 60).toString().padStart(2, '0');

  return (
    <section
      ref={containerRef}
      className="flex-1 min-w-0 min-h-0 flex flex-col bg-[#05070b] relative"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
          onDropAnyFiles(e.dataTransfer.files);
        }
      }}
    >
      {/* Top Engine & Preset Toolbar */}
      <div className="bg-[#11161f] border-b border-[#232b38] px-3 py-2 flex flex-wrap items-center justify-between gap-2 shrink-0 z-10">
        {/* Engine filter tabs */}
        <div className="flex items-center gap-1 overflow-x-auto max-w-full">
          {ENGINE_LABELS.map((eng) => (
            <button
              key={eng.id}
              type="button"
              onClick={() => setEngineFilter(eng.id)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                engineFilter === eng.id
                  ? 'bg-[#171e29] text-[#f0883e] border border-[#2d3748]'
                  : 'text-[#8b949e] hover:text-[#e6edf3]'
              }`}
            >
              {eng.label}
            </button>
          ))}
        </div>

        {/* Preset Selector + Prev/Next + Search */}
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="relative hidden sm:block">
            <Search className="w-3.5 h-3.5 text-[#8b949e] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Preset axtar..."
              aria-label="Preset axtar"
              className="w-36 bg-[#090c12] border border-[#232b38] focus:border-[#38bdf8] rounded-md pl-7 pr-2 py-1 text-xs text-[#e6edf3] outline-none"
            />
          </div>

          <button
            type="button"
            onClick={onPrevPreset}
            aria-label="Əvvəlki vizualizasiya preseti"
            className="p-1.5 rounded-md bg-[#171e29] border border-[#232b38] text-[#c9d1d9] hover:text-white"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>

          <select
            aria-label="Vizualizasiya preseti seçin"
            value={activePreset.id}
            onChange={(e) => {
              const found = presets.find((p) => p.id === e.target.value);
              if (found) onSelectPreset(found);
            }}
            className="bg-[#090c12] border border-[#232b38] focus:border-[#38bdf8] rounded-md px-2.5 py-1 text-xs text-[#e6edf3] max-w-[230px] outline-none"
          >
            {filteredPresets.length === 0 ? (
              <option value={activePreset.id}>{activePreset.name}</option>
            ) : (
              filteredPresets.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.isFavorite ? '★ ' : ''}
                  {p.name} ({p.originTag})
                </option>
              ))
            )}
          </select>

          <button
            type="button"
            onClick={onNextPreset}
            aria-label="Növbəti vizualizasiya preseti"
            className="p-1.5 rounded-md bg-[#171e29] border border-[#232b38] text-[#c9d1d9] hover:text-white"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => onToggleFavorite(activePreset.id)}
            aria-label="Sevimlilərə əlavə et"
            className={`p-1.5 rounded-md border ${
              activePreset.isFavorite
                ? 'bg-[#171e29] border-[#f0883e] text-[#f0883e]'
                : 'bg-[#171e29] border-[#232b38] text-[#8b949e] hover:text-white'
            }`}
          >
            <Star className={`w-3.5 h-3.5 ${activePreset.isFavorite ? 'fill-current' : ''}`} />
          </button>

          <button
            type="button"
            onClick={onToggleAutoCycle}
            title="Presetləri avtomatik növbələ (16 san)"
            className={`px-2 py-1 rounded-md text-xs border flex items-center gap-1 whitespace-nowrap ${
              autoCycle
                ? 'bg-[#38bdf8]/15 border-[#38bdf8] text-[#38bdf8]'
                : 'bg-[#171e29] border-[#232b38] text-[#8b949e] hover:text-white'
            }`}
          >
            <PlayCircle className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Avto-keçid</span>
          </button>
        </div>
      </div>

      {/* Main Canvas Stage */}
      <div ref={stageRef} className="flex-1 min-h-0 relative overflow-hidden bg-black">
        <canvas
          key={contextGroup}
          ref={canvasRef}
          className="w-full h-full block"
        />

        {contextLost && (
          <div className="absolute inset-0 bg-black/80 flex items-center justify-center p-6 text-center z-20">
            <p className="text-sm text-[#f0f6fc]">
              WebGL qrafik konteksti müvəqqəti dayandı — bərpa gözlənilir.
            </p>
          </div>
        )}

        {/* Top-Right Canvas Action Controls (Record Video, Snapshot, Editor Toggle, Fullscreen) */}
        <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5 bg-black/65 backdrop-blur-md border border-white/15 rounded-lg p-1">
          <button
            type="button"
            onClick={() => void handleToggleRecordVideo()}
            className={`px-2.5 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              isRecording
                ? 'bg-[#da3633] text-white'
                : 'bg-[#f0883e] hover:bg-[#f59a58] text-[#090c12]'
            }`}
          >
            {isRecording ? (
              <>
                <Square className="w-3.5 h-3.5 fill-current" />
                <span className="font-mono-code tabular-nums">
                  Dayandır ({recMins}:{recSecs})
                </span>
              </>
            ) : (
              <>
                <Video className="w-3.5 h-3.5" />
                <span>Video Çək</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowVideoSettings((s) => !s)}
            aria-label="Video ixrac ayarları"
            title="Video keyfiyyət ayarları"
            className="p-1.5 rounded-md text-[#e6edf3] hover:bg-white/10"
          >
            <Settings2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleSnapshot}
            aria-label="PNG kadr şəkli çək"
            title="PNG Kadr Endir"
            className="p-1.5 rounded-md text-[#e6edf3] hover:bg-white/10"
          >
            <Camera className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setShowHud((v) => !v)}
            aria-label="Audio telemetriya göstəricisini aç/bağla"
            title="Canlı Audio Ölçü Paneli"
            className={`p-1.5 rounded-md ${
              showHud ? 'text-[#38bdf8] bg-white/10' : 'text-[#8b949e] hover:bg-white/10'
            }`}
          >
            <Activity className="w-4 h-4" />
          </button>

          {!isFullscreen && (
            <button
              type="button"
              onClick={() => onToggleMode(mode === 'studio' ? 'theater' : 'studio')}
              aria-label={mode === 'studio' ? 'Redaktoru gizlət' : 'Redaktoru göstər'}
              title={mode === 'studio' ? 'Saf Video Ekranı' : 'Redaktoru Aç'}
              className="p-1.5 rounded-md text-[#e6edf3] hover:bg-white/10"
            >
              {mode === 'studio' ? (
                <PanelRightClose className="w-4 h-4" />
              ) : (
                <PanelRightOpen className="w-4 h-4" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            aria-label={isFullscreen ? 'Tam ekrandan çıx' : 'Tam ekran görüntüləmə'}
            title="Tam Ekran (F)"
            className="px-2.5 py-1.5 rounded-md text-xs font-medium bg-white/10 hover:bg-white/20 text-white flex items-center gap-1 whitespace-nowrap"
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="w-3.5 h-3.5" />
                <span>Kiçilt</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Tam Ekran</span>
              </>
            )}
          </button>
        </div>

        {/* Video Settings Popover */}
        {showVideoSettings && !isRecording && (
          <div className="absolute top-14 right-3 z-30 w-64 bg-[#11161f] border border-[#2d3748] rounded-xl p-3.5 shadow-2xl text-xs space-y-3">
            <div className="font-display font-semibold text-[#f0f6fc]">
              Video İxrac Parametrləri
            </div>

            <div>
              <label className="block text-[#8b949e] mb-1">Ölçü (Resolution)</label>
              <select
                value={videoSettings.resolution}
                onChange={(e) =>
                  setVideoSettings((s) => ({
                    ...s,
                    resolution: e.target.value as VideoExportSettings['resolution'],
                  }))
                }
                className="w-full bg-[#090c12] border border-[#232b38] rounded-md px-2 py-1.5 text-[#e6edf3]"
              >
                <option value="canvas">Mövcud Kanvas Ölçüsü</option>
                <option value="720p">1280 × 720 (HD)</option>
                <option value="1080p">1920 × 1080 (Full HD)</option>
              </select>
            </div>

            <div>
              <label className="block text-[#8b949e] mb-1">Kadr Tezliyi (FPS)</label>
              <select
                value={videoSettings.fps}
                onChange={(e) =>
                  setVideoSettings((s) => ({
                    ...s,
                    fps: Number(e.target.value) as 30 | 60,
                  }))
                }
                className="w-full bg-[#090c12] border border-[#232b38] rounded-md px-2 py-1.5 text-[#e6edf3]"
              >
                <option value={30}>30 FPS</option>
                <option value={60}>60 FPS</option>
              </select>
            </div>

            <div>
              <label className="block text-[#8b949e] mb-1">Format / Kodek</label>
              <select
                value={videoSettings.formatPreference}
                onChange={(e) =>
                  setVideoSettings((s) => ({
                    ...s,
                    formatPreference: e.target.value as VideoExportSettings['formatPreference'],
                  }))
                }
                className="w-full bg-[#090c12] border border-[#232b38] rounded-md px-2 py-1.5 text-[#e6edf3]"
              >
                <option value="auto">Avtomatik ({supportedVideoFormats[0]?.label || 'WebM'})</option>
                <option value="webm-vp9">WebM (VP9 + Opus)</option>
                <option value="webm-vp8">WebM (VP8 + Opus)</option>
                <option value="mp4">MP4 (brauzer dəstəkləyirsə)</option>
              </select>
            </div>
          </div>
        )}

        {/* Bottom-Left Real Audio Telemetry HUD */}
        {showHud && (
          <div className="absolute bottom-3 left-3 z-10 pointer-events-none bg-black/55 backdrop-blur-sm border border-white/10 rounded-lg px-3 py-2 text-[11px] font-mono-code text-[#e6edf3] flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-[#8b949e]">BAS</span>
              <div className="w-12 h-1.5 bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#f0883e]"
                  style={{ width: `${Math.min(100, Math.round(telemetry.bass * 100))}%` }}
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[#8b949e]">ORTA</span>
              <div className="w-12 h-1.5 bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#38bdf8]"
                  style={{ width: `${Math.min(100, Math.round(telemetry.mid * 100))}%` }}
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[#8b949e]">ZİL</span>
              <div className="w-12 h-1.5 bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#10b981]"
                  style={{ width: `${Math.min(100, Math.round(telemetry.treble * 100))}%` }}
                />
              </div>
            </div>
            <span className="tabular-nums text-[#c9d1d9]">
              {telemetry.estimatedBpm > 0 ? `${telemetry.estimatedBpm} BPM` : '-- BPM'}
            </span>
            <span className="tabular-nums text-[#8b949e]">{telemetry.fps} FPS</span>
          </div>
        )}
      </div>
    </section>
  );
};
