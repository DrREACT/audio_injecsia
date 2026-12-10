import WavePkg from '@foobar404/wave';
import type {
  AudioAnalysisFrame,
  EngineDiagnostic,
  WaveJsAnimationName,
  WaveJsLayerConfig,
  WaveJsPresetConfig,
} from '../types/visualizer';

interface WaveAnimationInstance {
  draw: (data: Uint8Array, ctx: CanvasRenderingContext2D) => void;
}

interface WaveLikeInstance {
  animations: Record<WaveJsAnimationName, new (opts?: Record<string, unknown>) => WaveAnimationInstance>;
}

const DEFAULT_WAVEJS_CONFIG: WaveJsPresetConfig = {
  engine: 'wavejs',
  name: 'Wave.js Default',
  backgroundColor: '#05080f',
  trailAlpha: 0.28,
  rotateSpeed: 0.35,
  glow: 14,
  animations: [
    {
      type: 'Turntable',
      count: 36,
      frequencyBand: 'mids',
      lineWidth: 2,
      lineColor: '#22d3ee',
      fillColor: 'rgba(16, 185, 129, 0.22)',
      cubeHeight: 14,
      gap: 4,
    },
  ],
};

function resolveWaveConstructor(): new (
  audio: HTMLAudioElement,
  canvas: HTMLCanvasElement,
  mute?: boolean
) => WaveLikeInstance {
  const pkg = WavePkg as unknown as {
    Wave?: new (a: HTMLAudioElement, c: HTMLCanvasElement, m?: boolean) => WaveLikeInstance;
    default?: { Wave?: new (a: HTMLAudioElement, c: HTMLCanvasElement, m?: boolean) => WaveLikeInstance };
  };
  const ctor = pkg.Wave ?? pkg.default?.Wave ?? (pkg as unknown as new (a: HTMLAudioElement, c: HTMLCanvasElement, m?: boolean) => WaveLikeInstance);
  return ctor;
}

export class WaveJsEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private config: WaveJsPresetConfig;
  private waveLib: WaveLikeInstance;

  constructor(canvas: HTMLCanvasElement, initial?: WaveJsPresetConfig) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) {
      throw new Error('Wave.js Canvas 2D konteksti yaradıla bilmədi.');
    }
    this.ctx = ctx;
    const WaveCtor = resolveWaveConstructor();
    // Pass null as audioElement so Wave.js initializes animation classes cleanly without creating an external RAF loop
    this.waveLib = new WaveCtor(null as unknown as HTMLAudioElement, canvas, true);
    this.config = initial ? { ...DEFAULT_WAVEJS_CONFIG, ...initial } : { ...DEFAULT_WAVEJS_CONFIG };
  }

  public loadConfig(raw: string): EngineDiagnostic {
    try {
      const parsed = JSON.parse(raw) as Partial<WaveJsPresetConfig>;
      if (!parsed || typeof parsed !== 'object') {
        throw new Error('Etibarsız Wave.js JSON konfiqurasiyası.');
      }
      const animations = Array.isArray(parsed.animations) && parsed.animations.length > 0
        ? parsed.animations
        : this.config.animations;
      this.config = {
        ...this.config,
        ...parsed,
        engine: 'wavejs',
        trailAlpha: Math.max(0.05, Math.min(1, Number(parsed.trailAlpha ?? this.config.trailAlpha))),
        rotateSpeed: Math.max(-4, Math.min(4, Number(parsed.rotateSpeed ?? this.config.rotateSpeed))),
        glow: Math.max(0, Math.min(40, Number(parsed.glow ?? this.config.glow))),
        animations,
      };
      return {
        ok: true,
        message: `Wave.js (@foobar404/wave) aktivdir (${this.config.animations.map((a) => a.type).join(' + ')}).`,
      };
    } catch (err) {
      return { ok: false, message: err instanceof Error ? err.message : String(err) };
    }
  }

  public resize(width: number, height: number): void {
    const w = Math.max(120, Math.floor(width));
    const h = Math.max(120, Math.floor(height));
    if (this.canvas.width !== w) this.canvas.width = w;
    if (this.canvas.height !== h) this.canvas.height = h;
  }

  public render(frame: AudioAnalysisFrame): void {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;

    ctx.save();
    ctx.globalAlpha = this.config.trailAlpha >= 0.98 ? 1 : this.config.trailAlpha;
    ctx.fillStyle = this.config.backgroundColor || '#05080f';
    ctx.fillRect(0, 0, w, h);
    ctx.restore();

    const freqCopy = new Uint8Array(frame.frequencyData);
    for (const layer of this.config.animations) {
      const Ctor = this.waveLib.animations[layer.type];
      if (!Ctor) continue;
      const opts: Record<string, unknown> = { ...layer };
      if (this.config.rotateSpeed !== 0 && (layer.type === 'Flower' || layer.type === 'Shine' || layer.type === 'Turntable')) {
        opts.rotate = (layer.rotate ?? 0) + frame.elapsed * this.config.rotateSpeed * 28;
      }
      if (!opts.glow && this.config.glow > 0) {
        opts.glow = {
          color: layer.lineColor || '#22d3ee',
          strength: this.config.glow,
        };
      }
      const instance = new Ctor(opts);
      ctx.save();
      try {
        instance.draw(freqCopy, ctx);
      } catch {
        // ignore single malformed layer option while typing
      }
      ctx.restore();
    }
  }

  public dispose(): void {
    // nothing to teardown
  }
}

export function buildWaveJsLayerDefault(type: WaveJsLayerConfig['type']): WaveJsLayerConfig {
  return {
    type,
    count: type === 'Glob' ? 96 : 36,
    frequencyBand: 'mids',
    lineWidth: 2.5,
    lineColor: '#22d3ee',
    fillColor: 'rgba(16, 185, 129, 0.2)',
    rounded: true,
    mirroredX: true,
    mirroredY: true,
    center: true,
  };
}
