import React, { useMemo } from 'react';
import { Square, Video } from 'lucide-react';
import {
  getSupportedVideoMimeTypes,
  VIDEO_ASPECT_RATIOS,
} from '../video/VideoExporter';
import type { VideoAspectRatio, VideoExportSettings } from '../types/visualizer';

interface VideoRecorderPanelProps {
  settings: VideoExportSettings;
  canvasSize: { width: number; height: number };
  isRecording: boolean;
  recordSeconds: number;
  onChangeSettings: (next: VideoExportSettings) => void;
  onToggleRecord: () => void;
}

const BITRATE_OPTIONS = [
  { label: '2.5 Mbps (Yüngül)', value: 2_500_000 },
  { label: '5 Mbps (Standart HD)', value: 5_000_000 },
  { label: '8 Mbps (Yüksək)', value: 8_000_000 },
  { label: '12 Mbps (Full HD Pro)', value: 12_000_000 },
  { label: '20 Mbps (Ultra)', value: 20_000_000 },
];

export const VideoRecorderPanel: React.FC<VideoRecorderPanelProps> = ({
  settings,
  canvasSize,
  isRecording,
  recordSeconds,
  onChangeSettings,
  onToggleRecord,
}) => {
  const supportedFormats = useMemo(() => getSupportedVideoMimeTypes(), []);

  const selectedAspectDef = useMemo(
    () =>
      VIDEO_ASPECT_RATIOS.find((a) => a.id === settings.aspectRatio) ??
      VIDEO_ASPECT_RATIOS[0],
    [settings.aspectRatio]
  );

  const handleAspectChange = (aspectId: VideoAspectRatio) => {
    const def = VIDEO_ASPECT_RATIOS.find((a) => a.id === aspectId);
    if (!def || def.id === 'canvas' || def.resolutions.length === 0) {
      onChangeSettings({
        ...settings,
        aspectRatio: 'canvas',
        width: canvasSize.width,
        height: canvasSize.height,
      });
      return;
    }
    const firstRes = def.resolutions[0];
    onChangeSettings({
      ...settings,
      aspectRatio: aspectId,
      width: firstRes.width,
      height: firstRes.height,
    });
  };

  const mins = Math.floor(recordSeconds / 60);
  const secs = (recordSeconds % 60).toString().padStart(2, '0');

  return (
    <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5 text-xs">
      {/* Default Canvas Info Banner */}
      <div className="bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-xl p-3 space-y-1">
        <div className="font-semibold text-[var(--text-primary)]">
          Default Kanvas Ölçüsü
        </div>
        <div className="text-[var(--text-secondary)] tabular-nums">
          Cari ekran kanvası: <strong>{canvasSize.width} × {canvasSize.height} px</strong>
        </div>
      </div>

      {/* Format / Codec */}
      <div>
        <label className="block text-[var(--text-muted)] mb-1">Video Formatı / Kodek</label>
        <select
          disabled={isRecording}
          value={settings.formatPreference}
          onChange={(e) =>
            onChangeSettings({ ...settings, formatPreference: e.target.value })
          }
          className="w-full bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-lg px-2.5 py-2 text-[var(--text-primary)] disabled:opacity-50"
        >
          <option value="auto">
            Avtomatik ({supportedFormats[0]?.label || 'WebM'})
          </option>
          {supportedFormats.map((fmt) => (
            <option key={fmt.mimeType} value={fmt.mimeType}>
              {fmt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Aspect Ratio */}
      <div>
        <label className="block text-[var(--text-muted)] mb-1">Aspect Ratio (Tərəf Nisbəti)</label>
        <select
          disabled={isRecording}
          value={settings.aspectRatio}
          onChange={(e) => handleAspectChange(e.target.value as VideoAspectRatio)}
          className="w-full bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-lg px-2.5 py-2 text-[var(--text-primary)] disabled:opacity-50"
        >
          {VIDEO_ASPECT_RATIOS.map((ar) => (
            <option key={ar.id} value={ar.id}>
              {ar.label}
            </option>
          ))}
        </select>
      </div>

      {/* Dynamic Video Resolution per Aspect Ratio */}
      <div>
        <label className="block text-[var(--text-muted)] mb-1">Video Ölçüsü (Resolution)</label>
        {settings.aspectRatio === 'canvas' ? (
          <div className="bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-lg px-2.5 py-2 text-[var(--text-primary)] tabular-nums">
            Default Kanvas: {canvasSize.width} × {canvasSize.height} px
          </div>
        ) : (
          <select
            disabled={isRecording}
            value={`${settings.width}x${settings.height}`}
            onChange={(e) => {
              const [w, h] = e.target.value.split('x').map(Number);
              if (w && h) onChangeSettings({ ...settings, width: w, height: h });
            }}
            className="w-full bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-lg px-2.5 py-2 text-[var(--text-primary)] disabled:opacity-50 tabular-nums"
          >
            {selectedAspectDef.resolutions.map((res) => (
              <option key={res.label} value={`${res.width}x${res.height}`}>
                {res.label}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* FPS & Bitrate */}
      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label className="block text-[var(--text-muted)] mb-1">FPS (Kadr/san)</label>
          <select
            disabled={isRecording}
            value={settings.fps}
            onChange={(e) =>
              onChangeSettings({
                ...settings,
                fps: Number(e.target.value) as 24 | 30 | 60,
              })
            }
            className="w-full bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-lg px-2.5 py-2 text-[var(--text-primary)] disabled:opacity-50 tabular-nums"
          >
            <option value={24}>24 FPS</option>
            <option value={30}>30 FPS</option>
            <option value={60}>60 FPS</option>
          </select>
        </div>

        <div>
          <label className="block text-[var(--text-muted)] mb-1">Bitrate</label>
          <select
            disabled={isRecording}
            value={settings.videoBitsPerSecond}
            onChange={(e) =>
              onChangeSettings({
                ...settings,
                videoBitsPerSecond: Number(e.target.value),
              })
            }
            className="w-full bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-lg px-2.5 py-2 text-[var(--text-primary)] disabled:opacity-50"
          >
            {BITRATE_OPTIONS.map((b) => (
              <option key={b.value} value={b.value}>
                {b.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Start / Stop Button */}
      <button
        type="button"
        onClick={onToggleRecord}
        className={`w-full py-2.5 px-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-colors ${
          isRecording
            ? 'bg-rose-600 hover:bg-rose-500 text-white'
            : 'bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)]'
        }`}
      >
        {isRecording ? (
          <>
            <Square className="w-4 h-4 fill-current" />
            <span className="tabular-nums">Yazılmanı Dayandır ({mins}:{secs})</span>
          </>
        ) : (
          <>
            <Video className="w-4 h-4" />
            <span>Video Yazılmasını Başlat</span>
          </>
        )}
      </button>
    </div>
  );
};
