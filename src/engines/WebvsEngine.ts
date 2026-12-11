import type { AudioAnalysisFrame, EngineDiagnostic } from '../types/visualizer';

interface WebvsGlobalNamespace {
  Main: new (opts: {
    canvas: HTMLCanvasElement;
    analyser: unknown;
    showStat?: boolean;
    resourcePrefix?: string;
    requestAnimationFrame?: (cb: () => void) => number;
    cancelAnimationFrame?: (id: number) => void;
  }) => {
    loadPreset: (preset: Record<string, unknown>) => void;
    start: () => void;
    stop: () => void;
    notifyResize: () => void;
    destroy: () => void;
  };
  AnalyserAdapter: abstract new () => {
    isBeat(): boolean;
    update(): void;
    getWaveform(channel?: number): Float32Array;
    getSpectrum(channel?: number): Float32Array;
  };
}

let webvsLoadPromise: Promise<WebvsGlobalNamespace> | null = null;

function ensureWebvsLoaded(): Promise<WebvsGlobalNamespace> {
  const win = window as unknown as { Webvs?: WebvsGlobalNamespace };
  if (win.Webvs?.Main) {
    return Promise.resolve(win.Webvs);
  }
  if (!webvsLoadPromise) {
    webvsLoadPromise = new Promise<WebvsGlobalNamespace>((resolve, reject) => {
      const existing = document.querySelector('script[data-webvs-vendor="1"]') as HTMLScriptElement | null;
      if (existing && win.Webvs?.Main) {
        resolve(win.Webvs);
        return;
      }
      const script = existing || document.createElement('script');
      script.src = '/vendor/webvs/webvs.min.js';
      script.async = true;
      script.dataset.webvsVendor = '1';
      script.onload = () => {
        if (win.Webvs?.Main) {
          resolve(win.Webvs);
        } else {
          webvsLoadPromise = null;
          reject(new Error('Webvs qlobal obyekti yüklənmədi.'));
        }
      };
      script.onerror = () => {
        webvsLoadPromise = null;
        reject(new Error('/vendor/webvs/webvs.min.js yüklənə bilmədi.'));
      };
      if (!existing) {
        document.head.appendChild(script);
      }
    });
  }
  return webvsLoadPromise;
}

export class WebvsEngine {
  private canvas: HTMLCanvasElement;
  private main: InstanceType<WebvsGlobalNamespace['Main']> | null = null;
  private disposed = false;
  private pendingTick: (() => void) | null = null;
  private latestWaveform = new Float32Array(512);
  private latestSpectrum = new Float32Array(512);
  private latestBeat = false;
  private pendingPresetJson: Record<string, unknown> | null = null;
  private loadSeq = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
  }

  private async ensureMain(): Promise<void> {
    if (this.main || this.disposed) return;
    const Webvs = await ensureWebvsLoaded();
    if (this.disposed || this.main) return;

    const engineRef = this;
    class InjecsiaWebvsAdapter extends Webvs.AnalyserAdapter {
      public isBeat(): boolean {
        return engineRef.latestBeat;
      }
      public update(): void {
        // Fed externally in render(frame)
      }
      public getWaveform(): Float32Array {
        return engineRef.latestWaveform;
      }
      public getSpectrum(): Float32Array {
        return engineRef.latestSpectrum;
      }
    }

    const adapter = new InjecsiaWebvsAdapter();
    this.main = new Webvs.Main({
      canvas: this.canvas,
      analyser: adapter,
      showStat: false,
      resourcePrefix: '/vendor/webvs/resources/',
      requestAnimationFrame: (cb: () => void) => {
        this.pendingTick = cb;
        return 1;
      },
      cancelAnimationFrame: () => {
        this.pendingTick = null;
      },
    });
    this.main.start();
    try {
      this.main.notifyResize();
    } catch {
      // ignore initial resize error
    }
    if (this.pendingPresetJson) {
      this.main.loadPreset(this.pendingPresetJson);
    }
  }

  public async loadConfigAsync(raw: string): Promise<EngineDiagnostic> {
    const mySeq = ++this.loadSeq;
    let parsed: Record<string, unknown>;
    try {
      const obj = JSON.parse(raw) as unknown;
      if (!obj || typeof obj !== 'object' || !Array.isArray((obj as { components?: unknown }).components)) {
        return {
          ok: false,
          message: 'Webvs JSON presetində "components" massivi olmalıdır.',
        };
      }
      parsed = obj as Record<string, unknown>;
    } catch (err) {
      return {
        ok: false,
        message: `Webvs JSON xətası: ${err instanceof Error ? err.message : String(err)}`,
      };
    }

    this.pendingPresetJson = parsed;
    try {
      await this.ensureMain();
      if (this.disposed || mySeq !== this.loadSeq || !this.main) {
        return { ok: true, message: 'Webvs dayandırıldı.' };
      }
      this.main.loadPreset(parsed);
      return {
        ok: true,
        message: `Webvs v3.0.0 WebGL AVS (${(parsed.components as unknown[]).length} komponent) aktivdir.`,
      };
    } catch (err) {
      return {
        ok: false,
        message: err instanceof Error ? err.message : String(err),
      };
    }
  }

  public resize(width: number, height: number): void {
    const w = Math.max(120, Math.floor(width));
    const h = Math.max(120, Math.floor(height));
    if (this.canvas.width !== w) this.canvas.width = w;
    if (this.canvas.height !== h) this.canvas.height = h;
    if (this.main) {
      try {
        this.main.notifyResize();
      } catch {
        // ignore if context resetting
      }
    }
  }

  public render(frame: AudioAnalysisFrame): void {
    const td = frame.timeDomainData;
    const fd = frame.frequencyData;
    const lenW = this.latestWaveform.length;
    for (let i = 0; i < lenW; i++) {
      const idx = Math.floor((i / lenW) * td.length);
      this.latestWaveform[i] = ((td[idx] ?? 128) - 128) / 128;
    }
    const lenS = this.latestSpectrum.length;
    for (let i = 0; i < lenS; i++) {
      const idx = Math.floor((i / lenS) * fd.length);
      this.latestSpectrum[i] = (fd[idx] ?? 0) / 255;
    }
    this.latestBeat = frame.beat;

    if (this.pendingTick) {
      const fn = this.pendingTick;
      this.pendingTick = null;
      try {
        fn();
      } catch {
        // ignore single frame EEL expression error
      }
    }
  }

  public dispose(): void {
    this.disposed = true;
    this.pendingTick = null;
    if (this.main) {
      try {
        this.main.destroy();
      } catch {
        // ignore
      }
      this.main = null;
    }
  }
}
