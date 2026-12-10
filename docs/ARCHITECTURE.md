# Arxitektura və Real Fayl Strukturu (ARCHITECTURE)

## 1. Real Fayl Strukturu
- `vite.config.ts` — `server.allowedHosts: true` + `0.0.0.0:3000`, `scanPublicAudioDir()`, `scanPublicVisualsDir()`, `virtual:default-audio-manifest`, `virtual:default-visual-manifest`, `/api/default-audio`, `/api/visual-presets`, `/audio/` və `/visuals/` MIME header middleware-ləri, `projectm-wasm-assets` plagini və build zamanı `dist/audio/manifest.json` + `dist/visuals/manifest.json` çıxışı.
- `public/audio/` — Default proyekt audio qovluğu (istənilən audio faylı dərhal aşkarlanır).
- `public/visuals/<engine>/` — 7 mühərrikin disk preset qovluqları (`milkdrop/`, `glsl/`, `classic/`, `spatial3d/`, `script/`, `wavesurfer/`, `audiomotion/`).
- `src/vite-env.d.ts` — `virtual:default-audio-manifest`, `virtual:default-visual-manifest` və `vite/client` TypeScript deklarasiyaları.
- `src/audio/audioFormats.ts` — 56+ audio uzantısı, `AUDIO_ACCEPT_ATTR`, `isAudioFile()`, `extractFormatTag()`, `normalizeFormatLabel()` və hər format üçün unikal rəng qaytaran `getFormatBadgeStyle()`.
- `src/audio/trackAnalyzer.ts` — Web Audio `decodeAudioData` əsaslı real-vaxt dışı trek analizatoru (Krumhansl-Schmuckler `Tonallıq`, spectral-onset avtokorrelyasiya `BPM`, qapılı `Gain dB` + `localStorage` keşi).
- `src/audio/eqPresets16.ts`, `eqPresets32.ts`, `eqPresets64.ts`, `eqPresets.ts` — `5Hz–20kHz` loqarifmik tezlik generatoru və 77 hazır presetin 16/32/64 band + kalibrlənmiş `preamp16/32/64` cədvəlləri.
- `src/audio/trackStorage.ts` — İstifadəçi audio fayl blobları üçün IndexedDB qatı (`audio_injecsia_library_v2`).
- `src/audio/AudioEngine.ts` — `latencyHint: 'playback'` əsaslı tam Web Audio DSP zənciri, oktava-kalibrlənmiş EQ biquad Q (`idealQ * 1.25`), Dual-Delay Hann Pitch Shifter, DJ LPF/HPF filtr, Sub/Clarity enhancer, Kanal Marşrutu + Faza İnvert, toggle edilə bilən Kompressor/Limiter, paralel `analysisBus`, `sampleMonoFloatPcm()`, Groove sintezator, mikrofon və `decodeAudioData` buffer fallback pleyeri.
- `src/engines/` — 7 vizualizasiya mühərriki:
  - `MilkDropEngine.ts` + `ProjectMWasmRenderer.ts` (`@koel-project/projectm-wasm` v4.1.8 + Butterchurn WebGL2)
  - `GlslShaderEngine.ts` (WebGL2 shader)
  - `ClassicSpectrumEngine.ts` (Winamp/AIMP/JetAudio/Poweramp 2D spektr)
  - `Spatial3DEngine.ts` (3D Spatial projeksiya)
  - `ScriptedCanvasEngine.ts` (Canlı JS skript)
  - `WaveSurferEngine.ts` (`wavesurfer.js` peak dekoder + 4 görünüş rejimi)
  - `AudioMotionEngine.ts` (`audiomotion-analyzer` offscreen analizator + main-canvas blit)
- `src/presets/` — `builtinPresets.ts` (virtual manifest loader + URL fetch keşi + `ensurePresetHydrated`), `formatParser.ts` (bütün 8 preset formatı üzrə import/export).
- `src/video/VideoExporter.ts` — `MediaRecorder` + offscreen aspect-ratio/resolution skeylinq + audio miks.
- `src/components/ui/` — `CustomSelect.tsx` (0 native `<select>`), `RotaryKnob.tsx`, `VerticalFader.tsx`, `DjCrossfader.tsx` (`Shift = 0.1x` incə tənzimləmə).
- `src/components/` — `FixedBottomBar.tsx` (TopBar birləşdirilmiş sabit alt panel + marquee + crossfader scrub sub-dock), `InfoModal.tsx`, `EqualizerPanel.tsx`, `MixerPanel.tsx`, `LibraryPanel.tsx`, `ExtrasPanel.tsx`, `VisualizerViewport.tsx`, `VisualDrawer.tsx`, `PresetEditorPanel.tsx`, `VisualBrowserPanel.tsx`, `VideoRecorderPanel.tsx`.
- `src/App.tsx` — V4 `h-screen flex-col` üst-üstə düşməyən layout, `/api/default-audio` & `/api/visual-presets` 3s polling, lazy preset hydration, ardıcıl trek analiz növbəsi və tam ayar persistensiyası.
