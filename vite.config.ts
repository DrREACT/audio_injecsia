import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

const AUDIO_EXTS = new Set(['.mp3', '.wav', '.ogg', '.flac', '.m4a', '.aac', '.opus', '.webm']);

function scanPublicAudioDir(rootDir: string): {fileName: string; title: string; url: string; fileSize: number}[] {
  if (!fs.existsSync(rootDir)) return [];
  const results: {fileName: string; title: string; url: string; fileSize: number}[] = [];
  const walk = (dir: string, relBase: string) => {
    const entries = fs.readdirSync(dir, {withFileTypes: true});
    for (const entry of entries) {
      if (entry.name.startsWith('.')) continue;
      const full = path.join(dir, entry.name);
      const rel = relBase ? `${relBase}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        walk(full, rel);
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name).toLowerCase();
        if (AUDIO_EXTS.has(ext)) {
          const stat = fs.statSync(full);
          const cleanTitle = entry.name
            .replace(/\.[^.]+$/, '')
            .replace(/[_-]+/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
          results.push({
            fileName: rel,
            title: cleanTitle || entry.name,
            url: `/audio/${rel.split('/').map(encodeURIComponent).join('/')}`,
            fileSize: stat.size,
          });
        }
      }
    }
  };
  walk(rootDir, '');
  results.sort((a, b) => a.title.localeCompare(b.title));
  return results;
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
        configureServer(server) {
          server.middlewares.use('/api/default-audio', (_req, res) => {
            const list = scanPublicAudioDir(path.resolve(__dirname, 'public/audio'));
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.setHeader('Cache-Control', 'no-store');
            res.end(JSON.stringify(list));
          });
        },
        configurePreviewServer(server) {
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
