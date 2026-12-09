# Dəyişikliklər Tarixçəsi (CHANGELOG)

## [2.0.0] — 2026-12-09 (Audio INJECSIA V2)
- **Brend & Tema:** Proyekt adı `Audio INJECSIA`, şrift `Exo 2`, Gecə/Gündüz rejimi, dinamik Cyan (`audio`) / Emerald (`vizual`) / Orange (`REC` aktiv) rəng sistemi.
- **Üst & Alt Panellər:** 2 bölməli `TopBar` (yalnız ikonlu İnfo, Audio Yüklə çıxarıldı) və `FixedBottomBar` (marquee animasiyalı mahnı adı, tab keçidi, menyu dropdown/inline).
- **Audio Mühərriki & DSP:** `AudioEngine.ts` 16/32/64-band `5Hz–20kHz` EQ, Stereo L/R VU metrlər, Mid/Side Stereo Genişlik, 3-Band DJ İzolyator, Reverb, Stereo Delay, Kompressor, Limiter, ətraflı Sintezator/Mikrofon və spektral-flux BPM detektoru ilə yeniləndi.
- **Audio Panelləri:** `EqualizerPanel` (36 hazır + fərdi preset), `MixerPanel`, `LibraryPanel` (Default `public/audio/*.wav` + İstifadəçi fayl/qovluq/URL), `ExtrasPanel`.
- **Vizual Drawer & Video:** `VisualDrawer` (mobildə ölçüsü dartıla bilən alt panel, masaüstündə yan panel), `PresetEditorPanel` (Yeni/Dəyiş/Yeni kimi saxla/Canlı vs Tətbiq et), `VisualBrowserPanel` (avtokeçid `>=10s`, trek, random/ardıcıl), `VideoRecorderPanel` (tam aspect ratio + dinamik resolution + bitrate).
- **Təmizlik:** Köhnə `AudioPlayerWorkspace.tsx` silindi, `VisualizerViewport.tsx` V2 overlay tələbinə uyğun sadələşdirildi.

## [1.0.0] — 2026-12-08
- İlkin `AuraVis Studio` multi-mühərrikli audio vizualizator və video ixracı versiyası.
