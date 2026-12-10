import butterchurnPkg from 'butterchurn';
import milkdropConverterPkg from 'milkdrop-preset-converter';
import { ProjectMWasmRenderer } from './ProjectMWasmRenderer';
import type {
  EngineDiagnostic,
  MilkActiveBackend,
  MilkRendererMode,
} from '../types/visualizer';

type AnyRecord = Record<string, unknown>;
type ConvertPresetFn = (milkText: string) => AnyRecord | Promise<AnyRecord>;

function resolveConvertPreset(): ConvertPresetFn {
  const mod = milkdropConverterPkg as unknown as {
    default?: { convertPreset?: ConvertPresetFn };
    convertPreset?: ConvertPresetFn;
  };
  if (typeof mod?.convertPreset === 'function') {
    return mod.convertPreset;
  }
  if (mod?.default && typeof mod.default.convertPreset === 'function') {
    return mod.default.convertPreset;
  }
  const winMod = (
    window as unknown as {
      milkdropPresetConverter?: { convertPreset?: ConvertPresetFn };
    }
  ).milkdropPresetConverter;
  if (winMod && typeof winMod.convertPreset === 'function') {
    return winMod.convertPreset;
  }
  throw new Error('milkdrop-preset-converter yüklənmədi.');
}

function resolveButterchurn() {
  const mod = butterchurnPkg as unknown as {
    default?: { createVisualizer?: unknown };
    createVisualizer?: unknown;
  };
  if (typeof mod?.createVisualizer === 'function') {
    return mod as typeof butterchurnPkg;
  }
  if (mod?.default && typeof mod.default.createVisualizer === 'function') {
    return mod.default as typeof butterchurnPkg;
  }
  const winBc = (window as unknown as { butterchurn?: typeof butterchurnPkg }).butterchurn;
  if (winBc && typeof winBc.createVisualizer === 'function') {
    return winBc;
  }
  throw new Error('Butterchurn mühərriki tapılmadı.');
}

export function isMilkIniText(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith('{')) return false;
  return (
    /\[preset\d*\]/i.test(trimmed) ||
    /per_frame_\d+\s*=/i.test(trimmed) ||
    /fRating\s*=/i.test(trimmed) ||
    /warp_\d+\s*=/i.test(trimmed) ||
    /comp_\d+\s*=/i.test(trimmed) ||
    /PSVERSION\s*=/i.test(trimmed) ||
    /wavecode_\d+_/i.test(trimmed)
  );
}

export function hasPowerampBarsKeys(raw: string): boolean {
  return /^\s*bars_[a-z0-9_]+\s*=/im.test(raw);
}

export function hasMilkHlslShaders(raw: string): boolean {
  return /^\s*(warp_\d+|comp_\d+|PSVERSION_WARP|PSVERSION_COMP)\s*=/im.test(raw);
}

export function resolveMilkBackend(raw: string, mode: MilkRendererMode): MilkActiveBackend {
  if (mode === 'butterchurn') return 'butterchurn';
  if (isMilkIniText(raw)) return 'projectm';
  return 'butterchurn';
}

export function parseMilkJsonSync(raw: string): AnyRecord {
  const trimmed = raw.trim();
  if (!trimmed.startsWith('{')) {
    throw new Error('Butterchurn JSON formatı gözlənilirdi.');
  }
  const parsed = JSON.parse(trimmed) as unknown;
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error('JSON preset obyekti etibarsızdır.');
  }
  return parsed as AnyRecord;
}

export async function parseMilkPresetSourceAsync(raw: string): Promise<{
  presetObj: AnyRecord;
  isIni: boolean;
}> {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error('Preset kodu boşdur.');
  }

  if (trimmed.startsWith('{')) {
    return { presetObj: parseMilkJsonSync(trimmed), isIni: false };
  }

  if (isMilkIniText(trimmed)) {
    const convertFn = resolveConvertPreset();
    const converted = await Promise.resolve(convertFn(trimmed));
    if (!converted || typeof converted !== 'object') {
      throw new Error('.milk INI faylı çevrilə bilmədi.');
    }
    return { presetObj: converted, isIni: true };
  }

  throw new Error('Dəstəklənən .milk INI və ya Butterchurn JSON formatı aşkarlanmadı.');
}

export function parseMilkPresetSource(raw: string): {
  presetObj: AnyRecord;
  isIni: boolean;
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error('Preset kodu boşdur.');
  }
  if (trimmed.startsWith('{')) {
    return { presetObj: parseMilkJsonSync(trimmed), isIni: false };
  }
  throw new Error('.milk INI çevrilməsi asinxrondur (parseMilkPresetSourceAsync istifadə edin).');
}

export function serializeMilkToIni(presetObj: AnyRecord, name: string): string {
  const baseVals = (presetObj.baseVals as AnyRecord | undefined) ?? {};
  const lines: string[] = [
    'MILKDROP_PRESET_VERSION=201',
    'PSVERSION=3',
    'PSVERSION_WARP=3',
    'PSVERSION_COMP=3',
    '[preset00]',
    `// Exported by Audio INJECSIA: ${name}`,
  ];

  for (const [k, v] of Object.entries(baseVals)) {
    if (typeof v === 'number' || typeof v === 'boolean' || typeof v === 'string') {
      lines.push(`${k}=${typeof v === 'boolean' ? (v ? 1 : 0) : v}`);
    }
  }

  const pushEquationBlock = (prefix: string, eqText: unknown) => {
    if (typeof eqText !== 'string' || !eqText.trim()) return;
    const eqLines = eqText
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    eqLines.forEach((line, idx) => {
      lines.push(`${prefix}_${idx + 1}=${line}`);
    });
  };

  pushEquationBlock('per_frame', presetObj.frame_eqs_str);
  pushEquationBlock('per_pixel', presetObj.pixel_eqs_str);
  pushEquationBlock('per_frame_init', presetObj.init_eqs_str);

  return lines.join('\n');
}

export class MilkDropEngine {
  private canvas: HTMLCanvasElement;
  private audioContext: AudioContext;
  private preferredBackend: MilkActiveBackend;
  private visualizer: ReturnType<typeof butterchurnPkg.createVisualizer> | null = null;
  private projectM: ProjectMWasmRenderer | null = null;
  private connectedAudioNode: AudioNode | null = null;
  private currentPreset: AnyRecord | null = null;
  private width = 800;
  private height = 600;
  private disposed = false;
  private loadSeq = 0;

  constructor(
    canvas: HTMLCanvasElement,
    audioContext: AudioContext,
    audioNode?: AudioNode | null,
    backend: MilkActiveBackend = 'butterchurn'
  ) {
    this.canvas = canvas;
    this.audioContext = audioContext;
    this.preferredBackend = backend;
    this.width = Math.max(320, canvas.width || canvas.clientWidth || 800);
    this.height = Math.max(240, canvas.height || canvas.clientHeight || 600);
    this.connectedAudioNode = audioNode ?? null;

    if (backend === 'projectm') {
      this.projectM = new ProjectMWasmRenderer(this.canvas, this.width, this.height);
    } else {
      this.initButterchurn();
    }
  }

  private initButterchurn(): void {
    if (this.visualizer || this.disposed) return;
    const bc = resolveButterchurn();
    this.visualizer = bc.createVisualizer(this.audioContext, this.canvas, {
      width: this.width,
      height: this.height,
      pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
      textureRatio: 1,
    });
    if (this.connectedAudioNode) {
      this.visualizer.connectAudio(this.connectedAudioNode);
    }
  }

  public getActiveBackend(): MilkActiveBackend {
    if (this.visualizer) return 'butterchurn';
    return this.preferredBackend;
  }

  public connectAudio(audioNode: AudioNode): void {
    if (this.visualizer && this.connectedAudioNode && this.connectedAudioNode !== audioNode) {
      try {
        this.visualizer.disconnectAudio(this.connectedAudioNode);
      } catch {
        // ignore if already disconnected
      }
    }
    this.connectedAudioNode = audioNode;
    if (this.visualizer) {
      this.visualizer.connectAudio(audioNode);
    }
  }

  public resize(width: number, height: number): void {
    this.width = Math.max(240, Math.floor(width));
    this.height = Math.max(180, Math.floor(height));
    if (this.projectM) {
      this.projectM.resize(this.width, this.height);
      return;
    }
    if (this.canvas.width !== this.width) this.canvas.width = this.width;
    if (this.canvas.height !== this.height) this.canvas.height = this.height;
    if (this.visualizer) {
      this.visualizer.setRendererSize(this.width, this.height);
    }
  }

  public async loadFromSourceAsync(raw: string, blendTime = 0.8): Promise<EngineDiagnostic> {
    const seq = ++this.loadSeq;
    const trimmed = raw.trim();
    if (!trimmed) {
      return { ok: false, message: 'Preset kodu boşdur.' };
    }

    if (this.preferredBackend === 'projectm' && isMilkIniText(trimmed)) {
      try {
        if (!this.projectM) {
          this.projectM = new ProjectMWasmRenderer(this.canvas, this.width, this.height);
        }
        await this.projectM.init();
        if (this.disposed || seq !== this.loadSeq) {
          return { ok: true, message: 'Sorğu yeniləndi.' };
        }
        this.projectM.resize(this.width, this.height);
        const result = this.projectM.loadPresetText(trimmed);
        this.currentPreset = null;

        const notes: string[] = [];
        if (hasPowerampBarsKeys(trimmed)) {
          notes.push('Poweramp bars_* açarları ProjectM standartında nəzərə alınmır');
        }
        if (result.warning) {
          notes.push(result.warning);
        }

        const baseMsg = hasMilkHlslShaders(trimmed)
          ? 'ProjectM v4.1.8 WASM (.milk + HLSL shader) aktivdir.'
          : 'ProjectM v4.1.8 WASM (.milk) aktivdir.';

        return {
          ok: true,
          message: notes.length > 0 ? `${baseMsg} (${notes.join('; ')})` : baseMsg,
        };
      } catch (pmErr) {
        if (this.disposed || seq !== this.loadSeq) {
          return { ok: true, message: 'Sorğu yeniləndi.' };
        }
        // Dispose failed ProjectM attempt and fall back to Butterchurn converter if possible
        this.projectM?.dispose();
        this.projectM = null;
        try {
          this.initButterchurn();
          const { presetObj } = await parseMilkPresetSourceAsync(trimmed);
          if (this.disposed || seq !== this.loadSeq) {
            return { ok: true, message: 'Sorğu yeniləndi.' };
          }
          if (!this.visualizer) {
            return { ok: false, message: 'Vizualizator başlatıla bilmədi.' };
          }
          this.visualizer.loadPreset(presetObj, blendTime);
          this.currentPreset = presetObj;
          const pmReason = pmErr instanceof Error ? pmErr.message : String(pmErr);
          return {
            ok: true,
            message: `ProjectM WASM əvəzinə Butterchurn fallback aktivdir (${pmReason}).`,
          };
        } catch (bcErr) {
          return {
            ok: false,
            message: bcErr instanceof Error ? bcErr.message : String(bcErr),
          };
        }
      }
    }

    try {
      this.initButterchurn();
      const { presetObj, isIni } = await parseMilkPresetSourceAsync(trimmed);
      if (this.disposed || seq !== this.loadSeq) {
        return { ok: true, message: 'Sorğu yeniləndi.' };
      }
      if (!this.visualizer) {
        return { ok: false, message: 'Butterchurn vizualizatoru aktiv deyil.' };
      }
      this.visualizer.loadPreset(presetObj, blendTime);
      this.currentPreset = presetObj;
      return {
        ok: true,
        message: isIni
          ? 'MilkDrop .milk preseti Butterchurn çeviricisi ilə yükləndi.'
          : 'Butterchurn WebGL2 preseti aktivdir.',
      };
    } catch (err) {
      return {
        ok: false,
        message: err instanceof Error ? err.message : String(err),
      };
    }
  }

  public loadPresetObject(presetObj: AnyRecord, blendTime = 0.8): void {
    ++this.loadSeq;
    this.initButterchurn();
    if (!this.visualizer || this.disposed) return;
    this.visualizer.loadPreset(presetObj, blendTime);
    this.currentPreset = presetObj;
  }

  public getCurrentPreset(): AnyRecord | null {
    return this.currentPreset;
  }

  public render(monoPcm?: Float32Array): void {
    if (this.disposed) return;
    if (this.visualizer) {
      this.visualizer.render();
      return;
    }
    if (this.projectM && this.projectM.isReady()) {
      this.projectM.render(monoPcm);
    }
  }

  public dispose(): void {
    this.disposed = true;
    ++this.loadSeq;
    if (this.projectM) {
      this.projectM.dispose();
      this.projectM = null;
    }
    if (this.visualizer && this.connectedAudioNode) {
      try {
        this.visualizer.disconnectAudio(this.connectedAudioNode);
      } catch {
        // ignore
      }
    }
    this.connectedAudioNode = null;
    this.visualizer = null;
  }
}
