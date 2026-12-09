/// <reference types="vite/client" />

declare module 'virtual:default-audio-manifest' {
  export interface DefaultAudioManifestEntry {
    fileName: string;
    title: string;
    url: string;
    fileSize: number;
    format?: string;
  }

  export const DEFAULT_AUDIO_MANIFEST: DefaultAudioManifestEntry[];
}
