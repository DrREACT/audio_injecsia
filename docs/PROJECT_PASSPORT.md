# Layihə Pasportu (PROJECT_PASSPORT)

## 1. Ümumi Məlumat
- **Layihənin Adı:** Audio INJECSIA
- **Növü:** Təksəhifəli Web Tətbiqi (SPA — React 19 + TypeScript + Vite 8 + Tailwind CSS v4)
- **Şrift:** `Exo 2` (Google Fonts, bütün interfeys üzrə vahid tətbiq)
- **Məqsəd:** 20-mühərrikli real-vaxt audio vizualizasiya studiyası (`ProjectM v4.1.8 WASM + Butterchurn`, `Webvs v3.0.0 AVS`, `Wave.js`, `AudioMotion-Analyzer`, `WaveSurfer.js`, `GLSL`, `react-audio-visualize` portu, `Libvisual`, `GLava`, `VSXu`, `Magic`, `VSDC`, `Renderforest`, `Winamp`, `MediaMonkey`, `PotPlayer`, `VLC`, `Klassik 2D`, `3D Spatial`, `JS Skript`; 495 preset, başlanğıcda default `INJECSIA v1.3.7`), DJ-stil hardware kontrollerli pro audio pleyer (`16/32/64-band EQ`, `-10..+10 dB`, `77` preset, DSP Pro Mikşer, Sintezator, real səs qapılı Mikrofon, tam ID3v1/ID3v2 oxuma+yazma, akustik barmaq izi müdafiəsi) və video ixracı.

## 2. Əsas Bölmələr və Dizayn Sistemi
- **Dinamik Rəng Sistemi:** `audio` bölməsində **Cyan**, `vizual` bölməsində **Emerald**, video yazılması (`REC`) aktiv olduqda isə hər iki bölmədə **Narıncı (`orange`)**.
- **Təksətirli Mütənasib Miqyaslama (`FitSingleRow`):** Başlıqlar, alət panelləri və alt dock `150px` enindən 4K+ ekranlara qədər tək sətirdə saxlanır (`[Başlıq] ... [Axtarış (varsa)] [Sıfırla] [X]`).
- **DJ Hardware UI Primitivləri (`src/components/ui/`):** Bütün proyekt üzrə `0` native `<select>`, `0` native `<input type="range">`, `0` native `<input type="checkbox">` və `0` `window.alert/confirm/open`. İstifadə olunan komponentlər: `FitSingleRow`, `HardwareToggleGroup`, `HardwareSwitchPad`, `HardwareBankSelector`, `RotaryKnob`, `VerticalFader`, `DjCrossfader`, `WaveformScrubBar`.
- **Kitabxana & ID3 Studiyası (`LibraryPanel`, `TrackId3Modal`, `id3Tags.ts`):** Tam ID3v1/ID3v2 (`APIC` albom üzü daxil) oxuma, İstifadəçi trekləri üçün ID3v2.3 fayl içi yenidən yazma, `GripVertical` ilə sıra sürüşdürmə, təsdiqlənmiş `Default`/`User` pleylist izolyasiyası və Default musiqi barmaq izi mühafizəsi.
