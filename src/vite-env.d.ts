/// <reference types="vite/client" />

declare module 'virtual:default-audio-manifest' {
  export interface DefaultAudioManifestEntry {
    fileName: string;
    title: string;
    url: string;
    fileSize: number;
    format?: string;
    trackNumber?: number;
  }

  export const DEFAULT_AUDIO_MANIFEST: DefaultAudioManifestEntry[];
}

declare module 'virtual:default-visual-manifest' {
  export interface DefaultVisualManifestEntry {
    id: string;
    fileName: string;
    name: string;
    engine:
      | 'milkdrop'
      | 'glsl'
      | 'classic'
      | 'spatial3d'
      | 'script'
      | 'wavesurfer'
      | 'audiomotion';
    format:
      | 'milk'
      | 'butterchurn-json'
      | 'glsl'
      | 'classic-json'
      | 'spatial3d-json'
      | 'js-script'
      | 'wavesurfer-json'
      | 'audiomotion-json';
    originTag: string;
    description: string;
    url: string;
    fileSize: number;
  }

  export const DEFAULT_VISUAL_MANIFEST: DefaultVisualManifestEntry[];
}

