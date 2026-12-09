# Layihənin Cari Vəziyyəti (STATUS)

> Son yenilənmə: 2026-12-09

## Cari Mərhələ
**Audio INJECSIA V3.1 — `public/audio` Dərhal Aşkarlanma & İstənilən Format Dəstəyi Tamamlandı və Yoxlanıldı**

## Tamamlanmış İşlər
- **V3.1 `public/audio` Dərhal Kəşf & Oynatma:** `virtual:default-audio-manifest` ilkin sinxronizasiyası, ölü `.wav` fallback-larının silinməsi, `activeTrackId` etibarlılıq bərpası, 3s canlı polling + focus/visibility izləməsi, qeyri-audio/sistem uzantıları xaric istənilən formatlı faylın tanınması, `/audio/*` MIME başlıq middleware-i, format nişanı və `<audio>` uğursuz olduqda Web Audio `decodeAudioData` buffer fallback pleyeri əlavə edildi.
- **Sabit Alt Panel & Marquee:** Menyu düyməsi ləğv edildi, bölmə elementləri ikon düymələrlə birbaşa alt panelə düzüldü; aktiv mahnı adı alt panelin üst sərhədinin üzərindəki nazik marquee zolağına köçürüldü.
- **Vizualizasiya Sahəsi:** `REC`, `Ekran Şəkli (PNG)`, `HUD Gizlət/Göstər` və `Tam Ekran` (4 düymə) kanvasın sağ aşağı küncünə yığıldı.
- **Ekvalazer (72+ Preset & Dairəvi Kontrollerlər):** Preamp, Low Shelf və High Shelf dairəvi `RotaryKnob` oldu; 72 kalibrlənmiş preset (16/32/64 band, `5Hz–20kHz`) əlavə edildi; band zolaqları ekran sahəsini şaquli və üfüqi tam dolduran `VerticalFader`-lə əvəzləndi.
- **Audio Keyfiyyəti & Ekran Kilidi:** Bit-şəffaf DSP bypass mexanizmi, `latencyHint: 'playback'`, `MediaSession` API və `visibilitychange` bərpası tətbiq edildi.
- **Pro Mikşer:** Temp (`playbackRate` + `preservesPitch`), Tonallıq (`±12 ST`, `±50 ct`), DJ LPF/HPF Filtr, Sub/Clarity Enhancer, Kanal Marşrutu + Faza İnvert, toggle edilən Kompressor/Limiter, 8 hazır Mikşer preseti, Peak dBFS metrləri əlavə edildi.
- **Kitabxana & Persistensiya:** `public/audio/` avtomatik tanınma (`/api/default-audio` + `manifest.json`), `Default` / `İstifadəçi` tab izolyasiyası və `Tab Keçidi` düyməsi, `IndexedDB` fayl saxlanması, bütün ayarların `localStorage`-də saxlanması və hər bölmədə `Sıfırla` düyməsi təmin edildi.
- **0 Native `<select>`:** Bütün komponentlər `CustomSelect` ilə yeniləndi (`grep` ilə 0 `<select` təsdiqləndi).

## Açıq Məhdudiyyətlər
- Kompilasiya edilmiş binar masaüstü/mobil plaginlər (`.dll`, `.avs`, `.so`) brauzerdə icra edilmir.
- Headless brauzerdə avtomatlaşdırılmış DOM/Web Audio/MediaRecorder/ekran-kilidi E2E testi bu mühitdə icra olunmayıb.
