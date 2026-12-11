import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Download,
  FileAudio,
  Filter,
  FolderOpen,
  GripVertical,
  Info,
  LayoutGrid,
  LayoutList,
  Link2,
  Music2,
  Repeat,
  Repeat1,
  RotateCcw,
  Rows3,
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
import { buildId3SearchText } from '../audio/id3Tags';
import { FitSingleRow } from './ui/FitSingleRow';
import { MarqueeText } from './ui/MarqueeText';
import type { AudioTrack, RepeatMode } from '../types/visualizer';

export type LibraryTab = 'default' | 'user';
export type LibrarySortField =
  | 'custom'
  | 'added'
  | 'name'
  | 'duration'
  | 'artist'
  | 'album'
  | 'bpm'
  | 'key';
export type LibrarySortDir = 'asc' | 'desc';
export type LibraryViewMode = 'default' | 'compact' | 'card';

export interface LibraryFilterState {
  origin: 'all' | 'file' | 'url';
  format: string; // 'all' or format tag e.g. 'MP3'
  durationRange: 'all' | 'short' | 'medium' | 'long';
  hasCover: boolean;
}

export const DEFAULT_LIBRARY_FILTER: LibraryFilterState = {
  origin: 'all',
  format: 'all',
  durationRange: 'all',
  hasCover: false,
};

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
  shuffle: boolean;
  repeatMode: RepeatMode;
  sortField: LibrarySortField;
  sortDir: LibrarySortDir;
  viewMode: LibraryViewMode;
  filterState: LibraryFilterState;
  onChangeTab: (tab: LibraryTab) => void;
  onPlayTrack: (trackId: string) => void;
  onRemoveTrack: (trackId: string) => void;
  onAddFiles: (files: FileList) => void;
  onAddUrl: (url: string, title?: string) => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onChangeSortField: (field: LibrarySortField) => void;
  onToggleSortDir: () => void;
  onChangeViewMode: (mode: LibraryViewMode) => void;
  onChangeFilterState: (next: LibraryFilterState) => void;
  onReorderTrack: (tab: LibraryTab, fromId: string, toId: string) => void;
  onOpenTrackInfo: (track: AudioTrack) => void;
  onDownloadTrack: (track: AudioTrack) => void;
  onResetLibrarySettings: () => void;
  onClose: () => void;
}

export const LibraryPanel: React.FC<LibraryPanelProps> = ({
  activeTab,
  tracks,
  activeTrackId,
  shuffle,
  repeatMode,
  sortField,
  sortDir,
  viewMode,
  filterState,
  onChangeTab,
  onPlayTrack,
  onRemoveTrack,
  onAddFiles,
  onAddUrl,
  onToggleShuffle,
  onCycleRepeat,
  onChangeSortField,
  onToggleSortDir,
  onChangeViewMode,
  onChangeFilterState,
  onReorderTrack,
  onOpenTrackInfo,
  onDownloadTrack,
  onResetLibrarySettings,
  onClose,
}) => {
  const [search, setSearch] = useState('');
  const [showUrlForm, setShowUrlForm] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [urlTitle, setUrlTitle] = useState('');
  const [openMenu, setOpenMenu] = useState<'sort' | 'filter' | 'view' | null>(null);

  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [failedCovers, setFailedCovers] = useState<Record<string, string>>({});
  const dragIdsRef = useRef<{ from: string | null; to: string | null }>({ from: null, to: null });

  const filePickerRef = useRef<HTMLInputElement | null>(null);
  const folderPickerRef = useRef<HTMLInputElement | null>(null);
  const listFooterRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!openMenu) return;
    const onDown = (e: MouseEvent) => {
      if (listFooterRef.current && !listFooterRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [openMenu]);

  const tabTracks = useMemo(
    () => tracks.filter((t) => t.sourceTab === activeTab),
    [tracks, activeTab]
  );

  const availableFormats = useMemo(() => {
    const set = new Set<string>();
    for (const t of tabTracks) {
      const fmt = normalizeFormatLabel(t.format || t.mimeType, t.url);
      if (fmt) set.add(fmt);
    }
    return Array.from(set).sort();
  }, [tabTracks]);

  const visibleTracks = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = tabTracks.filter((t) => {
      if (filterState.origin === 'file' && t.origin !== 'file' && t.origin !== 'default') {
        return false;
      }
      if (filterState.origin === 'url' && t.origin !== 'url') return false;
      if (filterState.format !== 'all') {
        const fmt = normalizeFormatLabel(t.format || t.mimeType, t.url);
        if (fmt !== filterState.format) return false;
      }
      if (filterState.durationRange === 'short' && !(t.duration > 0 && t.duration < 120)) {
        return false;
      }
      if (
        filterState.durationRange === 'medium' &&
        !(t.duration >= 120 && t.duration < 300)
      ) {
        return false;
      }
      if (filterState.durationRange === 'long' && !(t.duration >= 300)) {
        return false;
      }
      if (filterState.hasCover && !t.id3?.coverArtUrl) return false;
      if (q && !buildId3SearchText(t).includes(q)) return false;
      return true;
    });

    const sorted = [...list];
    const dir = sortDir === 'asc' ? 1 : -1;
    sorted.sort((a, b) => {
      switch (sortField) {
        case 'name':
          return dir * a.title.localeCompare(b.title);
        case 'duration':
          return dir * ((a.duration || 0) - (b.duration || 0));
        case 'artist':
          return dir * (a.id3?.artist || a.artist).localeCompare(b.id3?.artist || b.artist);
        case 'album':
          return dir * (a.id3?.album || '').localeCompare(b.id3?.album || '');
        case 'bpm':
          return dir * ((a.bpm || 0) - (b.bpm || 0));
        case 'key':
          return dir * (a.musicalKey || '').localeCompare(b.musicalKey || '');
        case 'added':
          return dir * (a.addedAt - b.addedAt);
        case 'custom':
        default: {
          const oa = a.customOrder ?? 0;
          const ob = b.customOrder ?? 0;
          return dir * (oa - ob);
        }
      }
    });
    return sorted;
  }, [tabTracks, filterState, search, sortField, sortDir]);

  const handleUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    onAddUrl(trimmed, urlTitle.trim() || undefined);
    setUrlInput('');
    setUrlTitle('');
    setShowUrlForm(false);
  };

  // Unified Pointer Drag-and-Drop Reordering (Works on Mouse + Mobile Touch!)
  const startGripDrag = (e: React.PointerEvent<HTMLElement>, trackId: string) => {
    e.stopPropagation();
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragIdsRef.current = { from: trackId, to: trackId };
    setDraggingId(trackId);
    setDragOverId(trackId);
  };

  const moveGripDrag = (e: React.PointerEvent<HTMLElement>) => {
    if (!dragIdsRef.current.from) return;
    const hitEls = document.elementsFromPoint(e.clientX, e.clientY);
    for (const el of hitEls) {
      const targetId = (el as HTMLElement).dataset?.trackId;
      if (targetId) {
        if (dragIdsRef.current.to !== targetId) {
          dragIdsRef.current.to = targetId;
          setDragOverId(targetId);
        }
        break;
      }
    }
  };

  const endGripDrag = () => {
    const { from, to } = dragIdsRef.current;
    dragIdsRef.current = { from: null, to: null };
    setDraggingId(null);
    setDragOverId(null);
    if (from && to && from !== to) {
      onReorderTrack(activeTab, from, to);
    }
  };

  const handleStepKeyboardReorder = (
    e: React.KeyboardEvent<HTMLElement>,
    idx: number,
    trackId: string
  ) => {
    if (e.key === 'ArrowUp' && idx > 0) {
      e.preventDefault();
      onReorderTrack(activeTab, trackId, visibleTracks[idx - 1].id);
    } else if (e.key === 'ArrowDown' && idx < visibleTracks.length - 1) {
      e.preventDefault();
      onReorderTrack(activeTab, trackId, visibleTracks[idx + 1].id);
    }
  };

  const hasActiveFilter =
    filterState.origin !== 'all' ||
    filterState.format !== 'all' ||
    filterState.durationRange !== 'all' ||
    filterState.hasCover;

  const sortLabels: Record<LibrarySortField, string> = {
    custom: 'Default',
    added: 'Əlavə',
    name: 'Ad',
    duration: 'Müddət',
    artist: 'İfaçı',
    album: 'Albom',
    bpm: 'BPM',
    key: 'Tonallıq',
  };

  const defaultCount = tracks.filter((t) => t.sourceTab === 'default').length;
  const userCount = tracks.filter((t) => t.sourceTab === 'user').length;

  return (
    <section
      aria-label="Musiqi Kitabxanası"
      className="h-full flex flex-col bg-[var(--bg-canvas)] overflow-hidden p-1.5 sm:p-3.5"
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

      <div className="max-w-[1600px] w-full mx-auto bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-2 sm:p-4 flex flex-col gap-2.5 flex-1 min-h-0">
        {/* Universal Single-Row Header: [Music2 + Title] ... [Pure Search Input] [Sıfırla] [X] */}
        <div className="pb-2 border-b border-[var(--border-subtle)] shrink-0">
          <FitSingleRow gapPx={8} minScale={0.2}>
            <div className="w-full flex items-center justify-between gap-2 whitespace-nowrap">
              <div className="flex items-center gap-1.5 shrink-0">
                <Music2 className="w-4 h-4 text-[var(--accent)] shrink-0" />
                <h2 className="text-xs sm:text-base font-bold text-[var(--text-primary)]">
                  Musiqi Kitabxanası
                </h2>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <div className="relative w-36 sm:w-56 shrink-0">
                  <Search
                    aria-hidden="true"
                    className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Mahnı, ID3, BPM, tonallıq..."
                    aria-label="Musiqi kitabxanasında axtar"
                    className="w-full bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-lg pl-8 pr-2.5 py-1 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    onResetLibrarySettings();
                  }}
                  title="Kitabxana ayarlarını sıfırla"
                  className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-[var(--accent-soft)] hover:bg-[var(--accent)] text-[var(--accent)] hover:text-[var(--accent-fg)] border border-[var(--accent)]/45 hover:border-[var(--accent)] transition-colors flex items-center gap-1 shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                  <span>Sıfırla</span>
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Kitabxananı bağla"
                  title="Bağla"
                  className="p-1.5 rounded-lg bg-rose-600/15 hover:bg-rose-600 text-rose-500 hover:text-white border border-rose-500/45 hover:border-rose-500 transition-colors shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </FitSingleRow>
        </div>

        {/* Optional Add-via-URL Inline Form */}
        {showUrlForm && (
          <form
            onSubmit={handleUrlSubmit}
            className="grid grid-cols-1 sm:grid-cols-12 gap-2 bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-lg p-2 shrink-0"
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

        {/* Track List Frame (Scrollable Tracks + Bottom Sort/Filter/View Strip Inside Box) */}
        <div className="flex-1 min-h-[140px] flex flex-col border border-[var(--border-subtle)] rounded-xl bg-[var(--bg-input)] overflow-hidden">
          <div className="flex-1 min-h-0 overflow-y-auto">
            {visibleTracks.length === 0 ? (
              <div className="p-6 text-center text-xs text-[var(--text-muted)]">
                {activeTab === 'user'
                  ? 'İstifadəçi siyahısı boşdur. Aşağıdakı düymələrlə musiqi faylı, qovluq və ya URL əlavə edin.'
                  : 'Axtarışa və ya filtrə uyğun default trek tapılmadı. public/audio qovluğundakı audio fayllar avtomatik aşkarlanır.'}
              </div>
            ) : viewMode === 'card' ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5 p-2.5">
                {visibleTracks.map((track, idx) => {
                  const isActive = track.id === activeTrackId;
                  const formatTag = normalizeFormatLabel(track.format || track.mimeType, track.url);
                  const badgeStyle = getFormatBadgeStyle(formatTag);
                  const isDropTarget = dragOverId === track.id && draggingId !== track.id;

                  return (
                    <div
                      key={track.id}
                      data-track-id={track.id}
                      className={`group flex flex-col rounded-xl border bg-[var(--bg-surface)] overflow-hidden transition-all ${
                        isDropTarget
                          ? 'ring-2 ring-[var(--accent)] border-[var(--accent)]'
                          : isActive
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                            : 'border-[var(--border-subtle)] hover:border-[var(--accent)]/60'
                      } ${draggingId === track.id ? 'opacity-60' : ''}`}
                    >
                      {/* Cover Art Area */}
                      <div className="relative aspect-square bg-[var(--bg-elevated)] flex items-center justify-center overflow-hidden">
                        <button
                          type="button"
                          onClick={() => onPlayTrack(track.id)}
                          className="w-full h-full flex items-center justify-center cursor-pointer"
                          aria-label={`${track.title} oynat`}
                        >
                          {track.id3?.coverArtUrl && failedCovers[track.id] !== track.id3.coverArtUrl ? (
                            <img
                              src={track.id3.coverArtUrl}
                              alt={track.title}
                              decoding="async"
                              onError={() => {
                                const badUrl = track.id3?.coverArtUrl;
                                if (badUrl) {
                                  setFailedCovers((prev) => ({ ...prev, [track.id]: badUrl }));
                                }
                              }}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Music2
                              className={`w-10 h-10 ${
                                isActive ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]/60'
                              }`}
                            />
                          )}
                        </button>

                        {/* Top-Left Drag Handle + Track # */}
                        <div className="absolute top-1.5 left-1.5 flex items-center gap-0.5 bg-black/65 text-white rounded px-1 py-0.5 text-[10px]">
                          <button
                            type="button"
                            onPointerDown={(e) => startGripDrag(e, track.id)}
                            onPointerMove={moveGripDrag}
                            onPointerUp={endGripDrag}
                            onPointerCancel={endGripDrag}
                            onKeyDown={(e) => handleStepKeyboardReorder(e, idx, track.id)}
                            title="Sıranı dəyişmək üçün sürüşdürün"
                            aria-label={`${track.title} sırasını dəyiş`}
                            className="cursor-grab active:cursor-grabbing touch-none p-0.5 hover:text-[var(--accent)]"
                          >
                            <GripVertical className="w-3 h-3" />
                          </button>
                          <span className="tabular-nums font-semibold">
                            {isActive ? '▶' : idx + 1}
                          </span>
                        </div>

                        {/* Top-Right Format */}
                        <span
                          style={badgeStyle}
                          className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded border text-[9px] font-bold"
                        >
                          {formatTag}
                        </span>
                      </div>

                      {/* Card Body */}
                      <div className="p-2 flex flex-col gap-1.5 flex-1 justify-between min-w-0">
                        <button
                          type="button"
                          onClick={() => onPlayTrack(track.id)}
                          className="text-left min-w-0 w-full overflow-hidden"
                        >
                          <MarqueeText
                            text={track.title}
                            className={`text-xs font-semibold ${
                              isActive ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'
                            }`}
                          />
                          <MarqueeText
                            text={track.id3?.artist || track.artist}
                            className="text-[10px] text-[var(--text-muted)]"
                          />
                        </button>

                        {/* Right-to-Left Trailing Order: Download (--accent), Info, Delete (red, User only), Duration */}
                        <div className="flex items-center justify-between gap-1 pt-1 border-t border-[var(--border-subtle)]/60">
                          <span className="text-[10px] text-[var(--text-muted)] tabular-nums">
                            {formatTime(track.duration)}
                          </span>

                          <div className="flex items-center gap-0.5 shrink-0">
                            {track.sourceTab === 'user' && (
                              <button
                                type="button"
                                onClick={() => onRemoveTrack(track.id)}
                                title="Sil"
                                aria-label={`${track.title} sil`}
                                className="p-1 rounded text-rose-500 hover:bg-rose-500/15"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => onOpenTrackInfo(track)}
                              title="ID3 & Mahnı Məlumatı"
                              aria-label={`${track.title} məlumat`}
                              className="p-1 rounded text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                            >
                              <Info className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => onDownloadTrack(track)}
                              title="Endir"
                              aria-label={`${track.title} endir`}
                              className="p-1 rounded text-[var(--accent)] hover:bg-[var(--accent-soft)]"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {visibleTracks.map((track, idx) => {
                  const isActive = track.id === activeTrackId;
                  const formatTag = normalizeFormatLabel(track.format || track.mimeType, track.url);
                  const badgeStyle = getFormatBadgeStyle(formatTag);
                  const displayArtist = track.id3?.artist || track.artist;
                  const showArtist =
                    track.origin === 'url'
                      ? 'URL Axını'
                      : displayArtist && displayArtist !== 'İstifadəçi Faylı'
                        ? displayArtist
                        : null;
                  const isDropTarget = dragOverId === track.id && draggingId !== track.id;

                  return (
                    <div
                      key={track.id}
                      data-track-id={track.id}
                      className={`flex items-center justify-between gap-1 sm:gap-2 px-1 sm:px-3 transition-colors min-w-0 ${
                        viewMode === 'compact' ? 'py-1.5' : 'py-1.5 sm:py-2'
                      } ${
                        isDropTarget
                          ? 'bg-[var(--accent-soft)] ring-1 ring-inset ring-[var(--accent)]'
                          : isActive
                            ? 'bg-[var(--accent-soft)]'
                            : 'hover:bg-[var(--bg-elevated)]'
                      } ${draggingId === track.id ? 'opacity-55' : ''}`}
                    >
                      {/* Drag Handle + Index + Play Trigger */}
                      <div className="flex items-center gap-0.5 sm:gap-1.5 flex-1 min-w-0 overflow-hidden">
                        <button
                          type="button"
                          onPointerDown={(e) => startGripDrag(e, track.id)}
                          onPointerMove={moveGripDrag}
                          onPointerUp={endGripDrag}
                          onPointerCancel={endGripDrag}
                          onKeyDown={(e) => handleStepKeyboardReorder(e, idx, track.id)}
                          title="Sıranı dəyişmək üçün tutub sürüşdürün"
                          aria-label={`${track.title} sırasını dəyiş`}
                          className="p-0.5 sm:p-1 rounded text-[var(--text-muted)] hover:text-[var(--accent)] cursor-grab active:cursor-grabbing touch-none shrink-0"
                        >
                          <GripVertical className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => onPlayTrack(track.id)}
                          className="flex-1 min-w-0 text-left flex items-center gap-1 sm:gap-2 overflow-hidden"
                        >
                          <span className="text-[10px] sm:text-[11px] tabular-nums w-4 sm:w-5 text-right text-[var(--text-muted)] shrink-0">
                            {isActive ? '▶' : `${idx + 1}.`}
                          </span>

                          <div className="min-w-0 flex-1 space-y-0.5 sm:space-y-1 overflow-hidden">
                            <MarqueeText
                              text={track.title}
                              className={`text-[11px] sm:text-sm leading-tight ${
                                isActive
                                  ? 'text-[var(--accent)] font-bold'
                                  : 'text-[var(--text-primary)] font-medium'
                              }`}
                            />

                            {viewMode === 'default' && (
                              <div className="flex flex-nowrap items-center gap-1 text-[9px] sm:text-[10px] leading-none overflow-hidden whitespace-nowrap">
                                <span
                                  style={badgeStyle}
                                  className="px-1 sm:px-1.5 py-0.5 rounded border font-bold tracking-wide shrink-0"
                                >
                                  {formatTag}
                                </span>

                                {showArtist && (
                                  <span className="text-[var(--text-muted)] truncate min-w-0 max-w-[90px] sm:max-w-[160px]">
                                    {showArtist}
                                  </span>
                                )}

                                {track.musicalKey && (
                                  <span
                                    title="Aşkarlanmış Tonallıq"
                                    className="px-1 sm:px-1.5 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)] font-semibold shrink-0"
                                  >
                                    {track.musicalKey}
                                  </span>
                                )}

                                {typeof track.bpm === 'number' && track.bpm > 0 && (
                                  <span
                                    title="Ölçülmüş Temp (BPM)"
                                    className="px-1 sm:px-1.5 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)] font-semibold tabular-nums shrink-0"
                                  >
                                    {track.bpm} BPM
                                  </span>
                                )}

                                {typeof track.gainDb === 'number' && Number.isFinite(track.gainDb) && (
                                  <span
                                    title="İnteqrasiya edilmiş Səs Səviyyəsi (Gain)"
                                    className="hidden min-[380px]:inline-flex px-1 sm:px-1.5 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-muted)] tabular-nums shrink-0"
                                  >
                                    {track.gainDb > 0 ? `+${track.gainDb.toFixed(1)}` : track.gainDb.toFixed(1)} dB
                                  </span>
                                )}

                                {track.analysisStatus === 'pending' && (
                                  <span className="text-[9px] sm:text-[10px] text-[var(--text-muted)] italic shrink-0">
                                    Analiz...
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </button>
                      </div>

                      {/* Trailing Controls (Right-to-Left order: Download (--accent), Info, Delete (red, User only), Duration) */}
                      <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
                        <span className="text-[10px] sm:text-[11px] text-[var(--text-muted)] tabular-nums mr-0.5 sm:mr-1">
                          {formatTime(track.duration)}
                        </span>

                        {track.sourceTab === 'user' && (
                          <button
                            type="button"
                            onClick={() => onRemoveTrack(track.id)}
                            title="Sil"
                            aria-label={`${track.title} sil`}
                            className="p-1 sm:p-1.5 rounded-md text-rose-500 hover:bg-rose-500/15 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => onOpenTrackInfo(track)}
                          title="ID3 & Mahnı Məlumatı"
                          aria-label={`${track.title} ID3 məlumatı`}
                          className="p-1 sm:p-1.5 rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] transition-colors"
                        >
                          <Info className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => onDownloadTrack(track)}
                          title="Faylı endir"
                          aria-label={`${track.title} endir`}
                          className="p-1 sm:p-1.5 rounded-md text-[var(--accent)] hover:bg-[var(--accent-soft)] transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Track List Bottom Control Strip (Inside Track Box): Sort + Invert Arrow | Filter | View */}
          <div
            ref={listFooterRef}
            className="relative border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 px-2 py-1 shrink-0"
          >
            {/* Upward Popovers */}
            {openMenu === 'sort' && (
              <div className="absolute bottom-full left-2 mb-1.5 w-60 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-2 shadow-2xl z-30 text-xs space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] px-1.5 pb-1 border-b border-[var(--border-subtle)]">
                  Çeşidləmə Meyarı
                </div>
                {(
                  [
                    ['custom', 'Default'],
                    ['added', 'Əlavə olunma tarixi'],
                    ['name', 'Ad (Əlifba)'],
                    ['duration', 'Müddət'],
                    ['artist', 'İfaçı'],
                    ['album', 'Albom (ID3)'],
                    ['bpm', 'Temp (BPM)'],
                    ['key', 'Tonallıq'],
                  ] as [LibrarySortField, string][]
                ).map(([field, label]) => (
                  <button
                    key={field}
                    type="button"
                    onClick={() => {
                      onChangeSortField(field);
                      setOpenMenu(null);
                    }}
                    className={`w-full text-left px-2 py-1.5 rounded-lg flex items-center justify-between ${
                      sortField === field
                        ? 'bg-[var(--accent-soft)] text-[var(--accent)] font-semibold'
                        : 'text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                    }`}
                  >
                    <span>{label}</span>
                    {sortField === field && <span>✓</span>}
                  </button>
                ))}
              </div>
            )}

            {openMenu === 'filter' && (
              <div className="absolute bottom-full left-2 sm:left-24 mb-1.5 w-72 max-w-[92vw] bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-3 shadow-2xl z-30 text-xs space-y-2.5">
                <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-1.5">
                  <span className="font-bold text-[var(--text-primary)]">Trekləri Filtrlə</span>
                  {hasActiveFilter && (
                    <button
                      type="button"
                      onClick={() => onChangeFilterState(DEFAULT_LIBRARY_FILTER)}
                      className="text-[11px] text-[var(--accent)] hover:underline"
                    >
                      Təmizlə
                    </button>
                  )}
                </div>

                <div>
                  <div className="text-[10px] text-[var(--text-muted)] mb-1">Mənbə</div>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        ['all', 'Hamısı'],
                        ['file', 'Fayl'],
                        ['url', 'URL'],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onChangeFilterState({ ...filterState, origin: id })}
                        className={`py-1 rounded font-semibold ${
                          filterState.origin === id
                            ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                            : 'bg-[var(--bg-input)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-[10px] text-[var(--text-muted)] mb-1">Müddət</div>
                  <div className="grid grid-cols-4 gap-1">
                    {(
                      [
                        ['all', 'Hamısı'],
                        ['short', '< 2d'],
                        ['medium', '2–5d'],
                        ['long', '≥ 5d'],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onChangeFilterState({ ...filterState, durationRange: id })}
                        className={`py-1 rounded font-semibold ${
                          filterState.durationRange === id
                            ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                            : 'bg-[var(--bg-input)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {availableFormats.length > 0 && (
                  <div>
                    <div className="text-[10px] text-[var(--text-muted)] mb-1">Audio Format</div>
                    <div className="flex flex-wrap gap-1">
                      <button
                        type="button"
                        onClick={() => onChangeFilterState({ ...filterState, format: 'all' })}
                        className={`px-2 py-0.5 rounded font-semibold ${
                          filterState.format === 'all'
                            ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                            : 'bg-[var(--bg-input)] text-[var(--text-secondary)]'
                        }`}
                      >
                        Hamısı
                      </button>
                      {availableFormats.map((fmt) => (
                        <button
                          key={fmt}
                          type="button"
                          onClick={() => onChangeFilterState({ ...filterState, format: fmt })}
                          className={`px-2 py-0.5 rounded font-semibold ${
                            filterState.format === fmt
                              ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                              : 'bg-[var(--bg-input)] text-[var(--text-secondary)]'
                          }`}
                        >
                          {fmt}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() =>
                    onChangeFilterState({ ...filterState, hasCover: !filterState.hasCover })
                  }
                  className={`w-full py-1.5 px-2.5 rounded-lg font-semibold border flex items-center justify-between ${
                    filterState.hasCover
                      ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                      : 'bg-[var(--bg-input)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                  }`}
                >
                  <span>Yalnız üz qabığı (APIC) olanlar</span>
                  <span>{filterState.hasCover ? 'ON' : 'OFF'}</span>
                </button>
              </div>
            )}

            {openMenu === 'view' && (
              <div className="absolute bottom-full right-2 mb-1.5 w-52 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-2 shadow-2xl z-30 text-xs space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] px-1.5 pb-1 border-b border-[var(--border-subtle)]">
                  Görünüş Rejimi
                </div>
                {(
                  [
                    ['default', 'Default (Tam Məlumat)', LayoutList],
                    ['compact', 'Kompakt (Yığcam)', Rows3],
                    ['card', 'Kartlar (Şəkil + Başlıq)', LayoutGrid],
                  ] as const
                ).map(([mode, label, Icon]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => {
                      onChangeViewMode(mode);
                      setOpenMenu(null);
                    }}
                    className={`w-full text-left px-2 py-1.5 rounded-lg flex items-center gap-2 ${
                      viewMode === mode
                        ? 'bg-[var(--accent-soft)] text-[var(--accent)] font-semibold'
                        : 'text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="flex-1">{label}</span>
                    {viewMode === mode && <span>✓</span>}
                  </button>
                ))}
              </div>
            )}

            {/* Strip Row */}
            <FitSingleRow gapPx={8} minScale={0.22}>
              <div className="w-full flex items-center justify-between gap-2 whitespace-nowrap text-[11px]">
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setOpenMenu((m) => (m === 'sort' ? null : 'sort'))}
                    className={`px-2 py-1 rounded-md font-semibold flex items-center gap-1 dj-led-btn ${
                      openMenu === 'sort' ? 'dj-led-btn-active' : 'text-[var(--text-secondary)]'
                    }`}
                    title="Çeşidləmə meyarı"
                  >
                    <ArrowUpDown className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                    <span>Sırala: {sortLabels[sortField]}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onToggleSortDir}
                    aria-label={sortDir === 'asc' ? 'Artan sıra (Azalana çevir)' : 'Azalan sıra (Artana çevir)'}
                    title={sortDir === 'asc' ? 'İstiqamət: Aşağıdan yuxarı (Tərsinə çevir)' : 'İstiqamət: Yuxarıdan aşağı (Tərsinə çevir)'}
                    className="p-1 rounded-md dj-led-btn text-[var(--accent)] shrink-0"
                  >
                    {sortDir === 'asc' ? (
                      <ArrowUp className="w-3.5 h-3.5" />
                    ) : (
                      <ArrowDown className="w-3.5 h-3.5" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setOpenMenu((m) => (m === 'filter' ? null : 'filter'))}
                    className={`px-2 py-1 rounded-md font-semibold flex items-center gap-1 dj-led-btn ${
                      hasActiveFilter || openMenu === 'filter'
                        ? 'dj-led-btn-active'
                        : 'text-[var(--text-secondary)]'
                    }`}
                    title="Siyahını filtrlə"
                  >
                    <Filter className="w-3.5 h-3.5 shrink-0" />
                    <span>Filtr</span>
                  </button>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-[10px] text-[var(--text-muted)] tabular-nums">
                    {visibleTracks.length}/{tabTracks.length}
                  </span>

                  <button
                    type="button"
                    onClick={() => setOpenMenu((m) => (m === 'view' ? null : 'view'))}
                    className={`px-2 py-1 rounded-md font-semibold flex items-center gap-1 dj-led-btn ${
                      openMenu === 'view' ? 'dj-led-btn-active' : 'text-[var(--text-secondary)]'
                    }`}
                    title="Görünüş rejimini seç"
                  >
                    {viewMode === 'card' ? (
                      <LayoutGrid className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                    ) : viewMode === 'compact' ? (
                      <Rows3 className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                    ) : (
                      <LayoutList className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                    )}
                    <span>
                      {viewMode === 'card' ? 'Kart' : viewMode === 'compact' ? 'Kompakt' : 'Default'}
                    </span>
                  </button>
                </div>
              </div>
            </FitSingleRow>
          </div>
        </div>

        {/* Single-Row Bottom Action Toolbar (Exact Order: Default, İstifadəçi, Qarışıq, Təkrar, URL, Musiqi, Qovluq) */}
        <div className="shrink-0">
          <FitSingleRow gapPx={6} minScale={0.18}>
            <div className="w-full flex flex-row flex-nowrap items-center justify-between gap-1.5 whitespace-nowrap">
              <div className="flex flex-row flex-nowrap items-center gap-1 shrink-0">
                <div
                  role="tablist"
                  aria-label="Pleylist seçimi"
                  className="inline-flex items-center gap-0.5 bg-[var(--bg-canvas)] p-0.5 rounded-lg border border-[var(--border-subtle)] shrink-0"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'default'}
                    onClick={() => onChangeTab('default')}
                    className={`px-2 sm:px-2.5 py-1 rounded-md text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap ${
                      activeTab === 'default'
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    Default ({defaultCount})
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'user'}
                    onClick={() => onChangeTab('user')}
                    className={`px-2 sm:px-2.5 py-1 rounded-md text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap ${
                      activeTab === 'user'
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    İstifadəçi ({userCount})
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onToggleShuffle}
                  aria-pressed={shuffle}
                  title="Qarışıq oxutma (siyahını dərhal qarışdır)"
                  className={`px-2 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold flex items-center gap-1 dj-led-btn ${
                    shuffle ? 'dj-led-btn-active' : 'text-[var(--text-secondary)]'
                  }`}
                >
                  <Shuffle className="w-3.5 h-3.5 shrink-0" />
                  <span>Qarışıq</span>
                </button>

                <button
                  type="button"
                  onClick={onCycleRepeat}
                  title={`Təkrar rejimi: ${repeatMode}`}
                  className={`px-2 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold flex items-center gap-1 dj-led-btn ${
                    repeatMode !== 'off' ? 'dj-led-btn-active' : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {repeatMode === 'one' ? (
                    <Repeat1 className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <Repeat className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>
                    {repeatMode === 'one' ? '1 Trek' : repeatMode === 'all' ? 'Hamısı' : 'Təkrar'}
                  </span>
                </button>
              </div>

              <div className="flex flex-row flex-nowrap items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowUrlForm((v) => !v)}
                  title="URL axını əlavə et"
                  className={`px-2 py-1.5 rounded-lg text-[11px] sm:text-xs font-medium flex items-center gap-1 dj-led-btn ${
                    showUrlForm ? 'dj-led-btn-active' : 'text-[var(--text-primary)]'
                  }`}
                >
                  <Link2 className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                  <span>URL</span>
                </button>

                <button
                  type="button"
                  onClick={() => filePickerRef.current?.click()}
                  title="Musiqi faylları əlavə et"
                  className="px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold bg-[var(--accent)] text-[var(--accent-fg)] flex items-center gap-1"
                >
                  <FileAudio className="w-3.5 h-3.5 shrink-0" />
                  <span>Musiqi</span>
                </button>

                <button
                  type="button"
                  onClick={() => folderPickerRef.current?.click()}
                  title="Qovluq əlavə et"
                  className="px-2 py-1.5 rounded-lg text-[11px] sm:text-xs font-medium text-[var(--text-primary)] dj-led-btn flex items-center gap-1"
                >
                  <FolderOpen className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                  <span>Qovluq</span>
                </button>
              </div>
            </div>
          </FitSingleRow>
        </div>
      </div>
    </section>
  );
};
