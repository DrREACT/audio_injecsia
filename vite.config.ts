import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

const VIRTUAL_AUDIO_MANIFEST_ID = 'virtual:default-audio-manifest';
const RESOLVED_VIRTUAL_AUDIO_MANIFEST_ID = `\0${VIRTUAL_AUDIO_MANIFEST_ID}`;
const VIRTUAL_VISUAL_MANIFEST_ID = 'virtual:default-visual-manifest';
const RESOLVED_VIRTUAL_VISUAL_MANIFEST_ID = `\0${VIRTUAL_VISUAL_MANIFEST_ID}`;

type VisualEngineFolder =
  | 'milkdrop'
  | 'glsl'
  | 'classic'
  | 'spatial3d'
  | 'script'
  | 'wavesurfer'
  | 'audiomotion';

type VisualPresetFormat =
  | 'milk'
  | 'butterchurn-json'
  | 'glsl'
  | 'classic-json'
  | 'spatial3d-json'
  | 'js-script'
  | 'wavesurfer-json'
  | 'audiomotion-json';

interface ScannedVisualEntry {
  id: string;
  fileName: string;
  name: string;
  engine: VisualEngineFolder;
  format: VisualPresetFormat;
  originTag: string;
  description: string;
  url: string;
  fileSize: number;
}

const VISUAL_ENGINE_FOLDERS: VisualEngineFolder[] = [
  'milkdrop',
  'glsl',
  'classic',
  'spatial3d',
  'script',
  'wavesurfer',
  'audiomotion',
];

const CURATED_VISUAL_META: Record<
  string,
  {name?: string; originTag?: string; description?: string}
> = {
  'milkdrop/Glacial_Spectrum.milk': {
    name: 'Poweramp / MilkDrop2 HLSL — Glacial Spectrum (PS3)',
    originTag: 'Poweramp / MilkDrop2 HLSL (ProjectM WASM)',
    description:
      'PSVERSION=3 HLSL warp və comp şaderləri ilə ProjectM v4.1.8 WASM mühərrikində işləyən orijinal .milk preseti.',
  },
  'milkdrop/Neon_Spiral.milk': {
    name: 'Classic .milk INI — Neon Spiral',
    originTag: '.milk INI (Winamp/Poweramp)',
    description: 'Birbaşa Winamp / Poweramp .milk INI sintaksisi ilə redaktə oluna bilən preset.',
  },
};

function cleanVisualTitle(rawFileName: string): string {
  return rawFileName
    .replace(/\.(milk\.json|vis\.json|3d\.json|ws\.json|am\.json|viz\.js|milk|glsl|frag|fs|shader|json|js|vis|ini)$/i, '')
    .replace(/[_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function classifyVisualEntry(
  engine: VisualEngineFolder,
  relFile: string
): {format: VisualPresetFormat; originTag: string; description: string} | null {
  const lower = relFile.toLowerCase();
  if (engine === 'milkdrop') {
    if (lower.endsWith('.milk')) {
      return {
        format: 'milk',
        originTag: '.milk INI / HLSL (ProjectM WASM)',
        description: 'Winamp / Poweramp / ProjectM WASM .milk vizualizasiya preseti.',
      };
    }
    if (lower.endsWith('.milk.json') || lower.endsWith('.json')) {
      return {
        format: 'butterchurn-json',
        originTag: 'MilkDrop / Butterchurn',
        description: 'Butterchurn WebGL2 mühərriki ilə işləyən MilkDrop JSON preseti.',
      };
    }
    return null;
  }
  if (engine === 'glsl') {
    if (/\.(glsl|frag|fs|shader|txt)$/.test(lower)) {
      return {
        format: 'glsl',
        originTag: 'GLSL Fragment Shader',
        description: 'Shadertoy uyğun iChannel0 FFT teksturalı WebGL2 fragment shader.',
      };
    }
    return null;
  }
  if (engine === 'classic') {
    if (/\.(vis\.json|json|vis|ini)$/.test(lower)) {
      return {
        format: 'classic-json',
        originTag: 'Classic Player Style',
        description: 'Winamp / AIMP / jetAudio / Poweramp / Ossiloskop klassik 2D spektr preseti.',
      };
    }
    return null;
  }
  if (engine === 'spatial3d') {
    if (/\.(3d\.json|json)$/.test(lower)) {
      return {
        format: 'spatial3d-json',
        originTag: '3D Spatial Engine',
        description: '3D perspektiv topoqrafik sahə və hissəcik vizualizasiyası.',
      };
    }
    return null;
  }
  if (engine === 'script') {
    if (/\.(viz\.js|js)$/.test(lower)) {
      return {
        format: 'js-script',
        originTag: 'Canvas2D JS Script',
        description: 'Real-vaxt JavaScript Canvas2D vizualizasiya skripti.',
      };
    }
    return null;
  }
  if (engine === 'wavesurfer') {
    if (/\.(ws\.json|json)$/.test(lower)) {
      return {
        format: 'wavesurfer-json',
        originTag: 'WaveSurfer.js Engine',
        description: 'WaveSurfer.js audio dalğa forması və canlı spektr örtüyü.',
      };
    }
    return null;
  }
  if (engine === 'audiomotion') {
    if (/\.(am\.json|json)$/.test(lower)) {
      return {
        format: 'audiomotion-json',
        originTag: 'AudioMotion-Analyzer',
        description: 'AudioMotion-Analyzer real-vaxt yüksək dəqiqlikli spektr analizatoru.',
      };
    }
    return null;
  }
  return null;
}

function scanPublicVisualsDir(rootDir: string): ScannedVisualEntry[] {
  if (!fs.existsSync(rootDir)) return [];
  const entries: ScannedVisualEntry[] = [];

  for (const engine of VISUAL_ENGINE_FOLDERS) {
    const engDir = path.join(rootDir, engine);
    if (!fs.existsSync(engDir)) continue;
    const walk = (dir: string, relBase: string) => {
      let items: fs.Dirent[];
      try {
        items = fs.readdirSync(dir, {withFileTypes: true});
      } catch {
        return;
      }
      for (const item of items) {
        if (item.name.startsWith('.') || item.name.toLowerCase() === 'thumbs.db') continue;
        const full = path.join(dir, item.name);
        const rel = relBase ? `${relBase}/${item.name}` : item.name;
        if (item.isDirectory()) {
          walk(full, rel);
          continue;
        }
        if (!item.isFile()) continue;
        const meta = classifyVisualEntry(engine, rel);
        if (!meta) continue;
        let stat: fs.Stats;
        try {
          stat = fs.statSync(full);
        } catch {
          continue;
        }
        if (stat.size <= 0) continue;
        const key = `${engine}/${rel}`;
        const curated = CURATED_VISUAL_META[key] || {};
        let friendlyName = curated.name || cleanVisualTitle(item.name) || item.name;
        if (meta.format === 'classic-json' || meta.format === 'spatial3d-json' || meta.format === 'wavesurfer-json' || meta.format === 'audiomotion-json') {
          try {
            const raw = fs.readFileSync(full, 'utf-8');
            const parsed = JSON.parse(raw) as {name?: unknown};
            if (typeof parsed.name === 'string' && parsed.name.trim()) {
              friendlyName = parsed.name.trim();
            }
          } catch {
            // keep cleaned filename
          }
        }
        entries.push({
          id: `fs-${engine}-${rel.replace(/[^a-zA-Z0-9_-]+/g, '_').toLowerCase()}`,
          fileName: rel,
          name: friendlyName,
          engine,
          format: meta.format,
          originTag: curated.originTag || meta.originTag,
          description: curated.description || meta.description,
          url: `/visuals/${engine}/${rel.split('/').map(encodeURIComponent).join('/')}`,
          fileSize: stat.size,
        });
      }
    };
    walk(engDir, '');
  }

  // Prioritize HLSL/INI .milk, then non-butterchurn curated engines, then Butterchurn presets alphabetically
  const rank = (e: ScannedVisualEntry): number => {
    if (e.format === 'milk' && e.fileName.includes('Glacial')) return 0;
    if (e.format === 'milk') return 1;
    if (e.engine === 'audiomotion') return 2;
    if (e.engine === 'wavesurfer') return 3;
    if (e.engine === 'classic') return 4;
    if (e.engine === 'glsl') return 5;
    if (e.engine === 'spatial3d') return 6;
    if (e.engine === 'script') return 7;
    return 8;
  };
  entries.sort((a, b) => {
    const rDiff = rank(a) - rank(b);
    if (rDiff !== 0) return rDiff;
    return a.name.localeCompare(b.name);
  });
  return entries;
}

function attachVisualMimeMiddleware(
  middlewares: {use: (route: string, fn: (req: any, res: any, next: () => void) => void) => void}
): void {
  middlewares.use('/visuals', (req, res, next) => {
    const urlPath = (req.url || '').split('?')[0].toLowerCase();
    if (urlPath.endsWith('.json')) {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
    } else if (urlPath.endsWith('.js')) {
      res.setHeader('Content-Type', 'text/javascript; charset=utf-8');
    } else if (/\.(milk|glsl|frag|fs|shader|vis|ini|txt)$/.test(urlPath)) {
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    }
    next();
  });
}

const NON_AUDIO_EXTS = new Set([
  '.json',
  '.txt',
  '.md',
  '.yml',
  '.yaml',
  '.xml',
  '.html',
  '.htm',
  '.css',
  '.js',
  '.ts',
  '.tsx',
  '.jsx',
  '.map',
  '.jpg',
  '.jpeg',
  '.png',
  '.gif',
  '.webp',
  '.svg',
  '.ico',
  '.bmp',
  '.lrc',
  '.srt',
  '.vtt',
  '.cue',
  '.nfo',
  '.log',
  '.pdf',
  '.zip',
  '.rar',
  '.7z',
  '.tar',
  '.gz',
]);

const AUDIO_MIME_MAP: Record<string, string> = {
  '.mp3': 'audio/mpeg',
  '.mp2': 'audio/mpeg',
  '.mp1': 'audio/mpeg',
  '.mpga': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.wave': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.oga': 'audio/ogg',
  '.ogx': 'application/ogg',
  '.opus': 'audio/opus',
  '.flac': 'audio/flac',
  '.m4a': 'audio/mp4',
  '.m4b': 'audio/mp4',
  '.m4p': 'audio/mp4',
  '.m4r': 'audio/mp4',
  '.mp4': 'audio/mp4',
  '.aac': 'audio/aac',
  '.adts': 'audio/aac',
  '.webm': 'audio/webm',
  '.weba': 'audio/webm',
  '.aif': 'audio/aiff',
  '.aiff': 'audio/aiff',
  '.aifc': 'audio/aiff',
  '.wma': 'audio/x-ms-wma',
  '.mka': 'audio/x-matroska',
  '.amr': 'audio/amr',
  '.3gp': 'audio/3gpp',
  '.3g2': 'audio/3gpp2',
  '.caf': 'audio/x-caf',
  '.au': 'audio/basic',
  '.snd': 'audio/basic',
  '.wv': 'audio/wavpack',
  '.ape': 'audio/x-ape',
  '.mpc': 'audio/x-musepack',
  '.ac3': 'audio/ac3',
  '.dts': 'audio/vnd.dts',
  '.mid': 'audio/midi',
  '.midi': 'audio/midi',
};

interface ScannedAudioEntry {
  fileName: string;
  title: string;
  url: string;
  fileSize: number;
  format: string;
}

function scanPublicAudioDir(rootDir: string): ScannedAudioEntry[] {
  if (!fs.existsSync(rootDir)) return [];
  const results: ScannedAudioEntry[] = [];
  const walk = (dir: string, relBase: string) => {
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(dir, {withFileTypes: true});
    } catch {
      return;
    }
    for (const entry of entries) {
      if (entry.name.startsWith('.') || entry.name.toLowerCase() === 'thumbs.db') continue;
      const full = path.join(dir, entry.name);
      const rel = relBase ? `${relBase}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        walk(full, rel);
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name).toLowerCase();
        if (NON_AUDIO_EXTS.has(ext)) continue;
        let stat: fs.Stats;
        try {
          stat = fs.statSync(full);
        } catch {
          continue;
        }
        if (stat.size <= 0) continue;
        const cleanTitle = entry.name
          .replace(/\.[^.]+$/, '')
          .replace(/[_]+/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();
        results.push({
          fileName: rel,
          title: cleanTitle || entry.name,
          url: `/audio/${rel.split('/').map(encodeURIComponent).join('/')}`,
          fileSize: stat.size,
          format: ext ? ext.slice(1).toUpperCase() : 'AUDIO',
        });
      }
    }
  };
  walk(rootDir, '');
  results.sort((a, b) => a.title.localeCompare(b.title));
  return results;
}

function attachAudioMimeMiddleware(
  middlewares: {use: (route: string, fn: (req: any, res: any, next: () => void) => void) => void}
): void {
  middlewares.use('/audio', (req, res, next) => {
    const urlPath = (req.url || '').split('?')[0];
    let decoded = urlPath;
    try {
      decoded = decodeURIComponent(urlPath);
    } catch {
      // keep raw path
    }
    const ext = path.extname(decoded).toLowerCase();
    const audioMime = AUDIO_MIME_MAP[ext];
    if (audioMime) {
      const origWriteHead = res.writeHead.bind(res);
      res.writeHead = (statusCode: number, ...rest: unknown[]) => {
        const headerArgIndex =
          typeof rest[0] === 'string' ? (typeof rest[1] === 'object' && rest[1] !== null ? 1 : -1) : typeof rest[0] === 'object' && rest[0] !== null ? 0 : -1;
        if (headerArgIndex >= 0) {
          const hdrs = {...(rest[headerArgIndex] as Record<string, string>)};
          const ctKey = Object.keys(hdrs).find((k) => k.toLowerCase() === 'content-type');
          const ctVal = ctKey ? String(hdrs[ctKey]).toLowerCase() : '';
          if (!ctKey || ctVal === 'application/octet-stream') {
            if (ctKey && ctKey !== 'Content-Type') {
              delete hdrs[ctKey];
            }
            hdrs['Content-Type'] = audioMime;
            rest[headerArgIndex] = hdrs;
          }
        } else {
          const currentCt = String(res.getHeader('content-type') || '').toLowerCase();
          if (!currentCt || currentCt === 'application/octet-stream') {
            res.setHeader('Content-Type', audioMime);
          }
        }
        return origWriteHead(statusCode, ...rest);
      };
    }
    next();
  });
}

function attachProjectmWasmMiddleware(
  middlewares: {use: (route: string, fn: (req: any, res: any, next: () => void) => void) => void},
  pkgDistDir: string
): void {
  middlewares.use('/wasm/projectm', (req, res, next) => {
    const cleanUrl = (req.url || '').split('?')[0];
    if (cleanUrl === '/koel_projectm.js' || cleanUrl === '/koel_projectm.wasm') {
      const target = path.join(pkgDistDir, cleanUrl.slice(1));
      if (fs.existsSync(target)) {
        const isWasm = cleanUrl.endsWith('.wasm');
        res.setHeader(
          'Content-Type',
          isWasm ? 'application/wasm' : 'application/javascript; charset=utf-8'
        );
        res.setHeader('Cache-Control', 'public, max-age=3600');
        fs.createReadStream(target).pipe(res);
        return;
      }
    }
    next();
  });
}

export default defineConfig(() => {
  const projectmDistDir = path.resolve(
    __dirname,
    'node_modules/@koel-project/projectm-wasm/dist'
  );

  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      {
        name: 'projectm-wasm-assets',
        configureServer(server) {
          attachProjectmWasmMiddleware(server.middlewares, projectmDistDir);
        },
        configurePreviewServer(server) {
          attachProjectmWasmMiddleware(server.middlewares, projectmDistDir);
        },
        closeBundle(error?: Error): void {
          if (error) return;
          const distDir = path.resolve(__dirname, 'dist');
          const targetDir = path.join(distDir, 'wasm/projectm');
          if (fs.existsSync(distDir) && fs.existsSync(projectmDistDir)) {
            fs.mkdirSync(targetDir, {recursive: true});
            for (const file of ['koel_projectm.js', 'koel_projectm.wasm']) {
              const srcFile = path.join(projectmDistDir, file);
              if (fs.existsSync(srcFile)) {
                fs.copyFileSync(srcFile, path.join(targetDir, file));
              }
            }
          }
        },
      },
      {
        name: 'default-audio-manifest',
        resolveId(id: string) {
          if (id === VIRTUAL_AUDIO_MANIFEST_ID) return RESOLVED_VIRTUAL_AUDIO_MANIFEST_ID;
          return undefined;
        },
        load(id: string) {
          if (id === RESOLVED_VIRTUAL_AUDIO_MANIFEST_ID) {
            const list = scanPublicAudioDir(path.resolve(__dirname, 'public/audio'));
            return `export const DEFAULT_AUDIO_MANIFEST = ${JSON.stringify(list)};`;
          }
          return undefined;
        },
        configureServer(server) {
          attachAudioMimeMiddleware(server.middlewares);
          server.middlewares.use('/api/default-audio', (_req, res) => {
            const list = scanPublicAudioDir(path.resolve(__dirname, 'public/audio'));
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.setHeader('Cache-Control', 'no-store');
            res.end(JSON.stringify(list));
          });
        },
        configurePreviewServer(server) {
          attachAudioMimeMiddleware(server.middlewares);
          server.middlewares.use('/api/default-audio', (_req, res) => {
            const list = scanPublicAudioDir(path.resolve(__dirname, 'public/audio'));
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.setHeader('Cache-Control', 'no-store');
            res.end(JSON.stringify(list));
          });
        },
        closeBundle(error?: Error): void {
          if (error) return;
          const audioDir = path.resolve(__dirname, 'public/audio');
          const distAudioDir = path.resolve(__dirname, 'dist/audio');
          const list = scanPublicAudioDir(audioDir);
          if (fs.existsSync(path.resolve(__dirname, 'dist'))) {
            fs.mkdirSync(distAudioDir, {recursive: true});
            fs.writeFileSync(
              path.join(distAudioDir, 'manifest.json'),
              JSON.stringify(list, null, 2),
              'utf-8'
            );
          }
        },
      },
      {
        name: 'default-visual-manifest',
        resolveId(id: string) {
          if (id === VIRTUAL_VISUAL_MANIFEST_ID) return RESOLVED_VIRTUAL_VISUAL_MANIFEST_ID;
          return undefined;
        },
        load(id: string) {
          if (id === RESOLVED_VIRTUAL_VISUAL_MANIFEST_ID) {
            const list = scanPublicVisualsDir(path.resolve(__dirname, 'public/visuals'));
            return `export const DEFAULT_VISUAL_MANIFEST = ${JSON.stringify(list)};`;
          }
          return undefined;
        },
        configureServer(server) {
          attachVisualMimeMiddleware(server.middlewares);
          server.middlewares.use('/api/visual-presets', (_req, res) => {
            const list = scanPublicVisualsDir(path.resolve(__dirname, 'public/visuals'));
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.setHeader('Cache-Control', 'no-store');
            res.end(JSON.stringify(list));
          });
        },
        configurePreviewServer(server) {
          attachVisualMimeMiddleware(server.middlewares);
          server.middlewares.use('/api/visual-presets', (_req, res) => {
            const list = scanPublicVisualsDir(path.resolve(__dirname, 'public/visuals'));
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.setHeader('Cache-Control', 'no-store');
            res.end(JSON.stringify(list));
          });
        },
        closeBundle(error?: Error): void {
          if (error) return;
          const visualsDir = path.resolve(__dirname, 'public/visuals');
          const distVisualsDir = path.resolve(__dirname, 'dist/visuals');
          const list = scanPublicVisualsDir(visualsDir);
          if (fs.existsSync(path.resolve(__dirname, 'dist'))) {
            fs.mkdirSync(distVisualsDir, {recursive: true});
            fs.writeFileSync(
              path.join(distVisualsDir, 'manifest.json'),
              JSON.stringify(list, null, 2),
              'utf-8'
            );
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
