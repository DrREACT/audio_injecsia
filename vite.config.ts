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
  | 'audiomotion'
  | 'webvs'
  | 'react-audio-visualize'
  | 'wavejs'
  | 'libvisual'
  | 'glava'
  | 'vsxu'
  | 'magic'
  | 'vsdc'
  | 'renderforest'
  | 'winamp'
  | 'mediamonkey'
  | 'potplayer'
  | 'vlc';

type VisualPresetFormat =
  | 'milk'
  | 'butterchurn-json'
  | 'glsl'
  | 'classic-json'
  | 'spatial3d-json'
  | 'js-script'
  | 'wavesurfer-json'
  | 'audiomotion-json'
  | 'webvs-json'
  | 'rav-json'
  | 'wavejs-json'
  | 'libvisual-json'
  | 'glava-json'
  | 'vsxu-json'
  | 'magic-json'
  | 'vsdc-json'
  | 'renderforest-json'
  | 'winamp-json'
  | 'mediamonkey-json'
  | 'potplayer-json'
  | 'vlc-json';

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
  'webvs',
  'wavejs',
  'react-audio-visualize',
  'audiomotion',
  'wavesurfer',
  'glsl',
  'classic',
  'spatial3d',
  'script',
  'libvisual',
  'glava',
  'vsxu',
  'magic',
  'vsdc',
  'renderforest',
  'winamp',
  'mediamonkey',
  'potplayer',
  'vlc',
];

const CURATED_VISUAL_META: Record<
  string,
  {name?: string; originTag?: string; description?: string}
> = {
  'milkdrop/INJECSIA_v1_3_7.milk': {
    name: 'INJECSIA v1.3.7',
    originTag: '.milk INI / HLSL (Default Startup)',
    description:
      'Audio INJECSIA ilkin açılış vizualizasiya preseti (v1.3.7, PSVERSION=2).',
  },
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
    .replace(
      /\.(milk\.json|vis\.json|3d\.json|ws\.json|am\.json|webvs\.json|rav\.json|wavejs\.json|libvis\.json|glava\.json|vsxu\.json|magic\.json|vsdc\.json|rf\.json|winamp\.json|mm\.json|pot\.json|vlc\.json|viz\.js|milk|glsl|frag|fs|shader|json|js|vis|ini)$/i,
      ''
    )
    .replace(/[_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const SUITE_META: Record<
  string,
  {format: VisualPresetFormat; originTag: string; description: string}
> = {
  libvisual: {
    format: 'libvisual-json',
    originTag: 'Libvisual Engine',
    description: 'Libvisual (Infinite, Jakdaw, lv_analyzer, Oinksie, BumpScope, Corona) brauzer mühərriki.',
  },
  glava: {
    format: 'glava-json',
    originTag: 'GLava Audio Visualizer',
    description: 'GLava desktop spektr modulları (bars, radial, circle, graph, wave).',
  },
  vsxu: {
    format: 'vsxu-json',
    originTag: 'VSXu Artiste Engine',
    description: 'VSXu modulyar hissəcik, orbital şəbəkə və 3D audio-reaktiv səhnələr.',
  },
  magic: {
    format: 'magic-json',
    originTag: 'Magic Music Visuals',
    description: 'Magic Music Visuals çoxqatlı audio-reaktiv səhnə və kaleydoskop.',
  },
  vsdc: {
    format: 'vsdc-json',
    originTag: 'VSDC Audio Spectrum',
    description: 'VSDC Studio audio spektr, dairəvi ekvalazer və abstrakt dalğa preseti.',
  },
  renderforest: {
    format: 'renderforest-json',
    originTag: 'Renderforest Visualizer',
    description: 'Renderforest stilində musiqi vizualizasiya şablonları.',
  },
  winamp: {
    format: 'winamp-json',
    originTag: 'Winamp Classic Vis',
    description: 'Winamp klassik Fire Spectrum, TinyFull, Whacko, Plucked və Geiss üslubu.',
  },
  mediamonkey: {
    format: 'mediamonkey-json',
    originTag: 'MediaMonkey Vis',
    description: 'MediaMonkey stilində Tripex, Ribbon, Spectrum və Stereo VU preseti.',
  },
  potplayer: {
    format: 'potplayer-json',
    originTag: 'PotPlayer Vis',
    description: 'PotPlayer Alchemy, Bars & Waves, Ambience və Battery EQ vizualizasiyası.',
  },
  vlc: {
    format: 'vlc-json',
    originTag: 'VLC Media Player Vis',
    description: 'VLC Goom, 3D Spectrometer, Scope və Analog VU Meter vizualizasiyası.',
  },
};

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
  if (engine === 'webvs') {
    if (/\.(webvs\.json|json)$/.test(lower)) {
      return {
        format: 'webvs-json',
        originTag: 'Webvs (Winamp AVS WebGL)',
        description: 'Real Webvs v3.0.0 WebGL AVS (SuperScope / DynamicMovement / Texer) preseti.',
      };
    }
    return null;
  }
  if (engine === 'wavejs') {
    if (/\.(wavejs\.json|json)$/.test(lower)) {
      return {
        format: 'wavejs-json',
        originTag: 'Wave.js (@foobar404/wave)',
        description: 'Real Wave.js v2 animasiya mühərriki (Arcs, Flower, Turntable, Glob, Cubes, Shine).',
      };
    }
    return null;
  }
  if (engine === 'react-audio-visualize') {
    if (/\.(rav\.json|json)$/.test(lower)) {
      return {
        format: 'rav-json',
        originTag: 'react-audio-visualize',
        description: 'react-audio-visualize yuvarlaq canlı audio bar/envelope vizualizatoru.',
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
  const suiteMeta = SUITE_META[engine];
  if (suiteMeta && lower.endsWith('.json')) {
    return suiteMeta;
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
        if (
          meta.format !== 'milk' &&
          meta.format !== 'butterchurn-json' &&
          meta.format !== 'glsl' &&
          meta.format !== 'js-script' &&
          item.name.toLowerCase().endsWith('.json')
        ) {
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

  // INJECSIA v1.3.7 is ALWAYS rank -1 (startup default), then HLSL/INI .milk, then curated Web/Suite engines, then Butterchurn library
  const rank = (e: ScannedVisualEntry): number => {
    if (e.engine === 'milkdrop' && e.fileName === 'INJECSIA_v1_3_7.milk') return -1;
    if (e.format === 'milk' && e.fileName.includes('Glacial')) return 0;
    if (e.format === 'milk') return 1;
    if (e.engine === 'webvs') return 2;
    if (e.engine === 'wavejs') return 3;
    if (e.engine === 'react-audio-visualize') return 4;
    if (e.engine === 'audiomotion') return 5;
    if (e.engine === 'wavesurfer') return 6;
    if (e.engine === 'classic') return 7;
    if (e.engine === 'glsl') return 8;
    if (e.engine === 'spatial3d') return 9;
    if (e.engine === 'script') return 10;
    if (e.engine === 'libvisual') return 11;
    if (e.engine === 'glava') return 12;
    if (e.engine === 'vsxu') return 13;
    if (e.engine === 'magic') return 14;
    if (e.engine === 'vsdc') return 15;
    if (e.engine === 'renderforest') return 16;
    if (e.engine === 'winamp') return 17;
    if (e.engine === 'mediamonkey') return 18;
    if (e.engine === 'potplayer') return 19;
    if (e.engine === 'vlc') return 20;
    return 21;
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
  trackNumber?: number;
}

function parseTrackInt(raw: string): number | undefined {
  const m = /^\s*(\d+)/.exec(raw);
  if (!m) return undefined;
  const n = parseInt(m[1], 10);
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

function decodeId3TextSimple(buf: Buffer, encoding: number): string {
  if (buf.length === 0) return '';
  if (encoding === 1) {
    if (buf.length >= 2 && buf[0] === 0xff && buf[1] === 0xfe) {
      return buf.subarray(2).toString('utf16le').replace(/\0+$/g, '').trim();
    }
    return buf.toString('utf16le').replace(/\0+$/g, '').trim();
  }
  if (encoding === 2) {
    const swapped = Buffer.allocUnsafe(buf.length - (buf.length % 2));
    for (let i = 0; i + 1 < buf.length; i += 2) {
      swapped[i] = buf[i + 1];
      swapped[i + 1] = buf[i];
    }
    return swapped.toString('utf16le').replace(/\0+$/g, '').trim();
  }
  if (encoding === 3) {
    return buf.toString('utf8').replace(/\0+$/g, '').trim();
  }
  return buf.toString('latin1').replace(/\0+$/g, '').trim();
}

function readFastId3TrackNumber(filePath: string, fileSize: number): number | undefined {
  let fd: number | null = null;
  try {
    fd = fs.openSync(filePath, 'r');
    const hdr = Buffer.alloc(10);
    if (fs.readSync(fd, hdr, 0, 10, 0) === 10 && hdr[0] === 0x49 && hdr[1] === 0x44 && hdr[2] === 0x33) {
      const major = hdr[3];
      const flags = hdr[5];
      const tagSize =
        ((hdr[6] & 0x7f) << 21) | ((hdr[7] & 0x7f) << 14) | ((hdr[8] & 0x7f) << 7) | (hdr[9] & 0x7f);
      const readLen = Math.min(fileSize, Math.min(tagSize + 10, 6 * 1024 * 1024));
      if (readLen > 10) {
        const buf = Buffer.alloc(readLen);
        const bytesRead = fs.readSync(fd, buf, 0, readLen, 0);
        let pos = 10;
        if ((flags & 0x40) !== 0 && pos + 4 <= bytesRead) {
          const extSize =
            major === 4
              ? ((buf[pos] & 0x7f) << 21) | ((buf[pos + 1] & 0x7f) << 14) | ((buf[pos + 2] & 0x7f) << 7) | (buf[pos + 3] & 0x7f)
              : buf.readUInt32BE(pos);
          pos += major === 4 ? extSize : extSize + 4;
        }
        while (pos < bytesRead) {
          if (buf[pos] === 0) break;
          let frameId = '';
          let frameSize = 0;
          let headerLen = 10;
          if (major === 2) {
            if (pos + 6 > bytesRead) break;
            frameId = buf.toString('ascii', pos, pos + 3);
            frameSize = (buf[pos + 3] << 16) + (buf[pos + 4] << 8) + buf[pos + 5];
            headerLen = 6;
          } else {
            if (pos + 10 > bytesRead) break;
            frameId = buf.toString('ascii', pos, pos + 4);
            frameSize =
              major === 4
                ? ((buf[pos + 4] & 0x7f) << 21) |
                  ((buf[pos + 5] & 0x7f) << 14) |
                  ((buf[pos + 6] & 0x7f) << 7) |
                  (buf[pos + 7] & 0x7f)
                : buf.readUInt32BE(pos + 4);
          }
          if (!/^[A-Z0-9]{3,4}$/.test(frameId) || frameSize <= 0 || pos + headerLen + frameSize > bytesRead) {
            break;
          }
          if (frameId === 'TRCK' || frameId === 'TRK') {
            const payload = buf.subarray(pos + headerLen, pos + headerLen + frameSize);
            if (payload.length > 1) {
              const num = parseTrackInt(decodeId3TextSimple(payload.subarray(1), payload[0]));
              if (num !== undefined) return num;
            }
          }
          pos += headerLen + frameSize;
        }
      }
    }
    if (fileSize >= 128) {
      const tail = Buffer.alloc(128);
      if (fs.readSync(fd, tail, 0, 128, fileSize - 128) === 128) {
        if (tail[0] === 0x54 && tail[1] === 0x41 && tail[2] === 0x47 && tail[125] === 0 && tail[126] !== 0) {
          return tail[126];
        }
      }
    }
  } catch {
    // ignore read error
  } finally {
    if (fd !== null) {
      try {
        fs.closeSync(fd);
      } catch {
        // ignore
      }
    }
  }
  return undefined;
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
        const trackNumber = readFastId3TrackNumber(full, stat.size);
        results.push({
          fileName: rel,
          title: cleanTitle || entry.name,
          url: `/audio/${rel.split('/').map(encodeURIComponent).join('/')}`,
          fileSize: stat.size,
          format: ext ? ext.slice(1).toUpperCase() : 'AUDIO',
          trackNumber,
        });
      }
    }
  };
  walk(rootDir, '');
  results.sort((a, b) => {
    const na = a.trackNumber ?? 999999;
    const nb = b.trackNumber ?? 999999;
    if (na !== nb) return na - nb;
    return a.title.localeCompare(b.title);
  });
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

function attachWebvsVendorMiddleware(
  middlewares: {use: (route: string, fn: (req: any, res: any, next: () => void) => void) => void},
  webvsDistDir: string,
  webvsResourcesDir: string
): void {
  middlewares.use('/vendor/webvs', (req, res, next) => {
    const cleanUrl = (req.url || '').split('?')[0];
    if (cleanUrl === '/webvs.min.js' || cleanUrl === '/webvs.js') {
      const target = path.join(webvsDistDir, cleanUrl.slice(1));
      if (fs.existsSync(target)) {
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'public, max-age=3600');
        fs.createReadStream(target).pipe(res);
        return;
      }
    }
    if (cleanUrl.startsWith('/resources/')) {
      const safeFile = path.basename(cleanUrl.slice('/resources/'.length));
      const target = path.join(webvsResourcesDir, safeFile);
      if (safeFile && fs.existsSync(target) && fs.statSync(target).isFile()) {
        res.setHeader('Content-Type', 'image/bmp');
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
  const webvsDistDir = path.resolve(__dirname, 'node_modules/webvs/dist');
  const webvsResourcesDir = path.resolve(__dirname, 'node_modules/webvs/resources');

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
        name: 'webvs-vendor-assets',
        configureServer(server) {
          attachWebvsVendorMiddleware(server.middlewares, webvsDistDir, webvsResourcesDir);
        },
        configurePreviewServer(server) {
          attachWebvsVendorMiddleware(server.middlewares, webvsDistDir, webvsResourcesDir);
        },
        closeBundle(error?: Error): void {
          if (error) return;
          const distDir = path.resolve(__dirname, 'dist');
          const targetDir = path.join(distDir, 'vendor/webvs');
          const targetResDir = path.join(targetDir, 'resources');
          if (fs.existsSync(distDir) && fs.existsSync(webvsDistDir)) {
            fs.mkdirSync(targetResDir, {recursive: true});
            for (const file of ['webvs.min.js', 'webvs.js']) {
              const srcFile = path.join(webvsDistDir, file);
              if (fs.existsSync(srcFile)) {
                fs.copyFileSync(srcFile, path.join(targetDir, file));
              }
            }
            if (fs.existsSync(webvsResourcesDir)) {
              fs.cpSync(webvsResourcesDir, targetResDir, {recursive: true, force: true});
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
