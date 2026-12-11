# Arxitektura və Real Fayl Strukturu (ARCHITECTURE)

## 1. Real Fayl Strukturu
- `vite.config.ts` — `server.allowedHosts: true` + `0.0.0.0:3000`, `scanPublicAudioDir()`, `scanPublicVisualsDir()` (bütün 20 qovluq + `INJECSIA_v1_3_7.milk` `-1` prioritet sırası), `virtual:default-audio-manifest`, `virtual:default-visual-manifest`, `/api/default-audio`, `/api/visual-presets`, `/vendor/webvs/` middleware + build kopiyası, `projectm-wasm-assets` plagini.
- `public/audio/` — Default proyekt audio qovluğu (istənilən audio faylı dərhal aşkarlanır).
- `public/visuals/<engine>/` — 20 mühərrikin disk preset qovluqları (`milkdrop/`, `webvs/`, `wavejs/`, `react-audio-visualize/`, `audiomotion/`, `wavesurfer/`, `glsl/`, `classic/`, `spatial3d/`, `script/`, `libvisual/`, `glava/`, `vsxu/`, `magic/`, `vsdc/`, `renderforest/`, `winamp/`, `mediamonkey/`, `potplayer/`, `vlc/`).
- `src/vite-env.d.ts` — `virtual:default-audio-manifest`, `virtual:default-visual-manifest` və `vite/client` TypeScript deklarasiyaları.
- `src/audio/audioFormats.ts`, `trackAnalyzer.ts` (`Key/BPM/Gain` + `96`-bin stereo dalğa xəritəsi `waveform`), `trackStorage.ts`, `eqPresets16/32/64.ts`, `eqPresets.ts`, `AudioEngine.ts` — V4 Web Audio DSP zənciri, 16/32/64-band kalibrasiyalı EQ (77 preset), DJ DSP Mikşer, Sintezator, real səs qapılı/monitor izolyasiyalı Mikrofon və analizator.
- `src/engines/` — 20 vizualizasiya mühərriki:
  - `MilkDropEngine.ts` + `ProjectMWasmRenderer.ts` (`@koel-project/projectm-wasm` v4.1.8 + `butterchurn`)
  - `WebvsEngine.ts` (`/vendor/webvs/webvs.min.js` WebGL1 AVS + `AnalyserAdapter` + `resourcePrefix: '/vendor/webvs/resources/'`)
  - `WaveJsEngine.ts` (`@foobar404/wave` v2.0.5 — `Arcs`, `Circles`, `Cubes`, `Flower`, `Glob`, `Lines`, `Shine`, `Square`, `Turntable`, `Wave`)
  - `ReactAudioVisualizeEngine.ts` (`react-audio-visualize` pill-bar alqoritmi + `waveform-envelope`, `dual-bars`, `circular-bars`)
  - `SuiteVisualEngines.ts` (`libvisual`, `glava`, `vsxu`, `magic`, `vsdc`, `renderforest`, `winamp`, `mediamonkey`, `potplayer`, `vlc` üçün çoxrejimli Canvas2D suite)
  - `AudioMotionEngine.ts` (`audiomotion-analyzer`), `WaveSurferEngine.ts` (`wavesurfer.js`), `GlslShaderEngine.ts` (WebGL2, `iMouse`/`iSampleRate` daxil), `ClassicSpectrumEngine.ts`, `Spatial3DEngine.ts`, `ScriptedCanvasEngine.ts`.
- `src/presets/` — `builtinPresets.ts` (lazy hydration + `wavejs`, `rav`, `suite` JSON parsing), `formatParser.ts` (bütün 21 format üzrə import/export).
- `src/video/VideoExporter.ts` — `MediaRecorder` + offscreen aspect-ratio/resolution skeylinq + audio miks.
- `src/components/ui/` — `CustomSelect.tsx`, `RotaryKnob.tsx`, `VerticalFader.tsx`, `DjCrossfader.tsx`, `WaveformScrubBar.tsx` (SoundCloud / Poweramp üslubunda dalğa xəritəli sürüşdürmə zolağı).
- `src/components/` — `FixedBottomBar.tsx` (`fixed bottom-0` + `--bottom-bar-h` + sol marquee / sağ `WaveformScrubBar`), `InfoModal.tsx`, `EqualizerPanel.tsx`, `MixerPanel.tsx`, `LibraryPanel.tsx`, `ExtrasPanel.tsx`, `VisualizerViewport.tsx` (`canvasKey`: `milkdrop-*`, `glsl`, `webvs`, `canvas2d`), `VisualDrawer.tsx`, `PresetEditorPanel.tsx`, `VisualBrowserPanel.tsx`, `VideoRecorderPanel.tsx`.
- `src/App.tsx` — `h-[100dvh]` kök konteyner, `pb-[var(--bottom-bar-h,104px)]` alt boşluq, default başlanğıc preseti `INJECSIA v1.3.7`, `/api/default-audio` & `/api/visual-presets` 3s avtomatik polling, bütün 20 mühərrik üçün starter şablonlar.
