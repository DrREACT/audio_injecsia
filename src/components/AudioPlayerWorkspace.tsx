import React, { useEffect, useRef } from 'react';
import {
  Eye,
  Film,
  FolderPlus,
  Mic,
  MicOff,
  Music,
  Pause,
  Play,
  Radio,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { AudioEngine } from '../audio/AudioEngine';
import type { AudioSourceKind, AudioTrack, RepeatMode } from '../types/visualizer';
import { EqualizerPanel } from './EqualizerPanel';

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

interface AudioPlayerWorkspaceProps {
  audioEngine: AudioEngine;
  tracks: AudioTrack[];
  currentTrackIndex: number;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  muted: boolean;
  playbackRate: number;
  repeatMode: RepeatMode;
  shuffle: boolean;
  audioSource: AudioSourceKind;
  synthBpm: number;
  eqGains: number[];
  eqPreset: string;
  onSelectTrack: (index: number) => void;
  onRemoveTrack: (index: number) => void;
  onTogglePlay: () => void;
  onPrevTrack: () => void;
  onNextTrack: () => void;
  onSeek: (time: number) => void;
  onChangeVolume: (vol: number) => void;
  onToggleMute: () => void;
  onChangeSpeed: (rate: number) => void;
  onCycleRepeat: () => void;
  onToggleShuffle: () => void;
  onOpenFilePicker: () => void;
  onDropAudioFiles: (files: FileList) => void;
  onToggleSynth: () => void;
  onChangeSynthBpm: (bpm: number) => void;
  onToggleMic: () => void;
  onChangeEqBand: (index: number, val: number) => void;
  onApplyEqPreset: (name: string, values: number[]) => void;
  onOpenVisualization: (mode: 'studio' | 'theater') => void;
}

export const AudioPlayerWorkspace: React.FC<AudioPlayerWorkspaceProps> = ({
  audioEngine,
  tracks,
  currentTrackIndex,
  isPlaying,
  currentTime,
  duration,
  volume,
  muted,
  playbackRate,
  repeatMode,
  shuffle,
  audioSource,
  synthBpm,
  eqGains,
  eqPreset,
  onSelectTrack,
  onRemoveTrack,
  onTogglePlay,
  onPrevTrack,
  onNextTrack,
  onSeek,
  onChangeVolume,
  onToggleMute,
  onChangeSpeed,
  onCycleRepeat,
  onToggleShuffle,
  onOpenFilePicker,
  onDropAudioFiles,
  onToggleSynth,
  onChangeSynthBpm,
  onToggleMic,
  onChangeEqBand,
  onApplyEqPreset,
  onOpenVisualization,
}) => {
  const miniCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const currentTrack = tracks[currentTrackIndex] ?? null;

  // Real live mini spectrum meter inside Audio Player mode
  useEffect(() => {
    let rafId = 0;
    const draw = () => {
      const canvas = miniCanvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          ctx.fillStyle = '#090c12';
          ctx.fillRect(0, 0, w, h);

          const frame = audioEngine.sampleFrame(performance.now() / 1000, 0.016);
          const bars = 48;
          const step = w / bars;
          for (let i = 0; i < bars; i++) {
            const bin = Math.min(
              frame.frequencyData.length - 1,
              Math.floor(Math.pow(i / bars, 1.4) * frame.frequencyData.length * 0.55)
            );
            const val = frame.frequencyData[bin] / 255;
            const barH = Math.max(3, val * (h - 8));
            ctx.fillStyle = val > 0.72 ? '#f0883e' : '#38bdf8';
            ctx.fillRect(i * step + 2, h - barH - 2, Math.max(2, step - 4), barH);
          }
        }
      }
      rafId = requestAnimationFrame(draw);
    };
    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [audioEngine]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onDropAudioFiles(e.dataTransfer.files);
    }
  };

  return (
    <div
      className="flex-1 min-h-0 overflow-y-auto p-4 lg:p-6 bg-[#090c12]"
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Primary Audio Deck & Controls */}
        <section className="lg:col-span-7 flex flex-col gap-5">
          <div className="bg-[#11161f] border border-[#232b38] rounded-xl p-5 flex flex-col gap-5">
            {/* Active Source & Track Headline */}
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <div className="text-xs text-[#8b949e] flex items-center gap-2">
                  <span>
                    {audioSource === 'synth'
                      ? 'Səs Generatoru'
                      : audioSource === 'mic'
                        ? 'Canlı Mikrofon Girişi'
                        : 'Audio Fayl Pleyeri'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {tracks.length > 0 ? `${tracks.length} trek növbədə` : 'Fayl gözlənilir'}
                  </span>
                </div>
                <h1 className="font-display text-xl sm:text-2xl font-bold text-[#f0f6fc] mt-1 truncate">
                  {audioSource === 'synth'
                    ? `Sintezator Groove (${synthBpm} BPM)`
                    : audioSource === 'mic'
                      ? 'Mikrofon / Line-In Canlı Axın'
                      : currentTrack
                        ? currentTrack.title
                        : 'Audio faylı əlavə edin və ya Nümunə Səsi başladın'}
                </h1>
                <p className="text-xs text-[#8b949e] mt-1 truncate">
                  {audioSource === 'file' && currentTrack
                    ? `${currentTrack.artist} · ${currentTrack.mimeType || 'Audio'}`
                    : 'MP3, WAV, FLAC, OGG, M4A, AAC fayllarını sürükləyib buraya buraxın'}
                </p>
              </div>

              {/* Primary Visualization CTA ("Görüntü") */}
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenVisualization('studio')}
                  className="px-4 py-2.5 rounded-lg text-sm font-semibold bg-[#f0883e] hover:bg-[#f59a58] text-[#090c12] transition-colors flex items-center gap-2 whitespace-nowrap"
                >
                  <Eye className="w-4 h-4" aria-hidden="true" />
                  <span>Görüntü Aç</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenVisualization('theater')}
                  className="px-3.5 py-2.5 rounded-lg text-sm font-medium bg-[#171e29] hover:bg-[#1f2836] text-[#38bdf8] border border-[#2d3748] transition-colors flex items-center gap-2 whitespace-nowrap"
                >
                  <Film className="w-4 h-4" aria-hidden="true" />
                  <span>Video Rejimi</span>
                </button>
              </div>
            </div>

            {/* Live mini frequency bars */}
            <div className="rounded-lg overflow-hidden border border-[#232b38] bg-[#090c12]">
              <canvas
                ref={miniCanvasRef}
                width={640}
                height={76}
                className="w-full h-[76px] block"
              />
            </div>

            {/* Seek Timeline */}
            <div className="flex flex-col gap-1.5">
              <input
                type="range"
                min={0}
                max={duration > 0 ? duration : 100}
                step={0.1}
                value={duration > 0 ? currentTime : 0}
                disabled={audioSource !== 'file' || !currentTrack}
                aria-label="Audio vaxt çubuğu"
                onChange={(e) => onSeek(Number(e.target.value))}
                className="studio-range w-full disabled:opacity-40"
              />
              <div className="flex justify-between text-xs font-mono-code text-[#8b949e] tabular-nums">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>

            {/* Main Transport Controls */}
            <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onToggleShuffle}
                  aria-label="Qarışıq oxutma"
                  aria-pressed={shuffle}
                  className={`p-2 rounded-lg border transition-colors ${
                    shuffle
                      ? 'bg-[#171e29] border-[#38bdf8] text-[#38bdf8]'
                      : 'border-[#232b38] text-[#8b949e] hover:text-[#e6edf3]'
                  }`}
                >
                  <Shuffle className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={onPrevTrack}
                  aria-label="Əvvəlki trek"
                  className="p-2 rounded-lg border border-[#232b38] text-[#c9d1d9] hover:bg-[#171e29] transition-colors"
                >
                  <SkipBack className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={onTogglePlay}
                  aria-label={isPlaying ? 'Dayandır' : 'Oynat'}
                  className="w-11 h-11 rounded-full bg-[#f0883e] hover:bg-[#f59a58] text-[#090c12] flex items-center justify-center transition-colors"
                >
                  {isPlaying ? (
                    <Pause className="w-5 h-5 fill-current" />
                  ) : (
                    <Play className="w-5 h-5 fill-current ml-0.5" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={onNextTrack}
                  aria-label="Növbəti trek"
                  className="p-2 rounded-lg border border-[#232b38] text-[#c9d1d9] hover:bg-[#171e29] transition-colors"
                >
                  <SkipForward className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={onCycleRepeat}
                  aria-label={`Təkrar rejimi: ${repeatMode}`}
                  className={`p-2 rounded-lg border transition-colors ${
                    repeatMode !== 'off'
                      ? 'bg-[#171e29] border-[#f0883e] text-[#f0883e]'
                      : 'border-[#232b38] text-[#8b949e] hover:text-[#e6edf3]'
                  }`}
                >
                  {repeatMode === 'one' ? (
                    <Repeat1 className="w-4 h-4" />
                  ) : (
                    <Repeat className="w-4 h-4" />
                  )}
                </button>
              </div>

              {/* Speed + Volume */}
              <div className="flex items-center gap-3">
                <select
                  aria-label="Oxutma sürəti"
                  value={playbackRate}
                  onChange={(e) => onChangeSpeed(Number(e.target.value))}
                  className="bg-[#090c12] border border-[#232b38] rounded-lg px-2.5 py-1.5 text-xs font-mono-code text-[#e6edf3] tabular-nums outline-none focus:border-[#38bdf8]"
                >
                  <option value={0.5}>0.5x</option>
                  <option value={0.75}>0.75x</option>
                  <option value={1}>1.0x</option>
                  <option value={1.25}>1.25x</option>
                  <option value={1.5}>1.5x</option>
                  <option value={2}>2.0x</option>
                </select>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onToggleMute}
                    aria-label={muted ? 'Səsi aç' : 'Səsi kəs'}
                    className="p-1.5 rounded-lg text-[#c9d1d9] hover:bg-[#171e29]"
                  >
                    {muted || volume === 0 ? (
                      <VolumeX className="w-4 h-4 text-[#f43f5e]" />
                    ) : (
                      <Volume2 className="w-4 h-4" />
                    )}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={muted ? 0 : volume}
                    aria-label="Səs səviyyəsi"
                    onChange={(e) => onChangeVolume(Number(e.target.value))}
                    className="studio-range w-24"
                  />
                </div>
              </div>
            </div>

            {/* Audio Source Triggers */}
            <div className="border-t border-[#232b38] pt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onOpenFilePicker}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[#171e29] hover:bg-[#222b3a] text-[#e6edf3] border border-[#2d3748] flex items-center gap-1.5 whitespace-nowrap"
                >
                  <FolderPlus className="w-3.5 h-3.5 text-[#f0883e]" />
                  <span>Audio Fayl Əlavə Et</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleSynth}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                    audioSource === 'synth'
                      ? 'bg-[#238636] border-[#2ea043] text-white'
                      : 'bg-[#171e29] hover:bg-[#222b3a] text-[#e6edf3] border-[#2d3748]'
                  }`}
                >
                  <Radio className="w-3.5 h-3.5" />
                  <span>
                    {audioSource === 'synth' ? 'Sintezatoru Dayandır' : 'Nümunə Səs (Sintezator)'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onToggleMic}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                    audioSource === 'mic'
                      ? 'bg-[#da3633] border-[#f85149] text-white'
                      : 'bg-[#171e29] hover:bg-[#222b3a] text-[#e6edf3] border-[#2d3748]'
                  }`}
                >
                  {audioSource === 'mic' ? (
                    <MicOff className="w-3.5 h-3.5" />
                  ) : (
                    <Mic className="w-3.5 h-3.5 text-[#38bdf8]" />
                  )}
                  <span>{audioSource === 'mic' ? 'Mikrofonu Bağla' : 'Canlı Mikrofon'}</span>
                </button>
              </div>

              {audioSource === 'synth' && (
                <div className="flex items-center gap-2 text-xs text-[#8b949e]">
                  <span>Temp:</span>
                  <input
                    type="range"
                    min={80}
                    max={170}
                    step={2}
                    value={synthBpm}
                    aria-label="Sintezator BPM"
                    onChange={(e) => onChangeSynthBpm(Number(e.target.value))}
                    className="studio-range w-24"
                  />
                  <span className="font-mono-code text-[#f0883e] tabular-nums">{synthBpm} BPM</span>
                </div>
              )}
            </div>
          </div>

          {/* 10-Band EQ */}
          <EqualizerPanel
            gains={eqGains}
            activePreset={eqPreset}
            onChangeBand={onChangeEqBand}
            onApplyPreset={onApplyEqPreset}
          />
        </section>

        {/* Right: Playlist Queue */}
        <aside className="lg:col-span-5 bg-[#11161f] border border-[#232b38] rounded-xl p-5 flex flex-col min-h-[340px]">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#232b38]">
            <div className="flex items-center gap-2">
              <Music className="w-4 h-4 text-[#38bdf8]" aria-hidden="true" />
              <h2 className="font-display text-sm font-semibold text-[#f0f6fc]">
                Pleylist Növbəsi
              </h2>
            </div>
            <span className="text-xs font-mono-code text-[#8b949e] tabular-nums">
              {tracks.length} trek
            </span>
          </div>

          {tracks.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-6 border border-dashed border-[#232b38] rounded-xl mt-4 bg-[#090c12]">
              <Music className="w-8 h-8 text-[#484f58] mb-3" />
              <p className="text-sm font-medium text-[#c9d1d9]">
                Pleylist hazırda boşdur
              </p>
              <p className="text-xs text-[#8b949e] mt-1 max-w-xs">
                MP3, WAV, FLAC, OGG və ya M4A fayllarını buraya sürükləyin və ya test üçün Sintezatoru işə salın.
              </p>
              <div className="flex flex-wrap justify-center gap-2 mt-4">
                <button
                  type="button"
                  onClick={onOpenFilePicker}
                  className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#f0883e] text-[#090c12] hover:bg-[#f59a58] transition-colors"
                >
                  Audio Fayl Seç
                </button>
                <button
                  type="button"
                  onClick={onToggleSynth}
                  className="px-3.5 py-2 rounded-lg text-xs font-medium bg-[#171e29] text-[#e6edf3] border border-[#232b38] hover:bg-[#222b3a] transition-colors"
                >
                  Sintezatorla Test Et
                </button>
              </div>
            </div>
          ) : (
            <ul className="flex-1 overflow-y-auto divide-y divide-[#1b222e] mt-2">
              {tracks.map((track, idx) => {
                const active = idx === currentTrackIndex && audioSource === 'file';
                return (
                  <li
                    key={track.id}
                    className={`flex items-center justify-between gap-3 py-2.5 px-2 rounded-lg transition-colors ${
                      active ? 'bg-[#171e29]' : 'hover:bg-[#141a24]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectTrack(idx)}
                      className="flex-1 min-w-0 text-left flex items-center gap-3"
                    >
                      <span className="font-mono-code text-xs w-6 text-right text-[#8b949e] tabular-nums shrink-0">
                        {active ? '▶' : `${idx + 1}.`}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div
                          className={`text-sm truncate ${
                            active ? 'text-[#f0883e] font-semibold' : 'text-[#e6edf3]'
                          }`}
                        >
                          {track.title}
                        </div>
                        <div className="text-xs text-[#8b949e] truncate">
                          {track.artist}
                        </div>
                      </div>
                    </button>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono-code text-xs text-[#8b949e] tabular-nums">
                        {track.duration > 0 ? formatTime(track.duration) : '--:--'}
                      </span>
                      <button
                        type="button"
                        onClick={() => onRemoveTrack(idx)}
                        aria-label={`${track.title} trekini sil`}
                        className="p-1.5 rounded-md text-[#8b949e] hover:text-[#f43f5e] hover:bg-[#1f2633] transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>
      </div>
    </div>
  );
};

interface CompactTransportBarProps {
  title: string;
  audioSource: AudioSourceKind;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  muted: boolean;
  showEqDrawer: boolean;
  onTogglePlay: () => void;
  onPrevTrack: () => void;
  onNextTrack: () => void;
  onSeek: (time: number) => void;
  onChangeVolume: (vol: number) => void;
  onToggleMute: () => void;
  onToggleSynth: () => void;
  onToggleMic: () => void;
  onToggleEqDrawer: () => void;
  onCloseVisualization: () => void;
}

export const CompactTransportBar: React.FC<CompactTransportBarProps> = ({
  title,
  audioSource,
  isPlaying,
  currentTime,
  duration,
  volume,
  muted,
  showEqDrawer,
  onTogglePlay,
  onPrevTrack,
  onNextTrack,
  onSeek,
  onChangeVolume,
  onToggleMute,
  onToggleSynth,
  onToggleMic,
  onToggleEqDrawer,
  onCloseVisualization,
}) => {
  return (
    <footer className="h-14 shrink-0 border-t border-[#232b38] bg-[#11161f] px-3 lg:px-5 flex items-center justify-between gap-4">
      {/* Left: Transport + Track Title */}
      <div className="flex items-center gap-2.5 min-w-0 flex-1 max-w-md">
        <button
          type="button"
          onClick={onPrevTrack}
          aria-label="Əvvəlki trek"
          className="p-1.5 rounded-md text-[#c9d1d9] hover:bg-[#171e29]"
        >
          <SkipBack className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onTogglePlay}
          aria-label={isPlaying ? 'Dayandır' : 'Oynat'}
          className="w-8 h-8 rounded-full bg-[#f0883e] hover:bg-[#f59a58] text-[#090c12] flex items-center justify-center shrink-0"
        >
          {isPlaying ? (
            <Pause className="w-4 h-4 fill-current" />
          ) : (
            <Play className="w-4 h-4 fill-current ml-0.5" />
          )}
        </button>

        <button
          type="button"
          onClick={onNextTrack}
          aria-label="Növbəti trek"
          className="p-1.5 rounded-md text-[#c9d1d9] hover:bg-[#171e29]"
        >
          <SkipForward className="w-4 h-4" />
        </button>

        <div className="min-w-0 ml-1">
          <div className="text-xs font-medium text-[#f0f6fc] truncate">{title}</div>
          <div className="text-[11px] text-[#8b949e] truncate">
            {audioSource === 'synth'
              ? 'Sintezator aktiv'
              : audioSource === 'mic'
                ? 'Mikrofon girişi'
                : 'Audio fayl'}
          </div>
        </div>
      </div>

      {/* Center: Seek Bar */}
      <div className="hidden md:flex items-center gap-2.5 flex-1 max-w-md">
        <span className="font-mono-code text-[11px] text-[#8b949e] tabular-nums w-10 text-right">
          {formatTime(currentTime)}
        </span>
        <input
          type="range"
          min={0}
          max={duration > 0 ? duration : 100}
          step={0.1}
          value={duration > 0 ? currentTime : 0}
          disabled={audioSource !== 'file' || duration <= 0}
          aria-label="Audio vaxt çubuğu"
          onChange={(e) => onSeek(Number(e.target.value))}
          className="studio-range flex-1 disabled:opacity-40"
        />
        <span className="font-mono-code text-[11px] text-[#8b949e] tabular-nums w-10">
          {formatTime(duration)}
        </span>
      </div>

      {/* Right: Source quick toggles, EQ, Volume, Return to Player */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onToggleSynth}
          title="Nümunə Səs (Sintezator)"
          className={`px-2.5 py-1.5 rounded-md text-xs font-medium border whitespace-nowrap flex items-center gap-1 ${
            audioSource === 'synth'
              ? 'bg-[#238636] border-[#2ea043] text-white'
              : 'bg-[#171e29] border-[#232b38] text-[#c9d1d9] hover:text-white'
          }`}
        >
          <Radio className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Sintezator</span>
        </button>

        <button
          type="button"
          onClick={onToggleMic}
          title="Mikrofon"
          className={`p-1.5 rounded-md border ${
            audioSource === 'mic'
              ? 'bg-[#da3633] border-[#f85149] text-white'
              : 'bg-[#171e29] border-[#232b38] text-[#c9d1d9] hover:text-white'
          }`}
          aria-label="Mikrofon"
        >
          {audioSource === 'mic' ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
        </button>

        <button
          type="button"
          onClick={onToggleEqDrawer}
          aria-label="Ekvalayzer"
          className={`p-1.5 rounded-md border ${
            showEqDrawer
              ? 'bg-[#171e29] border-[#f0883e] text-[#f0883e]'
              : 'bg-[#171e29] border-[#232b38] text-[#c9d1d9] hover:text-white'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
        </button>

        <div className="hidden sm:flex items-center gap-1.5 px-1">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Səsi aç' : 'Səsi kəs'}
            className="p-1 text-[#c9d1d9] hover:text-white"
          >
            {muted || volume === 0 ? (
              <VolumeX className="w-3.5 h-3.5 text-[#f43f5e]" />
            ) : (
              <Volume2 className="w-3.5 h-3.5" />
            )}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={muted ? 0 : volume}
            aria-label="Səs səviyyəsi"
            onChange={(e) => onChangeVolume(Number(e.target.value))}
            className="studio-range w-16"
          />
        </div>

        <button
          type="button"
          onClick={onCloseVisualization}
          className="px-2.5 py-1.5 rounded-md text-xs font-medium bg-[#171e29] hover:bg-[#222b3a] text-[#e6edf3] border border-[#232b38] whitespace-nowrap"
        >
          Pleyerə Qayıt
        </button>
      </div>
    </footer>
  );
};
