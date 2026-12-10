export const AUDIO_EXTENSIONS = [
  '.mp3',
  '.wav',
  '.wave',
  '.ogg',
  '.oga',
  '.ogx',
  '.opus',
  '.flac',
  '.m4a',
  '.m4b',
  '.m4p',
  '.m4r',
  '.aac',
  '.adts',
  '.webm',
  '.weba',
  '.aif',
  '.aiff',
  '.aifc',
  '.wma',
  '.asf',
  '.alac',
  '.ape',
  '.wv',
  '.mka',
  '.mp4',
  '.3gp',
  '.3g2',
  '.amr',
  '.awb',
  '.caf',
  '.au',
  '.snd',
  '.mpc',
  '.spx',
  '.tta',
  '.dsf',
  '.dff',
  '.ac3',
  '.eac3',
  '.dts',
  '.ra',
  '.ram',
  '.shn',
  '.tak',
  '.ofr',
  '.ofs',
  '.vox',
  '.gsm',
  '.mp2',
  '.mp1',
  '.mpga',
  '.mod',
  '.xm',
  '.it',
  '.s3m',
] as const;

export const AUDIO_ACCEPT_ATTR = `audio/*,${AUDIO_EXTENSIONS.join(',')}`;

export function isAudioFile(file: File): boolean {
  if (file.type && file.type.startsWith('audio/')) return true;
  const lower = file.name.toLowerCase();
  return AUDIO_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

export function extractFormatTag(nameOrUrl: string): string {
  const clean = nameOrUrl.split('?')[0].split('#')[0];
  const dotIdx = clean.lastIndexOf('.');
  if (dotIdx <= 0 || dotIdx === clean.length - 1) return 'AUDIO';
  return clean.slice(dotIdx + 1).toUpperCase();
}

export function normalizeFormatLabel(mimeOrExt?: string, fallbackUrl?: string): string {
  const urlTag = fallbackUrl && !fallbackUrl.startsWith('blob:') ? extractFormatTag(fallbackUrl) : '';
  if (!mimeOrExt) return urlTag || 'AUDIO';
  const raw = mimeOrExt.trim();
  if (!raw.includes('/')) return raw.toUpperCase();
  const sub = raw.split('/')[1]?.split(';')[0]?.toLowerCase() || '';
  if (sub === 'mpeg' || sub === 'mp3') return 'MP3';
  if (sub === 'x-flac' || sub === 'flac') return 'FLAC';
  if (sub === 'wav' || sub === 'x-wav' || sub === 'wave' || sub === 'vnd.wave') return 'WAV';
  if (sub === 'ogg' || sub === 'vorbis') return 'OGG';
  if (sub === 'opus') return 'OPUS';
  if (sub === 'mp4' || sub === 'x-m4a' || sub === 'm4a') return urlTag || 'M4A';
  if (sub === 'aac' || sub === 'x-aac') return 'AAC';
  if (sub === 'webm' || sub === 'weba') return 'WEBM';
  if (sub === 'aiff' || sub === 'x-aiff') return 'AIFF';
  return urlTag || sub.replace(/^x-/, '').toUpperCase() || 'AUDIO';
}

export interface FormatBadgeStyle {
  backgroundColor: string;
  color: string;
  borderColor: string;
}

const KNOWN_FORMAT_COLORS: Record<string, { hue: number; sat: number }> = {
  MP3: { hue: 192, sat: 88 },
  FLAC: { hue: 38, sat: 92 },
  WAV: { hue: 156, sat: 84 },
  WAVE: { hue: 156, sat: 84 },
  OGG: { hue: 268, sat: 82 },
  OGA: { hue: 268, sat: 82 },
  OPUS: { hue: 312, sat: 84 },
  M4A: { hue: 214, sat: 88 },
  AAC: { hue: 204, sat: 86 },
  WEBM: { hue: 172, sat: 82 },
  ALAC: { hue: 24, sat: 90 },
  AIFF: { hue: 238, sat: 82 },
  AIF: { hue: 238, sat: 82 },
  APE: { hue: 348, sat: 84 },
  WV: { hue: 332, sat: 80 },
  WMA: { hue: 285, sat: 78 },
  MP4: { hue: 222, sat: 84 },
  DSF: { hue: 48, sat: 90 },
  MIDI: { hue: 92, sat: 78 },
};

export function getFormatBadgeStyle(formatTag: string): FormatBadgeStyle {
  const key = formatTag.trim().toUpperCase() || 'AUDIO';
  let spec = KNOWN_FORMAT_COLORS[key];
  if (!spec) {
    let hash = 0;
    for (let i = 0; i < key.length; i++) {
      hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
    }
    spec = { hue: hash % 360, sat: 78 };
  }
  return {
    backgroundColor: `hsla(${spec.hue}, ${spec.sat}%, 48%, 0.16)`,
    color: `hsl(${spec.hue}, ${Math.min(95, spec.sat + 6)}%, 62%)`,
    borderColor: `hsla(${spec.hue}, ${spec.sat}%, 52%, 0.45)`,
  };
}
