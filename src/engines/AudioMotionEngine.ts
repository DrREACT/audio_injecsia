import AudioMotionAnalyzer, { type GradientOptions } from 'audiomotion-analyzer';
import type {
  AudioMotionPresetConfig,
  EngineDiagnostic,
} from '../types/visualizer';

const DEFAULT_AUDIOMOTION_CONFIG: AudioMotionPresetConfig = {
  engine: 'audiomotion',
  name: 'AudioMotion 1/3 Octave LED Pro',
  mode: 3,
  gradient: 'prism',
  radial: false,
  radialInvert: false,
  radius: 0.35,
  spinSpeed: 0,
  mirror: 0,
  reflexRatio: 0.28,
  reflexAlpha: 0.35,
  ledBars: true,
  lumiBars: false,
  outlineBars: false,
  roundBars: false,
  alphaBars: false,
  showPeaks: true,
  peakLine: false,
  showScaleX: true,
  frequencyScale: 'log',
  channelLayout: 'single',
  smoothing: 0.72,
  barSpace: 0.25,
  minFreq: 20,
  maxFreq: 20000,
  bgAlpha: 0.92,
  showBgColor: true,
  backgroundColor: '#06090f',
};

export class AudioMotionEngine {
  private mainCanvas: HTMLCanvasElement;
  private mainCtx: CanvasRenderingContext2D;
  private amaCanvas: HTMLCanvasElement;
  private ama: AudioMotionAnalyzer;
  private cfg: AudioMotionPresetConfig;
  private width = 640;
  private height = 480;
  private activeSource: AudioNode | null;

  constructor(
    canvas: HTMLCanvasElement,
    audioCtx: AudioContext,
    sourceNode: AudioNode | null,
    initialConfig?: AudioMotionPresetConfig
  ) {
    this.mainCanvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('AudioMotionEngine üçün 2D kanvas konteksti alına bilmədi.');
    }
    this.mainCtx = ctx;
    this.cfg = { ...DEFAULT_AUDIOMOTION_CONFIG, ...(initialConfig || {}) };
    this.activeSource = sourceNode;

    this.amaCanvas = document.createElement('canvas');
    this.amaCanvas.width = 640;
    this.amaCanvas.height = 480;

    this.ama = new AudioMotionAnalyzer(undefined, {
      canvas: this.amaCanvas,
      audioCtx,
      source: sourceNode ?? undefined,
      connectSpeakers: false,
      start: true,
      overlay: true,
      showBgColor: false,
      showFPS: false,
      loRes: false,
      fftSize: 8192,
      minDecibels: -85,
      maxDecibels: -22,
      mode: this.cfg.mode,
      gradient: this.cfg.gradient,
      radial: this.cfg.radial,
      radialInvert: this.cfg.radialInvert ?? false,
      radius: this.cfg.radius ?? 0.35,
      spinSpeed: this.cfg.spinSpeed ?? 0,
      mirror: this.cfg.mirror,
      reflexRatio: this.cfg.reflexRatio,
      reflexAlpha: this.cfg.reflexAlpha,
      ledBars: this.cfg.ledBars,
      lumiBars: this.cfg.lumiBars,
      outlineBars: this.cfg.outlineBars,
      roundBars: this.cfg.roundBars,
      alphaBars: this.cfg.alphaBars,
      showPeaks: this.cfg.showPeaks,
      peakLine: this.cfg.peakLine,
      showScaleX: this.cfg.showScaleX,
      frequencyScale: this.cfg.frequencyScale,
      channelLayout: this.cfg.channelLayout,
      smoothing: this.cfg.smoothing,
      barSpace: this.cfg.barSpace,
      minFreq: this.cfg.minFreq,
      maxFreq: this.cfg.maxFreq,
    });
  }

  public connectAudio(sourceNode: AudioNode): void {
    if (this.activeSource === sourceNode) return;
    try {
      this.ama.disconnectInput();
      this.ama.connectInput(sourceNode);
      this.activeSource = sourceNode;
    } catch {
      // ignore reconnect errors
    }
  }

  public resize(width: number, height: number): void {
    this.width = Math.max(120, Math.floor(width));
    this.height = Math.max(120, Math.floor(height));
    this.mainCanvas.width = this.width;
    this.mainCanvas.height = this.height;
    const dpr = Math.max(1, window.devicePixelRatio || 1);
    try {
      this.ama.setCanvasSize(
        Math.max(120, Math.round(this.width / dpr)),
        Math.max(120, Math.round(this.height / dpr))
      );
    } catch {
      this.amaCanvas.width = this.width;
      this.amaCanvas.height = this.height;
    }
  }

  public loadConfig(raw: string): EngineDiagnostic {
    try {
      const parsed = JSON.parse(raw) as Partial<AudioMotionPresetConfig>;
      const next: AudioMotionPresetConfig = {
        ...DEFAULT_AUDIOMOTION_CONFIG,
        ...parsed,
        engine: 'audiomotion',
      };
      this.cfg = next;

      let gradName = next.gradient || 'prism';
      if (next.customGradient && Array.isArray(next.customGradient.colorStops) && next.customGradient.colorStops.length > 0) {
        gradName = 'injecsia-custom-grad';
        this.ama.registerGradient(gradName, next.customGradient as GradientOptions);
      }

      const modeVal = Math.max(0, Math.min(10, Math.round(Number(next.mode ?? 3))));
      const safeMode = modeVal === 9 ? 8 : modeVal;

      this.ama.setOptions({
        mode: safeMode,
        gradient: gradName,
        radial: Boolean(next.radial),
        radialInvert: Boolean(next.radialInvert),
        radius: Math.max(0.1, Math.min(0.95, Number(next.radius ?? 0.35))),
        spinSpeed: Math.max(-12, Math.min(12, Number(next.spinSpeed ?? 0))),
        mirror: next.mirror === -1 || next.mirror === 1 ? next.mirror : 0,
        reflexRatio: Math.max(0, Math.min(0.9, Number(next.reflexRatio ?? 0.28))),
        reflexAlpha: Math.max(0, Math.min(1, Number(next.reflexAlpha ?? 0.35))),
        ledBars: Boolean(next.ledBars),
        lumiBars: Boolean(next.lumiBars),
        outlineBars: Boolean(next.outlineBars),
        roundBars: Boolean(next.roundBars),
        alphaBars: Boolean(next.alphaBars),
        showPeaks: Boolean(next.showPeaks),
        peakLine: Boolean(next.peakLine),
        showScaleX: Boolean(next.showScaleX),
        frequencyScale: next.frequencyScale || 'log',
        channelLayout: next.channelLayout || 'single',
        smoothing: Math.max(0, Math.min(0.98, Number(next.smoothing ?? 0.72))),
        barSpace: Math.max(0, Math.min(0.9, Number(next.barSpace ?? 0.25))),
        minFreq: Math.max(10, Math.min(500, Number(next.minFreq ?? 20))),
        maxFreq: Math.max(2000, Math.min(22000, Number(next.maxFreq ?? 20000))),
      });

      return {
        ok: true,
        message: `AudioMotion-Analyzer aktivdir (Rejim ${safeMode}, ${next.radial ? 'Radial' : 'Spektr'}).`,
      };
    } catch (err) {
      return {
        ok: false,
        message: `AudioMotion JSON xətası: ${err instanceof Error ? err.message : String(err)}`,
      };
    }
  }

  public render(): void {
    const ctx = this.mainCtx;
    ctx.fillStyle = this.cfg.backgroundColor || '#06090f';
    ctx.fillRect(0, 0, this.width, this.height);
    if (this.amaCanvas.width > 0 && this.amaCanvas.height > 0) {
      ctx.drawImage(this.amaCanvas, 0, 0, this.width, this.height);
    }
  }

  public dispose(): void {
    try {
      this.ama.destroy();
    } catch {
      // ignore
    }
  }
}
