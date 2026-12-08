import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AudioEngine, EQ_PRESETS } from './audio/AudioEngine';
import { AudioPlayerWorkspace, CompactTransportBar } from './components/AudioPlayerWorkspace';
import { EqualizerPanel } from './components/EqualizerPanel';
import { InfoModal } from './components/InfoModal';
import { PresetEditorPanel } from './components/PresetEditorPanel';
import { TopBar } from './components/TopBar';
import { VisualizerViewport } from './components/VisualizerViewport';
import { buildBuiltinPresets } from './presets/builtinPresets';
import {
  detectAndParsePresetFile,
  getExportPayload,
  isLikelyBinaryBuffer,
} from './presets/formatParser';
import type {
  AudioSourceKind,
  AudioTrack,
  EngineDiagnostic,
  PlayerMode,
  RepeatMode,
  ToastMessage,
  VisualizerPreset,
} from './types/visualizer';

const STORAGE_CUSTOM_PRESETS_KEY = 'auravis_custom_presets_v1';
const STORAGE_FAVORITES_KEY = 'auravis_favorite_presets_v1';

const AUDIO_EXTENSIONS = ['.mp3', '.wav', '.ogg', '.flac', '.m4a', '.aac', '.opus', '.webm'];

function isAudioFile(file: File): boolean {
  if (file.type.startsWith('audio/')) return true;
  const lower = file.name.toLowerCase();
  return AUDIO_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

function loadSavedFavorites(): Set<string> {
  try {
    const raw = localStorage.getItem(STORAGE_FAVORITES_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw) as string[];
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}

function loadSavedCustomPresets(): VisualizerPreset[] {
  try {
    const raw = localStorage.getItem(STORAGE_CUSTOM_PRESETS_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw) as VisualizerPreset[];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export default function App() {
  const audioEngineRef = useRef<AudioEngine | null>(null);
  if (!audioEngineRef.current) {
    audioEngineRef.current = new AudioEngine();
  }
  const audioEngine = audioEngineRef.current;

  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);

  // Build preset catalog once
  const [presets, setPresets] = useState<VisualizerPreset[]>(() => {
    const favs = loadSavedFavorites();
    const customs = loadSavedCustomPresets();
    const builtins = buildBuiltinPresets();
    return [...customs, ...builtins].map((p) => ({
      ...p,
      isFavorite: favs.has(p.id),
    }));
  });

  const [activePresetId, setActivePresetId] = useState<string>(() => presets[0]?.id || '');
  const activePreset = useMemo(
    () => presets.find((p) => p.id === activePresetId) ?? presets[0],
    [presets, activePresetId]
  );

  const [editorCode, setEditorCode] = useState<string>(() => activePreset?.code ?? '');
  const [liveAutoApply, setLiveAutoApply] = useState(true);
  const [applyTrigger, setApplyTrigger] = useState(0);
  const [diagnostic, setDiagnostic] = useState<EngineDiagnostic | null>(null);

  // Mode: 'player' (audio player only), 'studio' (visualizer + editor), 'theater' (pure video view)
  const [mode, setMode] = useState<PlayerMode>('player');
  const [showEqDrawer, setShowEqDrawer] = useState(false);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [autoCycle, setAutoCycle] = useState(false);

  // Audio playback state
  const [tracks, setTracks] = useState<AudioTrack[]>([]);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [audioSource, setAudioSource] = useState<AudioSourceKind>('file');
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.85);
  const [muted, setMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('all');
  const [shuffle, setShuffle] = useState(false);
  const [synthBpm, setSynthBpm] = useState(124);
  const [eqGains, setEqGains] = useState<number[]>([...EQ_PRESETS.Flat]);
  const [eqPreset, setEqPreset] = useState('Flat');

  // Notifications
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const notify = useCallback(
    (text: string, type: ToastMessage['type'] = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, text, type }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  // Sync editorCode when switching presets
  const handleSelectPreset = useCallback((preset: VisualizerPreset) => {
    setActivePresetId(preset.id);
    setEditorCode(preset.code);
    setDiagnostic(null);
  }, []);

  // Debounced live auto-apply
  useEffect(() => {
    if (!liveAutoApply) return;
    const timer = window.setTimeout(() => {
      setApplyTrigger((n) => n + 1);
    }, 260);
    return () => clearTimeout(timer);
  }, [editorCode, liveAutoApply]);

  // Auto-cycle presets every 16 seconds when enabled
  useEffect(() => {
    if (!autoCycle || mode === 'player') return;
    const timer = window.setInterval(() => {
      setPresets((curr) => {
        const idx = curr.findIndex((p) => p.id === activePresetId);
        const next = curr[(idx + 1) % curr.length];
        if (next) {
          setActivePresetId(next.id);
          setEditorCode(next.code);
        }
        return curr;
      });
    }, 16000);
    return () => clearInterval(timer);
  }, [autoCycle, mode, activePresetId]);

  // Attach persistent <audio> element to Web Audio Graph
  useEffect(() => {
    const el = audioElRef.current;
    if (!el) return;
    const onTime = () => setCurrentTime(el.currentTime || 0);
    const onMeta = () => {
      const dur = el.duration || 0;
      setDuration(dur);
      setTracks((prev) =>
        prev.map((t, idx) => (idx === currentTrackIndex ? { ...t, duration: dur } : t))
      );
    };
    const onEnded = () => {
      if (repeatMode === 'one') {
        el.currentTime = 0;
        void el.play();
        return;
      }
      if (tracks.length === 0) {
        setIsPlaying(false);
        return;
      }
      if (shuffle && tracks.length > 1) {
        let nextIdx = Math.floor(Math.random() * tracks.length);
        if (nextIdx === currentTrackIndex) nextIdx = (nextIdx + 1) % tracks.length;
        setCurrentTrackIndex(nextIdx);
        return;
      }
      if (currentTrackIndex + 1 < tracks.length) {
        setCurrentTrackIndex(currentTrackIndex + 1);
      } else if (repeatMode === 'all') {
        setCurrentTrackIndex(0);
      } else {
        setIsPlaying(false);
      }
    };

    el.addEventListener('timeupdate', onTime);
    el.addEventListener('loadedmetadata', onMeta);
    el.addEventListener('ended', onEnded);
    return () => {
      el.removeEventListener('timeupdate', onTime);
      el.removeEventListener('loadedmetadata', onMeta);
      el.removeEventListener('ended', onEnded);
    };
  }, [currentTrackIndex, repeatMode, shuffle, tracks.length]);

  // Load current track into <audio> when index or track changes
  useEffect(() => {
    const el = audioElRef.current;
    const track = tracks[currentTrackIndex];
    if (!el || !track || audioSource !== 'file') return;

    if (el.src !== track.url) {
      el.src = track.url;
      el.playbackRate = playbackRate;
    }
    if (isPlaying) {
      audioEngine.attachAudioElement(el);
      void audioEngine.resumeContext().then(() => el.play());
    }
  }, [tracks, currentTrackIndex, audioSource, isPlaying, playbackRate, audioEngine]);

  // Cleanup AudioEngine and object URLs on unmount
  useEffect(() => {
    return () => {
      audioEngine.dispose();
    };
  }, [audioEngine]);

  // Global keyboard shortcuts (Space = play/pause, V = toggle Görüntü)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'TEXTAREA' ||
          target.tagName === 'INPUT' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.key === 'v' || e.key === 'V') {
        e.preventDefault();
        setMode((m) => (m === 'player' ? 'studio' : 'player'));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const handleTogglePlay = async () => {
    if (audioSource === 'synth') {
      audioEngine.stopSynth();
      setAudioSource('file');
      setIsPlaying(false);
      notify('Sintezator dayandırıldı.', 'info');
      return;
    }
    if (audioSource === 'mic') {
      audioEngine.stopMicrophone();
      setAudioSource('file');
      setIsPlaying(false);
      notify('Mikrofon girişi bağlandı.', 'info');
      return;
    }

    const el = audioElRef.current;
    const track = tracks[currentTrackIndex];
    if (!el || !track) {
      // No audio file loaded -> start Groove Synth automatically for instant feedback!
      audioEngine.startSynth(synthBpm);
      setAudioSource('synth');
      setIsPlaying(true);
      notify('Audio fayl olmadığı üçün Nümunə Səs (Sintezator) işə salındı.', 'info');
      return;
    }

    audioEngine.attachAudioElement(el);
    await audioEngine.resumeContext();

    if (el.paused) {
      if (el.src !== track.url) {
        el.src = track.url;
      }
      await el.play();
      setIsPlaying(true);
    } else {
      el.pause();
      setIsPlaying(false);
    }
  };

  const handleSelectTrack = async (index: number) => {
    const track = tracks[index];
    const el = audioElRef.current;
    if (!track || !el) return;

    audioEngine.stopSynth();
    audioEngine.stopMicrophone();
    setAudioSource('file');
    setCurrentTrackIndex(index);

    audioEngine.attachAudioElement(el);
    await audioEngine.resumeContext();
    el.src = track.url;
    el.playbackRate = playbackRate;
    await el.play();
    setIsPlaying(true);
  };

  const handleRemoveTrack = (index: number) => {
    setTracks((prev) => {
      const target = prev[index];
      if (target) URL.revokeObjectURL(target.url);
      const next = prev.filter((_, i) => i !== index);
      if (next.length === 0) {
        audioElRef.current?.pause();
        setIsPlaying(false);
        setCurrentTime(0);
        setDuration(0);
        setCurrentTrackIndex(0);
      } else if (index <= currentTrackIndex) {
        setCurrentTrackIndex(Math.max(0, currentTrackIndex - 1));
      }
      return next;
    });
  };

  const handlePrevTrack = () => {
    if (tracks.length === 0) return;
    if (currentTime > 3 && audioElRef.current) {
      audioElRef.current.currentTime = 0;
      return;
    }
    const prevIdx = (currentTrackIndex - 1 + tracks.length) % tracks.length;
    void handleSelectTrack(prevIdx);
  };

  const handleNextTrack = () => {
    if (tracks.length === 0) return;
    const nextIdx = shuffle
      ? Math.floor(Math.random() * tracks.length)
      : (currentTrackIndex + 1) % tracks.length;
    void handleSelectTrack(nextIdx);
  };

  const handleSeek = (time: number) => {
    if (audioElRef.current) {
      audioElRef.current.currentTime = time;
      setCurrentTime(time);
    }
  };

  const handleChangeVolume = (val: number) => {
    setVolume(val);
    setMuted(val === 0);
    audioEngine.setVolume(val);
    audioEngine.setMuted(val === 0);
  };

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    audioEngine.setMuted(next);
  };

  const handleChangeSpeed = (rate: number) => {
    setPlaybackRate(rate);
    if (audioElRef.current) {
      audioElRef.current.playbackRate = rate;
    }
  };

  const handleToggleSynth = () => {
    if (audioSource === 'synth') {
      audioEngine.stopSynth();
      setAudioSource('file');
      setIsPlaying(false);
      notify('Sintezator dayandırıldı.', 'info');
    } else {
      audioElRef.current?.pause();
      audioEngine.startSynth(synthBpm);
      setAudioSource('synth');
      setIsPlaying(true);
      notify(`Nümunə səs sintezatoru işə salındı (${synthBpm} BPM).`, 'success');
    }
  };

  const handleChangeSynthBpm = (bpm: number) => {
    setSynthBpm(bpm);
    if (audioSource === 'synth') {
      audioEngine.startSynth(bpm);
    }
  };

  const handleToggleMic = async () => {
    if (audioSource === 'mic') {
      audioEngine.stopMicrophone();
      setAudioSource('file');
      setIsPlaying(false);
      notify('Mikrofon bağlandı.', 'info');
      return;
    }
    try {
      audioElRef.current?.pause();
      await audioEngine.startMicrophone();
      setAudioSource('mic');
      setIsPlaying(true);
      notify('Canlı mikrofon girişi qoşuldu.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Mikrofon icazəsi alınmadı.', 'error');
    }
  };

  const handleChangeEqBand = (index: number, val: number) => {
    setEqGains((prev) => {
      const next = [...prev];
      next[index] = val;
      return next;
    });
    setEqPreset('Custom');
    audioEngine.setEqBand(index, val);
  };

  const handleApplyEqPreset = (name: string, values: number[]) => {
    setEqGains([...values]);
    setEqPreset(name);
    audioEngine.applyEqPreset(values);
  };

  // Universal file ingestion (Audio files OR Visualization preset files)
  const handleIngestFiles = useCallback(
    async (fileList: FileList) => {
      const files = Array.from(fileList);
      const addedTracks: AudioTrack[] = [];

      for (const file of files) {
        if (isAudioFile(file)) {
          const url = URL.createObjectURL(file);
          addedTracks.push({
            id: `track-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            title: file.name.replace(/\.[^.]+$/, ''),
            artist: 'Yerli Audio Fayl',
            duration: 0,
            url,
            fileSize: file.size,
            mimeType: file.type || file.name.split('.').pop()?.toUpperCase(),
          });
          continue;
        }

        // Otherwise treat as visualization preset file
        try {
          const buf = await file.arrayBuffer();
          if (isLikelyBinaryBuffer(buf)) {
            notify(
              `"${file.name}" kompilasiya edilmiş binar plagindir (.dll/.avs/.so). Brauzer təhlükəsizliyi səbəbindən binar kod birbaşa icra edilmir; uyğun .milk, .glsl, .json və ya .js preseti seçin.`,
              'warning'
            );
            continue;
          }
          const text = new TextDecoder('utf-8').decode(buf);
          const { preset } = detectAndParsePresetFile(file.name, text);
          setPresets((prev) => [preset, ...prev]);
          setActivePresetId(preset.id);
          setEditorCode(preset.code);
          setDiagnostic(null);
          setMode((m) => (m === 'player' ? 'studio' : m));
          notify(`"${preset.name}" (${preset.originTag}) yükləndi!`, 'success');
        } catch (err) {
          notify(
            err instanceof Error ? err.message : `${file.name} oxuna bilmədi.`,
            'error'
          );
        }
      }

      if (addedTracks.length > 0) {
        const wasEmpty = tracks.length === 0;
        setTracks((prev) => [...prev, ...addedTracks]);
        notify(`${addedTracks.length} audio fayl pleylistə əlavə olundu.`, 'success');
        if (wasEmpty && audioElRef.current) {
          const first = addedTracks[0];
          audioEngine.stopSynth();
          audioEngine.stopMicrophone();
          setAudioSource('file');
          setCurrentTrackIndex(0);
          audioEngine.attachAudioElement(audioElRef.current);
          await audioEngine.resumeContext();
          audioElRef.current.src = first.url;
          audioElRef.current.playbackRate = playbackRate;
          await audioElRef.current.play();
          setIsPlaying(true);
        }
      }
    },
    [audioEngine, notify, playbackRate, tracks.length]
  );

  const handlePrevPreset = () => {
    const idx = presets.findIndex((p) => p.id === activePresetId);
    const prev = presets[(idx - 1 + presets.length) % presets.length];
    if (prev) handleSelectPreset(prev);
  };

  const handleNextPreset = () => {
    const idx = presets.findIndex((p) => p.id === activePresetId);
    const next = presets[(idx + 1) % presets.length];
    if (next) handleSelectPreset(next);
  };

  const handleToggleFavorite = (id: string) => {
    setPresets((prev) => {
      const next = prev.map((p) => (p.id === id ? { ...p, isFavorite: !p.isFavorite } : p));
      const favIds = next.filter((p) => p.isFavorite).map((p) => p.id);
      try {
        localStorage.setItem(STORAGE_FAVORITES_KEY, JSON.stringify(favIds));
      } catch {
        // ignore storage quota
      }
      return next;
    });
  };

  const handleSaveToLibrary = () => {
    const customPreset: VisualizerPreset = {
      ...activePreset,
      id: activePreset.isCustom ? activePreset.id : `custom-${Date.now()}`,
      name: activePreset.isCustom ? activePreset.name : `${activePreset.name} (Redaktə)`,
      code: editorCode,
      isCustom: true,
    };

    setPresets((prev) => {
      const exists = prev.some((p) => p.id === customPreset.id);
      const next = exists
        ? prev.map((p) => (p.id === customPreset.id ? customPreset : p))
        : [customPreset, ...prev];
      const customs = next.filter((p) => p.isCustom).slice(0, 30);
      try {
        localStorage.setItem(STORAGE_CUSTOM_PRESETS_KEY, JSON.stringify(customs));
      } catch {
        // ignore
      }
      return next;
    });

    setActivePresetId(customPreset.id);
    notify('Preset brauzer kitabxanasında yadda saxlanıldı.', 'success');
  };

  const handleExportPreset = (target?: 'native' | 'milk-ini' | 'butterchurn-json') => {
    try {
      const payload = getExportPayload(activePreset, editorCode, target);
      const blob = new Blob([payload.content], { type: payload.mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = payload.filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      notify(`Endirildi: ${payload.filename}`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'İxrac zamanı xəta.', 'error');
    }
  };

  const activeTitle =
    audioSource === 'synth'
      ? `Sintezator (${synthBpm} BPM)`
      : audioSource === 'mic'
        ? 'Canlı Mikrofon'
        : tracks[currentTrackIndex]?.title || 'Audio seçilməyib';

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-[#090c12] text-[#e6edf3]">
      <audio ref={audioElRef} preload="metadata" className="hidden" />
      <input
        ref={audioInputRef}
        type="file"
        multiple
        accept="audio/*,.mp3,.wav,.ogg,.flac,.m4a,.aac,.opus,.milk,.json,.glsl,.frag,.fs,.js,.vis,.ini"
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            void handleIngestFiles(e.target.files);
          }
          e.target.value = '';
        }}
      />

      <TopBar
        mode={mode}
        onChangeMode={setMode}
        onOpenAudioPicker={() => audioInputRef.current?.click()}
        onOpenInfo={() => setShowInfoModal(true)}
      />

      {mode === 'player' ? (
        <AudioPlayerWorkspace
          audioEngine={audioEngine}
          tracks={tracks}
          currentTrackIndex={currentTrackIndex}
          isPlaying={isPlaying}
          currentTime={currentTime}
          duration={duration}
          volume={volume}
          muted={muted}
          playbackRate={playbackRate}
          repeatMode={repeatMode}
          shuffle={shuffle}
          audioSource={audioSource}
          synthBpm={synthBpm}
          eqGains={eqGains}
          eqPreset={eqPreset}
          onSelectTrack={(i) => void handleSelectTrack(i)}
          onRemoveTrack={handleRemoveTrack}
          onTogglePlay={() => void handleTogglePlay()}
          onPrevTrack={handlePrevTrack}
          onNextTrack={handleNextTrack}
          onSeek={handleSeek}
          onChangeVolume={handleChangeVolume}
          onToggleMute={handleToggleMute}
          onChangeSpeed={handleChangeSpeed}
          onCycleRepeat={() =>
            setRepeatMode((r) => (r === 'off' ? 'all' : r === 'all' ? 'one' : 'off'))
          }
          onToggleShuffle={() => setShuffle((s) => !s)}
          onOpenFilePicker={() => audioInputRef.current?.click()}
          onDropAudioFiles={(fl) => void handleIngestFiles(fl)}
          onToggleSynth={handleToggleSynth}
          onChangeSynthBpm={handleChangeSynthBpm}
          onToggleMic={() => void handleToggleMic()}
          onChangeEqBand={handleChangeEqBand}
          onApplyEqPreset={handleApplyEqPreset}
          onOpenVisualization={(targetMode) => setMode(targetMode)}
        />
      ) : (
        <div className="flex-1 min-h-0 flex flex-col">
          <div className="flex-1 min-h-0 flex flex-col lg:flex-row">
            <VisualizerViewport
              audioEngine={audioEngine}
              presets={presets}
              activePreset={activePreset}
              editorCode={editorCode}
              applyTrigger={applyTrigger}
              mode={mode}
              autoCycle={autoCycle}
              onSelectPreset={handleSelectPreset}
              onPrevPreset={handlePrevPreset}
              onNextPreset={handleNextPreset}
              onToggleFavorite={handleToggleFavorite}
              onToggleAutoCycle={() => setAutoCycle((a) => !a)}
              onToggleMode={(next) => setMode(next)}
              onDiagnostic={setDiagnostic}
              onDropAnyFiles={(fl) => void handleIngestFiles(fl)}
              onNotify={notify}
            />

            {mode === 'studio' && (
              <PresetEditorPanel
                preset={activePreset}
                code={editorCode}
                liveAutoApply={liveAutoApply}
                diagnostic={diagnostic}
                onChangeCode={setEditorCode}
                onToggleLiveAutoApply={() => setLiveAutoApply((v) => !v)}
                onApplyCode={() => setApplyTrigger((n) => n + 1)}
                onResetPreset={() => {
                  setEditorCode(activePreset.code);
                  setApplyTrigger((n) => n + 1);
                  notify('Preset ilkin koduna qaytarıldı.', 'info');
                }}
                onSaveToLibrary={handleSaveToLibrary}
                onImportFiles={(fl) => void handleIngestFiles(fl)}
                onExportPreset={handleExportPreset}
              />
            )}
          </div>

          {showEqDrawer && (
            <div className="border-t border-[#232b38] bg-[#090c12] p-3 shrink-0 max-h-72 overflow-y-auto">
              <EqualizerPanel
                gains={eqGains}
                activePreset={eqPreset}
                onChangeBand={handleChangeEqBand}
                onApplyPreset={handleApplyEqPreset}
              />
            </div>
          )}

          <CompactTransportBar
            title={activeTitle}
            audioSource={audioSource}
            isPlaying={isPlaying}
            currentTime={currentTime}
            duration={duration}
            volume={volume}
            muted={muted}
            showEqDrawer={showEqDrawer}
            onTogglePlay={() => void handleTogglePlay()}
            onPrevTrack={handlePrevTrack}
            onNextTrack={handleNextTrack}
            onSeek={handleSeek}
            onChangeVolume={handleChangeVolume}
            onToggleMute={handleToggleMute}
            onToggleSynth={handleToggleSynth}
            onToggleMic={() => void handleToggleMic()}
            onToggleEqDrawer={() => setShowEqDrawer((v) => !v)}
            onCloseVisualization={() => setMode('player')}
          />
        </div>
      )}

      <InfoModal open={showInfoModal} onClose={() => setShowInfoModal(false)} />

      {/* Toast Stack */}
      <div
        aria-live="polite"
        className="fixed bottom-16 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-2 pointer-events-none"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`px-4 py-2 rounded-lg text-xs font-medium border bg-[#11161f]/95 backdrop-blur-md shadow-xl ${
              t.type === 'error'
                ? 'border-[#da3633] text-[#f85149]'
                : t.type === 'success'
                  ? 'border-[#238636] text-[#3fb950]'
                  : t.type === 'warning'
                    ? 'border-[#d29922] text-[#e3b341]'
                    : 'border-[#30363d] text-[#e6edf3]'
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>
    </div>
  );
}
