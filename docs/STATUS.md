# Layihənin Cari Vəziyyəti (STATUS)

> Son yenilənmə: 2026-12-10

## Cari Mərhələ
**Audio INJECSIA V4.1 — 20 Vizualizasiya Mühərriki (495 Preset) + Başlanğıc Default `INJECSIA v1.3.7` + 16/32/64-Band EQ + DJ Hardware Kontroller UI Tamamlandı (Real Brauzer GPU/Audio E2E İstifadəçi Yoxlaması Tələb Olunur)**

## Tamamlanmış İşlər
- **Başlanğıc Default Vizualizasiya (`INJECSIA_v1_3_7.milk`):** İlk dəfə daxil olan istifadəçi üçün `presets[0]` olaraq `INJECSIA v1.3.7` (`fs-milkdrop-injecsia_v1_3_7_milk`, `rank = -1`) təyin edildi. *(Qeyd: Əvvəlki kontekst sıxılması zamanı `nMotionVectorsX=12` sətrindən sonrakı `wavecode_0_*`, `per_frame_*`, `warp_*`, `comp_*` hissələri kəsildiyi üçün fayl saxlanılmış 53 başlıq sətri + etibarlı PSVERSION=2 tənlik/şaderlərlə tamamlanıb.)*
- **20 Vizualizasiya Mühərriki & `/public/visuals/<engine>/` Kolleksiyaları (495 Preset):**
  - **Orijinal JS/WASM/WebGL Kitabxana Mühərrikləri:** `MilkDrop` (`@koel-project/projectm-wasm` v4.1.8 + `butterchurn`, 398 preset: 395 Butterchurn `.milk.json` + 3 `.milk`), **`Webvs`** (`webvs` v3.0.0 WebGL1 AVS `/vendor/webvs/`, 8 preset — 5 rəsmi `azeem/webvs` + 3 əlavə), **`Wave.js`** (`@foobar404/wave` v2.0.5, 10 preset), `AudioMotion-Analyzer` (4), `WaveSurfer.js` (4), `GLSL Shader` (3).
  - **Brauzer Canvas2D Port & Pleyer/Studio Suite Mühərrikləri:** **`react-audio-visualize`** (5 preset), **`Libvisual`** (6), **`GLava`** (6), **`VSXu`** (5), **`Magic Music Visuals`** (5), **`VSDC`** (5), **`Renderforest`** (5), **`Winamp Classic Vis`** (5), **`MediaMonkey`** (5), **`PotPlayer`** (5), **`VLC`** (5), `Klassik Pleyer` (5), `3D Spatial` (4), `JS Skript` (2).
- **Redaktor, Format Parser & Brauzer UI:** `PresetEditorPanel`, `VisualBrowserPanel`, `formatParser.ts`, `builtinPresets.ts`, `VisualizerViewport.tsx` (Webvs üçün ayrıca WebGL1 `canvasKey` izolyasiyası) və `InfoModal.tsx` bütün 20 mühərriki dəstəkləyir.
- **V4 Core Audio/UI Funksionallığı Qorunur:** 77 EQ preseti (`eqPresets16/32/64.ts`), DJ Hardware kontrollerlər (`0` native `<select>` / `<input type="range">`), Birləşdirilmiş Sabit Alt Panel, Audio Analizator (`Key/BPM/Gain`) və `public/audio` canlı aşkarlama toxunulmaz saxlanılıb.

## Açıq Məhdudiyyətlər
- `INJECSIA_v1_3_7.milk` faylında əvvəlki sıxılma zamanı kəsilmiş `nMotionVectorsX=12`-dən sonrakı sətirlər mövcud olmadığı üçün orijinal kodun qalan hissəsi istifadəçi tərəfindən redaktordan yenidən yapışdırıla bilər.
- Poweramp `bars_*` açarları və binar `.dll/.avs/.so` masaüstü/mobil plaginlər brauzerdə icra edilmir.
- `Webvs` (`webgl` default `preserveDrawingBuffer: false`) üzərində `REC` video çəkilişi fasiləsiz işləyir, tək PNG ekran şəkli isə draw dövrünə bağlıdır.
- Real GPU WebGL1/WebGL2 kadr çıxışı və audio reaktivliyi bu mühitdə headless brauzer olmadığı üçün istifadəçi tərəfindən canlı brauzerdə yoxlanılmalıdır.
