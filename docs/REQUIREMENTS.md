# Tələblər və Qəbul Meyarları (REQUIREMENTS)

## Funksional Tələblər
1. **Birləşdirilmiş Sabit Alt Panel & Üst Sub-Dok:** Üst panel yoxdur; `Audio INJECSIA` adı, `audio`/`vizual` keçidi, Gecə/Gündüz tema düyməsi, yalnız ikonlu İnfo düyməsi, bölmə ikonları (`audio`: 4, `vizual`: 3) və transport (`Prev`/`Play-Pause`/`Next`) vahid alt paneldə yerləşir. Alt panelin dərhal üstündə trek marquee zolağı (klikləndikdə Kitabxananı açır) və interaktiv `DjCrossfader` trek vaxt irəliləyiş çubuğu yerləşir. Heç bir en ölçüsündə (`150px` daxil) alt panel məzmunu örtmür.
2. **Audio Bölməsi (`audio`):**
   - **Ekvalazer:** 16, 32 (default), 64 band (`5Hz–20kHz`), 77 hazır preset 3 ayrıca faylda (`eqPresets16/32/64.ts`) kalibrlənmiş `preamp16/32/64` və band əyriləri ilə; oktava-uyğun `Q` ilə təhrifsiz səs; limitsiz fərdi preset; dairəvi `RotaryKnob` Preamp/Low/High kontrollerləri; tam-hündürlüklü `VerticalFader` zolaqları; Bypass, Sıfırla.
   - **Pro Mikşer:** Tam hardware DJ ui (`RotaryKnob`, `VerticalFader`, `DjCrossfader`, LED düymələr, `Shift = 0.1x`), Master səs/Mute, Trim, File/Synth/Mic, Temp (`preservesPitch`), Tonallıq (Pitch Shifter), DJ LPF/HPF Filtr + Q, Sub/Clarity, Kanal Marşrutu/Faza, 3-Band İzolyator, Kompressor/Limiter, Reverb/Delay, 8 preset, VU/Peak dBFS, Sıfırla.
   - **Kitabxana:** `Default` (`public/audio/` canlı aşkarlama) və `İstifadəçi` (IndexedDB + URL) tabları, izolyasiya/Tab Keçidi, `Audio INJECSIA Default · public/audio` yazısı olmadan təmiz sətirlər, format rəng nişanı (`MP3`, `FLAC`, `WAV` və s.), real analiz edilmiş `Tonallıq (Key)`, `BPM` və `Gain (dB)`, `ListPlus` növbəti-trek ikonu, `Download` endirmə düyməsi və `DjCrossfader` vaxt çubuğu.
   - **Əlavə:** Groove Sintezator və Mikrofon ayarları + `RotaryKnob`/`VerticalFader`/LED kontrollerlər + Sıfırla.
3. **Vizual Bölməsi (`vizual`) & 7 Mühərrik:**
   - **7 Mühərrik & Disk Qovluqları:** `MilkDrop` (ProjectM v4.1.8 WASM + Butterchurn), `GLSL Shader`, `Klassik 2D`, `3D Spatial`, `JS Skript`, **`WaveSurfer.js`** və **`AudioMotion-Analyzer`**; hər mühərrik üçün `public/visuals/<engine>/` qovluğu, canlı `/api/visual-presets` kəşfi, lazy yüklənmə, import/export, canlı redaktor, axtarış/filtr/avtokeçid, video yazılması (`WebM`/`MP4`).
   - **Səhnə Üzəri:** Sağ aşağı küncdə 4 düymə (`REC`, `Ekran Şəkli`, `HUD Gizlət/Göstər`, `Tam Ekran`).
4. **Ümumi Qayda:** Layihədə `0` native `<select>` və `0` native `<input type="range">` elementi; bütün UI `150px` enindən yuxarı responsivdir və bütün ayarlar avtomatik yaddaşa yazılır.
