import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Download,
  FileAudio,
  FolderOpen,
  Link2,
  ListPlus,
  Music2,
  RefreshCw,
  Repeat,
  Repeat1,
  RotateCcw,
  Search,
  Shuffle,
  Trash2,
  X,
} from 'lucide-react';
import {
  AUDIO_ACCEPT_ATTR,
  getFormatBadgeStyle,
  normalizeFormatLabel,
} from '../audio/audioFormats';
import { CustomSelect } from './ui/CustomSelect';
import { DjCrossfader } from './ui/DjCrossfader';
import type { AudioTrack, RepeatMode } from '../types/visualizer';

export type LibraryTab = 'default' | 'user';
export type LibrarySortOption = 'added' | 'name-asc' | 'name-desc' | 'dur-asc' | 'dur-desc' | 'artist';
export type LibraryFilterPreset = 'all' | 'file' | 'url' | 'short' | 'long';

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '--:--';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

interface LibraryPanelProps {
  activeTab: LibraryTab;
  tracks: AudioTrack[];
  activeTrackId: string | null;
  currentTime: number;
  duration: number;
  shuffle: boolean;
  repeatMode: RepeatMode;
  crossTabPlayback: boolean;
  sortBy: LibrarySortOption;
  filterLayout: LibraryFilterPreset;
  onChangeTab: (tab: LibraryTab) => void;
  onPlayTrack: (trackId: string) => void;
  onSetPlayNext: (trackId: string) => void;
  onRemoveTrack: (trackId: string) => void;
  onAddFiles: (files: FileList) => void;
  onAddUrl: (url: string, title?: string) => void;
  onRefreshDefaultFolder: () => void;
  onSeek: (time: number) => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onToggleCrossTabPlayback: () => void;
  onChangeSortBy: (sort: LibrarySortOption) => void;
  onChangeFilterLayout: (filter: LibraryFilterPreset) => void;
  onResetLibrarySettings: () => void;
  onClose: () => void;
}

export const LibraryPanel: React.FC<LibraryPanelProps> = ({
  activeTab,
  tracks,
  activeTrackId,
  currentTime,
  duration,
  shuffle,
  repeatMode,
  crossTabPlayback,
  sortBy,
  filterLayout,
  onChangeTab,
  onPlayTrack,
  onSetPlayNext,
  onRemoveTrack,
  onAddFiles,
  onAddUrl,
  onRefreshDefaultFolder,
  onSeek,
  onToggleShuffle,
  onCycleRepeat,
  onToggleCrossTabPlayback,
  onChangeSortBy,
  onChangeFilterLayout,
  onResetLibrarySettings,
  onClose,
}) => {
  const [search, setSearch] = useState('');
  const [showUrlForm, setShowUrlForm] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [urlTitle, setUrlTitle] = useState('');

  const filePickerRef = useRef<HTMLInputElement | null>(null);
  const folderPickerRef = useRef<HTMLInputElement | null>(null);

  const visibleTracks = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = tracks.filter((t) => {
      if (t.sourceTab !== activeTab) return false;
      if (filterLayout === 'file' && t.origin !== 'file' && t.origin !== 'default') return false;
      if (filterLayout === 'url' && t.origin !== 'url') return false;
      if (filterLayout === 'short' && t.duration > 0 && t.duration >= 120) return false;
      if (filterLayout === 'long' && t.duration > 0 && t.duration < 120) return false;
      if (
        q &&
        !t.title.toLowerCase().includes(q) &&
        !t.artist.toLowerCase().includes(q) &&
        !(t.musicalKey || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      switch (sortBy) {
        case 'name-asc':
          return a.title.localeCompare(b.title);
        case 'name-desc':
          return b.title.localeCompare(a.title);
        case 'dur-asc':
          return (a.duration || 0) - (b.duration || 0);
        case 'dur-desc':
          return (b.duration || 0) - (a.duration || 0);
        case 'artist':
          return a.artist.localeCompare(b.artist);
        case 'added':
        default:
          return a.addedAt - b.addedAt;
      }
    });
    return sorted;
  }, [tracks, activeTab, filterLayout, search, sortBy]);

  const handleUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    onAddUrl(trimmed, urlTitle.trim() || undefined);
    setUrlInput('');
    setUrlTitle('');
    setShowUrlForm(false);
  };

  const handleDownloadTrack = (track: AudioTrack) => {
    const fmt = normalizeFormatLabel(track.format || track.mimeType, track.url).toLowerCase();
    const safeTitle = track.title.replace(/[^\p{L}\p{N}_-]+/gu, '_').replace(/^_+|_+$/g, '') || 'audio';
    const ext = fmt && fmt !== 'audio' ? fmt : 'mp3';
    const a = document.createElement('a');
    a.href = track.url;
    a.download = `${safeTitle}.${ext}`;
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <section
      aria-label="Musiqi Kitabxanası"
      className="h-full flex flex-col bg-[var(--bg-canvas)] overflow-y-auto overflow-x-hidden p-1.5 sm:p-4"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
          onAddFiles(e.dataTransfer.files);
        }
      }}
    >
      <input
        ref={filePickerRef}
        type="file"
        multiple
        accept={AUDIO_ACCEPT_ATTR}
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            onAddFiles(e.target.files);
          }
          e.target.value = '';
        }}
      />

      <input
        ref={folderPickerRef}
        type="file"
        multiple
        {...({ webkitdirectory: '', directory: '' } as React.InputHTMLAttributes<HTMLInputElement>)}
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            onAddFiles(e.target.files);
          }
          e.target.value = '';
        }}
      />

      <div className="max-w-[1600px] w-full mx-auto bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-2 sm:p-5 flex flex-col gap-2.5 sm:gap-3.5 flex-1 min-h-0">
        {/* Header with Shuffle, Repeat, Cross-Tab Toggle, Reset, Close */}
        <div className="flex flex-wrap items-center justify-between gap-1.5 pb-2.5 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-1.5 min-w-0">
            <Music2 className="w-4 h-4 text-[var(--accent)] shrink-0" />
            <h2 className="text-xs sm:text-base font-bold text-[var(--text-primary)] truncate">
              Musiqi Kitabxanası
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={onToggleShuffle}
              aria-pressed={shuffle}
              title="Qarışıq oxutma (Shuffle)"
              className={`px-2 py-1 rounded-lg text-[11px] font-medium flex items-center gap-1 dj-led-btn ${
                shuffle ? 'dj-led-btn-active' : 'text-[var(--text-secondary)]'
              }`}
            >
              <Shuffle className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Qarışıq</span>
            </button>

            <button
              type="button"
              onClick={onCycleRepeat}
              title={`Təkrar rejimi: ${repeatMode}`}
              className={`px-2 py-1 rounded-lg text-[11px] font-medium flex items-center gap-1 dj-led-btn ${
                repeatMode !== 'off' ? 'dj-led-btn-active' : 'text-[var(--text-secondary)]'
              }`}
            >
              {repeatMode === 'one' ? (
                <Repeat1 className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <Repeat className="w-3.5 h-3.5 shrink-0" />
              )}
              <span className="hidden sm:inline">
                {repeatMode === 'one' ? 'Bir trek' : repeatMode === 'all' ? 'Hamısı' : 'Təkrar Yox'}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleCrossTabPlayback}
              aria-pressed={crossTabPlayback}
              title="Default və İstifadəçi siyahıları arasında avtomatik keçid (Açıq / Bağlı)"
              className={`px-2 py-1 rounded-lg text-[11px] font-medium flex items-center gap-1 dj-led-btn ${
                crossTabPlayback ? 'dj-led-btn-active' : 'text-[var(--text-secondary)]'
              }`}
            >
              <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden md:inline">
                {crossTabPlayback ? 'Tab Keçidi: Açıq' : 'Yalnız Cari Tab'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSearch('');
                onResetLibrarySettings();
              }}
              title="Kitabxana ayarlarını sıfırla"
              className="px-2 py-1 rounded-lg text-[11px] font-medium text-[var(--text-primary)] dj-led-btn flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Sıfırla</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Kitabxananı bağla"
              className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] dj-led-btn"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrub Bar (DJ Crossfader style — zero native range inputs) */}
        <div className="flex items-center gap-1.5 sm:gap-3 bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-lg px-2 sm:px-3 py-1.5">
          <span className="text-[10px] sm:text-xs text-[var(--text-muted)] tabular-nums w-8 sm:w-10 text-right shrink-0">
            {formatTime(currentTime)}
          </span>
          <div className="flex-1 min-w-0">
            <DjCrossfader
              compact
              value={duration > 0 ? currentTime : 0}
              min={0}
              max={duration > 0 ? duration : 100}
              step={0.5}
              disabled={duration <= 0}
              ariaLabel="Mahnı vaxt çubuğu"
              onChange={onSeek}
            />
          </div>
          <span className="text-[10px] sm:text-xs text-[var(--text-muted)] tabular-nums w-8 sm:w-10 shrink-0">
            {formatTime(duration)}
          </span>
        </div>

        {/* 2 Tabs: Default (Project Folder) vs User */}
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex flex-wrap items-center gap-1 bg-[var(--bg-input)] p-1 rounded-lg border border-[var(--border-subtle)] max-w-full">
            <button
              type="button"
              onClick={() => onChangeTab('default')}
              className={`px-2 sm:px-3 py-1 rounded-md text-[11px] sm:text-xs font-semibold transition-colors ${
                activeTab === 'default'
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              Default ({tracks.filter((t) => t.sourceTab === 'default').length})
            </button>
            <button
              type="button"
              onClick={() => onChangeTab('user')}
              className={`px-2 sm:px-3 py-1 rounded-md text-[11px] sm:text-xs font-semibold transition-colors ${
                activeTab === 'user'
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              İstifadəçi ({tracks.filter((t) => t.sourceTab === 'user').length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {activeTab === 'default' && (
              <button
                type="button"
                onClick={onRefreshDefaultFolder}
                title="public/audio qovluğunu yenidən skan et"
                className="px-2 py-1.5 rounded-lg text-[11px] font-medium text-[var(--text-primary)] dj-led-btn flex items-center gap-1"
              >
                <RefreshCw className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                <span className="hidden min-[240px]:inline">Yenilə</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => filePickerRef.current?.click()}
              title="Musiqi faylları əlavə et"
              className="px-2 py-1.5 rounded-lg text-[11px] font-semibold bg-[var(--accent)] text-[var(--accent-fg)] flex items-center gap-1"
            >
              <FileAudio className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden min-[260px]:inline">Musiqi</span>
            </button>
            <button
              type="button"
              onClick={() => folderPickerRef.current?.click()}
              title="Qovluq əlavə et"
              className="px-2 py-1.5 rounded-lg text-[11px] font-medium text-[var(--text-primary)] dj-led-btn flex items-center gap-1"
            >
              <FolderOpen className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
              <span className="hidden min-[280px]:inline">Qovluq</span>
            </button>
            <button
              type="button"
              onClick={() => setShowUrlForm((v) => !v)}
              title="URL axını əlavə et"
              className="px-2 py-1.5 rounded-lg text-[11px] font-medium text-[var(--text-primary)] dj-led-btn flex items-center gap-1"
            >
              <Link2 className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
              <span className="hidden min-[240px]:inline">URL</span>
            </button>
          </div>
        </div>

        {/* Add via URL Form */}
        {showUrlForm && (
          <form
            onSubmit={handleUrlSubmit}
            className="grid grid-cols-1 sm:grid-cols-12 gap-2 bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-lg p-2 sm:p-3"
          >
            <input
              type="url"
              required
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://example.com/track.mp3"
              className="sm:col-span-6 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-md px-2 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)] min-w-0"
            />
            <input
              type="text"
              value={urlTitle}
              onChange={(e) => setUrlTitle(e.target.value)}
              placeholder="Mahnı adı (istəyə görə)"
              className="sm:col-span-4 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-md px-2 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)] min-w-0"
            />
            <button
              type="submit"
              className="sm:col-span-2 px-3 py-1.5 rounded-md text-xs font-semibold bg-[var(--accent)] text-[var(--accent-fg)]"
            >
              Əlavə Et
            </button>
          </form>
        )}

        {/* Search, CustomSelect Filter Layout, CustomSelect Sort */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-1.5 sm:gap-2">
          <div className="sm:col-span-5 relative min-w-0">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Mahnı, tonallıq axtar..."
              className="w-full bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-lg pl-8 pr-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)] min-w-0"
            />
          </div>

          <div className="sm:col-span-4 min-w-0">
            <CustomSelect
              ariaLabel="Hazır düzülüş filtri"
              value={filterLayout}
              options={[
                { value: 'all', label: 'Düzülüş: Hamısı' },
                { value: 'file', label: 'Yalnız Yerli Fayllar' },
                { value: 'url', label: 'Yalnız URL Axınları' },
                { value: 'short', label: 'Qısa Treklər (< 2 dəq)' },
                { value: 'long', label: 'Uzun Treklər (≥ 2 dəq)' },
              ]}
              onChange={(v) => onChangeFilterLayout(v as LibraryFilterPreset)}
            />
          </div>

          <div className="sm:col-span-3 min-w-0">
            <CustomSelect
              ariaLabel="Çeşidləmə"
              value={sortBy}
              options={[
                { value: 'added', label: 'Sıra: Əlavə olunma' },
                { value: 'name-asc', label: 'Ad (A → Z)' },
                { value: 'name-desc', label: 'Ad (Z → A)' },
                { value: 'dur-asc', label: 'Müddət (Qısa → Uzun)' },
                { value: 'dur-desc', label: 'Müddət (Uzun → Qısa)' },
                { value: 'artist', label: 'Sənətçi' },
              ]}
              onChange={(v) => onChangeSortBy(v as LibrarySortOption)}
            />
          </div>
        </div>

        {/* Track List */}
        <div className="flex-1 min-h-[140px] overflow-y-auto divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] rounded-xl bg-[var(--bg-input)]">
          {visibleTracks.length === 0 ? (
            <div className="p-4 sm:p-8 text-center text-xs text-[var(--text-muted)]">
              {activeTab === 'user'
                ? 'İstifadəçi siyahısı boşdur. Yuxarıdakı düymələrlə musiqi faylı, qovluq və ya URL əlavə edin.'
                : 'Axtarışa uyğun default trek tapılmadı. public/audio qovluğuna fayl əlavə etmisinizsə yenilə düyməsini sıxın.'}
            </div>
          ) : (
            visibleTracks.map((track, idx) => {
              const isActive = track.id === activeTrackId;
              const formatTag = normalizeFormatLabel(track.format || track.mimeType, track.url);
              const badgeStyle = getFormatBadgeStyle(formatTag);
              const showArtist =
                track.origin === 'url'
                  ? 'URL Axını'
                  : track.origin === 'file' && track.artist !== 'İstifadəçi Faylı'
                    ? track.artist
                    : null;

              return (
                <div
                  key={track.id}
                  className={`flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 px-2 sm:px-3 py-2 transition-colors ${
                    isActive ? 'bg-[var(--accent-soft)]' : 'hover:bg-[var(--bg-elevated)]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onPlayTrack(track.id)}
                    className="flex-1 min-w-0 text-left flex items-center gap-2"
                  >
                    <span className="text-[11px] tabular-nums w-5 text-right text-[var(--text-muted)] shrink-0">
                      {isActive ? '▶' : `${idx + 1}.`}
                    </span>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div
                        className={`text-xs sm:text-sm truncate ${
                          isActive
                            ? 'text-[var(--accent)] font-bold'
                            : 'text-[var(--text-primary)] font-medium'
                        }`}
                      >
                        {track.title}
                      </div>

                      {/* Real Audio Metadata Badges + Distinct Per-Format Color Badge */}
                      <div className="flex flex-wrap items-center gap-1 text-[10px] leading-none">
                        <span
                          style={badgeStyle}
                          className="px-1.5 py-0.5 rounded border font-bold tracking-wide shrink-0"
                        >
                          {formatTag}
                        </span>

                        {showArtist && (
                          <span className="text-[var(--text-muted)] truncate max-w-[140px]">
                            {showArtist}
                          </span>
                        )}

                        {track.musicalKey && (
                          <span
                            title="Aşkarlanmış Tonallıq"
                            className="px-1.5 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)] font-semibold shrink-0"
                          >
                            {track.musicalKey}
                          </span>
                        )}

                        {typeof track.bpm === 'number' && track.bpm > 0 && (
                          <span
                            title="Ölçülmüş Temp (BPM)"
                            className="px-1.5 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)] font-semibold tabular-nums shrink-0"
                          >
                            {track.bpm} BPM
                          </span>
                        )}

                        {typeof track.gainDb === 'number' && Number.isFinite(track.gainDb) && (
                          <span
                            title="İnteqrasiya edilmiş Səs Səviyyəsi (Gain)"
                            className="px-1.5 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-muted)] tabular-nums shrink-0"
                          >
                            {track.gainDb > 0 ? `+${track.gainDb.toFixed(1)}` : track.gainDb.toFixed(1)} dB
                          </span>
                        )}

                        {track.analysisStatus === 'pending' && (
                          <span className="text-[10px] text-[var(--text-muted)] italic">
                            Analiz...
                          </span>
                        )}
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center gap-0.5 sm:gap-1 shrink-0 ml-auto">
                    <span className="text-[11px] text-[var(--text-muted)] tabular-nums mr-1 hidden min-[240px]:inline">
                      {formatTime(track.duration)}
                    </span>

                    <button
                      type="button"
                      onClick={() => onSetPlayNext(track.id)}
                      title="Növbəti oxunan təyin et"
                      aria-label={`${track.title} növbəti oxunan təyin et`}
                      className="p-1.5 rounded-md text-[var(--text-secondary)] hover:text-[var(--accent)] hover:bg-[var(--bg-surface)]"
                    >
                      <ListPlus className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDownloadTrack(track)}
                      title="Faylı endir"
                      aria-label={`${track.title} endir`}
                      className="p-1.5 rounded-md text-[var(--text-secondary)] hover:text-[var(--accent)] hover:bg-[var(--bg-surface)]"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>

                    {track.sourceTab === 'user' && (
                      <button
                        type="button"
                        onClick={() => onRemoveTrack(track.id)}
                        title="Sil"
                        aria-label={`${track.title} sil`}
                        className="p-1.5 rounded-md text-[var(--text-secondary)] hover:text-rose-500 hover:bg-[var(--bg-surface)]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
};
