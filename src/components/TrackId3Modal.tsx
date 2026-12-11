import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertOctagon,
  Disc3,
  Edit3,
  ImagePlus,
  Music2,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { normalizeFormatLabel } from '../audio/audioFormats';
import { fetchTrackId3Tags } from '../audio/trackAnalyzer';
import type { AudioTrack, TrackId3Tags } from '../types/visualizer';

interface TrackId3ModalProps {
  track: AudioTrack;
  isDefaultTamperMatch: (track: AudioTrack) => boolean;
  onSaveId3Tags: (trackId: string, nextTags: TrackId3Tags) => Promise<boolean>;
  onClose: () => void;
}

function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return 'Naməlum';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function buildInitialDraft(track: AudioTrack, loaded?: TrackId3Tags): TrackId3Tags {
  const src = loaded || track.id3 || {};
  return {
    versionTag: src.versionTag || 'ID3v2.3',
    title: src.title ?? track.title ?? '',
    artist: src.artist ?? track.artist ?? '',
    album: src.album ?? '',
    albumArtist: src.albumArtist ?? '',
    composer: src.composer ?? '',
    year: src.year ?? '',
    trackNumber: src.trackNumber ?? '',
    discNumber: src.discNumber ?? '',
    genre: src.genre ?? '',
    bpm: src.bpm ?? (track.bpm ? String(track.bpm) : ''),
    initialKey: src.initialKey ?? track.musicalKey ?? '',
    publisher: src.publisher ?? '',
    copyright: src.copyright ?? '',
    encodedBy: src.encodedBy ?? '',
    url: src.url ?? '',
    comment: src.comment ?? '',
    lyrics: src.lyrics ?? '',
    coverArtUrl: src.coverArtUrl ?? '',
    coverArtMime: src.coverArtMime ?? '',
    rawFrames: src.rawFrames ? { ...src.rawFrames } : {},
  };
}

export const TrackId3Modal: React.FC<TrackId3ModalProps> = ({
  track,
  isDefaultTamperMatch,
  onSaveId3Tags,
  onClose,
}) => {
  const [loadedTags, setLoadedTags] = useState<TrackId3Tags | undefined>(track.id3);
  const [loadingTags, setLoadingTags] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState<TrackId3Tags>(() => buildInitialDraft(track, track.id3));
  const [baselineJson, setBaselineJson] = useState<string>(() =>
    JSON.stringify(buildInitialDraft(track, track.id3))
  );
  const [saving, setSaving] = useState(false);
  const [showUnsavedConfirm, setShowUnsavedConfirm] = useState(false);
  const [showCopyrightAlert, setShowCopyrightAlert] = useState(false);

  const coverInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoadingTags(true);
    fetchTrackId3Tags(track)
      .then((res) => {
        if (cancelled) return;
        const merged = res || track.id3;
        setLoadedTags(merged);
        const initial = buildInitialDraft(track, merged);
        setDraft(initial);
        setBaselineJson(JSON.stringify(initial));
      })
      .catch(() => {
        // fallback cleanly to existing track.id3
      })
      .finally(() => {
        if (!cancelled) setLoadingTags(false);
      });
    return () => {
      cancelled = true;
    };
  }, [track]);

  const isDirty = useMemo(
    () => isEditing && JSON.stringify(draft) !== baselineJson,
    [isEditing, draft, baselineJson]
  );

  // Warn browser on page unload/refresh when unsaved ID3 changes exist
  useEffect(() => {
    if (!isDirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [isDirty]);

  const requestClose = () => {
    if (showCopyrightAlert) {
      setShowCopyrightAlert(false);
      return;
    }
    if (isDirty) {
      setShowUnsavedConfirm(true);
      return;
    }
    onClose();
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        requestClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handleStartEdit = () => {
    if (track.sourceTab !== 'user') return;
    if (isDefaultTamperMatch(track)) {
      setShowCopyrightAlert(true);
      return;
    }
    const fresh = buildInitialDraft(track, loadedTags);
    setDraft(fresh);
    setBaselineJson(JSON.stringify(fresh));
    setIsEditing(true);
  };

  const handleSave = async () => {
    if (track.sourceTab !== 'user') return;
    if (isDefaultTamperMatch(track)) {
      setIsEditing(false);
      setShowCopyrightAlert(true);
      return;
    }
    setSaving(true);
    const ok = await onSaveId3Tags(track.id, draft);
    setSaving(false);
    if (ok) {
      setLoadedTags(draft);
      setBaselineJson(JSON.stringify(draft));
      setIsEditing(false);
      setShowUnsavedConfirm(false);
    }
  };

  const handlePickCoverArt = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      // Resize large cover art safely to <= 640px JPEG so ID3 APIC + IndexedDB stay compact
      const img = new Image();
      img.onload = () => {
        const maxDim = 640;
        const ratio = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * ratio));
        const h = Math.max(1, Math.round(img.height * ratio));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, w, h);
          const outUrl = canvas.toDataURL('image/jpeg', 0.88);
          setDraft((prev) => ({ ...prev, coverArtUrl: outUrl, coverArtMime: 'image/jpeg' }));
        } else {
          setDraft((prev) => ({ ...prev, coverArtUrl: dataUrl, coverArtMime: file.type || 'image/jpeg' }));
        }
      };
      img.onerror = () => {
        setDraft((prev) => ({ ...prev, coverArtUrl: dataUrl, coverArtMime: file.type || 'image/jpeg' }));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const activeTags = isEditing ? draft : loadedTags || buildInitialDraft(track);
  const coverUrl = activeTags.coverArtUrl;
  const fmt = normalizeFormatLabel(track.format || track.mimeType, track.url);

  const infoRows: { key: keyof TrackId3Tags; label: string; multiline?: boolean }[] = [
    { key: 'title', label: 'Başlıq (TIT2)' },
    { key: 'artist', label: 'İfaçı (TPE1)' },
    { key: 'album', label: 'Albom (TALB)' },
    { key: 'albumArtist', label: 'Albom İfaçısı (TPE2)' },
    { key: 'composer', label: 'Bəstəkar (TCOM)' },
    { key: 'genre', label: 'Janr (TCON)' },
    { key: 'year', label: 'İl (TYER / TDRC)' },
    { key: 'trackNumber', label: 'Trek № (TRCK)' },
    { key: 'discNumber', label: 'Disk № (TPOS)' },
    { key: 'bpm', label: 'Temp BPM (TBPM)' },
    { key: 'initialKey', label: 'Tonallıq (TKEY)' },
    { key: 'publisher', label: 'Nəşrçi (TPUB)' },
    { key: 'copyright', label: 'Müəllif Hüququ (TCOP)' },
    { key: 'encodedBy', label: 'Kodlayan (TENC)' },
    { key: 'url', label: 'Veb Link (WXXX)' },
    { key: 'comment', label: 'Şərh (COMM)', multiline: true },
    { key: 'lyrics', label: 'Sözlər (USLT)', multiline: true },
  ];

  const extraRawEntries = Object.entries(activeTags.rawFrames || {}).filter(
    ([frame]) =>
      ![
        'TIT2', 'TT2', 'TPE1', 'TP1', 'TALB', 'TAL', 'TPE2', 'TP2', 'TCOM', 'TCM',
        'TCON', 'TCO', 'TYER', 'TYE', 'TDRC', 'TRCK', 'TRK', 'TPOS', 'TPA',
        'TBPM', 'TBP', 'TKEY', 'TKE', 'TPUB', 'TPB', 'TCOP', 'TCR', 'TENC', 'TEN',
        'WXXX', 'WXX', 'COMM', 'COM', 'USLT', 'ULT',
      ].includes(frame)
  );

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Mahnı ID3 Məlumatları"
        className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
        onClick={(e) => {
          if (e.target === e.currentTarget) requestClose();
        }}
      >
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
          {/* Modal Header */}
          <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-[var(--border-subtle)] shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <Disc3 className="w-4 h-4 text-[var(--accent)] shrink-0" />
              <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)] truncate">
                {isEditing ? 'ID3 Teqləri Redaktə Et' : 'Mahnı & ID3 Məlumatları'}
              </h3>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {track.sourceTab === 'user' && !isEditing && (
                <button
                  type="button"
                  onClick={handleStartEdit}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[var(--accent)] text-[var(--accent-fg)] flex items-center gap-1"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Redaktə</span>
                </button>
              )}

              {isEditing && (
                <>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleSave()}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[var(--accent)] text-[var(--accent-fg)] flex items-center gap-1 disabled:opacity-50"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{saving ? 'Saxlanır...' : 'Yadda Saxla'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (isDirty) {
                        setShowUnsavedConfirm(true);
                      } else {
                        setIsEditing(false);
                      }
                    }}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    Ləğv et
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={requestClose}
                aria-label="Bağla"
                title="Bağla"
                className="p-1.5 rounded-lg bg-rose-600/15 hover:bg-rose-600 text-rose-500 hover:text-white border border-rose-500/45 hover:border-rose-500 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
            {/* Artwork + Core Track Overview */}
            <div className="flex flex-col sm:flex-row gap-4 bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-xl p-3.5">
              <div className="relative w-28 h-28 sm:w-32 sm:h-32 shrink-0 mx-auto sm:mx-0 rounded-xl overflow-hidden bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-center">
                {coverUrl ? (
                  <img
                    src={coverUrl}
                    alt={`${track.title} albom şəkli`}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Music2 className="w-12 h-12 text-[var(--accent)]/60" />
                )}

                {isEditing && (
                  <div className="absolute inset-x-0 bottom-0 bg-black/70 p-1 flex items-center justify-center gap-1.5">
                    <input
                      ref={coverInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        handlePickCoverArt(e.target.files?.[0]);
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => coverInputRef.current?.click()}
                      className="px-1.5 py-0.5 rounded bg-[var(--accent)] text-[var(--accent-fg)] text-[10px] font-semibold flex items-center gap-1"
                    >
                      <ImagePlus className="w-3 h-3" />
                      <span>Şəkil</span>
                    </button>
                    {coverUrl && (
                      <button
                        type="button"
                        onClick={() => setDraft((p) => ({ ...p, coverArtUrl: '', coverArtMime: '' }))}
                        className="p-1 rounded bg-rose-600 text-white"
                        title="Üz qabığını sil"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div className="flex-1 min-w-0 space-y-2">
                <div>
                  <div className="text-sm sm:text-base font-bold text-[var(--text-primary)] break-words">
                    {activeTags.title || track.title}
                  </div>
                  <div className="text-xs text-[var(--text-secondary)]">
                    {activeTags.artist || track.artist || 'Naməlum İfaçı'}
                    {activeTags.album ? ` — ${activeTags.album}` : ''}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-[11px]">
                  <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded px-2 py-1">
                    <span className="text-[var(--text-muted)]">Format: </span>
                    <strong className="text-[var(--text-primary)]">{fmt}</strong>
                  </div>
                  <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded px-2 py-1 tabular-nums">
                    <span className="text-[var(--text-muted)]">Müddət: </span>
                    <strong className="text-[var(--text-primary)]">{formatDuration(track.duration)}</strong>
                  </div>
                  <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded px-2 py-1 tabular-nums">
                    <span className="text-[var(--text-muted)]">Ölçü: </span>
                    <strong className="text-[var(--text-primary)]">{formatBytes(track.fileSize)}</strong>
                  </div>
                  <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded px-2 py-1 tabular-nums">
                    <span className="text-[var(--text-muted)]">BPM: </span>
                    <strong className="text-[var(--text-primary)]">{track.bpm ? `${track.bpm}` : '—'}</strong>
                  </div>
                  <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded px-2 py-1">
                    <span className="text-[var(--text-muted)]">Tonallıq: </span>
                    <strong className="text-[var(--text-primary)]">{track.musicalKey || '—'}</strong>
                  </div>
                  <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded px-2 py-1">
                    <span className="text-[var(--text-muted)]">ID3: </span>
                    <strong className="text-[var(--accent)]">
                      {activeTags.versionTag || (loadingTags ? 'Oxunur...' : 'ID3 Yoxdur')}
                    </strong>
                  </div>
                </div>
              </div>
            </div>

            {/* All ID3 Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {infoRows.map((row) => {
                const val = String(activeTags[row.key] || '');
                if (!isEditing && !val.trim()) return null;
                return (
                  <div
                    key={String(row.key)}
                    className={`bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-lg p-2.5 ${
                      row.multiline ? 'sm:col-span-2' : ''
                    }`}
                  >
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1">
                      {row.label}
                    </div>
                    {isEditing ? (
                      row.multiline ? (
                        <textarea
                          rows={3}
                          value={val}
                          onChange={(e) =>
                            setDraft((prev) => ({ ...prev, [row.key]: e.target.value }))
                          }
                          className="w-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded px-2 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)] resize-y"
                        />
                      ) : (
                        <input
                          type="text"
                          value={val}
                          onChange={(e) =>
                            setDraft((prev) => ({ ...prev, [row.key]: e.target.value }))
                          }
                          className="w-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded px-2 py-1 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                        />
                      )
                    ) : (
                      <div className="text-xs text-[var(--text-primary)] whitespace-pre-wrap break-words">
                        {val}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {!isEditing &&
              infoRows.every((r) => !String(activeTags[r.key] || '').trim()) &&
              !loadingTags && (
                <div className="bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-lg p-4 text-center text-[var(--text-muted)]">
                  Bu audio faylda əlavə ID3 teq məlumatı tapılmadı.
                </div>
              )}

            {/* Extra Non-Standard ID3 Raw Frames */}
            {extraRawEntries.length > 0 && (
              <div className="bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-xl p-3 space-y-2">
                <div className="font-semibold text-[var(--text-primary)]">
                  Əlavə ID3 Çərçivələri ({extraRawEntries.length})
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {extraRawEntries.map(([frame, text]) => (
                    <div
                      key={frame}
                      className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded px-2 py-1 text-[11px]"
                    >
                      <span className="font-mono font-bold text-[var(--accent)] mr-1.5">
                        {frame}:
                      </span>
                      <span className="text-[var(--text-secondary)] break-all">{text}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* In-App Unsaved Changes Confirmation Modal (Zero window.confirm) */}
      {showUnsavedConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Yadda saxlanılmamış dəyişikliklər"
          className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl max-w-md w-full p-5 space-y-4 shadow-2xl">
            <h4 className="text-base font-bold text-[var(--text-primary)]">
              Yadda saxlanılmamış dəyişikliklər var
            </h4>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              ID3 teqlərində etdiyiniz dəyişikliklər hələ yadda saxlanmayıb. Saxlamadan çıxmaq istədiyinizə əminsiniz?
            </p>
            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowUnsavedConfirm(false)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
              >
                Geri qayıt
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowUnsavedConfirm(false);
                  setIsEditing(false);
                  onClose();
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 text-white"
              >
                Saxlamadan çıx
              </button>
              <button
                type="button"
                onClick={() => void handleSave().then(() => onClose())}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--accent)] text-[var(--accent-fg)]"
              >
                Saxla və çıx
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full-Screen Centered Giant Anti-Tamper Warning Modal for Default Service Tracks */}
      {showCopyrightAlert && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-label="Müəllif hüququ qadağası"
          className="fixed inset-0 z-[80] bg-black/95 flex flex-col items-center justify-center p-6 sm:p-10 text-center"
        >
          <AlertOctagon className="w-16 h-16 sm:w-24 sm:h-24 text-rose-500 mb-6 animate-pulse" />
          <p className="max-w-4xl text-2xl sm:text-4xl md:text-5xl font-black tracking-tight text-white leading-snug mb-8">
            Servisde teqdim etdiyimiz musiqiler dinlemek ve zovq almaq uchundur, muellife hormetsizlik - Bu qadagandir ve qeti yolverilmezdir!
          </p>
          <button
            type="button"
            onClick={() => setShowCopyrightAlert(false)}
            className="px-8 py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-base sm:text-lg font-bold shadow-2xl"
          >
            Anladım / Bağla
          </button>
        </div>
      )}
    </>
  );
};
