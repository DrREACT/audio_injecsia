import type { AudioTrack, TrackAudioFingerprint, TrackId3Tags } from '../types/visualizer';

const DB_NAME = 'audio_injecsia_library_v2';
const STORE_NAME = 'user_audio_files';
const COVER_STORE_NAME = 'track_covers';
const DB_VERSION = 2;

export interface CachedCoverRecord {
  sig: string;
  coverArtUrl: string;
  coverArtMime?: string;
}

interface StoredFileRecord {
  id: string;
  title: string;
  artist: string;
  duration: number;
  addedAt: number;
  fileSize?: number;
  mimeType?: string;
  format?: string;
  bpm?: number;
  musicalKey?: string;
  gainDb?: number;
  waveform?: number[];
  id3?: TrackId3Tags;
  fingerprint?: TrackAudioFingerprint;
  customOrder?: number;
  blob: Blob;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB mövcud deyil'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(COVER_STORE_NAME)) {
        db.createObjectStore(COVER_STORE_NAME, { keyPath: 'sig' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB açılmadı'));
  });
}

export async function saveCachedCoverToDb(
  sig: string,
  coverArtUrl: string,
  coverArtMime?: string
): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(COVER_STORE_NAME, 'readwrite');
      const store = tx.objectStore(COVER_STORE_NAME);
      store.put({ sig, coverArtUrl, coverArtMime } satisfies CachedCoverRecord);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore quota
  }
}

export async function loadAllCachedCoversFromDb(): Promise<CachedCoverRecord[]> {
  try {
    const db = await openDb();
    const rows = await new Promise<CachedCoverRecord[]>((resolve, reject) => {
      const tx = db.transaction(COVER_STORE_NAME, 'readonly');
      const store = tx.objectStore(COVER_STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as CachedCoverRecord[]) || []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return rows;
  } catch {
    return [];
  }
}

export async function saveUserFileTrackToDb(track: AudioTrack, blob: Blob): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const record: StoredFileRecord = {
        id: track.id,
        title: track.title,
        artist: track.artist,
        duration: track.duration,
        addedAt: track.addedAt,
        fileSize: track.fileSize,
        mimeType: track.mimeType,
        format: track.format,
        bpm: track.bpm,
        musicalKey: track.musicalKey,
        gainDb: track.gainDb,
        waveform: track.waveform,
        id3: track.id3,
        fingerprint: track.fingerprint,
        customOrder: track.customOrder,
        blob,
      };
      store.put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore storage quota errors gracefully
  }
}

export async function updateUserFileTrackMetadataInDb(track: AudioTrack, newBlob?: Blob): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(track.id);
      req.onsuccess = () => {
        const existing = req.result as StoredFileRecord | undefined;
        if (existing) {
          const updated: StoredFileRecord = {
            ...existing,
            title: track.title,
            artist: track.artist,
            duration: track.duration || existing.duration,
            fileSize: newBlob ? newBlob.size : track.fileSize ?? existing.fileSize,
            mimeType: track.mimeType ?? existing.mimeType,
            format: track.format ?? existing.format,
            bpm: track.bpm ?? existing.bpm,
            musicalKey: track.musicalKey ?? existing.musicalKey,
            gainDb: track.gainDb ?? existing.gainDb,
            waveform: track.waveform ?? existing.waveform,
            id3: track.id3,
            fingerprint: track.fingerprint ?? existing.fingerprint,
            customOrder: track.customOrder ?? existing.customOrder,
            blob: newBlob ?? existing.blob,
          };
          store.put(updated);
        }
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore
  }
}

export async function getUserTrackBlobFromDb(id: string): Promise<Blob | null> {
  try {
    const db = await openDb();
    const record = await new Promise<StoredFileRecord | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(id);
      req.onsuccess = () => resolve(req.result as StoredFileRecord | undefined);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return record?.blob ?? null;
  } catch {
    return null;
  }
}

export async function loadUserFileTracksFromDb(): Promise<AudioTrack[]> {
  try {
    const db = await openDb();
    const records = await new Promise<StoredFileRecord[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as StoredFileRecord[]) || []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return records.map((rec) => ({
      id: rec.id,
      title: rec.title,
      artist: rec.artist,
      duration: rec.duration || 0,
      url: URL.createObjectURL(rec.blob),
      sourceTab: 'user',
      origin: 'file',
      addedAt: rec.addedAt,
      fileSize: rec.fileSize,
      mimeType: rec.mimeType,
      format: rec.format,
      bpm: rec.bpm,
      musicalKey: rec.musicalKey,
      gainDb: rec.gainDb,
      waveform: rec.waveform,
      id3: rec.id3,
      fingerprint: rec.fingerprint,
      customOrder: rec.customOrder,
    }));
  } catch {
    return [];
  }
}

export async function removeUserFileTrackFromDb(id: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore
  }
}
