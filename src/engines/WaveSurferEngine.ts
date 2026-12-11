import WaveSurfer from 'wavesurfer.js';
import type {
  AudioAnalysisFrame,
  EngineDiagnostic,
  WaveSurferPresetConfig,
} from '../types/visualizer';

const DEFAULT_WAVESURFER_CONFIG: WaveSurferPresetConfig = {
  engine: 'wavesurfer',
  name: 'WaveSurfer Studio Neon Bars',
  mode: 'bars',
  waveColor: '#1e293b',
  progressColor: '#06b6d4',
  cursorColor: '#f97316',
  backgroundColor: '#070b12',
  barWidth: 4,
  barGap: 2,
  barRadius: 3,
  barHeight: 1.15,
  normalize: true,
  glow: 12,
  reactivity: 1.2,
  splitChannels: false,
};

export class WaveSurferEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private cfg: WaveSurferPresetConfig;
  private width = 640;
  private height = 480;

  private wsHost: HTMLDivElement;
  private ws: WaveSurfer;
  private loadedUrl = '';
  private peaksL: number[] = [];
  private peaksR: number[] = [];
  private hasDecodedPeaks = false;
  private liveRing: Float32Array = new Float32Array(256);
  private liveRingIdx = 0;

  private currentTime = 0;
  private duration = 0;

  constructor(canvas: HTMLCanvasElement, initialConfig?: WaveSurferPresetConfig) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('WaveSurferEngine üçün 2D kanvas konteksti alına bilmədi.');
    }
    this.ctx = ctx;
    this.cfg = { ...DEFAULT_WAVESURFER_CONFIG, ...(initialConfig || {}) };

    this.wsHost = document.createElement('div');
    this.wsHost.style.position = 'fixed';
    this.wsHost.style.left = '-9999px';
    this.wsHost.style.top = '-9999px';
    this.wsHost.style.width = '640px';
    this.wsHost.style.height = '180px';
    this.wsHost.style.pointerEvents = 'none';
    this.wsHost.style.opacity = '0';
    this.wsHost.setAttribute('aria-hidden', 'true');
    document.body.appendChild(this.wsHost);

    this.ws = WaveSurfer.create({
      container: this.wsHost,
      height: 180,
      waveColor: this.cfg.waveColor,
      progressColor: this.cfg.progressColor,
      cursorColor: this.cfg.cursorColor,
      barWidth: this.cfg.barWidth,
      barGap: this.cfg.barGap,
      barRadius: this.cfg.barRadius,
      barHeight: this.cfg.barHeight,
      normalize: this.cfg.normalize,
      interact: false,
      backend: 'WebAudio',
    });
    this.ws.setMuted(true);

    this.ws.on('ready', (dur) => {
      this.duration = dur || this.duration;
      try {
        const exported = this.ws.exportPeaks({ channels: 2, maxLength: 360, precision: 1000 });
        if (exported && exported.length > 0 && exported[0].length > 0) {
          this.peaksL = exported[0];
          this.peaksR = exported[1] && exported[1].length > 0 ? exported[1] : exported[0];
          this.hasDecodedPeaks = true;
        }
      } catch {
        this.hasDecodedPeaks = false;
      }
    });

    this.ws.on('error', () => {
      this.hasDecodedPeaks = false;
    });
  }

  public setPlaybackSync(trackUrl: string, currentTime: number, duration: number): void {
    this.currentTime = Math.max(0, currentTime);
    this.duration = Math.max(0, duration);

    if (trackUrl && trackUrl !== this.loadedUrl) {
      this.loadedUrl = trackUrl;
      this.hasDecodedPeaks = false;
      this.peaksL = [];
      this.peaksR = [];
      void this.ws.load(trackUrl).catch(() => {
        this.hasDecodedPeaks = false;
      });
    } else if (!trackUrl && this.loadedUrl) {
      this.loadedUrl = '';
      this.hasDecodedPeaks = false;
      this.peaksL = [];
      this.peaksR = [];
    }
  }

  public resize(width: number, height: number): void {
    this.width = Math.max(120, Math.floor(width));
    this.height = Math.max(120, Math.floor(height));
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    this.wsHost.style.width = `${Math.min(1280, this.width)}px`;
  }

  public loadConfig(raw: string): EngineDiagnostic {
    try {
      const parsed = JSON.parse(raw) as Partial<WaveSurferPresetConfig>;
      this.cfg = {
        ...DEFAULT_WAVESURFER_CONFIG,
        ...parsed,
        engine: 'wavesurfer',
        barWidth: Math.max(1, Math.min(20, Number(parsed.barWidth ?? 4))),
        barGap: Math.max(0, Math.min(12, Number(parsed.barGap ?? 2))),
        barRadius: Math.max(0, Math.min(16, Number(parsed.barRadius ?? 3))),
        barHeight: Math.max(0.2, Math.min(3, Number(parsed.barHeight ?? 1.15))),
        glow: Math.max(0, Math.min(32, Number(parsed.glow ?? 12))),
        reactivity: Math.max(0.2, Math.min(3, Number(parsed.reactivity ?? 1.2))),
      };
      this.ws.setOptions({
        waveColor: this.cfg.waveColor,
        progressColor: this.cfg.progressColor,
        cursorColor: this.cfg.cursorColor,
        barWidth: this.cfg.barWidth,
        barGap: this.cfg.barGap,
        barRadius: this.cfg.barRadius,
        barHeight: this.cfg.barHeight,
        normalize: this.cfg.normalize,
      });
      return { ok: true, message: `WaveSurfer.js preseti aktivdir (${this.cfg.mode}).` };
    } catch (err) {
      return {
        ok: false,
        message: `WaveSurfer JSON xətası: ${err instanceof Error ? err.message : String(err)}`,
      };
    }
  }

  public render(frame: AudioAnalysisFrame): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const cfg = this.cfg;

    // Update live ring buffer from real-time RMS / bass energy for synth/mic fallback or beat modulation
    this.liveRing[this.liveRingIdx] = Math.min(1, frame.rms * 2.2 + frame.bass * 0.45);
    this.liveRingIdx = (this.liveRingIdx + 1) % this.liveRing.length;

    ctx.fillStyle = cfg.backgroundColor || '#070b12';
    ctx.fillRect(0, 0, w, h);

    const progress =
      this.duration > 0 ? Math.min(1, Math.max(0, this.currentTime / this.duration)) : 0;

    // Subtle acoustic horizon grid (linear modes only)
    if (cfg.mode !== 'radial-wave') {
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.stroke();
    }

    const padX = Math.max(8, Math.round(w * 0.03));
    const usableW = Math.max(40, w - padX * 2);
    const barUnit = Math.max(2, cfg.barWidth + cfg.barGap);
    const barCount = Math.max(16, Math.min(320, Math.floor(usableW / barUnit)));
    const actualUnit = usableW / barCount;
    const barW = Math.max(1.2, actualUnit - Math.min(actualUnit * 0.45, cfg.barGap));

    const getSampleAt = (idx: number, channel: 0 | 1): number => {
      if (this.hasDecodedPeaks && this.peaksL.length > 0) {
        const src = channel === 1 && this.peaksR.length > 0 ? this.peaksR : this.peaksL;
        const srcPos = Math.floor((idx / barCount) * src.length);
        const raw = Math.abs(src[Math.min(src.length - 1, srcPos)] || 0);
        const fftIdx = Math.floor((idx / barCount) * Math.min(256, frame.frequencyData.length));
        const liveMod = 1 + (frame.frequencyData[fftIdx] / 255) * 0.35 * cfg.reactivity;
        return Math.min(1.2, raw * cfg.barHeight * liveMod);
      }
      // Fallback live FFT + rolling time envelope for synth / mic / pending decode
      const fftIdx = Math.floor((idx / barCount) * Math.min(180, frame.frequencyData.length));
      const freqEnergy = frame.frequencyData[fftIdx] / 255;
      const ringVal = this.liveRing[(this.liveRingIdx + idx) % this.liveRing.length];
      return Math.min(1.15, (freqEnergy * 0.72 + ringVal * 0.45) * cfg.barHeight * cfg.reactivity);
    };

    if (cfg.mode === 'radial-wave') {
      const cx = w / 2;
      const cy = h / 2;
      const minDim = Math.min(w, h);
      const innerR = minDim * 0.19 + frame.bass * minDim * 0.035;
      const maxSpan = minDim * 0.24;

      for (let i = 0; i < barCount; i++) {
        const t = i / barCount;
        const amp = getSampleAt(i, 0);
        const angle = t * Math.PI * 2 - Math.PI / 2;
        const passed = t <= progress || !this.hasDecodedPeaks;
        const r0 = innerR;
        const r1 = innerR + Math.max(4, amp * maxSpan);

        ctx.strokeStyle = passed ? cfg.progressColor : cfg.waveColor;
        ctx.lineWidth = Math.max(1.5, barW);
        ctx.lineCap = cfg.barRadius > 0 ? 'round' : 'butt';
        ctx.shadowBlur = passed ? cfg.glow : 0;
        ctx.shadowColor = cfg.progressColor;

        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(angle) * r0, cy + Math.sin(angle) * r0);
        ctx.lineTo(cx + Math.cos(angle) * r1, cy + Math.sin(angle) * r1);
        ctx.stroke();
      }
      ctx.shadowBlur = 0;

      if (this.hasDecodedPeaks && this.duration > 0) {
        const curAngle = progress * Math.PI * 2 - Math.PI / 2;
        ctx.strokeStyle = cfg.cursorColor;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(curAngle) * (innerR * 0.7), cy + Math.sin(curAngle) * (innerR * 0.7));
        ctx.lineTo(cx + Math.cos(curAngle) * (innerR + maxSpan), cy + Math.sin(curAngle) * (innerR + maxSpan));
        ctx.stroke();
      }
      return;
    }

    if (cfg.mode === 'neon-ribbon') {
      const midY = h / 2;
      const ampScale = h * 0.36;

      ctx.shadowBlur = cfg.glow;
      ctx.shadowColor = cfg.progressColor;
      ctx.lineWidth = Math.max(2, cfg.barWidth * 0.8);

      // Draw waveform envelope
      for (const pass of ['wave', 'progress'] as const) {
        ctx.save();
        ctx.beginPath();
        const splitX = padX + usableW * (this.hasDecodedPeaks ? progress : 1);
        if (pass === 'wave') {
          ctx.rect(splitX, 0, w - splitX, h);
          ctx.strokeStyle = cfg.waveColor;
          ctx.shadowBlur = 0;
        } else {
          ctx.rect(0, 0, splitX, h);
          ctx.strokeStyle = cfg.progressColor;
        }
        ctx.clip();

        ctx.beginPath();
        for (let i = 0; i < barCount; i++) {
          const x = padX + (i / Math.max(1, barCount - 1)) * usableW;
          const amp = getSampleAt(i, 0);
          const waveOffset = Math.sin(i * 0.25 + frame.elapsed * 4) * (frame.mid * 10);
          const y = midY - amp * ampScale + waveOffset;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        ctx.beginPath();
        for (let i = 0; i < barCount; i++) {
          const x = padX + (i / Math.max(1, barCount - 1)) * usableW;
          const amp = getSampleAt(i, 1);
          const waveOffset = Math.sin(i * 0.25 + frame.elapsed * 4) * (frame.mid * 10);
          const y = midY + amp * ampScale - waveOffset;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();
      }
      ctx.shadowBlur = 0;
    } else {
      // 'bars' or 'mirror-wave' (split stereo top/bottom channels supported)
      const cy = h / 2;
      const maxHalfH = h * (cfg.splitChannels || cfg.mode === 'mirror-wave' ? 0.38 : 0.42);
      const radius = Math.min(cfg.barRadius, barW / 2);

      for (let i = 0; i < barCount; i++) {
        const t = i / barCount;
        const x = padX + i * actualUnit;
        const passed = t <= progress || !this.hasDecodedPeaks;
        const ampTop = getSampleAt(i, 0);
        const ampBot = cfg.splitChannels ? getSampleAt(i, 1) : ampTop;

        ctx.fillStyle = passed ? cfg.progressColor : cfg.waveColor;
        ctx.shadowBlur = passed ? cfg.glow : 0;
        ctx.shadowColor = cfg.progressColor;

        const topH = Math.max(3, ampTop * maxHalfH);
        const botH = Math.max(3, ampBot * maxHalfH);

        if (cfg.mode === 'mirror-wave' || cfg.splitChannels) {
          this.fillRoundedBar(ctx, x, cy - topH - 1, barW, topH, radius);
          this.fillRoundedBar(ctx, x, cy + 1, barW, botH, radius);
        } else {
          const fullH = Math.max(4, (ampTop + ampBot) * maxHalfH);
          this.fillRoundedBar(ctx, x, cy - fullH / 2, barW, fullH, radius);
        }
      }
      ctx.shadowBlur = 0;
    }

    // Playhead cursor for file tracks
    if (this.hasDecodedPeaks && this.duration > 0) {
      const cx = padX + progress * usableW;
      ctx.strokeStyle = cfg.cursorColor;
      ctx.lineWidth = 2;
      ctx.shadowBlur = 10;
      ctx.shadowColor = cfg.cursorColor;
      ctx.beginPath();
      ctx.moveTo(cx, h * 0.08);
      ctx.lineTo(cx, h * 0.92);
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
  }

  private fillRoundedBar(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ): void {
    if (r <= 0.5 || typeof ctx.roundRect !== 'function') {
      ctx.fillRect(x, y, w, h);
      return;
    }
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
  }

  public dispose(): void {
    try {
      this.ws.destroy();
    } catch {
      // ignore
    }
    if (this.wsHost.parentElement) {
      this.wsHost.parentElement.removeChild(this.wsHost);
    }
  }
}
