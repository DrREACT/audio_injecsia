# Arxitektura və Real Fayl Strukturu (ARCHITECTURE)

## 1. Real Fayl Strukturu
- `vite.config.ts` — `server.allowedHosts: true` + `0.0.0.0:3000`, `scanPublicAudioDir()` (qeyri-audio/sistem faylları xaric `public/audio/` içindəki istənilən formatlı audio faylını aşkarlayır), `virtual:default-audio-manifest`, `/api/default-audio`, `/audio/` MIME header middleware, `projectm-wasm-assets` plagini (`/wasm/projectm/koel_projectm.js` & `.wasm` dev/preview servisi + `dist/wasm/projectm/` kopyalanması) və `dist/audio/manifest.json` generasiyası.
- `public/audio/` — Default proyekt audio qovluğu (istənilən formatlı audio fayllar dərhal aşkarlanır).
- `src/vite-env.d.ts` — `virtual:default-audio-manifest` və `vite/client` TypeScript deklarasiyaları.
- `src/audio/audioFormats.ts` — 56+ audio uzantısı, `AUDIO_ACCEPT_ATTR`, `isAudioFile()` və `extractFormatTag()` köməkçiləri.
- `src/types/visualizer.ts` — Bütün domen tipləri (`MilkRendererMode`, `MilkActiveBackend`, `ChannelRoutingMode`, `MixerState`, `AudioAnalysisFrame` `peakDbL/R`, `EqPresetItem` və s.).
- `src/audio/eqPresets.ts` — `5Hz–20kHz` loqarifmik tezlik generatoru və 72 hazır 16/32/64-band EQ preseti.
- `src/audio/trackStorage.ts` — İstifadəçinin yüklədiyi audio fayl bloblarını sessiyalararası qoruyan IndexedDB qatı (`audio_injecsia_library_v2`).
- `src/audio/AudioEngine.ts` — `latencyHint: 'playback'` əsaslı tam Web Audio DSP zənciri, true-bypass keçidləri, Dual-Delay Hann Pitch Shifter, DJ LPF/HPF filtr, Sub/Clarity enhancer, Kanal Marşrutu + Faza İnvert, toggle edilə bilən Kompressor/Limiter, paralel `analysisBus`, `sampleMonoFloatPcm()` (ProjectM WASM üçün 576-sample zero-allocation PCM çıxışı), spektral-flux BPM detektoru, Groove sintezator, mikrofon idarəsi və `<audio>` xətası zamanı Web Audio `decodeAudioData` buffer fallback pleyeri.
- `src/engines/` — 5 vizualizasiya mühərriki (`MilkDropEngine.ts` [ikili backend: `ProjectMWasmRenderer.ts` (projectM v4.1.8 WASM) + Butterchurn WebGL2], `GlslShaderEngine.ts`, `ClassicSpectrumEngine.ts`, `Spatial3DEngine.ts`, `ScriptedCanvasEngine.ts`).
- `src/presets/` — `builtinPresets.ts` (114 preset, Poweramp/MilkDrop2 HLSL `PSVERSION=3` nümunəsi daxil), `formatParser.ts` (asinxron import/export + binar fayl yoxlaması).
- `src/video/VideoExporter.ts` — `MediaRecorder` + offscreen aspect-ratio/resolution skeylinq + audio miks.
- `src/components/ui/`:
  - `CustomSelect.tsx` — Portal-əsaslı, tema-sinxron, axtarışlı açılan menyu (0 native `<select>`).
  - `RotaryKnob.tsx` — SVG dairəvi potansiometr (pointer sürüşdürmə, wheel, klaviatura, ikiqat kliklə sıfırlama).
  - `VerticalFader.tsx` — Ekran ölçüsünə görə tam dartılan responsive şaquli EQ slayderi.
- `src/components/`:
  - `TopBar.tsx`, `FixedBottomBar.tsx`, `InfoModal.tsx`
  - `EqualizerPanel.tsx`, `MixerPanel.tsx`, `LibraryPanel.tsx`, `ExtrasPanel.tsx`
  - `VisualizerViewport.tsx` (kontekst-izolyasiyalı `canvasKey` + ProjectM mono PCM ötürülməsi), `VisualDrawer.tsx`, `PresetEditorPanel.tsx` (`MilkDrop Mühərriki` seçimi daxil), `VisualBrowserPanel.tsx`, `VideoRecorderPanel.tsx`
- `src/App.tsx` — V3.2 vəziyyət idarəetməsi, `localStorage` (`milkRendererMode` daxil) + IndexedDB persistensiya, `/api/default-audio` kəşfi, Tab-izolyasiyalı pleylist oxutma, `MediaSession` + `visibilitychange` bərpası.
