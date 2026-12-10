# Tələblər və Qəbul Meyarları (REQUIREMENTS)

## Funksional Tələblər
1. **Birləşdirilmiş Sabit Alt Panel & Üst Sub-Dok:** Üst panel yoxdur; `Audio INJECSIA` adı, `audio`/`vizual` keçidi, Tema, İnfo ikonu, bölmə ikonları və transport vahid alt paneldə yerləşir.
2. **Audio Bölməsi (`audio`):** 16/32/64-band EQ (77 preset, 3 fayl), Hardware DJ Pro Mikşer, Kitabxana (`Key/BPM/Gain` analizator + `public/audio` canlı aşkarlama) və Groove Sintezator/Mikrofon.
3. **Vizual Bölməsi (`vizual`), 20 Mühərrik & Başlanğıc Default:**
   - **Başlanğıc Default:** İlk dəfə səhifəyə daxil olan istifadəçi default olaraq `INJECSIA v1.3.7` (`/visuals/milkdrop/INJECSIA_v1_3_7.milk`) vizualizasiyasını görür.
   - **20 Mühərrik & Disk Qovluqları (`public/visuals/<engine>/`):** `MilkDrop` (`ProjectM WASM + Butterchurn`, 398), `Webvs` (8), `Wave.js` (10), `react-audio-visualize` (5), `AudioMotion-Analyzer` (4), `WaveSurfer.js` (4), `GLSL Shader` (3), `Klassik 2D` (5), `3D Spatial` (4), `JS Skript` (2), `Libvisual` (6), `GLava` (6), `VSXu` (5), `Magic Music Visuals` (5), `VSDC` (5), `Renderforest` (5), `Winamp Classic` (5), `MediaMonkey` (5), `PotPlayer` (5), `VLC` (5).
   - **Tam Redaktə, Import/Export & Video Çək:** Bütün 21 format üzrə import/export, canlı redaktor, 20 mühərrik üzrə filtr, avtokeçid və `WebM`/`MP4` video yazılması.
4. **Ümumi Qayda:** Layihədə `0` native `<select>` və `0` native `<input type="range">` elementi; bütün UI `150px` enindən yuxarı responsivdir.
