const PROJECTM_JS_URL = '/wasm/projectm/koel_projectm.js';
const PROJECTM_WASM_URL = '/wasm/projectm/koel_projectm.wasm';
const PROJECTM_PCM_SAMPLES = 576;

interface ProjectMWasmModule {
  HEAPF32: Float32Array;
  _malloc: (bytes: number) => number;
  _free: (ptr: number) => void;
  cwrap: <T extends (...args: never[]) => unknown>(
    ident: string,
    returnType: string | null,
    argTypes: string[]
  ) => T;
}

type KoelProjectMFactory = (moduleArg?: {
  wasmBinary?: ArrayBuffer;
  locateFile?: (path: string) => string;
  print?: (text: string) => void;
  printErr?: (text: string) => void;
}) => Promise<ProjectMWasmModule>;

let scriptLoadPromise: Promise<KoelProjectMFactory> | null = null;
let cachedWasmBinaryPromise: Promise<ArrayBuffer> | null = null;
let activeInitQueue: Promise<unknown> = Promise.resolve();
let nextCanvasDomSeq = 1;

function loadProjectMScript(): Promise<KoelProjectMFactory> {
  const win = window as unknown as { KoelProjectM?: KoelProjectMFactory };
  if (typeof win.KoelProjectM === 'function') {
    return Promise.resolve(win.KoelProjectM);
  }
  if (scriptLoadPromise) {
    return scriptLoadPromise;
  }
  scriptLoadPromise = new Promise<KoelProjectMFactory>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = PROJECTM_JS_URL;
    script.async = true;
    script.onload = () => {
      if (typeof win.KoelProjectM === 'function') {
        resolve(win.KoelProjectM);
      } else {
        scriptLoadPromise = null;
        reject(new Error('KoelProjectM factory script içində tapılmadı.'));
      }
    };
    script.onerror = () => {
      scriptLoadPromise = null;
      reject(new Error('ProjectM WASM skripti yüklənə bilmədi.'));
    };
    document.head.appendChild(script);
  });
  return scriptLoadPromise;
}

function fetchProjectMWasmBinary(): Promise<ArrayBuffer> {
  if (!cachedWasmBinaryPromise) {
    cachedWasmBinaryPromise = fetch(PROJECTM_WASM_URL).then((res) => {
      if (!res.ok) {
        throw new Error(`ProjectM WASM yüklənmədi (HTTP ${res.status}).`);
      }
      return res.arrayBuffer();
    }).catch((err) => {
      cachedWasmBinaryPromise = null;
      throw err;
    });
  }
  return cachedWasmBinaryPromise;
}

function patchPreserveDrawingBuffer(canvas: HTMLCanvasElement): void {
  const marked = canvas as HTMLCanvasElement & { __injecsiaPreservePatched?: boolean };
  if (marked.__injecsiaPreservePatched) return;
  marked.__injecsiaPreservePatched = true;
  const origGetContext = canvas.getContext.bind(canvas);
  (canvas as unknown as { getContext: (...args: unknown[]) => unknown }).getContext = (
    contextId: unknown,
    attrs?: unknown
  ) => {
    if (contextId === 'webgl2' || contextId === 'webgl' || contextId === 'experimental-webgl') {
      const merged = {
        ...(typeof attrs === 'object' && attrs !== null ? (attrs as Record<string, unknown>) : {}),
        preserveDrawingBuffer: true,
      };
      return origGetContext(contextId as 'webgl2', merged as WebGLContextAttributes);
    }
    return origGetContext(contextId as string, attrs as never);
  };
}

export class ProjectMWasmRenderer {
  private canvas: HTMLCanvasElement;
  private mod: ProjectMWasmModule | null = null;
  private pcmPtr = 0;
  private initialized = false;
  private disposed = false;
  private width = 800;
  private height = 600;
  private stderrLines: string[] = [];

  private fnInit: ((selector: string, w: number, h: number) => number) | null = null;
  private fnLoadPreset: ((presetText: string) => void) | null = null;
  private fnAddPcm: ((ptr: number, sampleCount: number) => void) | null = null;
  private fnRender: (() => void) | null = null;
  private fnDestroy: (() => void) | null = null;
  private fnResize: ((w: number, h: number) => void) | null = null;

  constructor(canvas: HTMLCanvasElement, width: number, height: number) {
    this.canvas = canvas;
    this.width = Math.max(240, Math.floor(width));
    this.height = Math.max(180, Math.floor(height));
    if (!this.canvas.id) {
      this.canvas.id = `injecsia-projectm-canvas-${nextCanvasDomSeq++}`;
    }
    patchPreserveDrawingBuffer(this.canvas);
  }

  public async init(): Promise<void> {
    if (this.disposed || this.initialized) return;

    const runInit = async () => {
      if (this.disposed || this.initialized) return;
      const [factory, wasmBytes] = await Promise.all([
        loadProjectMScript(),
        fetchProjectMWasmBinary(),
      ]);
      if (this.disposed) return;

      const mod = await factory({
        wasmBinary: wasmBytes.slice(0),
        locateFile: (file: string) => (file.endsWith('.wasm') ? PROJECTM_WASM_URL : file),
        printErr: (text: string) => {
          if (text && this.stderrLines.length < 24) {
            this.stderrLines.push(text);
          }
        },
      });

      if (this.disposed) return;

      const fnInit = mod.cwrap<(sel: string, w: number, h: number) => number>(
        'koel_projectm_init',
        'number',
        ['string', 'number', 'number']
      );
      const fnLoadPreset = mod.cwrap<(data: string) => void>(
        'koel_projectm_load_preset',
        null,
        ['string']
      );
      const fnAddPcm = mod.cwrap<(ptr: number, count: number) => void>(
        'koel_projectm_add_pcm',
        null,
        ['number', 'number']
      );
      const fnRender = mod.cwrap<() => void>('koel_projectm_render', null, []);
      const fnDestroy = mod.cwrap<() => void>('koel_projectm_destroy', null, []);
      const fnResize = mod.cwrap<(w: number, h: number) => void>(
        'koel_projectm_resize',
        null,
        ['number', 'number']
      );

      this.stderrLines = [];
      const selector = `#${this.canvas.id}`;
      const status = fnInit(selector, this.width, this.height);
      if (status !== 0) {
        try {
          fnDestroy();
        } catch {
          // ignore cleanup on failed init
        }
        throw new Error(
          `ProjectM WASM WebGL2 başlatıla bilmədi (kod: ${status}).`
        );
      }

      if (this.disposed) {
        try {
          fnDestroy();
        } catch {
          // ignore
        }
        return;
      }

      this.mod = mod;
      this.pcmPtr = mod._malloc(PROJECTM_PCM_SAMPLES * Float32Array.BYTES_PER_ELEMENT);
      this.fnInit = fnInit;
      this.fnLoadPreset = fnLoadPreset;
      this.fnAddPcm = fnAddPcm;
      this.fnRender = fnRender;
      this.fnDestroy = fnDestroy;
      this.fnResize = fnResize;
      this.initialized = true;
    };

    const next = activeInitQueue.then(runInit, runInit);
    activeInitQueue = next.catch(() => undefined);
    return next;
  }

  public isReady(): boolean {
    return this.initialized && !this.disposed;
  }

  public loadPresetText(milkIniText: string): { ok: boolean; warning?: string } {
    if (!this.initialized || this.disposed || !this.fnLoadPreset) {
      throw new Error('ProjectM WASM mühərriki hələ hazır deyil.');
    }
    this.stderrLines = [];
    this.fnLoadPreset(milkIniText);
    const shaderErr = this.stderrLines.find((line) =>
      /error|syntax|failed|cannot/i.test(line)
    );
    return shaderErr ? { ok: true, warning: shaderErr } : { ok: true };
  }

  public resize(width: number, height: number): void {
    this.width = Math.max(240, Math.floor(width));
    this.height = Math.max(180, Math.floor(height));
    if (this.canvas.width !== this.width) this.canvas.width = this.width;
    if (this.canvas.height !== this.height) this.canvas.height = this.height;
    if (this.initialized && !this.disposed && this.fnResize) {
      this.fnResize(this.width, this.height);
    }
  }

  public render(pcmSamples?: Float32Array): void {
    if (!this.initialized || this.disposed || !this.mod || !this.fnRender) return;
    if (this.fnAddPcm && this.pcmPtr && pcmSamples && pcmSamples.length > 0) {
      const count = Math.min(PROJECTM_PCM_SAMPLES, pcmSamples.length);
      const heapOffset = this.pcmPtr >> 2;
      this.mod.HEAPF32.set(
        count === pcmSamples.length ? pcmSamples : pcmSamples.subarray(0, count),
        heapOffset
      );
      this.fnAddPcm(this.pcmPtr, count);
    }
    this.fnRender();
  }

  public dispose(): void {
    this.disposed = true;
    const mod = this.mod;
    const ptr = this.pcmPtr;
    const destroyFn = this.fnDestroy;
    this.initialized = false;
    this.mod = null;
    this.pcmPtr = 0;
    this.fnInit = null;
    this.fnLoadPreset = null;
    this.fnAddPcm = null;
    this.fnRender = null;
    this.fnDestroy = null;
    this.fnResize = null;
    if (mod && ptr) {
      try {
        mod._free(ptr);
      } catch {
        // ignore
      }
    }
    if (destroyFn) {
      try {
        destroyFn();
      } catch {
        // ignore
      }
    }
  }
}
