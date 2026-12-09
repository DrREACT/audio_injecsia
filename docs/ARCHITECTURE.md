# Arxitektura və Real Fayl Strukturu (ARCHITECTURE)

## 1. Real Fayl Strukturu
- `vite.config.ts` — `scanPublicAudioDir()` (qeyri-audio/sistem faylları xaric `public/audio/` içindəki istənilən formatlı audio faylını aşkarlayır), `virtual:default-audio-manifest` virtual modulu, `/api/default-audio` canlı kəşf endpointi, `/audio/` MIME header middleware və build zamanı `dist/audio/manifest.json` generasiyası.
- `public/audio/` — Default proyekt audio qovluğu (istənilən formatlı audio fayllar dərhal aşkarlanır).
- `src/vite-env.d.ts` — `virtual:default-audio-manifest` və `vite/client` TypeScript deklarasiyaları.
- `src/audio/audioFormats.ts` — 56+ audio uzantısı, `AUDIO_ACCEPT_ATTR`, `isAudioFile()` və `extractFormatTag()` köməkçiləri.
- `src/types/visualizer.ts` — Bütün V3 domen tipləri (`ChannelRoutingMode`, `MixerState`, `AudioAnalysisFrame` `peakDbL/R`, `EqPresetItem` və s.).
- `src/audio/eqPresets.ts` — `5Hz–20kHz` loqarifmik tezlik generatoru və 72 hazır 16/32/64-band EQ preseti.
- `src/audio/trackStorage.ts` — İstifadəçinin yüklədiyi audio fayl bloblarını sessiyalararası qoruyan IndexedDB qatı (`audio_injecsia_library_v2`).
- `src/audio/AudioEngine.ts` — `latencyHint: 'playback'` əsaslı tam Web Audio DSP zənciri, true-bypass keçidləri, Dual-Delay Hann Pitch Shifter, DJ LPF/HPF filtr, Sub/Clarity enhancer, Kanal Marşrutu + Faza İnvert, toggle edilə bilən Kompressor/Limiter, paralel `analysisBus` analizi, spektral-flux BPM detektoru, Groove sintezator, mikrofon idarəsi və `<audio>` xətası zamanı Web Audio `decodeAudioData` buffer fallback pleyeri.
- `src/engines/` — 5 vizualizasiya mühərriki (`MilkDropEngine.ts`, `GlslShaderEngine.ts`, `ClassicSpectrumEngine.ts`, `Spatial3DEngine.ts`, `ScriptedCanvasEngine.ts`).
- `src/presets/` — `builtinPresets.ts` (113 preset), `formatParser.ts` (import/export + binar fayl yoxlaması).
- `src/video/VideoExporter.ts` — `MediaRecorder` + offscreen aspect-ratio/resolution skeylinq + audio miks.
- `src/components/ui/`:
  - `CustomSelect.tsx` — Portal-əsaslı, tema-sinxron, axtarışlı açılan menyu (0 native `<select>`).
  - `RotaryKnob.tsx` — SVG dairəvi potansiometr (pointer sürüşdürmə, wheel, klaviatura, ikiqat kliklə sıfırlama).
  - `VerticalFader.tsx` — Ekran ölçüsünə görə tam dartılan responsive şaquli EQ slayderi.
- `src/components/`:
  - `TopBar.tsx`, `FixedBottomBar.tsx`, `InfoModal.tsx`
  - `EqualizerPanel.tsx`, `MixerPanel.tsx`, `LibraryPanel.tsx`, `ExtrasPanel.tsx`
  - `VisualizerViewport.tsx`, `VisualDrawer.tsx`, `PresetEditorPanel.tsx`, `VisualBrowserPanel.tsx`, `VideoRecorderPanel.tsx`
- `src/App.tsx` — V3 vəziyyət idarəetməsi, `localStorage` + IndexedDB persistensiya, `/api/default-audio` kəşfi, Tab-izolyasiyalı pleylist oxutma, `MediaSession` + `visibilitychange` bərpası.
