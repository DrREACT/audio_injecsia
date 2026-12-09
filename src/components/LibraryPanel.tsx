import React, { useMemo, useRef, useState } from 'react';
import {
  FileAudio,
  FolderOpen,
  Link2,
  ListEnd,
  Music2,
  Repeat,
  Repeat1,
  Search,
  Shuffle,
  Trash2,
  X,
} from 'lucide-react';
import type { AudioTrack, RepeatMode } from '../types/visualizer';

export type LibraryTab = 'default' | 'user';
type SortOption = 'added' | 'name-asc' | 'name-desc' | 'dur-asc' | 'dur-desc' | 'artist';
type FilterPreset = 'all' | 'file' | 'url' | 'short' | 'long';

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
  onChangeTab: (tab: LibraryTab) => void;
  onPlayTrack: (trackId: string) => void;
  onSetPlayNext: (trackId: string) => void;
  onRemoveTrack: (trackId: string) => void;
  onAddFiles: (files: FileList) => void;
  onAddUrl: (url: string, title?: string) => void;
  onSeek: (time: number) => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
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
  onChangeTab,
  onPlayTrack,
  onSetPlayNext,
  onRemoveTrack,
  onAddFiles,
  onAddUrl,
  onSeek,
  onToggleShuffle,
  onCycleRepeat,
  onClose,
}) => {
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('added');
  const [filterLayout, setFilterLayout] = useState<FilterPreset>('all');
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
      if (q && !t.title.toLowerCase().includes(q) && !t.artist.toLowerCase().includes(q)) {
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

  return (
    <section
      aria-label="Musiqi Kitabxanası"
      className="h-full flex flex-col bg-[var(--bg-canvas)] overflow-y-auto p-2 sm:p-4 lg:p-6"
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
        accept="audio/*,.mp3,.wav,.ogg,.flac,.m4a,.aac,.opus,.webm"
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

      <div className="max-w-7xl w-full mx-auto bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-3 sm:p-5 flex flex-col gap-4 flex-1 min-h-0">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2">
            <Music2 className="w-4 h-4 text-[var(--accent)] shrink-0" />
            <h2 className="text-sm sm:text-base font-bold text-[var(--text-primary)]">
              Musiqi Kitabxanası & Pleylist
            </h2>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleShuffle}
              aria-pressed={shuffle}
              title="Qarışıq oxutma (Shuffle)"
              className={`px-2.5 py-1 rounded-lg text-xs font-medium border flex items-center gap-1 ${
                shuffle
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent font-semibold'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
              }`}
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Qarışıq</span>
            </button>

            <button
              type="button"
              onClick={onCycleRepeat}
              title={`Təkrar rejimi: ${repeatMode}`}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium border flex items-center gap-1 ${
                repeatMode !== 'off'
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent font-semibold'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
              }`}
            >
              {repeatMode === 'one' ? (
                <Repeat1 className="w-3.5 h-3.5" />
              ) : (
                <Repeat className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">
                {repeatMode === 'one' ? 'Bir trek' : repeatMode === 'all' ? 'Hamısı' : 'Təkrar Yox'}
              </span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Kitabxananı bağla"
              className="p-1.5 rounded-lg bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrub Bar */}
        <div className="flex items-center gap-3 bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-lg px-3 py-2">
          <span className="text-xs text-[var(--text-muted)] tabular-nums w-10 text-right">
            {formatTime(currentTime)}
          </span>
          <input
            type="range"
            min={0}
            max={duration > 0 ? duration : 100}
            step={0.1}
            value={duration > 0 ? currentTime : 0}
            disabled={duration <= 0}
            aria-label="Mahnı vaxt çubuğu"
            onChange={(e) => onSeek(Number(e.target.value))}
            className="studio-range flex-1 disabled:opacity-40"
          />
          <span className="text-xs text-[var(--text-muted)] tabular-nums w-10">
            {formatTime(duration)}
          </span>
        </div>

        {/* 2 Tabs: Default (Project Folder) vs User */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1 bg-[var(--bg-input)] p-1 rounded-lg border border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => onChangeTab('default')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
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
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                activeTab === 'user'
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              İstifadəçi ({tracks.filter((t) => t.sourceTab === 'user').length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => filePickerRef.current?.click()}
              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[var(--accent)] text-[var(--accent-fg)] flex items-center gap-1.5"
            >
              <FileAudio className="w-3.5 h-3.5" />
              <span>Musiqi Əlavə Et</span>
            </button>
            <button
              type="button"
              onClick={() => folderPickerRef.current?.click()}
              className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-subtle)] hover:border-[var(--accent)] flex items-center gap-1.5"
            >
              <FolderOpen className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>Qovluq</span>
            </button>
            <button
              type="button"
              onClick={() => setShowUrlForm((v) => !v)}
              className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-subtle)] hover:border-[var(--accent)] flex items-center gap-1.5"
            >
              <Link2 className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>URL</span>
            </button>
          </div>
        </div>

        {/* Add via URL Form */}
        {showUrlForm && (
          <form
            onSubmit={handleUrlSubmit}
            className="grid grid-cols-1 sm:grid-cols-12 gap-2 bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-lg p-3"
          >
            <input
              type="url"
              required
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://example.com/track.mp3"
              className="sm:col-span-6 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-md px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
            />
            <input
              type="text"
              value={urlTitle}
              onChange={(e) => setUrlTitle(e.target.value)}
              placeholder="Mahnı adı (istəyə görə)"
              className="sm:col-span-4 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-md px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
            />
            <button
              type="submit"
              className="sm:col-span-2 px-3 py-1.5 rounded-md text-xs font-semibold bg-[var(--accent)] text-[var(--accent-fg)]"
            >
              Əlavə Et
            </button>
          </form>
        )}

        {/* Search, Layout Preset Filter, Sort */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
          <div className="sm:col-span-5 relative">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Mahnı və ya sənətçi axtar..."
              className="w-full bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-lg pl-8 pr-3 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
            />
          </div>

          <select
            aria-label="Hazır düzülüş filtri"
            value={filterLayout}
            onChange={(e) => setFilterLayout(e.target.value as FilterPreset)}
            className="sm:col-span-4 bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-lg px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
          >
            <option value="all">Düzülüş: Hamısı</option>
            <option value="file">Yalnız Yerli Fayllar</option>
            <option value="url">Yalnız URL Axınları</option>
            <option value="short">Qısa Treklər (&lt; 2 dəq)</option>
            <option value="long">Uzun Treklər (≥ 2 dəq)</option>
          </select>

          <select
            aria-label="Çeşidləmə"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="sm:col-span-3 bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-lg px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
          >
            <option value="added">Sıra: Əlavə olunma</option>
            <option value="name-asc">Ad (A → Z)</option>
            <option value="name-desc">Ad (Z → A)</option>
            <option value="dur-asc">Müddət (Qısa → Uzun)</option>
            <option value="dur-desc">Müddət (Uzun → Qısa)</option>
            <option value="artist">Sənətçi</option>
          </select>
        </div>

        {/* Track List */}
        <div className="flex-1 min-h-[160px] overflow-y-auto divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] rounded-xl bg-[var(--bg-input)]">
          {visibleTracks.length === 0 ? (
            <div className="p-8 text-center text-xs text-[var(--text-muted)]">
              {activeTab === 'user'
                ? 'İstifadəçi siyahısı boşdur. Yuxarıdakı düymələrlə musiqi faylı, qovluq və ya URL əlavə edin.'
                : 'Axtarışa uyğun default trek tapılmadı.'}
            </div>
          ) : (
            visibleTracks.map((track, idx) => {
              const isActive = track.id === activeTrackId;
              return (
                <div
                  key={track.id}
                  className={`flex items-center justify-between gap-2 px-3 py-2.5 transition-colors ${
                    isActive
                      ? 'bg-[var(--accent-soft)]'
                      : 'hover:bg-[var(--bg-elevated)]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onPlayTrack(track.id)}
                    className="flex-1 min-w-0 text-left flex items-center gap-2.5"
                  >
                    <span className="text-xs tabular-nums w-6 text-right text-[var(--text-muted)] shrink-0">
                      {isActive ? '▶' : `${idx + 1}.`}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div
                        className={`text-xs sm:text-sm truncate ${
                          isActive
                            ? 'text-[var(--accent)] font-bold'
                            : 'text-[var(--text-primary)] font-medium'
                        }`}
                      >
                        {track.title}
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)] truncate">
                        {track.artist} · {track.origin === 'url' ? 'URL' : track.origin === 'default' ? 'Proyekt qovluğu' : 'Yerli fayl'}
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    <span className="text-xs text-[var(--text-muted)] tabular-nums mr-1 hidden sm:inline">
                      {formatTime(track.duration)}
                    </span>

                    <button
                      type="button"
                      onClick={() => onSetPlayNext(track.id)}
                      title="Növbəti oxunan təyin et"
                      aria-label={`${track.title} növbəti oxunan təyin et`}
                      className="p-1.5 rounded-md text-[var(--text-secondary)] hover:text-[var(--accent)] hover:bg-[var(--bg-surface)]"
                    >
                      <ListEnd className="w-3.5 h-3.5" />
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
