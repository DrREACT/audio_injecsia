import type { AudioTrack } from '../types/visualizer';

const DB_NAME = 'audio_injecsia_library_v2';
const STORE_NAME = 'user_audio_files';
const DB_VERSION = 1;

interface StoredFileRecord {
  id: string;
  title: string;
  artist: string;
  duration: number;
  addedAt: number;
  fileSize?: number;
  mimeType?: string;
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
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB açılmadı'));
  });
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
