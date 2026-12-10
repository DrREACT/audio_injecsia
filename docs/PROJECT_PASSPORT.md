# Layihə Pasportu (PROJECT_PASSPORT)

## 1. Ümumi Məlumat
- **Layihənin Adı:** Audio INJECSIA
- **Növü:** Təksəhifəli Web Tətbiqi (SPA — React 19 + TypeScript + Vite 8 + Tailwind CSS v4)
- **Şrift:** `Exo 2` (Google Fonts, bütün interfeys üzrə vahid tətbiq)
- **Məqsəd:** 20-mühərrikli real-vaxt audio vizualizasiya studiyası (`ProjectM v4.1.8 WASM + Butterchurn`, `Webvs v3.0.0 AVS`, `Wave.js`, `AudioMotion-Analyzer`, `WaveSurfer.js`, `GLSL`, `react-audio-visualize` portu, `Libvisual`, `GLava`, `VSXu`, `Magic`, `VSDC`, `Renderforest`, `Winamp`, `MediaMonkey`, `PotPlayer`, `VLC`, `Klassik 2D`, `3D Spatial`, `JS Skript`; cəmi 495 preset, başlanğıcda default `INJECSIA v1.3.7`), DJ-stil hardware kontrollerli pro audio pleyer (`16/32/64-band EQ`, `77` preset, DSP Pro Mikşer, Sintezator, Mikrofon, canlı `public/audio` + `public/visuals` kəşfi, `Key/BPM/Gain` analizatoru) və video ixracı.

## 2. Əsas Bölmələr və Dizayn Sistemi
- **Dinamik Rəng Sistemi:** `audio` bölməsində **Cyan**, `vizual` bölməsində **Emerald**, video yazılması (`REC`) aktiv olduqda isə hər iki bölmədə **Narıncı (`orange`)**.
- **Birləşdirilmiş Sabit Alt Panel (`FixedBottomBar`):** `TopBar` elementləri (`Audio INJECSIA`, `audio`/`vizual`, Tema, yalnız ikonlu İnfo), aktiv bölmə düymələri və transport (`Prev`/`Play-Pause`/`Next`) vahid sabit alt paneldə toplanıb; dərhal üstündəki sub-dokda kliklənən trek marquee-si və interaktiv `DjCrossfader` vaxt çubuğu yerləşir.
- **DJ Hardware UI Primitivləri (`src/components/ui/`):** Bütün proyekt üzrə `0` native `<select>` və `0` native `<input type="range">`; `CustomSelect`, `RotaryKnob`, `VerticalFader` və `DjCrossfader` (`Shift = 0.1x` incə tənzimləmə, 2x klik sıfırlama).
- **Responsivlik:** `150px` enindən geniş masaüstü monitorlara qədər məzmun örtülməsi və horizontal daşma olmadan uyğunlaşır.
