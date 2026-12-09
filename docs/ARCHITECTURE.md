# Arxitektura və Real Fayl Strukturu (ARCHITECTURE)

## 1. Real Fayl Strukturu
- `public/audio/` — Default proyekt audio trekləri (`neon_pulse_124bpm.wav`, `deep_horizon_100bpm.wav`, `cyber_break_136bpm.wav`)
- `src/types/visualizer.ts` — Bütün V2 domen tipləri (`AppSection`, `EqPresetItem`, `MixerState`, `SynthSettings`, `MicSettings`, `VideoExportSettings`, `AutoCycleSettings`, `AudioTrack` və s.)
- `src/audio/eqPresets.ts` — `5Hz–20kHz` loqarifmik tezlik generatoru və 36 hazır 16/32/64-band EQ preseti
- `src/audio/AudioEngine.ts` — Tam Web Audio DSP zənciri, L/R kanal analizi, spektral-flux BPM detektoru, Groove sintezator, mikrofon idarəsi
- `src/engines/` — 5 vizualizasiya mühərriki:
  - `MilkDropEngine.ts` (WebGL2 + `butterchurn` + `milkdrop-preset-converter`)
  - `GlslShaderEngine.ts` (WebGL2 GLSL fragment shader + `iChannel0` audio tekstura)
  - `ClassicSpectrumEngine.ts` (Winamp / AIMP / jetAudio / Poweramp / X-Y)
  - `Spatial3DEngine.ts` (3D proyeksiyalı Terrain, Tunel, Kürə, Matrix)
  - `ScriptedCanvasEngine.ts` (Canlı JS kanvas skriptləri)
- `src/presets/` — `builtinPresets.ts` (113 preset), `formatParser.ts` (import/export + binar fayl yoxlaması)
- `src/video/VideoExporter.ts` — `MediaRecorder` + offscreen aspect-ratio/resolution skeylinq + audio miks
- `src/components/`:
  - `TopBar.tsx`, `FixedBottomBar.tsx`, `InfoModal.tsx`
  - `EqualizerPanel.tsx`, `MixerPanel.tsx`, `LibraryPanel.tsx`, `ExtrasPanel.tsx`
  - `VisualizerViewport.tsx`, `VisualDrawer.tsx`, `PresetEditorPanel.tsx`, `VisualBrowserPanel.tsx`, `VideoRecorderPanel.tsx`
- `src/App.tsx` — V2 vəziyyət idarəetməsi, `data-accent` (cyan/emerald/orange), Gecə/Gündüz rejimi, localStorage saxlanması
