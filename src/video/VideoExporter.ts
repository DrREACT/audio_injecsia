import type { VideoAspectRatio, VideoExportSettings } from '../types/visualizer';

export interface VideoExportResult {
  blob: Blob;
  mimeType: string;
  extension: string;
  durationMs: number;
}

export interface ResolutionOption {
  label: string;
  width: number;
  height: number;
}

export const VIDEO_ASPECT_RATIOS: {
  id: VideoAspectRatio;
  label: string;
  resolutions: ResolutionOption[];
}[] = [
  {
    id: 'canvas',
    label: 'Default Kanvas Ölçüsü',
    resolutions: [],
  },
  {
    id: '16:9',
    label: '16:9 (Geniş Ekran / YouTube)',
    resolutions: [
      { label: '1280 × 720 (HD)', width: 1280, height: 720 },
      { label: '1920 × 1080 (Full HD)', width: 1920, height: 1080 },
      { label: '2560 × 1440 (2K QHD)', width: 2560, height: 1440 },
    ],
  },
  {
    id: '9:16',
    label: '9:16 (Şaquli / Reels / Shorts)',
    resolutions: [
      { label: '720 × 1280 (HD Vertical)', width: 720, height: 1280 },
      { label: '1080 × 1920 (Full HD Vertical)', width: 1080, height: 1920 },
    ],
  },
  {
    id: '1:1',
    label: '1:1 (Kvadrat)',
    resolutions: [
      { label: '720 × 720', width: 720, height: 720 },
      { label: '1080 × 1080', width: 1080, height: 1080 },
    ],
  },
  {
    id: '4:3',
    label: '4:3 (Klassik Winamp / TV)',
    resolutions: [
      { label: '800 × 600', width: 800, height: 600 },
      { label: '1024 × 768', width: 1024, height: 768 },
      { label: '1440 × 1080', width: 1440, height: 1080 },
    ],
  },
  {
    id: '21:9',
    label: '21:9 (Ultrawide Kino)',
    resolutions: [
      { label: '1680 × 720', width: 1680, height: 720 },
      { label: '2560 × 1080', width: 2560, height: 1080 },
    ],
  },
  {
    id: '4:5',
    label: '4:5 (Portret Post)',
    resolutions: [
      { label: '864 × 1080', width: 864, height: 1080 },
      { label: '1080 × 1350', width: 1080, height: 1350 },
    ],
  },
];

export function getSupportedVideoMimeTypes(): { label: string; mimeType: string; ext: string }[] {
  const candidates = [
    { label: 'WebM (VP9 + Opus)', mimeType: 'video/webm;codecs=vp9,opus', ext: 'webm' },
    { label: 'WebM (VP8 + Opus)', mimeType: 'video/webm;codecs=vp8,opus', ext: 'webm' },
    { label: 'WebM (Standart)', mimeType: 'video/webm', ext: 'webm' },
    { label: 'MP4 (H.264 + AAC)', mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4' },
    { label: 'MP4 (Standart)', mimeType: 'video/mp4', ext: 'mp4' },
  ];

  if (typeof MediaRecorder === 'undefined') return [];
  return candidates.filter((c) => MediaRecorder.isTypeSupported(c.mimeType));
}

export function resolveMimeType(pref: string): {
  mimeType: string;
  extension: string;
} {
  const supported = getSupportedVideoMimeTypes();
  if (supported.length === 0) {
    throw new Error('Bu brauzerdə MediaRecorder video yazma dəstəklənmir.');
  }

  if (pref && pref !== 'auto') {
    const exact = supported.find((s) => s.mimeType === pref);
    if (exact) return { mimeType: exact.mimeType, extension: exact.ext };
  }

  return { mimeType: supported[0].mimeType, extension: supported[0].ext };
}

export class VideoExporter {
  private recorder: MediaRecorder | null = null;
  private chunks: BlobPart[] = [];
  private mirrorCanvas: HTMLCanvasElement | null = null;
  private mirrorRaf: number | null = null;
  private captureVideoStream: MediaStream | null = null;
  private startTimeMs = 0;
  private activeMimeType = 'video/webm';
  private activeExtension = 'webm';
  private stopResolver: ((res: VideoExportResult) => void) | null = null;
  private stopRejecter: ((err: Error) => void) | null = null;

  public isRecording(): boolean {
    return this.recorder !== null && this.recorder.state === 'recording';
  }

  public start(
    sourceCanvas: HTMLCanvasElement,
    audioStream: MediaStream | null,
    settings: VideoExportSettings
  ): void {
    if (this.isRecording()) {
      throw new Error('Video yazılması artıq davam edir.');
    }

    const { mimeType, extension } = resolveMimeType(settings.formatPreference);
    this.activeMimeType = mimeType;
    this.activeExtension = extension;

    let captureTarget = sourceCanvas;

    if (settings.aspectRatio !== 'canvas' && settings.width > 0 && settings.height > 0) {
      const targetW = settings.width;
      const targetH = settings.height;
      const offscreen = document.createElement('canvas');
      offscreen.width = targetW;
      offscreen.height = targetH;
      const ctx = offscreen.getContext('2d');
      if (ctx) {
        this.mirrorCanvas = offscreen;
        captureTarget = offscreen;

        const copyLoop = () => {
          if (!this.mirrorCanvas) return;
          ctx.fillStyle = '#000000';
          ctx.fillRect(0, 0, targetW, targetH);
          const srcW = sourceCanvas.width || 1;
          const srcH = sourceCanvas.height || 1;
          const scale = Math.max(targetW / srcW, targetH / srcH);
          const drawW = srcW * scale;
          const drawH = srcH * scale;
          const dx = (targetW - drawW) / 2;
          const dy = (targetH - drawH) / 2;
          ctx.drawImage(sourceCanvas, dx, dy, drawW, drawH);
          this.mirrorRaf = requestAnimationFrame(copyLoop);
        };
        copyLoop();
      }
    }

    const canvasStream = captureTarget.captureStream(settings.fps);
    this.captureVideoStream = canvasStream;
    const tracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];
    if (audioStream) {
      for (const aTrack of audioStream.getAudioTracks()) {
        tracks.push(aTrack);
      }
    }

    const combinedStream = new MediaStream(tracks);
    this.chunks = [];
    this.startTimeMs = performance.now();

    const recorder = new MediaRecorder(combinedStream, {
      mimeType,
      videoBitsPerSecond: settings.videoBitsPerSecond,
    });

    recorder.ondataavailable = (ev: BlobEvent) => {
      if (ev.data && ev.data.size > 0) {
        this.chunks.push(ev.data);
      }
    };

    recorder.onerror = () => {
      this.cleanupMirror();
      const err = new Error('Video yazılması zamanı kodlayıcı xətası baş verdi.');
      this.recorder = null;
      if (this.stopRejecter) {
        this.stopRejecter(err);
        this.stopRejecter = null;
        this.stopResolver = null;
      }
    };

    recorder.onstop = () => {
      this.cleanupMirror();
      const blob = new Blob(this.chunks, { type: this.activeMimeType });
      const durationMs = Math.max(0, performance.now() - this.startTimeMs);
      this.chunks = [];
      this.recorder = null;
      if (this.stopResolver) {
        this.stopResolver({
          blob,
          mimeType: this.activeMimeType,
          extension: this.activeExtension,
          durationMs,
        });
        this.stopResolver = null;
        this.stopRejecter = null;
      }
    };

    this.recorder = recorder;
    recorder.start(250);
  }

  public stop(): Promise<VideoExportResult> {
    if (!this.recorder || this.recorder.state === 'inactive') {
      return Promise.reject(new Error('Aktiv video yazılması yoxdur.'));
    }
    return new Promise<VideoExportResult>((resolve, reject) => {
      this.stopResolver = resolve;
      this.stopRejecter = reject;
      this.recorder?.stop();
    });
  }

  private cleanupMirror(): void {
    if (this.mirrorRaf !== null) {
      cancelAnimationFrame(this.mirrorRaf);
      this.mirrorRaf = null;
    }
    if (this.captureVideoStream) {
      for (const track of this.captureVideoStream.getTracks()) {
        try {
          track.stop();
        } catch {
          // ignore
        }
      }
      this.captureVideoStream = null;
    }
    this.mirrorCanvas = null;
  }

  public dispose(): void {
    if (this.recorder && this.recorder.state !== 'inactive') {
      try {
        this.recorder.stop();
      } catch {
        // ignore
      }
    }
    this.cleanupMirror();
    this.recorder = null;
    this.chunks = [];
  }
}
