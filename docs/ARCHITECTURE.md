# Arxitektura və Real Fayl Strukturu (ARCHITECTURE)

## 1. Real Fayl Strukturu
- `vite.config.ts` — `server.allowedHosts: true` + `0.0.0.0:3000`, `scanPublicAudioDir()`, `scanPublicVisualsDir()`, `virtual:default-audio-manifest`, `virtual:default-visual-manifest`, `/api/default-audio`, `/api/visual-presets`, `/vendor/webvs/` middleware + build kopiyası, `projectm-wasm-assets`.
- `public/audio/` & `public/visuals/<engine>/` — Avtomatik aşkarlanan audio fayllar və 20 mühərrik üzrə 495 preset (`INJECSIA_v1_3_7.milk` ilk presetdir).
- `src/audio/`:
  - `id3Tags.ts` — Binar ID3v1/ID3v1.1/ID3v2.2/v2.3/v2.4 parser, ID3v2.3 MP3 blob yazıcısı (`writeId3v2ToAudioBlob`), `buildId3SearchText`, `computeAudioFingerprint`, `isFingerprintMatch`.
  - `trackAnalyzer.ts` — `injecsia_track_analysis_v3` keşi, ilkin decode ilə `duration` + `ID3` + `BPM` + `Key` + `Gain dB` + `96`-bin dalğa xəritəsi + akustik `fingerprint` analizi (`fetchTrackId3Tags` və `memoryCoverCache` daxil).
  - `trackStorage.ts` — IndexedDB (`audio_injecsia_library_v2`): tam ID3, `fingerprint`, `format`, `customOrder` və yenilənmiş MP3 blob saxlanması (`updateUserFileTrackMetadataInDb`, `getUserTrackBlobFromDb`).
  - `eqPresets16.ts`, `eqPresets32.ts`, `eqPresets64.ts`, `eqPresets.ts`, `AudioEngine.ts`, `audioFormats.ts` — `16/32/64` band EQ (77 preset, `Q` kalibrlənməsi), DJ Mikşer, Sintezator, Mikrofon gate/monitor.
- `src/engines/` — 20 vizualizasiya mühərriki (`MilkDropEngine`, `ProjectMWasmRenderer`, `WebvsEngine`, `WaveJsEngine`, `ReactAudioVisualizeEngine`, `SuiteVisualEngines`, `AudioMotionEngine`, `WaveSurferEngine`, `GlslShaderEngine`, `ClassicSpectrumEngine`, `Spatial3DEngine`, `ScriptedCanvasEngine`).
- `src/presets/` & `src/video/` — `builtinPresets.ts`, `formatParser.ts`, `VideoExporter.ts`.
- `src/components/ui/`:
  - `FitSingleRow.tsx` — Təksətirli mütənasib başlıq/toolbar miqyaslayıcısı (`150px`+).
  - `HardwareToggleControl.tsx` — `HardwareToggleGroup`, `HardwareSwitchPad`, `HardwareBankSelector` (portallı DJ bank modalı).
  - `VerticalFader.tsx`, `RotaryKnob.tsx`, `DjCrossfader.tsx`, `WaveformScrubBar.tsx`.
- `src/components/`:
  - `EqualizerPanel.tsx` (zero-scroll `1×16` / `2×16|1×32` / `4×16|2×32` matrisi, `+`/`-` basılı saxlama).
  - `MixerPanel.tsx`, `ExtrasPanel.tsx`, `FixedBottomBar.tsx` (`Music2` ikonu + 150px+ tək sətir).
  - `LibraryPanel.tsx` (`GripVertical` sıralama, `Sırala`/`Filtr`/`Görünüş`, 7-düyməli alt panel, saf başlıq axtarışı).
  - `TrackId3Modal.tsx` (tam ID3v1/v2 baxış/redaktə, çıxış xəbərdarlığı, Default anti-tamper xəbərdarlıq ekranı).
  - `VisualDrawer.tsx`, `VisualBrowserPanel.tsx`, `PresetEditorPanel.tsx`, `VideoRecorderPanel.tsx`, `VisualizerViewport.tsx`, `InfoModal.tsx`.
- `src/App.tsx` — Mərkəzi vəziyyət idarəetməsi, `customOrder` saxlanması, dərhal `Shuffle`, ciddi `Default`/`User` pleylist izolyasiyası, `injecsia_default_fp_v1` mühafizə reyestri, `TrackId3Modal` inteqrasiyası.
