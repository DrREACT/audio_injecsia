import type { AudioTrack, TrackAudioFingerprint, TrackId3Tags } from '../types/visualizer';

const ID3V1_GENRES = [
  'Blues', 'Classic Rock', 'Country', 'Dance', 'Disco', 'Funk', 'Grunge', 'Hip-Hop', 'Jazz', 'Metal',
  'New Age', 'Oldies', 'Other', 'Pop', 'R&B', 'Rap', 'Reggae', 'Rock', 'Techno', 'Industrial',
  'Alternative', 'Ska', 'Death Metal', 'Pranks', 'Soundtrack', 'Euro-Techno', 'Ambient', 'Trip-Hop',
  'Vocal', 'Jazz+Funk', 'Fusion', 'Trance', 'Classical', 'Instrumental', 'Acid', 'House', 'Game',
  'Sound Clip', 'Gospel', 'Noise', 'Alt. Rock', 'Bass', 'Soul', 'Punk', 'Space', 'Meditative',
  'Instrumental Pop', 'Instrumental Rock', 'Ethnic', 'Gothic', 'Darkwave', 'Techno-Industrial',
  'Electronic', 'Pop-Folk', 'Eurodance', 'Dream', 'Southern Rock', 'Comedy', 'Cult', 'Gangsta Rap',
  'Top 40', 'Christian Rap', 'Pop/Funk', 'Jungle', 'Native American', 'Cabaret', 'New Wave',
  'Psychedelic', 'Rave', 'Showtunes', 'Trailer', 'Lo-Fi', 'Tribal', 'Acid Punk', 'Acid Jazz', 'Polka',
  'Retro', 'Musical', 'Rock & Roll', 'Hard Rock', 'Folk', 'Folk-Rock', 'National Folk', 'Swing',
  'Fast-Fusion', 'Bebop', 'Latin', 'Revival', 'Celtic', 'Bluegrass', 'Avantgarde', 'Gothic Rock',
  'Progressive Rock', 'Psychedelic Rock', 'Symphonic Rock', 'Slow Rock', 'Big Band', 'Chorus',
  'Easy Listening', 'Acoustic', 'Humour', 'Speech', 'Chanson', 'Opera', 'Chamber Music', 'Sonata',
  'Symphony', 'Booty Bass', 'Primus', 'Porn Groove', 'Satire', 'Slow Jam', 'Club', 'Tango', 'Samba',
  'Folklore', 'Ballad', 'Power Ballad', 'Rhythmic Soul', 'Freestyle', 'Duet', 'Punk Rock', 'Drum Solo',
  'A Cappella', 'Euro-House', 'Dance Hall', 'Goa', 'Drum & Bass', 'Club-House', 'Hardcore', 'Terror',
  'Indie', 'BritPop', 'Negerpunk', 'Polsk Punk', 'Beat', 'Christian Gangsta Rap', 'Heavy Metal',
  'Black Metal', 'Crossover', 'Contemporary Christian', 'Christian Rock', 'Merengue', 'Salsa',
  'Thrash Metal', 'Anime', 'JPop', 'Synthpop', 'Abstract', 'Art Rock', 'Baroque', 'Bhangra',
  'Big Beat', 'Breakbeat', 'Chillout', 'Downtempo', 'Dub', 'EBM', 'Eclectic', 'Electro',
  'Electroclash', 'Emo', 'Experimental', 'Garage', 'Global', 'IDM', 'Illbient', 'Industro-Goth',
  'Jam Band', 'Krautrock', 'Leftfield', 'Lounge', 'Math Rock', 'New Romantic', 'Nu-Breakz',
  'Post-Punk', 'Post-Rock', 'Psytrance', 'Shoegaze', 'Space Rock', 'Trop Rock', 'World Music',
  'Neoclassical', 'Audiobook', 'Audio Theatre', 'Neue Deutsche Welle', 'Podcast', 'Indie Rock',
  'G-Funk', 'Dubstep', 'Garage Rock', 'Psybient',
];

function decodeBytes(bytes: Uint8Array, encoding: number): string {
  if (bytes.length === 0) return '';
  try {
    if (encoding === 0) {
      // ISO-8859-1 / Windows-1252 fallback
      const dec = new TextDecoder('latin1');
      return dec.decode(bytes).replace(/\0+$/g, '').trim();
    }
    if (encoding === 1) {
      // UTF-16 with BOM
      if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
        return new TextDecoder('utf-16le').decode(bytes.subarray(2)).replace(/\0+$/g, '').trim();
      }
      if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
        return new TextDecoder('utf-16be').decode(bytes.subarray(2)).replace(/\0+$/g, '').trim();
      }
      return new TextDecoder('utf-16le').decode(bytes).replace(/\0+$/g, '').trim();
    }
    if (encoding === 2) {
      return new TextDecoder('utf-16be').decode(bytes).replace(/\0+$/g, '').trim();
    }
    return new TextDecoder('utf-8').decode(bytes).replace(/\0+$/g, '').trim();
  } catch {
    let out = '';
    for (let i = 0; i < bytes.length; i++) {
      if (bytes[i] !== 0) out += String.fromCharCode(bytes[i]);
    }
    return out.trim();
  }
}

function findNullTerminator(bytes: Uint8Array, start: number, encoding: number): number {
  const isUtf16 = encoding === 1 || encoding === 2;
  if (isUtf16) {
    for (let i = start; i + 1 < bytes.length; i += 2) {
      if (bytes[i] === 0 && bytes[i + 1] === 0) return i;
    }
    return bytes.length;
  }
  for (let i = start; i < bytes.length; i++) {
    if (bytes[i] === 0) return i;
  }
  return bytes.length;
}

function readSynchsafe32(bytes: Uint8Array, offset: number): number {
  return (
    ((bytes[offset] & 0x7f) << 21) |
    ((bytes[offset + 1] & 0x7f) << 14) |
    ((bytes[offset + 2] & 0x7f) << 7) |
    (bytes[offset + 3] & 0x7f)
  );
}

function writeSynchsafe32(val: number): [number, number, number, number] {
  return [
    (val >> 21) & 0x7f,
    (val >> 14) & 0x7f,
    (val >> 7) & 0x7f,
    val & 0x7f,
  ];
}

function readUint32BE(bytes: Uint8Array, offset: number): number {
  return (
    ((bytes[offset] << 24) >>> 0) +
    (bytes[offset + 1] << 16) +
    (bytes[offset + 2] << 8) +
    bytes[offset + 3]
  );
}

function readUint24BE(bytes: Uint8Array, offset: number): number {
  return (bytes[offset] << 16) + (bytes[offset + 1] << 8) + bytes[offset + 2];
}

function removeUnsynchronisation(bytes: Uint8Array): Uint8Array {
  const out: number[] = [];
  for (let i = 0; i < bytes.length; i++) {
    out.push(bytes[i]);
    if (bytes[i] === 0xff && i + 1 < bytes.length && bytes[i + 1] === 0x00) {
      i++;
    }
  }
  return new Uint8Array(out);
}

function uint8ToBase64(bytes: Uint8Array): string {
  const chunk = 0x8000;
  let bin = '';
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, Math.min(i + chunk, bytes.length)));
  }
  return btoa(bin);
}

function normalizeGenreText(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const match = /^\((\d+)\)(.*)$/.exec(trimmed);
  if (match) {
    const idx = Number(match[1]);
    const name = ID3V1_GENRES[idx] || '';
    const extra = match[2]?.trim();
    return extra || name || trimmed;
  }
  if (/^\d+$/.test(trimmed)) {
    const idx = Number(trimmed);
    return ID3V1_GENRES[idx] || trimmed;
  }
  return trimmed;
}

export function parseId3v1(bytes: Uint8Array): TrackId3Tags | null {
  if (bytes.length < 128) return null;
  const start = bytes.length - 128;
  if (bytes[start] !== 0x54 || bytes[start + 1] !== 0x41 || bytes[start + 2] !== 0x47) {
    return null;
  }
  const title = decodeBytes(bytes.subarray(start + 3, start + 33), 0);
  const artist = decodeBytes(bytes.subarray(start + 33, start + 63), 0);
  const album = decodeBytes(bytes.subarray(start + 63, start + 93), 0);
  const year = decodeBytes(bytes.subarray(start + 93, start + 97), 0);

  let comment = '';
  let trackNumber = '';
  let versionTag = 'ID3v1';
  if (bytes[start + 125] === 0 && bytes[start + 126] !== 0) {
    comment = decodeBytes(bytes.subarray(start + 97, start + 125), 0);
    trackNumber = String(bytes[start + 126]);
    versionTag = 'ID3v1.1';
  } else {
    comment = decodeBytes(bytes.subarray(start + 97, start + 127), 0);
  }
  const genreByte = bytes[start + 127];
  const genre = genreByte < ID3V1_GENRES.length ? ID3V1_GENRES[genreByte] : '';

  const tags: TrackId3Tags = { versionTag };
  if (title) tags.title = title;
  if (artist) tags.artist = artist;
  if (album) tags.album = album;
  if (year) tags.year = year;
  if (comment) tags.comment = comment;
  if (trackNumber) tags.trackNumber = trackNumber;
  if (genre) tags.genre = genre;
  return tags;
}

export function parseId3v2(bytes: Uint8Array): TrackId3Tags | null {
  if (bytes.length < 10) return null;
  if (bytes[0] !== 0x49 || bytes[1] !== 0x44 || bytes[2] !== 0x33) {
    return null;
  }
  const major = bytes[3];
  const minor = bytes[4];
  const flags = bytes[5];
  const tagSize = readSynchsafe32(bytes, 6);
  const tagEnd = Math.min(bytes.length, 10 + tagSize);
  let pos = 10;

  const isGlobalUnsync = (flags & 0x80) !== 0;
  const hasExtendedHeader = (flags & 0x40) !== 0;

  if (hasExtendedHeader && pos + 4 <= tagEnd) {
    const extSize = major === 4 ? readSynchsafe32(bytes, pos) : readUint32BE(bytes, pos);
    pos += major === 4 ? extSize : extSize + 4;
  }

  const tags: TrackId3Tags = {
    versionTag: `ID3v2.${major}${minor ? `.${minor}` : ''}`,
    rawFrames: {},
  };

  while (pos < tagEnd) {
    if (bytes[pos] === 0) break;

    let frameId = '';
    let frameSize = 0;
    let frameFlags2 = 0;
    let headerLen = 10;

    if (major === 2) {
      if (pos + 6 > tagEnd) break;
      frameId = String.fromCharCode(bytes[pos], bytes[pos + 1], bytes[pos + 2]);
      frameSize = readUint24BE(bytes, pos + 3);
      headerLen = 6;
    } else {
      if (pos + 10 > tagEnd) break;
      frameId = String.fromCharCode(bytes[pos], bytes[pos + 1], bytes[pos + 2], bytes[pos + 3]);
      frameSize = major === 4 ? readSynchsafe32(bytes, pos + 4) : readUint32BE(bytes, pos + 4);
      frameFlags2 = bytes[pos + 9];
      headerLen = 10;
    }

    if (!/^[A-Z0-9]{3,4}$/.test(frameId) || frameSize <= 0 || pos + headerLen + frameSize > tagEnd) {
      break;
    }

    let payload = bytes.subarray(pos + headerLen, pos + headerLen + frameSize);
    pos += headerLen + frameSize;

    // Frame unsynchronisation bit (v2.4) or global unsync (v2.3)
    const frameUnsync = major === 4 ? (frameFlags2 & 0x02) !== 0 : isGlobalUnsync;
    if (frameUnsync) {
      payload = removeUnsynchronisation(payload);
    }

    if (payload.length === 0) continue;

    // Text frames (T*** excluding TXXX/TXX)
    if (frameId.startsWith('T') && frameId !== 'TXXX' && frameId !== 'TXX') {
      const enc = payload[0];
      const text = decodeBytes(payload.subarray(1), enc);
      if (!text) continue;
      tags.rawFrames![frameId] = text;

      switch (frameId) {
        case 'TIT2':
        case 'TT2':
          tags.title = text;
          break;
        case 'TPE1':
        case 'TP1':
          tags.artist = text;
          break;
        case 'TALB':
        case 'TAL':
          tags.album = text;
          break;
        case 'TPE2':
        case 'TP2':
          tags.albumArtist = text;
          break;
        case 'TCOM':
        case 'TCM':
          tags.composer = text;
          break;
        case 'TYER':
        case 'TYE':
        case 'TDRC':
        case 'TDOR':
          if (!tags.year || frameId === 'TDRC' || frameId === 'TYER') tags.year = text;
          break;
        case 'TRCK':
        case 'TRK':
          tags.trackNumber = text;
          break;
        case 'TPOS':
        case 'TPA':
          tags.discNumber = text;
          break;
        case 'TCON':
        case 'TCO':
          tags.genre = normalizeGenreText(text);
          break;
        case 'TBPM':
        case 'TBP':
          tags.bpm = text;
          break;
        case 'TKEY':
        case 'TKE':
          tags.initialKey = text;
          break;
        case 'TPUB':
        case 'TPB':
          tags.publisher = text;
          break;
        case 'TCOP':
        case 'TCR':
          tags.copyright = text;
          break;
        case 'TENC':
        case 'TEN':
          tags.encodedBy = text;
          break;
      }
      continue;
    }

    // Custom user text (TXXX / TXX)
    if (frameId === 'TXXX' || frameId === 'TXX') {
      const enc = payload[0];
      const sep = findNullTerminator(payload, 1, enc);
      const desc = decodeBytes(payload.subarray(1, sep), enc) || 'TXXX';
      const valStart = sep + (enc === 1 || enc === 2 ? 2 : 1);
      const val = decodeBytes(payload.subarray(Math.min(valStart, payload.length)), enc);
      if (val) tags.rawFrames![desc] = val;
      continue;
    }

    // Comment (COMM / COM)
    if (frameId === 'COMM' || frameId === 'COM') {
      if (payload.length < 5) continue;
      const enc = payload[0];
      const sep = findNullTerminator(payload, 4, enc);
      const valStart = sep + (enc === 1 || enc === 2 ? 2 : 1);
      const val = decodeBytes(payload.subarray(Math.min(valStart, payload.length)), enc);
      if (val) {
        tags.comment = tags.comment ? `${tags.comment} | ${val}` : val;
        tags.rawFrames![frameId] = val;
      }
      continue;
    }

    // Lyrics (USLT / ULT)
    if (frameId === 'USLT' || frameId === 'ULT') {
      if (payload.length < 5) continue;
      const enc = payload[0];
      const sep = findNullTerminator(payload, 4, enc);
      const valStart = sep + (enc === 1 || enc === 2 ? 2 : 1);
      const val = decodeBytes(payload.subarray(Math.min(valStart, payload.length)), enc);
      if (val) {
        tags.lyrics = val;
        tags.rawFrames![frameId] = val;
      }
      continue;
    }

    // URL (WXXX or W***)
    if (frameId === 'WXXX' || frameId === 'WXX') {
      const enc = payload[0];
      const sep = findNullTerminator(payload, 1, enc);
      const valStart = sep + (enc === 1 || enc === 2 ? 2 : 1);
      const val = decodeBytes(payload.subarray(Math.min(valStart, payload.length)), 0);
      if (val) {
        tags.url = val;
        tags.rawFrames![frameId] = val;
      }
      continue;
    }
    if (frameId.startsWith('W')) {
      const val = decodeBytes(payload, 0);
      if (val) {
        if (!tags.url) tags.url = val;
        tags.rawFrames![frameId] = val;
      }
      continue;
    }

    // Album Artwork (APIC / PIC)
    if ((frameId === 'APIC' || frameId === 'PIC') && !tags.coverArtUrl) {
      const enc = payload[0];
      let mime = 'image/jpeg';
      let cursor = 1;
      if (frameId === 'PIC') {
        const imgFormat = decodeBytes(payload.subarray(1, 4), 0).toLowerCase();
        mime = imgFormat === 'png' ? 'image/png' : imgFormat === 'gif' ? 'image/gif' : 'image/jpeg';
        cursor = 5; // 3 char format + 1 pic type
      } else {
        const mimeEnd = findNullTerminator(payload, 1, 0);
        const parsedMime = decodeBytes(payload.subarray(1, mimeEnd), 0).toLowerCase();
        if (parsedMime === 'image/jpg' || parsedMime === 'jpg' || parsedMime === 'jpeg' || parsedMime === 'image/pjpeg') {
          mime = 'image/jpeg';
        } else if (parsedMime === 'png' || parsedMime === 'image/x-png') {
          mime = 'image/png';
        } else if (parsedMime === 'gif') {
          mime = 'image/gif';
        } else if (parsedMime.includes('/')) {
          mime = parsedMime;
        }
        cursor = Math.min(payload.length, mimeEnd + 1 + 1); // null + picType
      }
      const descEnd = findNullTerminator(payload, cursor, enc);
      const imgStart = descEnd + (enc === 1 || enc === 2 ? 2 : 1);
      if (imgStart < payload.length) {
        const imgBytes = payload.subarray(imgStart);
        if (imgBytes.length > 16 && imgBytes.length <= 4 * 1024 * 1024) {
          // Magic-byte verification/fallback so WebKit/mobile WebViews never choke on mismatched MIME
          if (imgBytes[0] === 0x89 && imgBytes[1] === 0x50 && imgBytes[2] === 0x4e && imgBytes[3] === 0x47) {
            mime = 'image/png';
          } else if (imgBytes[0] === 0xff && imgBytes[1] === 0xd8 && imgBytes[2] === 0xff) {
            mime = 'image/jpeg';
          } else if (imgBytes[0] === 0x47 && imgBytes[1] === 0x49 && imgBytes[2] === 0x46 && imgBytes[3] === 0x38) {
            mime = 'image/gif';
          } else if (
            imgBytes[0] === 0x52 &&
            imgBytes[1] === 0x49 &&
            imgBytes[2] === 0x46 &&
            imgBytes[3] === 0x46 &&
            imgBytes[8] === 0x57 &&
            imgBytes[9] === 0x45
          ) {
            mime = 'image/webp';
          }
          tags.coverArtMime = mime;
          tags.coverArtUrl = `data:${mime};base64,${uint8ToBase64(imgBytes)}`;
        }
      }
    }
  }

  return tags;
}

export function parseAllId3Tags(buffer: ArrayBuffer): TrackId3Tags | undefined {
  const bytes = new Uint8Array(buffer);
  const v2 = parseId3v2(bytes);
  const v1 = parseId3v1(bytes);
  if (!v2 && !v1) return undefined;

  const merged: TrackId3Tags = {
    ...(v1 || {}),
    ...(v2 || {}),
    rawFrames: { ...(v2?.rawFrames || {}) },
  };
  if (v2 && v1) {
    merged.versionTag = `${v2.versionTag} + ${v1.versionTag}`;
  }
  return merged;
}

function encodeUtf8TextFrame(frameId: string, text: string): Uint8Array {
  const textBytes = new TextEncoder().encode(text);
  const payloadLen = 1 + textBytes.length;
  const out = new Uint8Array(10 + payloadLen);
  for (let i = 0; i < 4; i++) out[i] = frameId.charCodeAt(i);
  out[4] = (payloadLen >>> 24) & 0xff;
  out[5] = (payloadLen >>> 16) & 0xff;
  out[6] = (payloadLen >>> 8) & 0xff;
  out[7] = payloadLen & 0xff;
  out[8] = 0;
  out[9] = 0;
  out[10] = 0x03; // UTF-8
  out.set(textBytes, 11);
  return out;
}

function encodeCommFrame(text: string): Uint8Array {
  const textBytes = new TextEncoder().encode(text);
  const payloadLen = 1 + 3 + 1 + textBytes.length;
  const out = new Uint8Array(10 + payloadLen);
  const id = 'COMM';
  for (let i = 0; i < 4; i++) out[i] = id.charCodeAt(i);
  out[4] = (payloadLen >>> 24) & 0xff;
  out[5] = (payloadLen >>> 16) & 0xff;
  out[6] = (payloadLen >>> 8) & 0xff;
  out[7] = payloadLen & 0xff;
  out[10] = 0x03; // UTF-8
  out[11] = 0x65; // 'e'
  out[12] = 0x6e; // 'n'
  out[13] = 0x67; // 'g'
  out[14] = 0x00; // empty short description
  out.set(textBytes, 15);
  return out;
}

function encodeApicFrame(dataUrl: string): Uint8Array | null {
  const match = /^data:([^;]+);base64,(.+)$/.exec(dataUrl);
  if (!match) return null;
  const mime = match[1] || 'image/jpeg';
  const binStr = atob(match[2]);
  const imgBytes = new Uint8Array(binStr.length);
  for (let i = 0; i < binStr.length; i++) {
    imgBytes[i] = binStr.charCodeAt(i);
  }
  const mimeBytes = new TextEncoder().encode(mime);
  const payloadLen = 1 + mimeBytes.length + 1 + 1 + 1 + imgBytes.length;
  const out = new Uint8Array(10 + payloadLen);
  const id = 'APIC';
  for (let i = 0; i < 4; i++) out[i] = id.charCodeAt(i);
  out[4] = (payloadLen >>> 24) & 0xff;
  out[5] = (payloadLen >>> 16) & 0xff;
  out[6] = (payloadLen >>> 8) & 0xff;
  out[7] = payloadLen & 0xff;
  let pos = 10;
  out[pos++] = 0x00; // Latin-1 mime
  out.set(mimeBytes, pos);
  pos += mimeBytes.length;
  out[pos++] = 0x00; // null
  out[pos++] = 0x03; // Cover (front)
  out[pos++] = 0x00; // empty desc
  out.set(imgBytes, pos);
  return out;
}

export async function writeId3v2ToAudioBlob(blob: Blob, tags: TrackId3Tags): Promise<Blob> {
  const buf = await blob.arrayBuffer();
  const bytes = new Uint8Array(buf);

  // Strip leading ID3v2 header if present; keep non-MP3 files intact if they lack MP3 sync/ID3
  let audioStart = 0;
  if (bytes.length >= 10 && bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) {
    const oldSize = readSynchsafe32(bytes, 6);
    audioStart = Math.min(bytes.length, 10 + oldSize);
  } else {
    const looksLikeMp3 =
      blob.type.includes('mpeg') ||
      blob.type.includes('mp3') ||
      (bytes.length >= 2 && bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0);
    if (!looksLikeMp3) {
      return blob;
    }
  }

  const frames: Uint8Array[] = [];
  const pushText = (id: string, val?: string) => {
    const clean = val?.trim();
    if (clean) frames.push(encodeUtf8TextFrame(id, clean));
  };

  pushText('TIT2', tags.title);
  pushText('TPE1', tags.artist);
  pushText('TALB', tags.album);
  pushText('TPE2', tags.albumArtist);
  pushText('TCOM', tags.composer);
  pushText('TYER', tags.year);
  pushText('TRCK', tags.trackNumber);
  pushText('TPOS', tags.discNumber);
  pushText('TCON', tags.genre);
  pushText('TBPM', tags.bpm);
  pushText('TKEY', tags.initialKey);
  pushText('TPUB', tags.publisher);
  pushText('TCOP', tags.copyright);
  pushText('TENC', tags.encodedBy);
  if (tags.comment?.trim()) frames.push(encodeCommFrame(tags.comment.trim()));
  if (tags.url?.trim()) pushText('WXXX', tags.url.trim());
  if (tags.coverArtUrl?.startsWith('data:')) {
    const apic = encodeApicFrame(tags.coverArtUrl);
    if (apic) frames.push(apic);
  }

  let bodySize = 0;
  for (const f of frames) bodySize += f.length;

  const header = new Uint8Array(10);
  header[0] = 0x49;
  header[1] = 0x44;
  header[2] = 0x33;
  header[3] = 3; // ID3v2.3
  header[4] = 0;
  header[5] = 0;
  const ss = writeSynchsafe32(bodySize);
  header[6] = ss[0];
  header[7] = ss[1];
  header[8] = ss[2];
  header[9] = ss[3];

  const audioSlice = bytes.subarray(audioStart);
  const parts: BlobPart[] = [header, ...frames.map((f) => f as BlobPart), audioSlice as BlobPart];
  return new Blob(parts, { type: blob.type || 'audio/mpeg' });
}

export function parseTrackNumberValue(raw?: string): number {
  if (!raw) return Number.POSITIVE_INFINITY;
  const m = /^\s*(\d+)/.exec(String(raw));
  if (!m) return Number.POSITIVE_INFINITY;
  const n = parseInt(m[1], 10);
  return Number.isFinite(n) && n > 0 ? n : Number.POSITIVE_INFINITY;
}

export function buildId3SearchText(track: AudioTrack): string {
  const parts: Array<string | number | undefined> = [
    track.title,
    track.artist,
    track.format,
    track.musicalKey,
    track.bpm,
    track.id3?.versionTag,
    track.id3?.title,
    track.id3?.artist,
    track.id3?.album,
    track.id3?.albumArtist,
    track.id3?.composer,
    track.id3?.year,
    track.id3?.trackNumber,
    track.id3?.discNumber,
    track.id3?.genre,
    track.id3?.bpm,
    track.id3?.initialKey,
    track.id3?.publisher,
    track.id3?.copyright,
    track.id3?.encodedBy,
    track.id3?.url,
    track.id3?.comment,
    track.id3?.lyrics,
    ...Object.values(track.id3?.rawFrames || {}),
  ];
  return parts
    .filter((p) => p !== undefined && p !== null && String(p).trim().length > 0)
    .map((p) => String(p).toLowerCase())
    .join(' ');
}

export function computeAudioFingerprint(buffer: AudioBuffer): TrackAudioFingerprint {
  const bins = 64;
  const totalLen = buffer.length;
  const channels = Math.max(1, buffer.numberOfChannels);
  const raw = new Float32Array(bins);
  let maxBin = 1e-5;
  let globalSumSq = 0;
  let globalPeak = 0;
  let globalSamples = 0;

  for (let b = 0; b < bins; b++) {
    const start = Math.floor((b / bins) * totalLen);
    const end = Math.max(start + 1, Math.floor(((b + 1) / bins) * totalLen));
    const stride = Math.max(1, Math.floor((end - start) / 64));
    let sumSq = 0;
    let cnt = 0;
    for (let ch = 0; ch < channels; ch++) {
      const data = buffer.getChannelData(ch);
      for (let i = start; i < end; i += stride) {
        const v = Math.abs(data[i]);
        if (v > globalPeak) globalPeak = v;
        sumSq += v * v;
        globalSumSq += v * v;
        cnt++;
        globalSamples++;
      }
    }
    const rms = cnt > 0 ? Math.sqrt(sumSq / cnt) : 0;
    raw[b] = rms;
    if (rms > maxBin) maxBin = rms;
  }

  const waveform64: number[] = [];
  for (let b = 0; b < bins; b++) {
    waveform64.push(Math.max(0, Math.min(100, Math.round((raw[b] / maxBin) * 100))));
  }

  // FNV-1a over quantized shape + crest factor
  const globalRms = globalSamples > 0 ? Math.sqrt(globalSumSq / globalSamples) : 0.001;
  const rmsRatio = Math.round((globalPeak / Math.max(1e-5, globalRms)) * 100) / 100;
  const durationRounded = Math.round(buffer.duration * 10) / 10;

  let hash = 2166136261;
  for (let b = 0; b < bins; b++) {
    const bucket = Math.round(waveform64[b] / 5);
    hash ^= bucket;
    hash = Math.imul(hash, 16777619);
  }

  return {
    durationRounded,
    waveform64,
    energyHash: (hash >>> 0).toString(16).padStart(8, '0'),
    rmsRatio,
  };
}

export function isFingerprintMatch(a?: TrackAudioFingerprint, b?: TrackAudioFingerprint): boolean {
  if (!a || !b) return false;
  if (Math.abs(a.durationRounded - b.durationRounded) > 0.7) return false;
  if (a.waveform64.length !== b.waveform64.length || a.waveform64.length === 0) return false;

  let dot = 0;
  let magA = 0;
  let magB = 0;
  let diffSum = 0;
  for (let i = 0; i < a.waveform64.length; i++) {
    const va = a.waveform64[i];
    const vb = b.waveform64[i];
    dot += va * vb;
    magA += va * va;
    magB += vb * vb;
    diffSum += Math.abs(va - vb);
  }
  const cos = dot / Math.max(1e-6, Math.sqrt(magA * magB));
  const meanDiff = diffSum / a.waveform64.length;
  return cos >= 0.975 && meanDiff <= 5.2;
}
