# Dəyişikliklər Tarixçəsi (CHANGELOG)

## [2026-12-08] — AuraVis Studio v1.0 Reallaşdırma
### Əlavə edildi
- `butterchurn`, `butterchurn-presets`, `milkdrop-preset-converter` asılılıqları.
- `src/audio/AudioEngine.ts` — Web Audio pleyer qrafı, 10-zolaqlı ekvalayzer, sintezator, mikrofon və FFT/Beat/BPM analizatoru.
- `src/video/VideoExporter.ts` — Canvas + Audio `MediaRecorder` video yazma və endirmə modulu.
- `src/engines/MilkDropEngine.ts`, `GlslShaderEngine.ts`, `ClassicSpectrumEngine.ts`, `Spatial3DEngine.ts`, `ScriptedCanvasEngine.ts`.
- `src/presets/formatParser.ts`, `src/presets/builtinPresets.ts` — universal format tanıma, import/export və hazır preset kataloqu.
- `src/components/*` və `src/App.tsx` — Audio Pleyer, Görüntü Studiyası, Video Ekranı, Tam Ekran, Real-Vaxt Redaktor, İmport/İxrac və Bələdçi Modalı.

### Düzəldildi
- `src/engines/MilkDropEngine.ts`: `milkdrop-preset-converter` UMD/CJS eksportunun `resolveConvertPreset()` ilə etibarlı oxunması təmin edildi.

### Dəyişdirildi
- `index.html`, `metadata.json`, `src/index.css` — AuraVis Studio metadata, şriftlər (`Plus Jakarta Sans`, `DM Sans`, `JetBrains Mono`) və Tailwind v4 konfiqurasiyası.
