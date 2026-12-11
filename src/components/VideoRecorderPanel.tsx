import React, { useMemo } from 'react';
import { RotateCcw, Square, Video } from 'lucide-react';
import {
  getSupportedVideoMimeTypes,
  VIDEO_ASPECT_RATIOS,
} from '../video/VideoExporter';
import { CustomSelect } from './ui/CustomSelect';
import type { VideoAspectRatio, VideoExportSettings } from '../types/visualizer';

interface VideoRecorderPanelProps {
  settings: VideoExportSettings;
  canvasSize: { width: number; height: number };
  isRecording: boolean;
  recordSeconds: number;
  onChangeSettings: (next: VideoExportSettings) => void;
  onResetSettings: () => void;
  onToggleRecord: () => void;
}

const BITRATE_OPTIONS = [
  { label: '2.5 Mbps (Yüngül)', value: '2500000' },
  { label: '5 Mbps (Standart HD)', value: '5000000' },
  { label: '8 Mbps (Yüksək)', value: '8000000' },
  { label: '12 Mbps (Full HD Pro)', value: '12000000' },
  { label: '20 Mbps (Ultra)', value: '20000000' },
];

export const VideoRecorderPanel: React.FC<VideoRecorderPanelProps> = ({
  settings,
  canvasSize,
  isRecording,
  recordSeconds,
  onChangeSettings,
  onResetSettings,
  onToggleRecord,
}) => {
  const supportedFormats = useMemo(() => getSupportedVideoMimeTypes(), []);

  const formatOptions = useMemo(
    () => [
      {
        value: 'auto',
        label: `Avtomatik (${supportedFormats[0]?.label || 'WebM'})`,
      },
      ...supportedFormats.map((fmt) => ({
        value: fmt.mimeType,
        label: fmt.label,
      })),
    ],
    [supportedFormats]
  );

  const aspectOptions = useMemo(
    () => VIDEO_ASPECT_RATIOS.map((ar) => ({ value: ar.id, label: ar.label })),
    []
  );

  const selectedAspectDef = useMemo(
    () =>
      VIDEO_ASPECT_RATIOS.find((a) => a.id === settings.aspectRatio) ??
      VIDEO_ASPECT_RATIOS[0],
    [settings.aspectRatio]
  );

  const resolutionOptions = useMemo(
    () =>
      selectedAspectDef.resolutions.map((res) => ({
        value: `${res.width}x${res.height}`,
        label: res.label,
      })),
    [selectedAspectDef]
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
    <div className="flex-1 overflow-y-auto overflow-x-hidden p-2 sm:p-3.5 space-y-2.5 sm:space-y-3.5 text-xs">
      {/* Default Canvas Info Banner + Reset */}
      <div className="bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-xl p-2 sm:p-3 flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5 min-w-0">
          <div className="font-semibold text-[var(--text-primary)] truncate">
            Default Kanvas Ölçüsü
          </div>
          <div className="text-[var(--text-secondary)] tabular-nums text-[11px]">
            Cari ekran: <strong>{canvasSize.width} × {canvasSize.height} px</strong>
          </div>
        </div>

        <button
          type="button"
          disabled={isRecording}
          onClick={onResetSettings}
          title="Video ayarlarını sıfırla"
          className="px-2 py-1 rounded-lg font-semibold bg-[var(--accent-soft)] hover:bg-[var(--accent)] text-[var(--accent)] hover:text-[var(--accent-fg)] border border-[var(--accent)]/45 hover:border-[var(--accent)] transition-colors flex items-center gap-1 disabled:opacity-50 shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Sıfırla</span>
        </button>
      </div>

      {/* Format / Codec */}
      <div>
        <label className="block text-[var(--text-muted)] mb-1">Video Formatı / Kodek</label>
        <CustomSelect
          ariaLabel="Video formatı və kodek"
          disabled={isRecording}
          value={settings.formatPreference}
          options={formatOptions}
          onChange={(v) => onChangeSettings({ ...settings, formatPreference: v })}
        />
      </div>

      {/* Aspect Ratio */}
      <div>
        <label className="block text-[var(--text-muted)] mb-1">Aspect Ratio (Tərəf Nisbəti)</label>
        <CustomSelect
          ariaLabel="Aspect Ratio"
          disabled={isRecording}
          value={settings.aspectRatio}
          options={aspectOptions}
          onChange={(v) => handleAspectChange(v as VideoAspectRatio)}
        />
      </div>

      {/* Dynamic Video Resolution per Aspect Ratio */}
      <div>
        <label className="block text-[var(--text-muted)] mb-1">Video Ölçüsü (Resolution)</label>
        {settings.aspectRatio === 'canvas' ? (
          <div className="bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-lg px-2.5 py-2 text-[var(--text-primary)] tabular-nums truncate">
            Default Kanvas: {canvasSize.width} × {canvasSize.height} px
          </div>
        ) : (
          <CustomSelect
            ariaLabel="Video ölçüsü"
            disabled={isRecording}
            value={`${settings.width}x${settings.height}`}
            options={resolutionOptions}
            onChange={(val) => {
              const [w, h] = val.split('x').map(Number);
              if (w && h) onChangeSettings({ ...settings, width: w, height: h });
            }}
          />
        )}
      </div>

      {/* FPS & Bitrate */}
      <div className="grid grid-cols-1 min-[220px]:grid-cols-2 gap-2">
        <div>
          <label className="block text-[var(--text-muted)] mb-1">FPS (Kadr/san)</label>
          <CustomSelect
            ariaLabel="FPS kadr tezliyi"
            disabled={isRecording}
            value={String(settings.fps)}
            options={[
              { value: '24', label: '24 FPS' },
              { value: '30', label: '30 FPS' },
              { value: '60', label: '60 FPS' },
            ]}
            onChange={(v) =>
              onChangeSettings({
                ...settings,
                fps: Number(v) as 24 | 30 | 60,
              })
            }
          />
        </div>

        <div>
          <label className="block text-[var(--text-muted)] mb-1">Bitrate</label>
          <CustomSelect
            ariaLabel="Video Bitrate"
            disabled={isRecording}
            value={String(settings.videoBitsPerSecond)}
            options={BITRATE_OPTIONS}
            onChange={(v) =>
              onChangeSettings({
                ...settings,
                videoBitsPerSecond: Number(v),
              })
            }
          />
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
