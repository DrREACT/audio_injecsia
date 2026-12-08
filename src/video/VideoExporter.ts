import type { VideoExportSettings } from '../types/visualizer';

export interface VideoExportResult {
  blob: Blob;
  mimeType: string;
  extension: string;
  durationMs: number;
}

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

export function resolveMimeType(pref: VideoExportSettings['formatPreference']): {
  mimeType: string;
  extension: string;
} {
  const supported = getSupportedVideoMimeTypes();
  if (supported.length === 0) {
    throw new Error('Bu brauzerdə MediaRecorder video yazma dəstəklənmir.');
  }

  if (pref === 'webm-vp9') {
    const match = supported.find((s) => s.mimeType.includes('vp9'));
    if (match) return { mimeType: match.mimeType, extension: match.ext };
  }
  if (pref === 'webm-vp8') {
    const match = supported.find((s) => s.mimeType.includes('vp8'));
    if (match) return { mimeType: match.mimeType, extension: match.ext };
  }
  if (pref === 'mp4') {
    const match = supported.find((s) => s.mimeType.startsWith('video/mp4'));
    if (match) return { mimeType: match.mimeType, extension: match.ext };
  }

  return { mimeType: supported[0].mimeType, extension: supported[0].ext };
}

export class VideoExporter {
  private recorder: MediaRecorder | null = null;
  private chunks: BlobPart[] = [];
  private mirrorCanvas: HTMLCanvasElement | null = null;
  private mirrorRaf: number | null = null;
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

    if (settings.resolution !== 'canvas') {
      const targetW = settings.resolution === '1080p' ? 1920 : 1280;
      const targetH = settings.resolution === '1080p' ? 1080 : 720;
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
