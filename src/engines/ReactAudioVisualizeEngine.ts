import type {
  AudioAnalysisFrame,
  EngineDiagnostic,
  ReactAudioVisualizeConfig,
} from '../types/visualizer';

const DEFAULT_RAV_CONFIG: ReactAudioVisualizeConfig = {
  engine: 'react-audio-visualize',
  name: 'React Audio Visualize',
  styleMode: 'live-bars',
  barWidth: 4,
  gap: 2,
  barRadius: 50,
  barColor: '#38bdf8',
  barColorSecondary: '#10b981',
  backgroundColor: '#05080f',
  smoothing: 0.48,
  sensitivity: 1.35,
  glow: 12,
  mirror: true,
};

export class ReactAudioVisualizeEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private config: ReactAudioVisualizeConfig;
  private smoothedBars: number[] = [];

  constructor(canvas: HTMLCanvasElement, initial?: ReactAudioVisualizeConfig) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) {
      throw new Error('react-audio-visualize Canvas 2D konteksti yaradıla bilmədi.');
    }
    this.ctx = ctx;
    this.config = initial ? { ...DEFAULT_RAV_CONFIG, ...initial } : { ...DEFAULT_RAV_CONFIG };
  }

  public loadConfig(raw: string): EngineDiagnostic {
    try {
      const parsed = JSON.parse(raw) as Partial<ReactAudioVisualizeConfig>;
      if (!parsed || typeof parsed !== 'object') {
        throw new Error('Etibarsız JSON konfiqurasiyası.');
      }
      this.config = {
        ...this.config,
        ...parsed,
        engine: 'react-audio-visualize',
        barWidth: Math.max(1, Math.min(24, Number(parsed.barWidth ?? this.config.barWidth))),
        gap: Math.max(0, Math.min(16, Number(parsed.gap ?? this.config.gap))),
        barRadius: Math.max(0, Math.min(50, Number(parsed.barRadius ?? this.config.barRadius))),
        smoothing: Math.max(0, Math.min(0.95, Number(parsed.smoothing ?? this.config.smoothing))),
        sensitivity: Math.max(0.2, Math.min(4, Number(parsed.sensitivity ?? this.config.sensitivity))),
        glow: Math.max(0, Math.min(36, Number(parsed.glow ?? this.config.glow))),
      };
      return { ok: true, message: 'react-audio-visualize konfiqurasiyası yeniləndi.' };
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

  // Exact calculateBarData bucketing ported from react-audio-visualize
  private calculateBarData(freq: Uint8Array, width: number, barWidth: number, gap: number): number[] {
    let units = Math.max(8, Math.floor(width / Math.max(2, barWidth + gap)));
    let step = Math.floor(freq.length / units);
    if (units > freq.length) {
      units = freq.length;
      step = 1;
    }
    const maxBin = Math.floor(freq.length * 0.72);
    step = Math.max(1, Math.floor(maxBin / units));

    const out: number[] = [];
    for (let i = 0; i < units; i++) {
      let sum = 0;
      for (let j = 0; j < step && i * step + j < maxBin; j++) {
        sum += freq[i * step + j];
      }
      const raw = (sum / step) * this.config.sensitivity;
      const prev = this.smoothedBars[i] ?? 0;
      const sm = prev * this.config.smoothing + raw * (1 - this.config.smoothing);
      this.smoothedBars[i] = sm;
      out.push(Math.min(255, sm));
    }
    return out;
  }

  public render(frame: AudioAnalysisFrame): void {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const {
      barWidth,
      gap,
      barRadius,
      barColor,
      barColorSecondary,
      backgroundColor,
      glow,
      mirror,
      styleMode,
    } = this.config;

    ctx.fillStyle = backgroundColor || '#05080f';
    ctx.fillRect(0, 0, w, h);

    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, barColor || '#38bdf8');
    grad.addColorStop(1, barColorSecondary || '#10b981');

    ctx.save();
    ctx.shadowColor = barColor || '#38bdf8';
    ctx.shadowBlur = glow;
    ctx.fillStyle = grad;

    if (styleMode === 'circular-bars') {
      const bars = this.calculateBarData(frame.frequencyData, Math.min(w, h) * 1.4, barWidth, gap);
      const cx = w / 2;
      const cy = h / 2;
      const baseR = Math.min(w, h) * 0.22 + frame.bass * 16;
      const maxLen = Math.min(w, h) * 0.24;
      for (let i = 0; i < bars.length; i++) {
        const angle = (i / bars.length) * Math.PI * 2 - Math.PI / 2;
        const len = Math.max(3, (bars[i] / 255) * maxLen);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(angle);
        ctx.beginPath();
        if (ctx.roundRect) {
          ctx.roundRect(-barWidth / 2, baseR, barWidth, len, barRadius);
        } else {
          ctx.rect(-barWidth / 2, baseR, barWidth, len);
        }
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
      return;
    }

    const bars = this.calculateBarData(frame.frequencyData, w, barWidth, gap);
    const totalW = bars.length * (barWidth + gap);
    const startX = Math.max(0, (w - totalW) / 2);
    const maxBarH = h * (mirror ? 0.78 : 0.85);
    const half = h / 2;

    if (styleMode === 'waveform-envelope') {
      const td = frame.timeDomainData;
      for (let i = 0; i < bars.length; i++) {
        const tdIdx = Math.floor((i / bars.length) * td.length);
        const env = Math.abs((td[tdIdx] - 128) / 128) * 1.6 + bars[i] / 360;
        const bh = Math.max(3, Math.min(maxBarH, env * maxBarH));
        const x = startX + i * (barWidth + gap);
        const y = half - bh / 2;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(x, y, barWidth, bh, barRadius);
        else ctx.rect(x, y, barWidth, bh);
        ctx.fill();
      }
    } else if (styleMode === 'dual-bars') {
      for (let i = 0; i < bars.length; i++) {
        const bh = Math.max(3, (bars[i] / 255) * (maxBarH * 0.45));
        const x = startX + i * (barWidth + gap);
        ctx.fillStyle = barColor || '#38bdf8';
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(x, half - bh - 3, barWidth, bh, barRadius);
        else ctx.rect(x, half - bh - 3, barWidth, bh);
        ctx.fill();

        ctx.fillStyle = barColorSecondary || '#10b981';
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(x, half + 3, barWidth, bh, barRadius);
        else ctx.rect(x, half + 3, barWidth, bh);
        ctx.fill();
      }
    } else {
      // live-bars (exact react-audio-visualize centered rounded pill algorithm)
      for (let i = 0; i < bars.length; i++) {
        const bh = Math.max(2, (bars[i] / 255) * maxBarH);
        const x = startX + i * (barWidth + gap);
        const y = mirror ? half - bh / 2 : h - bh - 12;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(x, y, barWidth, bh, barRadius);
        else ctx.rect(x, y, barWidth, bh);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  public dispose(): void {
    // nothing to release
  }
}
