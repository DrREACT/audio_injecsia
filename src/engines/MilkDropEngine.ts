import butterchurnPkg from 'butterchurn';
import milkdropConverterPkg from 'milkdrop-preset-converter';
import type { EngineDiagnostic } from '../types/visualizer';

type AnyRecord = Record<string, unknown>;

function resolveConvertPreset(): (milkText: string) => Record<string, unknown> {
  const mod = milkdropConverterPkg as unknown as {
    default?: { convertPreset?: (milkText: string) => Record<string, unknown> };
    convertPreset?: (milkText: string) => Record<string, unknown>;
  };
  if (typeof mod?.convertPreset === 'function') {
    return mod.convertPreset;
  }
  if (mod?.default && typeof mod.default.convertPreset === 'function') {
    return mod.default.convertPreset;
  }
  const winMod = (
    window as unknown as {
      milkdropPresetConverter?: { convertPreset?: (milkText: string) => Record<string, unknown> };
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
  if (trimmed.startsWith('{')) return false;
  return (
    /\[preset\d*\]/i.test(trimmed) ||
    /per_frame_\d+\s*=/i.test(trimmed) ||
    /fRating\s*=/i.test(trimmed) ||
    /warp_\d+\s*=/i.test(trimmed)
  );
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
    const parsed = JSON.parse(trimmed) as unknown;
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      throw new Error('JSON preset obyekti etibarsızdır.');
    }
    return { presetObj: parsed as AnyRecord, isIni: false };
  }

  if (isMilkIniText(trimmed)) {
    const convertFn = resolveConvertPreset();
    const converted = convertFn(trimmed);
    if (!converted || typeof converted !== 'object') {
      throw new Error('.milk INI faylı çevrilə bilmədi.');
    }
    return { presetObj: converted, isIni: true };
  }

  throw new Error('Dəstəklənən .milk INI və ya Butterchurn JSON formatı aşkarlanmadı.');
}

export function serializeMilkToIni(presetObj: AnyRecord, name: string): string {
  const baseVals = (presetObj.baseVals as AnyRecord | undefined) ?? {};
  const lines: string[] = [
    'MILKDROP_PRESET_VERSION=201',
    'PSVERSION=3',
    'PSVERSION_WARP=3',
    'PSVERSION_COMP=3',
    '[preset00]',
    `// Exported by AuraVis Studio: ${name}`,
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
  private visualizer: ReturnType<typeof butterchurnPkg.createVisualizer> | null = null;
  private connectedAudioNode: AudioNode | null = null;
  private currentPreset: AnyRecord | null = null;
  private width = 800;
  private height = 600;

  constructor(canvas: HTMLCanvasElement, audioContext: AudioContext, audioNode?: AudioNode | null) {
    this.canvas = canvas;
    this.width = Math.max(320, canvas.width || canvas.clientWidth || 800);
    this.height = Math.max(240, canvas.height || canvas.clientHeight || 600);

    const bc = resolveButterchurn();
    this.visualizer = bc.createVisualizer(audioContext, canvas, {
      width: this.width,
      height: this.height,
      pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
      textureRatio: 1,
    });

    if (audioNode) {
      this.connectAudio(audioNode);
    }
  }

  public connectAudio(audioNode: AudioNode): void {
    if (!this.visualizer) return;
    if (this.connectedAudioNode && this.connectedAudioNode !== audioNode) {
      try {
        this.visualizer.disconnectAudio(this.connectedAudioNode);
      } catch {
        // ignore if already disconnected
      }
    }
    this.visualizer.connectAudio(audioNode);
    this.connectedAudioNode = audioNode;
  }

  public resize(width: number, height: number): void {
    this.width = Math.max(240, Math.floor(width));
    this.height = Math.max(180, Math.floor(height));
    if (this.canvas.width !== this.width) this.canvas.width = this.width;
    if (this.canvas.height !== this.height) this.canvas.height = this.height;
    if (this.visualizer) {
      this.visualizer.setRendererSize(this.width, this.height);
    }
  }

  public loadFromSource(raw: string, blendTime = 0.8): EngineDiagnostic {
    if (!this.visualizer) {
      return { ok: false, message: 'Butterchurn vizualizatoru aktiv deyil.' };
    }
    try {
      const { presetObj } = parseMilkPresetSource(raw);
      this.visualizer.loadPreset(presetObj, blendTime);
      this.currentPreset = presetObj;
      return { ok: true, message: 'MilkDrop preseti uğurla yükləndi.' };
    } catch (err) {
      return {
        ok: false,
        message: err instanceof Error ? err.message : String(err),
      };
    }
  }

  public loadPresetObject(presetObj: AnyRecord, blendTime = 0.8): void {
    if (!this.visualizer) return;
    this.visualizer.loadPreset(presetObj, blendTime);
    this.currentPreset = presetObj;
  }

  public getCurrentPreset(): AnyRecord | null {
    return this.currentPreset;
  }

  public render(): void {
    if (this.visualizer) {
      this.visualizer.render();
    }
  }

  public dispose(): void {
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
