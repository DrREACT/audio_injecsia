import type {
  AudioAnalysisFrame,
  EngineDiagnostic,
  SpatialPresetConfig,
} from '../types/visualizer';

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export class Spatial3DEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private config: SpatialPresetConfig;
  private stars: Vec3[] = [];
  private zScroll = 0;

  constructor(canvas: HTMLCanvasElement, initialConfig: SpatialPresetConfig) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) {
      throw new Error('Canvas 2D konteksti yaradıla bilmədi.');
    }
    this.ctx = ctx;
    this.config = initialConfig;
    this.initStars();
  }

  private initStars(): void {
    this.stars = [];
    for (let i = 0; i < 240; i++) {
      this.stars.push({
        x: (Math.random() - 0.5) * 260,
        y: (Math.random() - 0.5) * 260,
        z: Math.random() * 200 + 5,
      });
    }
  }

  public loadConfig(raw: string): EngineDiagnostic {
    try {
      const parsed = JSON.parse(raw) as Partial<SpatialPresetConfig>;
      if (!parsed || typeof parsed !== 'object') {
        throw new Error('Etibarsız 3D JSON konfiqurasiyası.');
      }
      this.config = {
        ...this.config,
        ...parsed,
        engine: 'spatial3d',
        density: Math.max(8, Math.min(64, Number(parsed.density ?? this.config.density))),
        speed: Math.max(0.1, Math.min(5, Number(parsed.speed ?? this.config.speed))),
        reactivity: Math.max(0.2, Math.min(4, Number(parsed.reactivity ?? this.config.reactivity))),
        fov: Math.max(180, Math.min(900, Number(parsed.fov ?? this.config.fov))),
        particleSize: Math.max(1, Math.min(10, Number(parsed.particleSize ?? this.config.particleSize))),
        bloom: Math.max(0, Math.min(30, Number(parsed.bloom ?? this.config.bloom))),
      };
      return { ok: true, message: '3D Spatial konfiqurasiyası yeniləndi.' };
    } catch (err) {
      return { ok: false, message: err instanceof Error ? err.message : String(err) };
    }
  }

  public setConfig(cfg: SpatialPresetConfig): void {
    this.config = cfg;
  }

  public getConfig(): SpatialPresetConfig {
    return this.config;
  }

  public resize(width: number, height: number): void {
    const w = Math.max(240, Math.floor(width));
    const h = Math.max(180, Math.floor(height));
    if (this.canvas.width !== w) this.canvas.width = w;
    if (this.canvas.height !== h) this.canvas.height = h;
  }

  private project(x: number, y: number, z: number, w: number, h: number): {
    sx: number;
    sy: number;
    scale: number;
  } | null {
    const safeZ = z + this.config.fov * 0.45;
    if (safeZ <= 4) return null;
    const scale = this.config.fov / safeZ;
    return {
      sx: w * 0.5 + x * scale,
      sy: h * 0.5 + y * scale,
      scale,
    };
  }

  public render(frame: AudioAnalysisFrame): void {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;

    ctx.save();
    ctx.fillStyle = this.config.backgroundColor || '#07090f';
    ctx.fillRect(0, 0, w, h);

    this.zScroll += frame.delta * this.config.speed * (24 + frame.bass * 65 * this.config.reactivity);

    switch (this.config.scene) {
      case 'terrain-mesh':
        this.renderTerrainMesh(ctx, w, h, frame);
        break;
      case 'warp-tunnel':
        this.renderWarpTunnel(ctx, w, h, frame);
        break;
      case 'harmonic-sphere':
        this.renderHarmonicSphere(ctx, w, h, frame);
        break;
      case 'cymatic-grid':
        this.renderCymaticGrid(ctx, w, h, frame);
        break;
    }

    ctx.restore();
  }

  private renderTerrainMesh(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    frame: AudioAnalysisFrame
  ): void {
    const cols = Math.min(36, Math.max(12, Math.floor(this.config.density)));
    const rows = Math.min(28, Math.max(10, Math.floor(this.config.density * 0.75)));
    const spacingX = 18;
    const spacingZ = 18;
    const scrollOffset = this.zScroll % spacingZ;

    ctx.shadowColor = this.config.primaryColor;
    ctx.shadowBlur = this.config.bloom;

    const projectedGrid: ({ sx: number; sy: number; amp: number } | null)[][] = [];

    for (let r = 0; r < rows; r++) {
      const rowPoints: ({ sx: number; sy: number; amp: number } | null)[] = [];
      const z = r * spacingZ - scrollOffset + 12;
      for (let c = 0; c < cols; c++) {
        const x = (c - (cols - 1) / 2) * spacingX;
        const bin = Math.min(
          frame.frequencyData.length - 1,
          Math.floor((Math.abs(c - cols / 2) / (cols / 2)) * (frame.frequencyData.length * 0.35))
        );
        const freqVal = (frame.frequencyData[bin] / 255) * this.config.reactivity;
        const wave =
          Math.sin(c * 0.4 + frame.elapsed * 2.2) *
          Math.cos((r + this.zScroll * 0.08) * 0.35) *
          18;
        const y = 62 - freqVal * 72 - wave;
        const p = this.project(x, y, z, w, h);
        rowPoints.push(p ? { sx: p.sx, sy: p.sy, amp: freqVal } : null);
      }
      projectedGrid.push(rowPoints);
    }

    ctx.lineWidth = 1.3;
    for (let r = 0; r < rows - 1; r++) {
      const depthFade = Math.max(0.12, 1 - r / rows);
      ctx.globalAlpha = depthFade;
      for (let c = 0; c < cols - 1; c++) {
        const p1 = projectedGrid[r][c];
        const p2 = projectedGrid[r][c + 1];
        const p3 = projectedGrid[r + 1][c];
        if (!p1) continue;

        ctx.strokeStyle = p1.amp > 0.55 ? this.config.secondaryColor : this.config.primaryColor;
        if (this.config.wireframe) {
          ctx.beginPath();
          if (p2) {
            ctx.moveTo(p1.sx, p1.sy);
            ctx.lineTo(p2.sx, p2.sy);
          }
          if (p3) {
            ctx.moveTo(p1.sx, p1.sy);
            ctx.lineTo(p3.sx, p3.sy);
          }
          ctx.stroke();
        } else {
          ctx.fillStyle = ctx.strokeStyle;
          ctx.fillRect(p1.sx, p1.sy, this.config.particleSize, this.config.particleSize);
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  private renderWarpTunnel(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    frame: AudioAnalysisFrame
  ): void {
    const ringCount = Math.min(34, Math.max(10, Math.floor(this.config.density)));
    const sides = 8;
    const zMax = 240;
    const zStep = zMax / ringCount;
    const zShift = this.zScroll % zStep;

    ctx.shadowColor = this.config.primaryColor;
    ctx.shadowBlur = this.config.bloom;

    // Star particles rushing past
    for (const star of this.stars) {
      star.z -= frame.delta * this.config.speed * (60 + frame.bass * 180 * this.config.reactivity);
      if (star.z <= 2) {
        star.z = 220;
        star.x = (Math.random() - 0.5) * 260;
        star.y = (Math.random() - 0.5) * 260;
      }
      const p = this.project(star.x, star.y, star.z, w, h);
      if (p) {
        const size = Math.max(1, Math.min(5, p.scale * this.config.particleSize * 0.35));
        ctx.fillStyle = this.config.secondaryColor;
        ctx.globalAlpha = Math.max(0.15, 1 - star.z / 220);
        ctx.fillRect(p.sx, p.sy, size, size);
      }
    }
    ctx.globalAlpha = 1;

    // Geometric tunnel rings
    for (let i = 0; i < ringCount; i++) {
      const z = i * zStep + zStep - zShift;
      const frac = z / zMax;
      const bin = Math.min(
        frame.frequencyData.length - 1,
        Math.floor(frac * frame.frequencyData.length * 0.45)
      );
      const pulse = (frame.frequencyData[bin] / 255) * 34 * this.config.reactivity;
      const radius = 56 + pulse;
      const rot = frame.elapsed * this.config.speed * 0.5 + i * 0.14;

      ctx.strokeStyle = i % 2 === 0 ? this.config.primaryColor : this.config.secondaryColor;
      ctx.globalAlpha = Math.max(0.08, 1 - frac);
      ctx.lineWidth = this.config.wireframe ? 1.8 : 3.2;

      ctx.beginPath();
      for (let s = 0; s <= sides; s++) {
        const ang = rot + (s / sides) * Math.PI * 2;
        const p = this.project(Math.cos(ang) * radius, Math.sin(ang) * radius, z, w, h);
        if (!p) continue;
        if (s === 0) ctx.moveTo(p.sx, p.sy);
        else ctx.lineTo(p.sx, p.sy);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  private renderHarmonicSphere(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    frame: AudioAnalysisFrame
  ): void {
    const points = Math.min(360, Math.max(80, Math.floor(this.config.density * 8)));
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const rotY = frame.elapsed * this.config.speed * 0.55;
    const rotX = frame.elapsed * this.config.speed * 0.28;
    const cosY = Math.cos(rotY);
    const sinY = Math.sin(rotY);
    const cosX = Math.cos(rotX);
    const sinX = Math.sin(rotX);

    ctx.shadowColor = this.config.primaryColor;
    ctx.shadowBlur = this.config.bloom;

    const projected: { sx: number; sy: number; z: number; amp: number }[] = [];

    for (let i = 0; i < points; i++) {
      const yBase = 1 - (i / (points - 1)) * 2;
      const rSlice = Math.sqrt(Math.max(0, 1 - yBase * yBase));
      const theta = goldenAngle * i;
      const xBase = Math.cos(theta) * rSlice;
      const zBase = Math.sin(theta) * rSlice;

      const bin = Math.min(
        frame.frequencyData.length - 1,
        Math.floor((i / points) * frame.frequencyData.length * 0.4)
      );
      const amp = (frame.frequencyData[bin] / 255) * this.config.reactivity;
      const radius = 58 + amp * 42 + frame.bass * 20;

      const x0 = xBase * radius;
      const y0 = yBase * radius;
      const z0 = zBase * radius;

      // Rotate Y then X
      const x1 = x0 * cosY - z0 * sinY;
      const z1 = z0 * cosY + x0 * sinY;
      const y2 = y0 * cosX - z1 * sinX;
      const z2 = z1 * cosX + y0 * sinX + 95;

      const p = this.project(x1, y2, z2, w, h);
      if (p) {
        projected.push({ sx: p.sx, sy: p.sy, z: z2, amp });
      }
    }

    projected.sort((a, b) => b.z - a.z);

    for (let i = 0; i < projected.length; i++) {
      const pt = projected[i];
      const sz = Math.max(1.5, this.config.particleSize * (1 + pt.amp * 0.8));
      ctx.fillStyle = pt.amp > 0.5 ? this.config.secondaryColor : this.config.primaryColor;
      ctx.beginPath();
      ctx.arc(pt.sx, pt.sy, sz, 0, Math.PI * 2);
      ctx.fill();

      if (this.config.wireframe && i > 0 && i % 2 === 0) {
        const prev = projected[i - 1];
        if (Math.hypot(pt.sx - prev.sx, pt.sy - prev.sy) < 95) {
          ctx.strokeStyle = this.config.primaryColor;
          ctx.globalAlpha = 0.22;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(prev.sx, prev.sy);
          ctx.lineTo(pt.sx, pt.sy);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }
    }
  }

  private renderCymaticGrid(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    frame: AudioAnalysisFrame
  ): void {
    const n = Math.min(28, Math.max(10, Math.floor(this.config.density * 0.85)));
    const spacing = 14;
    const rot = frame.elapsed * this.config.speed * 0.25;
    const cosR = Math.cos(rot);
    const sinR = Math.sin(rot);

    ctx.shadowColor = this.config.primaryColor;
    ctx.shadowBlur = this.config.bloom;

    for (let gx = 0; gx < n; gx++) {
      for (let gz = 0; gz < n; gz++) {
        const rx = (gx - (n - 1) / 2) * spacing;
        const rz = (gz - (n - 1) / 2) * spacing;
        const dist = Math.hypot(rx, rz);
        const ripple =
          Math.sin(dist * 0.08 - frame.elapsed * 4.5) *
          (10 + frame.bass * 36 * this.config.reactivity);
        const harmonic =
          Math.cos(rx * 0.09 + frame.elapsed * 2) *
          Math.sin(rz * 0.09 - frame.elapsed * 2) *
          (8 + frame.mid * 24 * this.config.reactivity);

        const xRot = rx * cosR - rz * sinR;
        const zRot = rz * cosR + rx * sinR + 145;
        const yPos = 24 + ripple + harmonic;

        const p = this.project(xRot, yPos, zRot, w, h);
        if (!p) continue;
        const energy = Math.min(1, Math.abs(ripple + harmonic) / 40);
        ctx.fillStyle = energy > 0.55 ? this.config.secondaryColor : this.config.primaryColor;
        const sz = Math.max(1.5, this.config.particleSize * (0.7 + energy));
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, sz, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  public dispose(): void {
    this.stars = [];
  }
}
