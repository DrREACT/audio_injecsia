# Dəyişikliklər Tarixçəsi (CHANGELOG)

## [4.2.0] — 2026-12-10 (Sabit Alt Panel, Dalğa Xəritəli Proqress Bar, UI Rəng Standartı & Audio/Vizual Mühərrik Bərkitməsi)
- **Həqiqi Sabit Alt Panel & Səs Xəritəsi (`FixedBottomBar.tsx`, `WaveformScrubBar.tsx`, `trackAnalyzer.ts`, `App.tsx`, `types/visualizer.ts`):**
  - Alt panel `fixed bottom-0 left-0 right-0 z-40`, `100dvh` kök konteyner və dinamik `--bottom-bar-h` CSS dəyişəni ilə ekranın altına tam sabitləndi.
  - Sub-dok sol (avtomatik marquee trek adı) və sağ (`WaveformScrubBar` — SoundCloud / Poweramp üslubunda 96-bin peak+RMS ikili-üzlü dalğa xəritəsi, kursor önizləməsi və klaviatura əlçatanlığı) zonalarına ayrıldı; keş versiyası `injecsia_track_analysis_v2`-yə yeniləndi.
- **Kitabxana & Panel Düymə Yenilikləri (`LibraryPanel.tsx`, `EqualizerPanel.tsx`, `MixerPanel.tsx`, `ExtrasPanel.tsx`, `VisualDrawer.tsx`, `InfoModal.tsx`, `VisualBrowserPanel.tsx`, `VideoRecorderPanel.tsx`, `PresetEditorPanel.tsx`):**
  - Kitabxanadan əl ilə `Yenilə` düyməsi silindi (fon avtomatik aşkarlaması qorundu).
  - Bütün bağlama (`X`) düymələri qırmızı, bütün sıfırlama (`Sıfırla`) düymələri aktiv `--accent` rənginə keçirildi; `PresetEditorPanel` menyularına kənar klik və `Escape` bağlanması, `ExtrasPanel`-ə isə `Dinamikə Ver (Monitor)` seçimi əlavə edildi.
- **Audio & Vizual Mühərrik Bərkitməsi (`AudioEngine.ts`, `VisualizerViewport.tsx`, `SuiteVisualEngines.ts`, `WaveSurferEngine.ts`, `GlslShaderEngine.ts`, `ScriptedCanvasEngine.ts`, `WebvsEngine.ts`, `VideoExporter.ts`):**
  - `pitchModSplitter` node sızması aradan qaldırıldı, real `28ms` histerezisli mikrofon noise gate (`micGateGain` + `micAnalyser`) və speaker monitor izolyasiyası əlavə edildi.
  - Hidratasiya zamanı boş kod xətası qarşısı alındı, `bar` gradienti loop xaricinə çıxarıldı, `iMouse`/`iSampleRate` uniformları və `ctx.save/restore` qorunması əlavə edildi, video çəkiliş mirror stream track-ləri düzgün dayandırıldı.

## [4.1.0] — 2026-12-10 (20 Vizualizasiya Mühərriki + 495 Preset + INJECSIA v1.3.7 Default)
- **Başlanğıc Default Vizualizasiya (`INJECSIA_v1_3_7.milk`, `vite.config.ts`, `App.tsx`):** İlk dəfə daxil olan istifadəçi üçün `INJECSIA v1.3.7` başlanğıc preseti əlavə edildi və manifestdə `-1` prioriteti ilə birinci (`presets[0]`) təyin olundu. *(Qeyd: Əvvəlki sıxılma zamanı `nMotionVectorsX=12`-dən sonrakı sətirlər kəsildiyi üçün saxlanılmış 53 başlıq sətri + PSVERSION=2 tənlik/şaderlərlə tamamlandı.)*
- **13 Yeni Vizualizasiya Mühərriki & `/public/visuals/<engine>/` Kolleksiyaları (`WebvsEngine.ts`, `WaveJsEngine.ts`, `ReactAudioVisualizeEngine.ts`, `SuiteVisualEngines.ts`):**
  - `Webvs` (`webvs` v3.0.0 WebGL1 AVS + `/vendor/webvs/` static & dev middleware, `azeem/webvs` rəsmi 5 + 3 preset = 8).
  - `Wave.js` (`@foobar404/wave` v2.0.5, 10 preset).
  - `react-audio-visualize` (5 preset), `Libvisual` (6), `GLava` (6), `VSXu` (5), `Magic Music Visuals` (5), `VSDC` (5), `Renderforest` (5), `Winamp Classic` (5), `MediaMonkey` (5), `PotPlayer` (5), `VLC` (5).
  - `MilkDrop` qovluğu `butterchurn-presets` arxivindən çıxarılmış bütün 395 unikal `.milk.json` + 3 `.milk` = 398 presetə genişləndirildi (cəmi 495 preset).
- **Viewport, Redaktor, Brauzer & Parser İnteqrasiyası (`VisualizerViewport.tsx`, `PresetEditorPanel.tsx`, `VisualBrowserPanel.tsx`, `formatParser.ts`, `builtinPresets.ts`, `InfoModal.tsx`):** Webvs üçün ayrıca WebGL1 `canvasKey` izolyasiyası, bütün yeni formatlar üzrə import/export, 20 mühərrik filtri + preset sayğacı, "Yeni" şablonları və Parametrlər tabı kontrollerləri əlavə edildi.

## [4.0.0] — 2026-12-10 (V4 Studio Upgrade: 64-Band EQ Calibration, DJ Hardware UI, 7 Engines & Unified Dock)
- **EQ 3-Fayllı Struktur & Kaskad Q Kalibrləməsi (`eqPresets16.ts`, `eqPresets32.ts`, `eqPresets64.ts`, `AudioEngine.ts`):** 77 hazır EQ preseti hər band sıxlığı üçün ayrı faylda 14-nöqtəli əyri və `preamp16/32/64` ilə hesablandı; 16/32/64 band filtr `Q` dəyərləri oktava eninə uyğun kalibrlənərək əvvəlki `+47.66 dB` kaskad təhrifi aradan qaldırıldı.
- **DJ Hardware Kontroller UI (`RotaryKnob.tsx`, `VerticalFader.tsx`, `DjCrossfader.tsx`, `index.css`):** Bütün `<input type="range">` elementləri tam ləğv edildi (`Shift = 0.1x` incə tənzimləmə, 2x kliklə sıfırlama).
- **Birləşdirilmiş Alt Panel & `150px` Responsivlik (`FixedBottomBar.tsx`, `App.tsx`):** `TopBar.tsx` alt panelə birləşdirildi və üst-üstə düşmə aradan qaldırıldı.
- **Audio Analizator & Kitabxana Yenilikləri (`trackAnalyzer.ts`, `audioFormats.ts`, `LibraryPanel.tsx`):** `Key`, `BPM` və `Gain (dB)` analizi, rəngli format nişanları, `ListPlus` və `Download`.

## [3.2.0] — 2026-12-10 (Poweramp .milk HLSL / ProjectM v4.1.8 WASM + Dev Server Fix)
- ProjectM v4.1.8 WASM mühərriki, async `milkdrop-preset-converter` düzəlişi və WebGL2 kanvas izolyasiyası.

## [3.1.0] — 2026-12-09 (public/audio Dərhal Aşkarlanma & İstənilən Format Dəstəyi)
- Virtual manifest, 3s `/api/default-audio` polling və `decodeAudioData` fallback.

## [3.0.0] — 2026-12-09 (Audio INJECSIA V3)
- Sabit alt panel, marquee zolağı, 4 sağ-aşağı vizualizasiya düyməsi, pro mikşer, IndexedDB kitabxana.

## [2.0.0] — 2026-12-09 (Audio INJECSIA V2)
- `Audio INJECSIA` brendi, `Exo 2` şrifti, 2 bölmə, 16/32/64-band EQ, DSP Mikşer və Video Çək studiyası.

## [1.0.0] — 2026-12-08
- İlkin `AuraVis Studio` multi-mühərrikli audio vizualizator və video ixracı versiyası.
