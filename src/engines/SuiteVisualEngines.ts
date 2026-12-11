import type {
  AudioAnalysisFrame,
  EngineDiagnostic,
  SuiteEngineId,
  SuiteVisualPresetConfig,
} from '../types/visualizer';

interface Particle3D {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  hueShift: number;
}

export const SUITE_MODES: Record<SuiteEngineId, { value: string; label: string }[]> = {
  libvisual: [
    { value: 'infinite', label: 'Infinite Vector Swirl' },
    { value: 'jakdaw', label: 'Jakdaw Plasma Kaleidoscope' },
    { value: 'lv_analyzer', label: 'lv_analyzer Precision LED' },
    { value: 'oinksie', label: 'Oinksie Beat Rings' },
    { value: 'bumpscope', label: 'BumpScope Spotlight Wave' },
    { value: 'corona', label: 'Corona Solar Particles' },
  ],
  glava: [
    { value: 'radial', label: 'GLava Radial' },
    { value: 'bars', label: 'GLava Bars' },
    { value: 'circle', label: 'GLava Circle' },
    { value: 'graph', label: 'GLava Graph Area' },
    { value: 'wave', label: 'GLava Dual Wave' },
  ],
  vsxu: [
    { value: 'particle-vortex', label: 'VSXu Particle Vortex' },
    { value: 'orbital-mesh', label: 'VSXu Orbital Node Mesh' },
    { value: 'beat-tunnel', label: 'VSXu Beat Tunnel' },
    { value: 'prism-burst', label: 'VSXu Prism Poly Burst' },
    { value: 'nebula-swarm', label: 'VSXu Nebula Filaments' },
  ],
  magic: [
    { value: 'polygon-morph', label: 'Magic Polygon Morph' },
    { value: 'audio-kaleidoscope', label: 'Magic Audio Kaleidoscope' },
    { value: 'reactive-starfield', label: 'Magic Reactive Starfield' },
    { value: 'spectrum-mandala', label: 'Magic Spectrum Mandala' },
    { value: 'luma-waves', label: 'Magic Luma Waves' },
  ],
  vsdc: [
    { value: 'audio-spectrum-bars', label: 'VSDC Audio Spectrum Bars' },
    { value: 'circular-audio-spectrum', label: 'VSDC Circular Spectrum' },
    { value: 'abstract-waves', label: 'VSDC Abstract Waves' },
    { value: 'particle-equalizer', label: 'VSDC Particle Equalizer' },
    { value: 'neon-title-pulse', label: 'VSDC Neon Pulse Ring' },
  ],
  renderforest: [
    { value: 'trap-radial-emblem', label: 'Renderforest Trap Radial Emblem' },
    { value: 'neon-grid-horizon', label: 'Renderforest Neon Grid Horizon' },
    { value: 'edm-ring-shockwave', label: 'Renderforest EDM Shockwave' },
    { value: 'minimal-studio-bars', label: 'Renderforest Minimal Studio EQ' },
    { value: 'crystal-equalizer', label: 'Renderforest Crystal Equalizer' },
  ],
  winamp: [
    { value: 'classic-vis-fire', label: 'Winamp Classic Fire Analyzer' },
    { value: 'tinyfull-scope', label: 'Winamp TinyFull Oscilloscope' },
    { value: 'whacko-spinners', label: 'Winamp Whacko Spinners' },
    { value: 'plucked-strings', label: 'Winamp Plucked Harp Strings' },
    { value: 'geiss-plasma-ripple', label: 'Winamp Geiss Plasma Ripple' },
  ],
  mediamonkey: [
    { value: 'tripex-flare', label: 'MediaMonkey Tripex Flare' },
    { value: 'milk-ribbon', label: 'MediaMonkey Milk Ribbon' },
    { value: 'spectrum-horizon', label: 'MediaMonkey Spectrum Horizon' },
    { value: 'monkey-vu-arc', label: 'MediaMonkey Stereo VU Arc' },
    { value: 'crystal-flux', label: 'MediaMonkey Crystal Flux' },
  ],
  potplayer: [
    { value: 'alchemy-random', label: 'PotPlayer Alchemy Bloom' },
    { value: 'bars-and-waves', label: 'PotPlayer Bars & Waves' },
    { value: 'ambience-glow', label: 'PotPlayer Ambience Glow' },
    { value: 'battery-equalizer', label: 'PotPlayer Battery Segmented EQ' },
    { value: 'harmonic-oscillograph', label: 'PotPlayer Harmonic Oscillograph' },
  ],
  vlc: [
    { value: 'goom-vortex', label: 'VLC Goom Vortex' },
    { value: 'spectrometer-3d', label: 'VLC 3D Spectrometer' },
    { value: 'scope-stereo', label: 'VLC Dual Stereo Scope' },
    { value: 'vu-meter-analog', label: 'VLC Dual Analog VU Meter' },
    { value: 'radial-spectrum', label: 'VLC Radial Spectrum' },
  ],
};

export class SuiteVisualEngines {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private config: SuiteVisualPresetConfig;
  private smoothed: number[] = [];
  private peaks: number[] = [];
  private particles: Particle3D[] = [];
  private vuL = 0;
  private vuR = 0;

  constructor(canvas: HTMLCanvasElement, initial: SuiteVisualPresetConfig) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) {
      throw new Error('Vizual mühərrik Canvas 2D konteksti yaradıla bilmədi.');
    }
    this.ctx = ctx;
    this.config = { ...initial };
    this.initParticles();
  }

  private initParticles(): void {
    this.particles = Array.from({ length: 160 }, (_, i) => ({
      x: (Math.random() - 0.5) * 2,
      y: (Math.random() - 0.5) * 2,
      z: Math.random() * 2 + 0.1,
      vx: (Math.random() - 0.5) * 0.6,
      vy: (Math.random() - 0.5) * 0.6,
      vz: 0.4 + Math.random() * 1.2,
      hueShift: (i * 11) % 360,
    }));
  }

  public loadConfig(raw: string): EngineDiagnostic {
    try {
      const parsed = JSON.parse(raw) as Partial<SuiteVisualPresetConfig>;
      if (!parsed || typeof parsed !== 'object') {
        throw new Error('Etibarsız JSON konfiqurasiyası.');
      }
      this.config = {
        ...this.config,
        ...parsed,
        barCount: Math.max(8, Math.min(256, Number(parsed.barCount ?? this.config.barCount))),
        sensitivity: Math.max(0.2, Math.min(4, Number(parsed.sensitivity ?? this.config.sensitivity))),
        smoothing: Math.max(0, Math.min(0.95, Number(parsed.smoothing ?? this.config.smoothing))),
        speed: Math.max(-4, Math.min(5, Number(parsed.speed ?? this.config.speed))),
        glow: Math.max(0, Math.min(40, Number(parsed.glow ?? this.config.glow))),
        lineWidth: Math.max(0.8, Math.min(12, Number(parsed.lineWidth ?? this.config.lineWidth))),
        trailAlpha: Math.max(0.04, Math.min(1, Number(parsed.trailAlpha ?? this.config.trailAlpha))),
      };
      return {
        ok: true,
        message: `${this.config.engine.toUpperCase()} (${this.config.mode}) preseti aktivdir.`,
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

  private sampleBands(frame: AudioAnalysisFrame, count: number): number[] {
    const freq = frame.frequencyData;
    const maxBin = Math.floor(freq.length * 0.72);
    const out: number[] = new Array(count).fill(0);
    for (let i = 0; i < count; i++) {
      const s0 = Math.floor(Math.pow(i / count, 1.45) * maxBin);
      const s1 = Math.max(s0 + 1, Math.floor(Math.pow((i + 1) / count, 1.45) * maxBin));
      let sum = 0;
      for (let b = s0; b < s1 && b < freq.length; b++) sum += freq[b] / 255;
      const raw = Math.min(1, (sum / (s1 - s0)) * this.config.sensitivity);
      const prev = this.smoothed[i] ?? 0;
      const sm = prev * this.config.smoothing + raw * (1 - this.config.smoothing);
      this.smoothed[i] = sm;
      const pk = this.peaks[i] ?? 0;
      this.peaks[i] = sm >= pk ? sm : Math.max(0, pk - frame.delta * 0.32);
      out[i] = sm;
    }
    return out;
  }

  private clearFrame(w: number, h: number): void {
    this.ctx.save();
    this.ctx.globalAlpha = this.config.trailAlpha >= 0.96 ? 1 : this.config.trailAlpha;
    this.ctx.fillStyle = this.config.backgroundColor || '#05080f';
    this.ctx.fillRect(0, 0, w, h);
    this.ctx.restore();
  }

  public render(frame: AudioAnalysisFrame): void {
    const w = this.canvas.width;
    const h = this.canvas.height;
    this.clearFrame(w, h);
    const bands = this.sampleBands(frame, this.config.barCount);
    const key = `${this.config.engine}:${this.config.mode}`;

    switch (key) {
      case 'glava:radial':
      case 'renderforest:trap-radial-emblem':
      case 'vsdc:circular-audio-spectrum':
      case 'vlc:radial-spectrum':
        this.drawRadialSpectrum(w, h, frame, bands, key.includes('trap') || key.includes('circular'));
        break;
      case 'glava:bars':
      case 'vsdc:audio-spectrum-bars':
      case 'renderforest:minimal-studio-bars':
      case 'libvisual:lv_analyzer':
      case 'winamp:classic-vis-fire':
      case 'potplayer:battery-equalizer':
        this.drawBarMatrix(w, h, frame, bands, key);
        break;
      case 'glava:circle':
      case 'renderforest:edm-ring-shockwave':
      case 'vsdc:neon-title-pulse':
      case 'libvisual:oinksie':
        this.drawPulseRings(w, h, frame, bands, key);
        break;
      case 'glava:graph':
      case 'vsdc:abstract-waves':
      case 'mediamonkey:milk-ribbon':
      case 'mediamonkey:spectrum-horizon':
      case 'potplayer:bars-and-waves':
        this.drawRibbonHorizon(w, h, frame, bands, key);
        break;
      case 'glava:wave':
      case 'winamp:tinyfull-scope':
      case 'winamp:plucked-strings':
      case 'vlc:scope-stereo':
      case 'potplayer:harmonic-oscillograph':
        this.drawWaveScopes(w, h, frame, bands, key);
        break;
      case 'vlc:vu-meter-analog':
      case 'mediamonkey:monkey-vu-arc':
        this.drawDualAnalogVu(w, h, frame);
        break;
      case 'vlc:spectrometer-3d':
      case 'renderforest:crystal-equalizer':
      case 'renderforest:neon-grid-horizon':
      case 'mediamonkey:crystal-flux':
        this.drawPerspective3DBars(w, h, frame, bands, key);
        break;
      case 'vsxu:particle-vortex':
      case 'vsxu:orbital-mesh':
      case 'vsxu:beat-tunnel':
      case 'vsxu:nebula-swarm':
      case 'libvisual:corona':
      case 'magic:reactive-starfield':
      case 'vlc:goom-vortex':
        this.drawParticleField(w, h, frame, bands, key);
        break;
      case 'magic:audio-kaleidoscope':
      case 'magic:spectrum-mandala':
      case 'magic:polygon-morph':
      case 'vsxu:prism-burst':
      case 'libvisual:jakdaw':
      case 'winamp:whacko-spinners':
        this.drawKaleidoscopeMandala(w, h, frame, bands, key);
        break;
      default:
        this.drawFluidSwirl(w, h, frame, bands);
        break;
    }
  }

  private drawRadialSpectrum(
    w: number,
    h: number,
    frame: AudioAnalysisFrame,
    bands: number[],
    withCenterEmblem: boolean
  ): void {
    const ctx = this.ctx;
    const cx = w / 2;
    const cy = h / 2;
    const minDim = Math.min(w, h);
    const innerR = minDim * 0.22 + frame.bass * 18;
    const maxLen = minDim * 0.24;

    ctx.save();
    ctx.shadowColor = this.config.primaryColor;
    ctx.shadowBlur = this.config.glow;
    const n = bands.length;
    for (let i = 0; i < n; i++) {
      const idx = this.config.mirror ? Math.abs((i % n) - n / 2) * 2 % n : i;
      const val = bands[Math.floor(idx)] ?? 0;
      const angle = (i / n) * Math.PI * 2 + frame.elapsed * 0.18 * this.config.speed;
      const r1 = innerR;
      const r2 = innerR + val * maxLen;
      ctx.strokeStyle = i % 3 === 0 ? this.config.accentColor : i % 2 === 0 ? this.config.primaryColor : this.config.secondaryColor;
      ctx.lineWidth = Math.max(2, (minDim * 0.8) / n);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * r1, cy + Math.sin(angle) * r1);
      ctx.lineTo(cx + Math.cos(angle) * r2, cy + Math.sin(angle) * r2);
      ctx.stroke();
    }

    if (withCenterEmblem) {
      ctx.beginPath();
      ctx.arc(cx, cy, innerR - 6, 0, Math.PI * 2);
      ctx.strokeStyle = this.config.primaryColor;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(8, (innerR - 18) * (0.55 + frame.rms * 0.7)), 0, Math.PI * 2);
      ctx.fillStyle = `${this.config.secondaryColor}44`;
      ctx.fill();
    }
    ctx.restore();
  }

  private drawBarMatrix(
    w: number,
    h: number,
    frame: AudioAnalysisFrame,
    bands: number[],
    key: string
  ): void {
    const ctx = this.ctx;
    const count = bands.length;
    const padX = w * 0.04;
    const usableW = w - padX * 2;
    const slotW = usableW / count;
    const barW = Math.max(2, slotW * 0.72);
    const isSegmented = key === 'potplayer:battery-equalizer' || key === 'libvisual:lv_analyzer' || key === 'winamp:classic-vis-fire';

    ctx.save();
    ctx.shadowColor = this.config.primaryColor;
    ctx.shadowBlur = this.config.glow;

    let barGrad: CanvasGradient | null = null;
    if (!isSegmented) {
      barGrad = ctx.createLinearGradient(0, h, 0, 0);
      barGrad.addColorStop(0, this.config.primaryColor);
      barGrad.addColorStop(0.6, this.config.secondaryColor);
      barGrad.addColorStop(1, this.config.accentColor);
    }

    for (let i = 0; i < count; i++) {
      const val = bands[i];
      const bh = Math.max(3, val * h * (this.config.mirror ? 0.4 : 0.8));
      const x = padX + i * slotW + (slotW - barW) / 2;

      if (isSegmented) {
        const segH = 6;
        const segGap = 2;
        const totalSegs = Math.floor(bh / (segH + segGap));
        for (let s = 0; s < totalSegs; s++) {
          const ratio = s / Math.max(1, Math.floor((h * 0.78) / (segH + segGap)));
          ctx.fillStyle = ratio > 0.75 ? this.config.accentColor : ratio > 0.42 ? this.config.secondaryColor : this.config.primaryColor;
          const y = this.config.mirror ? h / 2 - (s + 1) * (segH + segGap) : h - 18 - (s + 1) * (segH + segGap);
          ctx.fillRect(x, y, barW, segH);
          if (this.config.mirror) {
            ctx.fillRect(x, h / 2 + s * (segH + segGap), barW, segH);
          }
        }
        const pkY = this.config.mirror
          ? h / 2 - this.peaks[i] * h * 0.4
          : h - 18 - this.peaks[i] * h * 0.8;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x, pkY, barW, 2);
      } else {
        ctx.fillStyle = barGrad!;
        if (this.config.mirror) {
          ctx.fillRect(x, h / 2 - bh, barW, bh * 2);
        } else {
          ctx.fillRect(x, h - 16 - bh, barW, bh);
        }
      }
    }
    ctx.restore();
    void frame;
  }

  private drawPulseRings(
    w: number,
    h: number,
    frame: AudioAnalysisFrame,
    bands: number[],
    key: string
  ): void {
    const ctx = this.ctx;
    const cx = w / 2;
    const cy = h / 2;
    const maxR = Math.min(w, h) * 0.44;
    const rings = key === 'renderforest:edm-ring-shockwave' ? 6 : 4;

    ctx.save();
    ctx.shadowColor = this.config.primaryColor;
    ctx.shadowBlur = this.config.glow;
    for (let r = 0; r < rings; r++) {
      const phase = ((frame.elapsed * 0.45 * this.config.speed + r / rings) % 1);
      const rad = phase * maxR * (0.85 + frame.bass * 0.35);
      ctx.globalAlpha = 1 - phase * 0.85;
      ctx.strokeStyle = r % 2 === 0 ? this.config.primaryColor : this.config.accentColor;
      ctx.lineWidth = this.config.lineWidth + (frame.beat ? 1.8 : 0);
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.globalAlpha = 1;
    ctx.beginPath();
    const pts = bands.length;
    for (let i = 0; i <= pts; i++) {
      const val = bands[i % pts];
      const a = (i / pts) * Math.PI * 2 + frame.elapsed * 0.4 * this.config.speed;
      const rad = maxR * 0.48 + val * maxR * 0.38;
      const px = cx + Math.cos(a) * rad;
      const py = cy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.strokeStyle = this.config.secondaryColor;
    ctx.lineWidth = this.config.lineWidth;
    ctx.stroke();
    ctx.restore();
  }

  private drawRibbonHorizon(
    w: number,
    h: number,
    frame: AudioAnalysisFrame,
    bands: number[],
    key: string
  ): void {
    const ctx = this.ctx;
    const layers = key === 'vsdc:abstract-waves' || key === 'mediamonkey:milk-ribbon' ? 4 : 2;
    ctx.save();
    ctx.shadowColor = this.config.primaryColor;
    ctx.shadowBlur = this.config.glow;

    for (let l = 0; l < layers; l++) {
      ctx.beginPath();
      const baseY = key === 'glava:graph' ? h - 14 : h * 0.5;
      if (key === 'glava:graph') ctx.moveTo(0, baseY);
      for (let i = 0; i < bands.length; i++) {
        const x = (i / (bands.length - 1)) * w;
        const amp = bands[i] * h * 0.38;
        const wave = Math.sin(i * 0.25 + frame.elapsed * (1.8 + l * 0.7) * this.config.speed) * (12 + frame.mid * 25);
        const y = key === 'glava:graph' ? baseY - amp * (1 - l * 0.25) : baseY - amp * (l % 2 === 0 ? 1 : -1) + wave;
        if (i === 0 && key !== 'glava:graph') ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      if (key === 'glava:graph') {
        ctx.lineTo(w, baseY);
        ctx.closePath();
        ctx.fillStyle = `${l === 0 ? this.config.primaryColor : this.config.secondaryColor}44`;
        ctx.fill();
      }
      ctx.strokeStyle = l === 0 ? this.config.primaryColor : l === 1 ? this.config.secondaryColor : this.config.accentColor;
      ctx.lineWidth = this.config.lineWidth;
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawWaveScopes(
    w: number,
    h: number,
    frame: AudioAnalysisFrame,
    bands: number[],
    key: string
  ): void {
    const ctx = this.ctx;
    const td = frame.timeDomainData;
    ctx.save();
    ctx.shadowColor = this.config.primaryColor;
    ctx.shadowBlur = this.config.glow;

    if (key === 'winamp:plucked-strings') {
      const strings = 7;
      for (let s = 0; s < strings; s++) {
        const yBase = ((s + 1) / (strings + 1)) * h;
        const energy = bands[Math.floor((s / strings) * bands.length)] ?? frame.rms;
        ctx.beginPath();
        for (let i = 0; i <= 64; i++) {
          const x = (i / 64) * w;
          const tdVal = (td[Math.floor((i / 64) * (td.length - 1))] - 128) / 128;
          const env = Math.sin((i / 64) * Math.PI);
          const y = yBase + tdVal * env * (45 + energy * 120);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = s % 2 === 0 ? this.config.primaryColor : this.config.secondaryColor;
        ctx.lineWidth = this.config.lineWidth;
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    const lines = key === 'vlc:scope-stereo' ? 2 : 1;
    for (let ch = 0; ch < lines; ch++) {
      const cy = lines === 2 ? (ch === 0 ? h * 0.34 : h * 0.66) : h * 0.5;
      ctx.beginPath();
      const step = Math.max(1, Math.floor(td.length / 240));
      for (let i = 0; i < td.length; i += step) {
        const x = (i / td.length) * w;
        const v = ((td[i] - 128) / 128) * this.config.sensitivity * (ch === 1 ? -1 : 1);
        const y = cy + v * h * (lines === 2 ? 0.22 : 0.36);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = ch === 0 ? this.config.primaryColor : this.config.secondaryColor;
      ctx.lineWidth = this.config.lineWidth;
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawDualAnalogVu(w: number, h: number, frame: AudioAnalysisFrame): void {
    const ctx = this.ctx;
    this.vuL = this.vuL * 0.8 + frame.vuLeft * 0.2;
    this.vuR = this.vuR * 0.8 + frame.vuRight * 0.2;
    const channels = [
      { label: 'L', val: Math.min(1, this.vuL), cx: w * 0.28 },
      { label: 'R', val: Math.min(1, this.vuR), cx: w * 0.72 },
    ];
    const r = Math.min(w * 0.2, h * 0.42);
    const cy = h * 0.72;

    ctx.save();
    for (const ch of channels) {
      ctx.beginPath();
      ctx.arc(ch.cx, cy, r, Math.PI * 1.15, Math.PI * 1.85);
      ctx.strokeStyle = this.config.primaryColor;
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(ch.cx, cy, r, Math.PI * 1.68, Math.PI * 1.85);
      ctx.strokeStyle = this.config.accentColor;
      ctx.lineWidth = 5;
      ctx.stroke();

      const needleAngle = Math.PI * (1.15 + ch.val * 0.7);
      ctx.save();
      ctx.shadowColor = this.config.secondaryColor;
      ctx.shadowBlur = this.config.glow;
      ctx.beginPath();
      ctx.moveTo(ch.cx, cy);
      ctx.lineTo(ch.cx + Math.cos(needleAngle) * (r * 0.92), cy + Math.sin(needleAngle) * (r * 0.92));
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = this.config.secondaryColor;
      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`CH ${ch.label}`, ch.cx, cy + 28);
    }
    ctx.restore();
  }

  private drawPerspective3DBars(
    w: number,
    h: number,
    frame: AudioAnalysisFrame,
    bands: number[],
    key: string
  ): void {
    const ctx = this.ctx;
    const horizon = h * 0.42;
    ctx.save();
    ctx.strokeStyle = `${this.config.secondaryColor}44`;
    ctx.lineWidth = 1;
    for (let g = 1; g <= 8; g++) {
      const y = horizon + Math.pow(g / 8, 1.8) * (h - horizon);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    if (key === 'renderforest:neon-grid-horizon') {
      const cx = w / 2;
      for (let i = -8; i <= 8; i++) {
        ctx.beginPath();
        ctx.moveTo(cx + i * 24, horizon);
        ctx.lineTo(cx + i * 160, h);
        ctx.stroke();
      }
    }

    const n = bands.length;
    const barW = Math.max(4, (w * 0.82) / n);
    const startX = (w - n * barW) / 2;
    ctx.shadowColor = this.config.primaryColor;
    ctx.shadowBlur = this.config.glow;
    for (let i = 0; i < n; i++) {
      const bh = bands[i] * h * 0.42;
      const x = startX + i * barW;
      const y = h * 0.72 - bh;
      ctx.fillStyle = i % 2 === 0 ? this.config.primaryColor : this.config.secondaryColor;
      ctx.fillRect(x, y, barW * 0.75, bh);
      // 3D depth cap
      ctx.fillStyle = this.config.accentColor;
      ctx.fillRect(x + 2, y - 4, barW * 0.75, 4);
    }
    ctx.restore();
    void frame;
  }

  private drawParticleField(
    w: number,
    h: number,
    frame: AudioAnalysisFrame,
    bands: number[],
    key: string
  ): void {
    const ctx = this.ctx;
    const cx = w / 2;
    const cy = h / 2;
    const fov = Math.min(w, h) * 0.55;
    const swirl = frame.elapsed * 0.35 * this.config.speed;
    const speedBoost = 1 + frame.bass * 2.8 + (frame.beat ? 1.2 : 0);

    ctx.save();
    ctx.shadowColor = this.config.primaryColor;
    ctx.shadowBlur = this.config.glow;
    const projected: { x: number; y: number; r: number }[] = [];

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      p.z -= frame.delta * 0.65 * this.config.speed * speedBoost;
      if (p.z <= 0.12) {
        p.x = (Math.random() - 0.5) * 2;
        p.y = (Math.random() - 0.5) * 2;
        p.z = 2.2;
      }
      const bandVal = bands[i % bands.length] ?? frame.mid;
      const rotX = p.x * Math.cos(swirl) - p.y * Math.sin(swirl);
      const rotY = p.x * Math.sin(swirl) + p.y * Math.cos(swirl);
      const sx = cx + (rotX / p.z) * fov;
      const sy = cy + (rotY / p.z) * fov;
      const radius = Math.max(1.2, ((2.3 - p.z) * 2.4 + bandVal * 4.5));
      projected.push({ x: sx, y: sy, r: radius });

      ctx.beginPath();
      ctx.arc(sx, sy, radius, 0, Math.PI * 2);
      ctx.fillStyle = i % 3 === 0 ? this.config.accentColor : i % 2 === 0 ? this.config.primaryColor : this.config.secondaryColor;
      ctx.fill();
    }

    if (key.includes('mesh') || key.includes('nebula')) {
      ctx.strokeStyle = `${this.config.secondaryColor}44`;
      ctx.lineWidth = 1;
      for (let i = 0; i < projected.length - 1; i += 2) {
        const a = projected[i];
        const b = projected[i + 1];
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (dist < 140) {
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  private drawKaleidoscopeMandala(
    w: number,
    h: number,
    frame: AudioAnalysisFrame,
    bands: number[],
    key: string
  ): void {
    const ctx = this.ctx;
    const cx = w / 2;
    const cy = h / 2;
    const folds = key === 'magic:audio-kaleidoscope' ? 8 : key === 'vsxu:prism-burst' ? 6 : 12;
    const maxR = Math.min(w, h) * 0.42;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.shadowColor = this.config.primaryColor;
    ctx.shadowBlur = this.config.glow;
    for (let f = 0; f < folds; f++) {
      ctx.save();
      ctx.rotate((f / folds) * Math.PI * 2 + frame.elapsed * 0.32 * this.config.speed);
      ctx.beginPath();
      const segs = Math.min(24, bands.length);
      for (let i = 0; i < segs; i++) {
        const rad = ((i + 1) / segs) * maxR;
        const amp = bands[i] * (45 + frame.bass * 35);
        const px = rad;
        const py = Math.sin(i * 0.6 + frame.elapsed * 2) * amp;
        if (i === 0) ctx.moveTo(0, 0);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = f % 2 === 0 ? this.config.primaryColor : this.config.accentColor;
      ctx.lineWidth = this.config.lineWidth;
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  private drawFluidSwirl(
    w: number,
    h: number,
    frame: AudioAnalysisFrame,
    bands: number[]
  ): void {
    const ctx = this.ctx;
    const cx = w / 2;
    const cy = h / 2;
    const maxR = Math.min(w, h) * 0.44;
    ctx.save();
    ctx.shadowColor = this.config.primaryColor;
    ctx.shadowBlur = this.config.glow;
    ctx.beginPath();
    const pts = bands.length;
    for (let i = 0; i <= pts * 2; i++) {
      const b = bands[i % pts];
      const t = i / pts;
      const angle = t * Math.PI * 2 + frame.elapsed * 0.65 * this.config.speed;
      const rad = (0.15 + 0.35 * t) * maxR + b * maxR * 0.42;
      const x = cx + Math.cos(angle) * rad;
      const y = cy + Math.sin(angle) * rad;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = this.config.primaryColor;
    ctx.lineWidth = this.config.lineWidth;
    ctx.stroke();
    ctx.restore();
  }

  public dispose(): void {
    // nothing to release
  }
}
