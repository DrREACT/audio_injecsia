# Layihə Pasportu (PROJECT_PASSPORT)

## 1. Ümumi Məlumat
- **Layihənin Adı:** Audio INJECSIA
- **Növü:** Təksəhifəli Web Tətbiqi (SPA — React 19 + TypeScript + Vite 8 + Tailwind CSS v4)
- **Şrift:** `Exo 2` (Google Fonts, bütün interfeys üzrə vahid tətbiq)
- **Məqsəd:** 20-mühərrikli real-vaxt audio vizualizasiya studiyası (`ProjectM v4.1.8 WASM + Butterchurn`, `Webvs v3.0.0 AVS`, `Wave.js`, `AudioMotion-Analyzer`, `WaveSurfer.js`, `GLSL`, `react-audio-visualize` portu, `Libvisual`, `GLava`, `VSXu`, `Magic`, `VSDC`, `Renderforest`, `Winamp`, `MediaMonkey`, `PotPlayer`, `VLC`, `Klassik 2D`, `3D Spatial`, `JS Skript`; cəmi 495 preset, başlanğıcda default `INJECSIA v1.3.7`), DJ-stil hardware kontrollerli pro audio pleyer (`16/32/64-band EQ`, `77` preset, DSP Pro Mikşer, Sintezator, real səs qapılı Mikrofon, canlı `public/audio` + `public/visuals` kəşfi, `Key/BPM/Gain` + dalğa xəritəsi analizatoru) və video ixracı.

## 2. Əsas Bölmələr və Dizayn Sistemi
- **Dinamik Rəng Sistemi:** `audio` bölməsində **Cyan**, `vizual` bölməsində **Emerald**, video yazılması (`REC`) aktiv olduqda isə hər iki bölmədə **Narıncı (`orange`)**.
- **Birləşdirilmiş Sabit Alt Panel (`FixedBottomBar`):** `TopBar` elementləri (`Audio INJECSIA`, `audio`/`vizual`, Tema, yalnız ikonlu İnfo), aktiv bölmə düymələri və transport vahid `fixed bottom-0` panelində toplanıb; dərhal üstündəki sub-dokda solda avtomatik marquee trek adı, sağda isə SoundCloud / Poweramp üslublu `WaveformScrubBar` səs xəritəli proqress bar yerləşir. Bütün `X` bağlama düymələri qırmızı, `Sıfırla` düymələri isə `--accent` rəngindədir.
- **DJ Hardware UI Primitivləri (`src/components/ui/`):** Bütün proyekt üzrə `0` native `<select>` və `0` native `<input type="range">`; `CustomSelect`, `RotaryKnob`, `VerticalFader`, `DjCrossfader` (`Shift = 0.1x` incə tənzimləmə, 2x klik sıfırlama) və `WaveformScrubBar`.
- **Responsivlik:** `150px` enindən geniş masaüstü monitorlara qədər məzmun örtülməsi və horizontal daşma olmadan uyğunlaşır.
