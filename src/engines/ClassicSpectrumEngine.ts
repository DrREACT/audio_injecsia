import type {
  AudioAnalysisFrame,
  ClassicPresetConfig,
  EngineDiagnostic,
} from '../types/visualizer';

export class ClassicSpectrumEngine {
  private canvas: HTMLCanvasElement;
  private ctx: Canvas2D;
  private config: ClassicPresetConfig;
  private peaks: number[] = [];
  private smoothedBars: number[] = [];
  private vuLeft = 0;
  private vuRight = 0;
  private pulseRadius = 0;

  constructor(canvas: HTMLCanvasElement, initialConfig: ClassicPresetConfig) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) {
      throw new Error('Canvas 2D konteksti yaradıla bilmədi.');
    }
    this.ctx = ctx;
    this.config = initialConfig;
  }

  public loadConfig(raw: string): EngineDiagnostic {
    try {
      const parsed = JSON.parse(raw) as Partial<ClassicPresetConfig>;
      if (!parsed || typeof parsed !== 'object') {
        throw new Error('Etibarsız JSON konfiqurasiyası.');
      }
      this.config = {
        ...this.config,
        ...parsed,
        engine: 'classic',
        barCount: Math.max(8, Math.min(256, Number(parsed.barCount ?? this.config.barCount))),
        sensitivity: Math.max(0.2, Math.min(4, Number(parsed.sensitivity ?? this.config.sensitivity))),
        smoothing: Math.max(0, Math.min(0.95, Number(parsed.smoothing ?? this.config.smoothing))),
        peakFalloff: Math.max(0.1, Math.min(5, Number(parsed.peakFalloff ?? this.config.peakFalloff))),
        glow: Math.max(0, Math.min(40, Number(parsed.glow ?? this.config.glow))),
        lineWidth: Math.max(1, Math.min(12, Number(parsed.lineWidth ?? this.config.lineWidth))),
        rotationSpeed: Number(parsed.rotationSpeed ?? this.config.rotationSpeed),
      };
      return { ok: true, message: 'Klassik analizator konfiqurasiyası yeniləndi.' };
    } catch (err) {
      return { ok: false, message: err instanceof Error ? err.message : String(err) };
    }
  }

  public setConfig(cfg: ClassicPresetConfig): void {
    this.config = cfg;
  }

  public getConfig(): ClassicPresetConfig {
    return this.config;
  }

  public resize(width: number, height: number): void {
    const w = Math.max(240, Math.floor(width));
    const h = Math.max(180, Math.floor(height));
    if (this.canvas.width !== w) this.canvas.width = w;
    if (this.canvas.height !== h) this.canvas.height = h;
  }

  private sampleBands(frame: AudioAnalysisFrame, count: number): number[] {
    const freq = frame.frequencyData;
    const maxBin = Math.floor(freq.length * 0.72);
    const out: number[] = new Array(count).fill(0);

    for (let i = 0; i < count; i++) {
      // Logarithmic frequency distribution like Winamp / AIMP / Poweramp
      const startRatio = Math.pow(i / count, 1.55);
      const endRatio = Math.pow((i + 1) / count, 1.55);
      const startBin = Math.floor(startRatio * maxBin);
      const endBin = Math.max(startBin + 1, Math.floor(endRatio * maxBin));
      let sum = 0;
      for (let b = startBin; b < endBin && b < freq.length; b++) {
        sum += freq[b] / 255;
      }
      const raw = Math.min(1, (sum / (endBin - startBin)) * this.config.sensitivity);
      const prev = this.smoothedBars[i] ?? 0;
      const smoothed = prev * this.config.smoothing + raw * (1 - this.config.smoothing);
      this.smoothedBars[i] = smoothed;

      const prevPeak = this.peaks[i] ?? 0;
      if (smoothed >= prevPeak) {
        this.peaks[i] = smoothed;
      } else {
        this.peaks[i] = Math.max(0, prevPeak - frame.delta * 0.25 * this.config.peakFalloff);
      }
      out[i] = smoothed;
    }

    return out;
  }

  public render(frame: AudioAnalysisFrame): void {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;

    ctx.save();
    ctx.fillStyle = this.config.backgroundColor || '#090c12';
    ctx.fillRect(0, 0, w, h);

    const bands = this.sampleBands(frame, this.config.barCount);

    switch (this.config.mode) {
      case 'winamp-bars':
        this.renderWinampBars(ctx, w, h, bands);
        break;
      case 'aimp-vu-mirror':
        this.renderAimpVuMirror(ctx, w, h, bands, frame);
        break;
      case 'jetaudio-ribbon':
        this.renderJetAudioRibbon(ctx, w, h, bands, frame);
        break;
      case 'poweramp-radial':
        this.renderPowerampRadial(ctx, w, h, bands, frame);
        break;
      case 'oscilloscope-xy':
        this.renderOscilloscopeXY(ctx, w, h, frame);
        break;
    }

    ctx.restore();
  }

  private renderWinampBars(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    bands: number[]
  ): void {
    const count = bands.length;
    const padX = w * 0.06;
    const padY = h * 0.1;
    const usableW = w - padX * 2;
    const usableH = h - padY * 2;
    const gap = Math.max(2, usableW / count * 0.18);
    const barW = Math.max(2, usableW / count - gap);
    const segments = 26;
    const segH = usableH / segments;

    const grad = ctx.createLinearGradient(0, padY + usableH, 0, padY);
    grad.addColorStop(0, this.config.primaryColor);
    grad.addColorStop(0.6, this.config.secondaryColor);
    grad.addColorStop(1, this.config.accentColor);

    ctx.shadowColor = this.config.primaryColor;
    ctx.shadowBlur = this.config.glow;

    for (let i = 0; i < count; i++) {
      const x = padX + i * (barW + gap);
      const val = bands[i];
      const activeSegs = Math.round(val * segments);

      ctx.fillStyle = grad;
      for (let s = 0; s < activeSegs; s++) {
        const y = padY + usableH - (s + 1) * segH;
        ctx.fillRect(x, y + 1, barW, Math.max(2, segH - 2.5));
      }

      // Falling peak cap
      const peakVal = this.peaks[i] ?? 0;
      if (peakVal > 0.02) {
        const peakY = padY + usableH - peakVal * usableH;
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(x, peakY - 3, barW, 3);
      }

      if (this.config.mirror) {
        ctx.globalAlpha = 0.22;
        const mirrorH = val * (padY * 0.85);
        ctx.fillStyle = this.config.primaryColor;
        ctx.fillRect(x, padY + usableH + 4, barW, mirrorH);
        ctx.globalAlpha = 1;
      }
    }
  }

  private renderAimpVuMirror(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    bands: number[],
    frame: AudioAnalysisFrame
  ): void {
    // Upper section: Dual analog VU meters
    const targetL = Math.min(1, (frame.bass * 0.7 + frame.rms * 0.8) * this.config.sensitivity);
    const targetR = Math.min(1, (frame.mid * 0.65 + frame.treble * 0.55) * this.config.sensitivity);
    this.vuLeft = this.vuLeft * 0.82 + targetL * 0.18;
    this.vuRight = this.vuRight * 0.82 + targetR * 0.18;

    const meterW = Math.min(w * 0.38, 360);
    const meterH = Math.min(h * 0.34, 210);
    const meterY = h * 0.1;
    const leftX = w * 0.5 - meterW - 18;
    const rightX = w * 0.5 + 18;

    const drawMeter = (x: number, y: number, mw: number, mh: number, level: number, label: string) => {
      ctx.save();
      ctx.fillStyle = '#11161f';
      ctx.strokeStyle = '#2a3444';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(x, y, mw, mh, 10);
      ctx.fill();
      ctx.stroke();

      const pivotX = x + mw / 2;
      const pivotY = y + mh * 0.88;
      const radius = Math.min(mw * 0.42, mh * 0.68);
      const startAngle = -Math.PI * 0.78;
      const endAngle = -Math.PI * 0.22;

      // Scale ticks
      for (let t = 0; t <= 20; t++) {
        const frac = t / 20;
        const ang = startAngle + frac * (endAngle - startAngle);
        const r1 = radius * 0.92;
        const r2 = t % 5 === 0 ? radius * 1.06 : radius * 1.0;
        ctx.strokeStyle = frac > 0.76 ? '#ef4444' : '#94a3b8';
        ctx.lineWidth = t % 5 === 0 ? 2 : 1;
        ctx.beginPath();
        ctx.moveTo(pivotX + Math.cos(ang) * r1, pivotY + Math.sin(ang) * r1);
        ctx.lineTo(pivotX + Math.cos(ang) * r2, pivotY + Math.sin(ang) * r2);
        ctx.stroke();
      }

      // Needle
      const needleAng = startAngle + level * (endAngle - startAngle);
      ctx.strokeStyle = this.config.accentColor;
      ctx.shadowColor = this.config.accentColor;
      ctx.shadowBlur = this.config.glow * 0.6;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(pivotX, pivotY);
      ctx.lineTo(
        pivotX + Math.cos(needleAng) * radius * 0.96,
        pivotY + Math.sin(needleAng) * radius * 0.96
      );
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(pivotX, pivotY, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 12px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(label, pivotX, y + 24);
      ctx.restore();
    };

    drawMeter(leftX, meterY, meterW, meterH, this.vuLeft, 'CH-L · dB VU');
    drawMeter(rightX, meterY, meterW, meterH, this.vuRight, 'CH-R · dB VU');

    // Lower section: Symmetrical AIMP mirror spectrum
    const specTop = meterY + meterH + 28;
    const specH = h - specTop - 28;
    const centerY = specTop + specH / 2;
    const padX = w * 0.06;
    const barW = (w - padX * 2) / bands.length;

    const grad = ctx.createLinearGradient(0, specTop, 0, specTop + specH);
    grad.addColorStop(0, this.config.accentColor);
    grad.addColorStop(0.5, this.config.primaryColor);
    grad.addColorStop(1, this.config.secondaryColor);

    ctx.fillStyle = grad;
    ctx.shadowColor = this.config.primaryColor;
    ctx.shadowBlur = this.config.glow;

    for (let i = 0; i < bands.length; i++) {
      const amp = bands[i] * (specH * 0.46);
      const x = padX + i * barW;
      ctx.fillRect(x, centerY - amp, Math.max(1.5, barW - 2), amp * 2 + 2);
    }
  }

  private renderJetAudioRibbon(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    bands: number[],
    frame: AudioAnalysisFrame
  ): void {
    const centerY = h * 0.56;
    const padX = w * 0.05;
    const usableW = w - padX * 2;
    const step = usableW / bands.length;

    // Background 3D horizon grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
    ctx.lineWidth = 1;
    for (let row = 0; row < 8; row++) {
      const y = centerY + Math.pow(row / 7, 1.6) * (h - centerY);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Back glowing spline ribbon
    ctx.shadowColor = this.config.secondaryColor;
    ctx.shadowBlur = this.config.glow;
    ctx.strokeStyle = this.config.secondaryColor;
    ctx.lineWidth = this.config.lineWidth;
    ctx.beginPath();
    for (let i = 0; i < frame.timeDomainData.length; i += 4) {
      const t = i / frame.timeDomainData.length;
      const x = padX + t * usableW;
      const sample = ((frame.timeDomainData[i] - 128) / 128) * this.config.sensitivity;
      const y = h * 0.25 + sample * (h * 0.16);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Beveled jetAudio spectrum columns
    const grad = ctx.createLinearGradient(0, centerY - h * 0.35, 0, centerY + h * 0.3);
    grad.addColorStop(0, this.config.accentColor);
    grad.addColorStop(0.55, this.config.primaryColor);
    grad.addColorStop(1, this.config.secondaryColor);

    ctx.shadowColor = this.config.primaryColor;
    ctx.shadowBlur = this.config.glow;
    for (let i = 0; i < bands.length; i++) {
      const barH = bands[i] * h * 0.38;
      const x = padX + i * step;
      const bw = Math.max(2, step * 0.72);
      ctx.fillStyle = grad;
      ctx.fillRect(x, centerY - barH, bw, barH);

      // Floor reflection
      ctx.globalAlpha = 0.25;
      ctx.fillRect(x, centerY + 3, bw, barH * 0.55);
      ctx.globalAlpha = 1;
    }
  }

  private renderPowerampRadial(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    bands: number[],
    frame: AudioAnalysisFrame
  ): void {
    const cx = w / 2;
    const cy = h / 2;
    const baseRadius = Math.min(w, h) * 0.22 + frame.bass * 26 * this.config.sensitivity;

    if (frame.beat) {
      this.pulseRadius = baseRadius;
    } else if (this.pulseRadius > 0) {
      this.pulseRadius += frame.delta * 260;
      if (this.pulseRadius > Math.max(w, h) * 0.65) {
        this.pulseRadius = 0;
      }
    }

    if (this.pulseRadius > 0) {
      const alpha = Math.max(0, 1 - this.pulseRadius / (Math.max(w, h) * 0.65));
      ctx.strokeStyle = this.config.accentColor;
      ctx.globalAlpha = alpha * 0.55;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, this.pulseRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    const rot = frame.elapsed * this.config.rotationSpeed;
    const count = bands.length;
    ctx.shadowColor = this.config.primaryColor;
    ctx.shadowBlur = this.config.glow;

    for (let i = 0; i < count; i++) {
      const angle = rot + (i / count) * Math.PI * 2;
      const len = bands[i] * Math.min(w, h) * 0.25;
      const x1 = cx + Math.cos(angle) * baseRadius;
      const y1 = cy + Math.sin(angle) * baseRadius;
      const x2 = cx + Math.cos(angle) * (baseRadius + len);
      const y2 = cy + Math.sin(angle) * (baseRadius + len);

      ctx.strokeStyle = i % 2 === 0 ? this.config.primaryColor : this.config.secondaryColor;
      ctx.lineWidth = Math.max(2, this.config.lineWidth);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      if (this.config.mirror) {
        const ix2 = cx + Math.cos(angle) * Math.max(8, baseRadius - len * 0.42);
        const iy2 = cy + Math.sin(angle) * Math.max(8, baseRadius - len * 0.42);
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(ix2, iy2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }

    // Inner bass core ring
    ctx.strokeStyle = this.config.accentColor;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, baseRadius * 0.94, 0, Math.PI * 2);
    ctx.stroke();
  }

  private renderOscilloscopeXY(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    frame: AudioAnalysisFrame
  ): void {
    // CRT phosphor grid
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.1)';
    ctx.lineWidth = 1;
    for (let gx = 1; gx < 10; gx++) {
      const x = (w / 10) * gx;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let gy = 1; gy < 8; gy++) {
      const y = (h / 8) * gy;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Left panel: Time-domain oscilloscope
    const scopeW = w * 0.56;
    const midY = h * 0.5;
    ctx.shadowColor = this.config.primaryColor;
    ctx.shadowBlur = this.config.glow;
    ctx.strokeStyle = this.config.primaryColor;
    ctx.lineWidth = this.config.lineWidth;
    ctx.beginPath();
    const len = frame.timeDomainData.length;
    for (let i = 0; i < len; i += 2) {
      const x = 24 + (i / len) * (scopeW - 36);
      const v = ((frame.timeDomainData[i] - 128) / 128) * this.config.sensitivity;
      const y = midY + v * (h * 0.36);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Right panel: Lissajous X-Y Phase Vectorscope (using 90-deg Hilbert-offset pair)
    const vecCx = scopeW + (w - scopeW) / 2;
    const vecCy = h / 2;
    const vecRadius = Math.min(w - scopeW, h) * 0.38;

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
    ctx.shadowBlur = 0;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(vecCx, vecCy, vecRadius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.shadowColor = this.config.secondaryColor;
    ctx.shadowBlur = this.config.glow;
    ctx.strokeStyle = this.config.secondaryColor;
    ctx.lineWidth = Math.max(1.5, this.config.lineWidth * 0.8);
    ctx.beginPath();
    const offset = 16;
    for (let i = 0; i < len - offset; i += 2) {
      const sx = ((frame.timeDomainData[i] - 128) / 128) * this.config.sensitivity;
      const sy = ((frame.timeDomainData[i + offset] - 128) / 128) * this.config.sensitivity;
      const px = vecCx + sx * vecRadius;
      const py = vecCy + sy * vecRadius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  public dispose(): void {
    this.peaks = [];
    this.smoothedBars = [];
  }
}

type Canvas2D = CanvasRenderingContext2D;
