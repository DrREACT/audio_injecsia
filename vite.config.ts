import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

const VIRTUAL_MANIFEST_ID = 'virtual:default-audio-manifest';
const RESOLVED_VIRTUAL_MANIFEST_ID = `\0${VIRTUAL_MANIFEST_ID}`;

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
    const entries = fs.readdirSync(dir, {withFileTypes: true});
    for (const entry of entries) {
      if (entry.name.startsWith('.') || entry.name.toLowerCase() === 'thumbs.db') continue;
      const full = path.join(dir, entry.name);
      const rel = relBase ? `${relBase}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        walk(full, rel);
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name).toLowerCase();
        if (NON_AUDIO_EXTS.has(ext)) continue;
        const stat = fs.statSync(full);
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
        const currentCt = String(res.getHeader('content-type') || '').toLowerCase();
        if (!currentCt || currentCt === 'application/octet-stream') {
          res.setHeader('Content-Type', audioMime);
        }
        return origWriteHead(statusCode, ...rest);
      };
    }
    next();
  });
}

export default defineConfig(() => {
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
        name: 'default-audio-manifest',
        resolveId(id: string) {
          if (id === VIRTUAL_MANIFEST_ID) return RESOLVED_VIRTUAL_MANIFEST_ID;
          return undefined;
        },
        load(id: string) {
          if (id === RESOLVED_VIRTUAL_MANIFEST_ID) {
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
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
