import type { AudioAnalysisFrame, EngineDiagnostic } from '../types/visualizer';

type RenderFrameFn = (
  ctx: CanvasRenderingContext2D,
  audio: AudioAnalysisFrame,
  size: { width: number; height: number }
) => void;

export class ScriptedCanvasEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private renderFn: RenderFrameFn | null = null;
  private runtimeErrorCount = 0;
  private onRuntimeError?: (msg: string) => void;

  constructor(canvas: HTMLCanvasElement, onRuntimeError?: (msg: string) => void) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) {
      throw new Error('Canvas 2D konteksti yaradıla bilmədi.');
    }
    this.ctx = ctx;
    this.onRuntimeError = onRuntimeError;
  }

  public loadScript(code: string): EngineDiagnostic {
    const trimmed = code.trim();
    if (!trimmed) {
      return { ok: false, message: 'Skript kodu boşdur.' };
    }
    try {
      const factory = new Function(
        `"use strict";
        ${trimmed}
        if (typeof renderFrame !== 'function') {
          throw new Error('Skript daxilində function renderFrame(ctx, audio, size) təyin edilməlidir.');
        }
        return renderFrame;`
      );
      const fn = factory() as RenderFrameFn;
      this.renderFn = fn;
      this.runtimeErrorCount = 0;
      return { ok: true, message: 'JavaScript vizualizasiya skripti yükləndi.' };
    } catch (err) {
      return {
        ok: false,
        message: err instanceof Error ? err.message : String(err),
      };
    }
  }

  public resize(width: number, height: number): void {
    const w = Math.max(240, Math.floor(width));
    const h = Math.max(180, Math.floor(height));
    if (this.canvas.width !== w) this.canvas.width = w;
    if (this.canvas.height !== h) this.canvas.height = h;
  }

  public render(frame: AudioAnalysisFrame): void {
    if (!this.renderFn) return;
    this.ctx.save();
    try {
      this.renderFn(this.ctx, frame, {
        width: this.canvas.width,
        height: this.canvas.height,
      });
    } catch (err) {
      this.runtimeErrorCount += 1;
      if (this.runtimeErrorCount === 1 && this.onRuntimeError) {
        this.onRuntimeError(err instanceof Error ? err.message : String(err));
      }
      // Halt noisy broken script after repeated runtime exceptions
      if (this.runtimeErrorCount > 3) {
        this.renderFn = null;
      }
    } finally {
      this.ctx.restore();
    }
  }

  public dispose(): void {
    this.renderFn = null;
  }
}
