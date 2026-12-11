# Dəyişikliklər Tarixçəsi (CHANGELOG)

## [4.4.0] — 2026-12-11 (ID3 Default Sıralama, Qoşa Pleylist Kapsulu, APIC Kart Bərpası, Ekvalazer Landscape Scroll & Mikşer 100%)
- **Default ID3 Sıralaması & Qarışıq Söndürmə (`vite.config.ts`, `src/vite-env.d.ts`, `src/audio/id3Tags.ts`, `src/App.tsx`):**
  - `scanPublicAudioDir` sürətli ID3v2 `TRCK`/`TRK` + ID3v1.1 trek nömrəsi oxuyucusu əlavə edildi və `/api/default-audio` cavabı `trackNumber` artan sırada düzüldü.
  - `injecsia_playlist_order_v2` açarı ilə manual sıralama yoxdursa Default siyahı həmişə ID3 `trackNumber` üzrə sıralanır; `Qarışıq` söndürüldükdə aktiv siyahı dərhal ID3 default ardıcıllığına qaytarılır.
- **Kitabxana Görünüşləri, Marquee & Üz Qabığı Bərpası (`src/components/LibraryPanel.tsx`, `src/components/ui/MarqueeText.tsx`, `src/audio/trackStorage.ts`, `src/audio/trackAnalyzer.ts`):**
  - Bütün 3 görünüş rejimində (`default`, `compact`, `card`) təksətirli `MarqueeText` komponenti tətbiq edildi; dar ekranlarda `default` görünüşünün 3 sətrə qırılması aradan qaldırıldı.
  - `Default` və `İstifadəçi` düymələri `audio | vizual` üslubunda qoşa kapsulda birləşdirildi; çeşidləmə meyarındakı başlıq `"Default"` olaraq sadələşdirildi.
  - Bəzi cihazlarda `image/jpg` MIME və ya `localStorage` 18KB silinməsi səbəbindən görünməyən kart şəkilləri üçün `image/jpeg` normallaşdırma + magic-byte yoxlama + 4 MB həddi + IndexedDB `track_covers` anbarı əlavə edildi.
- **Ekvalazer & Mikşer (`src/components/EqualizerPanel.tsx`, `src/components/MixerPanel.tsx`, `src/audio/AudioEngine.ts`, `src/components/InfoModal.tsx`):**
  - Ekvalazer başlığı `"Ekvalazer"` edildi, axtarış sahəsi başlıq sətrinə köçürüldü, `Aktiv` və `+` düymələri yalnız ikon formatına keçirildi, `EQ BANK` axtarışı söndürüldü, band sahəsinə üfüqi scrollsuz vertikal scroll əlavə edildi.
  - Mikşer standart `Master` həcmi `100%` (`1.0`), `MX BANK` axtarışsız edildi və `MIXER_PRESETS` 20 presetə genişləndirildi.
  - `InfoModal` proyektin təyinatı, imkanları və istifadə təlimatı üzrə yenidən yazıldı.

## [4.3.0] — 2026-12-11 (Vahidlənmiş Təksətirli Başlıqlar, 150px+ Miqyaslama, DJ Toggle UI, Scrollsuz EQ Matrisi, ID3 Studiyası & Anti-Tamper Mühafizəsi)
- Təksətirli başlıq miqyaslaması (`FitSingleRow`), DJ hardware kontroler düymələri (`HardwareToggleControl.tsx`), `-10..+10 dB` EQ matrisi, ID3v1/v2 redaktoru (`TrackId3Modal.tsx`) və akustik mühafizə.

## [4.2.0] — 2026-12-10 (Sabit Alt Panel, Dalğa Xəritəli Proqress Bar, UI Rəng Standartı & Audio/Vizual Mühərrik Bərkitməsi)
- Alt panel `fixed bottom-0` + `100dvh` + `--bottom-bar-h`, `WaveformScrubBar`, qırmızı `X` / `--accent` `Sıfırla` standartı və mikrofon gate/monitor izolyasiyası.

## [4.1.0] — 2026-12-10 (20 Vizualizasiya Mühərriki + 495 Preset + INJECSIA v1.3.7 Default)
- 20 mühərrik, 495 preset və başlanğıc `INJECSIA v1.3.7` default preseti.

## [4.0.0] — 2026-12-10 (V4 Studio Upgrade: 64-Band EQ Calibration, DJ Hardware UI, 7 Engines & Unified Dock)
- 3 fayllı EQ preset arxitekturası (77 preset) və `RotaryKnob` / `VerticalFader` / `DjCrossfader` UI.

## [3.2.0] – [1.0.0]
- ProjectM WASM, canlı `public/audio` aşkarlanması, Audio INJECSIA V2–V3 və ilkin AuraVis Studio.
