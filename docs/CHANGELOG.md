# Dəyişikliklər Tarixçəsi (CHANGELOG)

## [3.2.0] — 2026-12-10 (Poweramp .milk HLSL / ProjectM v4.1.8 WASM + Dev Server Fix)
- **ProjectM v4.1.8 WASM Mühərriki (`@koel-project/projectm-wasm`, `ProjectMWasmRenderer.ts`, `MilkDropEngine.ts`):** Poweramp / MilkDrop2 `PSVERSION=2/3` HLSL (`warp`/`comp`) şaderli `.milk` presetlərini birbaşa icra etmək üçün ProjectM WASM renderer inteqrasiya edildi; `milkdrop-preset-converter`-in asinxron `Promise` qaytarması xətası (`await Promise.resolve(...)`) düzəldildi; Poweramp `bars_*` açarları üçün aşkarlama və bildiriş əlavə edildi.
- **Zero-Allocation Mono PCM & Kanvas İzolyasiyası (`AudioEngine.ts`, `VisualizerViewport.tsx`):** `AudioEngine.sampleMonoFloatPcm()` əlavə edildi; `VisualizerViewport` WebGL2 kontekst toqquşmasının qarşısını almaq üçün `milkdrop-projectm` və `milkdrop-butterchurn` arasında ayrılmış `<canvas key>` və `preserveDrawingBuffer: true` istifadə edir.
- **Asinxron Import/Export & Redaktor Seçicisi (`formatParser.ts`, `PresetEditorPanel.tsx`, `builtinPresets.ts`, `App.tsx`, `InfoModal.tsx`):** `.milk` INI faylları idxalda Butterchurn JSON-a korlanmadan saxlanılır; Redaktora `CustomSelect` ilə `MilkDrop Mühərriki` (`Avtomatik`, `ProjectM WASM`, `Butterchurn`) əlavə edildi və `localStorage`-ə yazıldı; `PSVERSION=3` HLSL demo preseti (`Poweramp / MilkDrop2 HLSL — Glacial Spectrum`) əlavə edildi.
- **Dev Server & WASM Asset Servisi (`vite.config.ts`):** `server.allowedHosts: true` və `host: '0.0.0.0'` ilə proxy `403` xətası aradan qaldırıldı; `/wasm/projectm/koel_projectm.{js,wasm}` həm dev/preview-də, həm `dist/wasm/projectm/` daxilində təmin edildi.

## [3.1.0] — 2026-12-09 (public/audio Dərhal Aşkarlanma & İstənilən Format Dəstəyi)
- **Virtual Manifest & Ölü Placeholder-ların Silinməsi (`vite.config.ts`, `src/vite-env.d.ts`, `src/App.tsx`):** Köhnə mövcud olmayan `.wav` fallback siyahısı silindi; `virtual:default-audio-manifest` ilə ilkin renderdə `public/audio/` içindəki real fayllar dərhal yüklənir və silinmiş `activeTrackId` avtomatik aktiv trekə keçirilir.
- **İstənilən Audio Format Dəstəyi & MIME Başlıqları (`vite.config.ts`, `src/audio/audioFormats.ts`, `LibraryPanel.tsx`):** `scanPublicAudioDir()` qeyri-audio/sistem uzantıları xaric `public/audio/` içindəki bütün audio faylları skan edir, `/audio/*` sorğularına 35+ audio formatı üçün MIME `Content-Type` təyin edir və Kitabxana siyahısında format nişanı (`MP3`, `FLAC`, `WAV` və s.) göstərir.
- **Canlı Qovluq İzləmə (`App.tsx`):** Açıq səhifədə `public/audio/` qovluğu 3 saniyəlik yüngül sorğu, `focus`, `visibilitychange` və Kitabxana `Default` tabına keçid zamanı avtomatik yenilənir; yeni fayl tapıldıqda bildiriş göstərilir.
- **Web Audio `decodeAudioData` Fallback (`AudioEngine.ts`, `App.tsx`):** Brauzerin `<audio>` elementinin oxuya bilmədiyi audio fayllar avtomatik olaraq Web Audio `decodeAudioData` buffer pleyeri ilə səsləndirilməyə cəhd olunur.

## [3.0.0] — 2026-12-09 (Audio INJECSIA V3)
- **Alt Panel & Marquee Zolağı (`FixedBottomBar.tsx`):** Menyu düyməsi ləğv edildi, bölmə elementləri ikon-düymə şəklində alt panelə yerləşdirildi, trek adı alt panelin üst sərhədinin üzərindəki nazik marquee zolağına daşındı.
- **Vizualizasiya İdarələri (`VisualizerViewport.tsx`):** Sağ aşağı küncdə 4 düymə (REC, Ekran şəkli, HUD gizlət/göstər, Tam Ekran) yerləşdirildi və HUD vəziyyəti yaddaşa bağlandı.
- **Ekvalazer (`EqualizerPanel.tsx`, `eqPresets.ts`):** Dairəvi `RotaryKnob`-lar, tam-hündürlüklü `VerticalFader` matrisi və 72 hazır preset əlavə edildi.
- **Audio Keyfiyyəti & Pro Mikşer (`AudioEngine.ts`, `MixerPanel.tsx`):** `latencyHint: 'playback'`, bit-şəffaf bypass-lar, real-vaxt Pitch Shifter (`±12 ST` / `±50 ct`), Temp/preservesPitch, DJ Sweep Filtr, Sub/Clarity, Kanal Marşrutu/Faza, Peak dBFS, toggle Kompressor/Limiter, 8 Mikşer preseti və `MediaSession` dəstəyi əlavə edildi.
- **Avto-Kəşf & Tab İzolyasiyası (`vite.config.ts`, `LibraryPanel.tsx`, `trackStorage.ts`, `App.tsx`):** `public/audio/` avtomatik skanı, `Default` ↔ `İstifadəçi` tab izolyasiyası (`crossTabPlayback: false` default) + `Tab Keçidi` düyməsi, IndexedDB fayl yaddaşı, tam ayar persistensiyası və hər bölmədə `Sıfırla` düyməsi əlavə edildi.
- **Xüsusi Açılan Menyular (`CustomSelect.tsx`):** Bütün native `<select>` elementləri sıfırlandı.

## [2.0.0] — 2026-12-09 (Audio INJECSIA V2)
- `Audio INJECSIA` brendi, `Exo 2` şrifti, 2 bölməli `TopBar`, `VisualDrawer`, 16/32/64-band EQ, DSP Mikşer və Video Çək studiyası.

## [1.0.0] — 2026-12-08
- İlkin `AuraVis Studio` multi-mühərrikli audio vizualizator və video ixracı versiyası.
