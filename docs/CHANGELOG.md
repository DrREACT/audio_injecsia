# Dəyişikliklər Tarixçəsi (CHANGELOG)

## [4.3.0] — 2026-12-11 (Vahidlənmiş Təksətirli Başlıqlar, 150px+ Miqyaslama, DJ Toggle UI, Scrollsuz EQ Matrisi, ID3 Studiyası & Anti-Tamper Mühafizəsi)
- **Təksətirli Mütənasib Miqyaslama & Vahid Başlıqlar (`FitSingleRow.tsx`, bütün bölmə panelləri, `FixedBottomBar.tsx`):**
  - Bütün panellərdə `[Başlıq] ... [Axtarış (varsa)] [Sıfırla] [X]` düzülüşü quruldu; `FitSingleRow` `150px` enindən yuxarı bütün cihazlarda toqquşmasız və sürüşməsiz miqyaslamanı təmin edir.
  - Alt paneldə kitabxana ikonu `Music2` ilə eyniləşdirildi; alt zolaq və köməkçi sub-dok dar ekranlarda tək sətirdə saxlanır.
- **DJ Avadanlıq Toggle Kontrollerləri (`HardwareToggleControl.tsx`, `EqualizerPanel.tsx`, `MixerPanel.tsx`, `ExtrasPanel.tsx`, `VisualBrowserPanel.tsx`, `PresetEditorPanel.tsx`, `VideoRecorderPanel.tsx`):**
  - Bütün `CustomSelect`, `<select>`, `<input type="checkbox">` və `<input type="range">` elementləri DJ cihazı stilində `HardwareToggleGroup`, `HardwareSwitchPad` və `HardwareBankSelector` ilə əvəz edildi (`CustomSelect.tsx` silindi).
- **Ekvalazer Matrisi (`EqualizerPanel.tsx`, `VerticalFader.tsx`, `App.tsx`):**
  - Scrollsuz mütənasib matris: `16` (`1×16`), `32` (`2×16` / landscape `1×32`), `64` (`4×16` / landscape `2×32`).
  - Aralıq `-10.0 .. +10.0 dB` (`0.1` addım), hər band üzərində `+` və altında `-` düymələri (basılı saxlandıqda avtomatik təkrar).
- **Kitabxana, Tam ID3v1/v2 Studiyası & Default Müəllif Hüququ Mühafizəsi (`LibraryPanel.tsx`, `TrackId3Modal.tsx`, `id3Tags.ts`, `trackAnalyzer.ts`, `trackStorage.ts`, `App.tsx`):**
  - Başlıqda saf axtarış sahəsi, daxili dalğa barı və pleylistlərarası keçid (`crossTabPlayback`) ləğvi.
  - Siyahı qutusunun altında `Sırala` (+ istiqamət oxu), `Filtr`, `Görünüş` (`Default`, `Compact`, `Card`); qutu altında `Default`, `İstifadəçi`, `Qarışıq` (dərhal siyahını qarışdırır), `Təkrar`, `URL`, `Musiqi`, `Qovluq`.
  - Hər iki pleylistdə `GripVertical` sürükləmə sıralaması (`injecsia_playlist_order_v1`), pre-analiz (`duration`, `ID3` + `APIC`, `fingerprint`), `Endir`, `İnfo` (`TrackId3Modal`) və `Sil`.
  - İstifadəçi MP3 fayllarına real `ID3v2.3` yazılması, çıxışda təsdiq dialoqu (`beforeunload` + modal) və Default treklərin akustik barmaq izi (`injecsia_default_fp_v1`) əsaslı tam ekran anti-tamper xəbərdarlığı.

## [4.2.0] — 2026-12-10 (Sabit Alt Panel, Dalğa Xəritəli Proqress Bar, UI Rəng Standartı & Audio/Vizual Mühərrik Bərkitməsi)
- Alt panel `fixed bottom-0` + `100dvh` + `--bottom-bar-h`, SoundCloud/Poweramp üslublu `WaveformScrubBar`, qırmızı `X` / `--accent` `Sıfırla` standartı və mikrofon gate/monitor izolyasiyası.

## [4.1.0] — 2026-12-10 (20 Vizualizasiya Mühərriki + 495 Preset + INJECSIA v1.3.7 Default)
- 20 mühərrik, 495 preset və başlanğıc `INJECSIA v1.3.7` default preseti.

## [4.0.0] — 2026-12-10 (V4 Studio Upgrade: 64-Band EQ Calibration, DJ Hardware UI, 7 Engines & Unified Dock)
- 3 fayllı EQ preset arxitekturası (77 preset) və `RotaryKnob` / `VerticalFader` / `DjCrossfader` UI.

## [3.2.0] – [1.0.0]
- ProjectM WASM, canlı `public/audio` aşkarlanması, Audio INJECSIA V2–V3 və ilkin AuraVis Studio.
