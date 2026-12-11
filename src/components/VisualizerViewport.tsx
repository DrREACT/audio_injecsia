import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, Eye, EyeOff, Maximize2, Minimize2, Square, Video } from 'lucide-react';
import type { AudioEngine } from '../audio/AudioEngine';
import { AudioMotionEngine } from '../engines/AudioMotionEngine';
import { ClassicSpectrumEngine } from '../engines/ClassicSpectrumEngine';
import { GlslShaderEngine } from '../engines/GlslShaderEngine';
import { MilkDropEngine, resolveMilkBackend } from '../engines/MilkDropEngine';
import { ScriptedCanvasEngine } from '../engines/ScriptedCanvasEngine';
import { Spatial3DEngine } from '../engines/Spatial3DEngine';
import { SUITE_MODES, SuiteVisualEngines } from '../engines/SuiteVisualEngines';
import { WaveJsEngine } from '../engines/WaveJsEngine';
import { WaveSurferEngine } from '../engines/WaveSurferEngine';
import { WebvsEngine } from '../engines/WebvsEngine';
import { ReactAudioVisualizeEngine } from '../engines/ReactAudioVisualizeEngine';
import type {
  AudioTelemetry,
  EngineDiagnostic,
  EngineId,
  MilkRendererMode,
  SuiteEngineId,
  VisualizerPreset,
} from '../types/visualizer';

const SUITE_ENGINE_SET = new Set<string>(Object.keys(SUITE_MODES));
function isSuiteEngineId(engine: EngineId): engine is SuiteEngineId {
  return SUITE_ENGINE_SET.has(engine);
}

const STORAGE_HUD_KEY = 'injecsia_viz_hud_v2';

interface VisualizerViewportProps {
  audioEngine: AudioEngine;
  activePreset: VisualizerPreset;
  editorCode: string;
  applyTrigger: number;
  milkRendererMode: MilkRendererMode;
  trackUrl?: string;
  trackTime?: number;
  trackDuration?: number;
  isRecording: boolean;
  recordSeconds: number;
  onToggleRecord: () => void;
  onCanvasReady: (canvas: HTMLCanvasElement | null) => void;
  onCanvasResize: (size: { width: number; height: number }) => void;
  onDiagnostic: (diag: EngineDiagnostic) => void;
  onDropAnyFiles: (files: FileList) => void;
  onNotify: (msg: string, type: 'success' | 'warning' | 'error' | 'info') => void;
}

export const VisualizerViewport: React.FC<VisualizerViewportProps> = ({
  audioEngine,
  activePreset,
  editorCode,
  applyTrigger,
  milkRendererMode,
  trackUrl,
  trackTime,
  trackDuration,
  isRecording,
  recordSeconds,
  onToggleRecord,
  onCanvasReady,
  onCanvasResize,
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
  const wavesurferRef = useRef<WaveSurferEngine | null>(null);
  const audiomotionRef = useRef<AudioMotionEngine | null>(null);
  const webvsRef = useRef<WebvsEngine | null>(null);
  const wavejsRef = useRef<WaveJsEngine | null>(null);
  const ravRef = useRef<ReactAudioVisualizeEngine | null>(null);
  const suiteRef = useRef<SuiteVisualEngines | null>(null);
  const playbackSyncRef = useRef({ url: trackUrl || '', time: trackTime || 0, duration: trackDuration || 0 });
  playbackSyncRef.current = { url: trackUrl || '', time: trackTime || 0, duration: trackDuration || 0 };

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [showHud, setShowHud] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_HUD_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  const [telemetry, setTelemetry] = useState<AudioTelemetry>({
    bass: 0,
    mid: 0,
    treble: 0,
    rms: 0,
    peak: 0,
    vuLeft: 0,
    vuRight: 0,
    peakDbL: -60,
    peakDbR: -60,
    beatDetected: false,
    estimatedBpm: 0,
    fps: 60,
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_HUD_KEY, String(showHud));
    } catch {
      // ignore
    }
  }, [showHud]);

  const contextGroup =
    activePreset.engine === 'milkdrop'
      ? 'milkdrop'
      : activePreset.engine === 'glsl'
        ? 'glsl'
        : activePreset.engine === 'webvs'
          ? 'webvs'
          : 'canvas2d';

  const activeMilkBackend =
    activePreset.engine === 'milkdrop'
      ? resolveMilkBackend(editorCode, milkRendererMode)
      : 'butterchurn';

  const canvasKey =
    contextGroup === 'milkdrop' ? `milkdrop-${activeMilkBackend}` : contextGroup;

  const latestPresetRef = useRef(activePreset);
  const latestCodeRef = useRef(editorCode);
  latestPresetRef.current = activePreset;
  latestCodeRef.current = editorCode;

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    const width = Math.max(120, stage.clientWidth || 640);
    const height = Math.max(120, stage.clientHeight || 480);
    canvas.width = width;
    canvas.height = height;
    onCanvasReady(canvas);
    onCanvasResize({ width, height });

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
    wavesurferRef.current?.dispose();
    wavesurferRef.current = null;
    audiomotionRef.current?.dispose();
    audiomotionRef.current = null;
    webvsRef.current?.dispose();
    webvsRef.current = null;
    wavejsRef.current?.dispose();
    wavejsRef.current = null;
    ravRef.current?.dispose();
    ravRef.current = null;
    suiteRef.current?.dispose();
    suiteRef.current = null;

    let unsubscribeBus: (() => void) | null = null;
    const preset = latestPresetRef.current;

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
        const engine = new MilkDropEngine(
          canvas,
          ctx,
          audioEngine.getAnalysisBus(),
          activeMilkBackend
        );
        engine.resize(width, height);
        milkRef.current = engine;
        unsubscribeBus = audioEngine.onBusReady((busNode) => {
          engine.connectAudio(busNode);
        });
      } else if (preset.engine === 'glsl') {
        const engine = new GlslShaderEngine(canvas);
        engine.resize(width, height);
        glslRef.current = engine;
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
          primaryColor: '#10b981',
          secondaryColor: '#06b6d4',
          backgroundColor: '#07090f',
          wireframe: true,
          bloom: 10,
        };
        const engine = new Spatial3DEngine(canvas, fallbackSpatial);
        engine.resize(width, height);
        spatialRef.current = engine;
      } else if (preset.engine === 'script') {
        const engine = new ScriptedCanvasEngine(canvas, (errMsg) => {
          onDiagnostic({ ok: false, message: `Skript xətası: ${errMsg}` });
        });
        engine.resize(width, height);
        scriptRef.current = engine;
      } else if (preset.engine === 'wavesurfer') {
        const engine = new WaveSurferEngine(canvas, preset.parsedWaveSurfer);
        engine.resize(width, height);
        engine.setPlaybackSync(
          playbackSyncRef.current.url,
          playbackSyncRef.current.time,
          playbackSyncRef.current.duration
        );
        wavesurferRef.current = engine;
      } else if (preset.engine === 'audiomotion') {
        const ctx = audioEngine.ensureContext();
        const engine = new AudioMotionEngine(
          canvas,
          ctx,
          audioEngine.getAnalysisBus(),
          preset.parsedAudioMotion
        );
        engine.resize(width, height);
        audiomotionRef.current = engine;
        unsubscribeBus = audioEngine.onBusReady((busNode) => {
          engine.connectAudio(busNode);
        });
      } else if (preset.engine === 'webvs') {
        const engine = new WebvsEngine(canvas);
        engine.resize(width, height);
        webvsRef.current = engine;
      } else if (preset.engine === 'wavejs') {
        const engine = new WaveJsEngine(canvas, preset.parsedWaveJs);
        engine.resize(width, height);
        wavejsRef.current = engine;
      } else if (preset.engine === 'react-audio-visualize') {
        const engine = new ReactAudioVisualizeEngine(canvas, preset.parsedRav);
        engine.resize(width, height);
        ravRef.current = engine;
      } else if (isSuiteEngineId(preset.engine)) {
        const fallbackSuite = preset.parsedSuite ?? {
          engine: preset.engine,
          name: preset.name,
          mode: SUITE_MODES[preset.engine][0]?.value || 'default',
          barCount: 64,
          sensitivity: 1.4,
          smoothing: 0.65,
          speed: 1,
          glow: 14,
          mirror: false,
          primaryColor: '#22d3ee',
          secondaryColor: '#10b981',
          accentColor: '#f59e0b',
          backgroundColor: '#05080f',
          lineWidth: 2.5,
          trailAlpha: 0.9,
        };
        const engine = new SuiteVisualEngines(canvas, fallbackSuite);
        engine.resize(width, height);
        suiteRef.current = engine;
      }
    } catch (err) {
      onDiagnostic({
        ok: false,
        message: err instanceof Error ? err.message : String(err),
      });
    }

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(120, Math.floor(entry.contentRect.width));
        const h = Math.max(120, Math.floor(entry.contentRect.height));
        onCanvasResize({ width: w, height: h });
        milkRef.current?.resize(w, h);
        glslRef.current?.resize(w, h);
        classicRef.current?.resize(w, h);
        spatialRef.current?.resize(w, h);
        scriptRef.current?.resize(w, h);
        wavesurferRef.current?.resize(w, h);
        audiomotionRef.current?.resize(w, h);
        webvsRef.current?.resize(w, h);
        wavejsRef.current?.resize(w, h);
        ravRef.current?.resize(w, h);
        suiteRef.current?.resize(w, h);
      }
    });
    resizeObserver.observe(stage);

    return () => {
      resizeObserver.disconnect();
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);
      unsubscribeBus?.();
      onCanvasReady(null);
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
      wavesurferRef.current?.dispose();
      wavesurferRef.current = null;
      audiomotionRef.current?.dispose();
      audiomotionRef.current = null;
      webvsRef.current?.dispose();
      webvsRef.current = null;
      wavejsRef.current?.dispose();
      wavejsRef.current = null;
      ravRef.current?.dispose();
      ravRef.current = null;
      suiteRef.current?.dispose();
      suiteRef.current = null;
    };
  }, [
    canvasKey,
    activePreset.engine,
    activeMilkBackend,
    audioEngine,
    onDiagnostic,
    onCanvasReady,
    onCanvasResize,
  ]);

  useEffect(() => {
    const preset = latestPresetRef.current;
    const code = latestCodeRef.current;
    let cancelled = false;

    if (!code.trim() && preset.url) {
      onDiagnostic({ ok: true, message: 'Preset faylı yüklənir...' });
      return () => {
        cancelled = true;
      };
    }

    if (preset.engine === 'milkdrop' && milkRef.current) {
      if (
        activeMilkBackend === 'butterchurn' &&
        preset.parsedMilk &&
        code.trim() === preset.code.trim()
      ) {
        milkRef.current.loadPresetObject(preset.parsedMilk, 0.8);
        onDiagnostic({ ok: true, message: 'Butterchurn WebGL2 preseti aktivdir.' });
      } else {
        onDiagnostic({ ok: true, message: 'MilkDrop preseti hazırlanır...' });
        void milkRef.current.loadFromSourceAsync(code, 0.6).then((diag) => {
          if (!cancelled) {
            onDiagnostic(diag);
          }
        });
      }
    } else if (preset.engine === 'glsl' && glslRef.current) {
      onDiagnostic(glslRef.current.loadShaderSource(code));
    } else if (preset.engine === 'classic' && classicRef.current) {
      onDiagnostic(classicRef.current.loadConfig(code));
    } else if (preset.engine === 'spatial3d' && spatialRef.current) {
      onDiagnostic(spatialRef.current.loadConfig(code));
    } else if (preset.engine === 'script' && scriptRef.current) {
      onDiagnostic(scriptRef.current.loadScript(code));
    } else if (preset.engine === 'wavesurfer' && wavesurferRef.current) {
      onDiagnostic(wavesurferRef.current.loadConfig(code));
    } else if (preset.engine === 'audiomotion' && audiomotionRef.current) {
      onDiagnostic(audiomotionRef.current.loadConfig(code));
    } else if (preset.engine === 'webvs' && webvsRef.current) {
      onDiagnostic({ ok: true, message: 'Webvs AVS mühərriki hazırlanır...' });
      void webvsRef.current.loadConfigAsync(code).then((diag) => {
        if (!cancelled) {
          onDiagnostic(diag);
        }
      });
    } else if (preset.engine === 'wavejs' && wavejsRef.current) {
      onDiagnostic(wavejsRef.current.loadConfig(code));
    } else if (preset.engine === 'react-audio-visualize' && ravRef.current) {
      onDiagnostic(ravRef.current.loadConfig(code));
    } else if (isSuiteEngineId(preset.engine) && suiteRef.current) {
      onDiagnostic(suiteRef.current.loadConfig(code));
    }

    return () => {
      cancelled = true;
    };
  }, [canvasKey, activePreset.id, activePreset.engine, activeMilkBackend, applyTrigger, onDiagnostic]);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    const startTime = lastTime;
    let frameCounter = 0;
    let fpsAccumulator = 0;
    let displayedFps = 60;

    const loop = (now: number) => {
      const delta = Math.min(0.1, Math.max(0.001, (now - lastTime) / 1000));
      const elapsed = (now - startTime) / 1000;
      lastTime = now;

      const frame = audioEngine.sampleFrame(elapsed, delta);

      if (milkRef.current) {
        if (milkRef.current.getActiveBackend() === 'projectm') {
          milkRef.current.render(audioEngine.sampleMonoFloatPcm());
        } else {
          milkRef.current.render();
        }
      } else if (glslRef.current) {
        glslRef.current.render(frame);
      } else if (classicRef.current) {
        classicRef.current.render(frame);
      } else if (spatialRef.current) {
        spatialRef.current.render(frame);
      } else if (scriptRef.current) {
        scriptRef.current.render(frame);
      } else if (wavesurferRef.current) {
        wavesurferRef.current.setPlaybackSync(
          playbackSyncRef.current.url,
          playbackSyncRef.current.time,
          playbackSyncRef.current.duration
        );
        wavesurferRef.current.render(frame);
      } else if (audiomotionRef.current) {
        audiomotionRef.current.render();
      } else if (webvsRef.current) {
        webvsRef.current.render(frame);
      } else if (wavejsRef.current) {
        wavejsRef.current.render(frame);
      } else if (ravRef.current) {
        ravRef.current.render(frame);
      } else if (suiteRef.current) {
        suiteRef.current.render(frame);
      }

      frameCounter += 1;
      fpsAccumulator += delta;
      if (fpsAccumulator >= 0.35) {
        displayedFps = Math.round(frameCounter / fpsAccumulator);
        frameCounter = 0;
        fpsAccumulator = 0;
        setTelemetry({
          bass: frame.bass,
          mid: frame.mid,
          treble: frame.treble,
          rms: frame.rms,
          peak: frame.peak,
          vuLeft: frame.vuLeft,
          vuRight: frame.vuRight,
          peakDbL: frame.peakDbL,
          peakDbR: frame.peakDbR,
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
      a.download = `injecsia-frame-${Date.now()}.png`;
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
      aria-label="Vizualizasiya səhnəsi"
      className="flex-1 min-w-0 min-h-0 flex flex-col bg-black relative overflow-hidden"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
          onDropAnyFiles(e.dataTransfer.files);
        }
      }}
    >
      <div ref={stageRef} className="flex-1 min-h-0 relative overflow-hidden bg-black">
        <canvas
          key={canvasKey}
          ref={canvasRef}
          className="w-full h-full block"
        />

        {contextLost && (
          <div className="absolute inset-0 bg-black/80 flex items-center justify-center p-4 text-center z-20">
            <p className="text-xs sm:text-sm text-white">
              WebGL qrafik konteksti müvəqqəti dayandı — bərpa gözlənilir.
            </p>
          </div>
        )}

        {/* Bottom-Left Real Audio Telemetry HUD (toggleable via 4th button, responsive down to 150px) */}
        {showHud && (
          <div className="hidden min-[180px]:flex absolute bottom-12 left-1.5 sm:bottom-3 sm:left-3 z-10 pointer-events-none bg-black/60 backdrop-blur-sm border border-white/15 rounded-lg px-2 sm:px-3 py-1.5 text-[9px] sm:text-[11px] text-white flex-wrap items-center gap-x-2 sm:gap-x-3.5 gap-y-1 max-w-[calc(100%-0.75rem)] sm:max-w-[calc(100%-15rem)]">
            <div className="flex items-center gap-1">
              <span className="text-white/70">Bas</span>
              <div className="hidden min-[240px]:block w-7 sm:w-11 h-1.5 bg-white/15 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#f97316]"
                  style={{ width: `${Math.min(100, Math.round(telemetry.bass * 100))}%` }}
                />
              </div>
            </div>

            <div className="flex items-center gap-1">
              <span className="text-white/70">Orta</span>
              <div className="hidden min-[240px]:block w-7 sm:w-11 h-1.5 bg-white/15 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#06b6d4]"
                  style={{ width: `${Math.min(100, Math.round(telemetry.mid * 100))}%` }}
                />
              </div>
            </div>

            <div className="flex items-center gap-1">
              <span className="text-white/70">Zil</span>
              <div className="hidden min-[240px]:block w-7 sm:w-11 h-1.5 bg-white/15 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#10b981]"
                  style={{ width: `${Math.min(100, Math.round(telemetry.treble * 100))}%` }}
                />
              </div>
            </div>

            <span className="tabular-nums font-semibold text-white">
              {telemetry.estimatedBpm > 0 ? `${telemetry.estimatedBpm} BPM` : '-- BPM'}
            </span>

            <span className="tabular-nums text-white/75">{telemetry.fps} FPS</span>
          </div>
        )}

        {/* Bottom-Right Canvas Action Overlay ONLY (4 Buttons: REC, Screenshot, Hide/Show Bottom HUD, Fullscreen) */}
        <div className="absolute bottom-1.5 right-1.5 sm:bottom-3 sm:right-3 z-20 flex flex-wrap items-center justify-end gap-0.5 sm:gap-1 bg-black/65 backdrop-blur-md border border-white/15 rounded-lg p-0.5 sm:p-1 max-w-[calc(100%-0.75rem)]">
          <button
            type="button"
            onClick={onToggleRecord}
            aria-label={isRecording ? 'Video yazılmasını dayandır' : 'Video yazılmasını başlat (REC)'}
            title={isRecording ? 'Dayandır' : 'Video Çək (REC)'}
            className={`px-2 sm:px-2.5 py-1.5 rounded-md text-[11px] sm:text-xs font-bold flex items-center gap-1 whitespace-nowrap transition-colors ${
              isRecording
                ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                : 'bg-white/10 hover:bg-white/20 text-white'
            }`}
          >
            {isRecording ? (
              <>
                <Square className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-current shrink-0" />
                <span className="tabular-nums">
                  {recMins}:{recSecs}
                </span>
              </>
            ) : (
              <>
                <Video className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                <span className="hidden min-[260px]:inline">REC</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleSnapshot}
            aria-label="Ekran şəkli çək (PNG)"
            title="PNG Ekran Şəkli"
            className="p-1.5 rounded-md text-white hover:bg-white/15 transition-colors shrink-0"
          >
            <Camera className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>

          <button
            type="button"
            onClick={() => setShowHud((v) => !v)}
            aria-label={showHud ? 'Alt göstəriciləri gizlət' : 'Alt göstəriciləri göstər'}
            aria-pressed={showHud}
            title={showHud ? 'Alt göstəriciləri gizlət' : 'Alt göstəriciləri göstər'}
            className={`p-1.5 rounded-md transition-colors shrink-0 ${
              showHud ? 'text-[var(--accent)] bg-white/10' : 'text-white/70 hover:bg-white/15'
            }`}
          >
            {showHud ? (
              <Eye className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            ) : (
              <EyeOff className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            aria-label={isFullscreen ? 'Tam ekrandan çıx' : 'Tam ekran'}
            title="Tam Ekran (F)"
            className="p-1.5 rounded-md text-white hover:bg-white/15 transition-colors shrink-0"
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            )}
          </button>
        </div>
      </div>
    </section>
  );
};
