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
