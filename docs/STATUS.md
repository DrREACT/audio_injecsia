# Layihənin Cari Vəziyyəti (STATUS)

> Son yenilənmə: 2026-12-11

## Cari Mərhələ
**Audio INJECSIA V4.3 — Təksətirli 150px+ Mütənasib Miqyaslama, DJ Hardware Toggle UI, Scrollsuz EQ Matrisi, Tam ID3v1/v2 Redaktoru, Drag-and-Drop Kitabxana & Default Müəllif Hüququ Mühafizəsi Tamamlandı (Real Brauzer Mobil/GPU E2E Yoxlaması İstifadəçi Tərəfindən Tələb Olunur)**

## Tamamlanmış İşlər
- **Təksətirli Başlıqlar & 150px+ Mütənasib Miqyaslama:** Bütün bölmə panellərində başlıq + axtarış + akcent `Sıfırla` + qırmızı `X` düymələri `FitSingleRow` ilə eyni sətirdə mütənasib miqyaslanır (`EqualizerPanel`, `MixerPanel`, `ExtrasPanel`, `LibraryPanel`, `VisualDrawer`, `FixedBottomBar`).
- **DJ Avadanlıq Toggle Kontrollerləri:** Bütün selectbox/checkbox-lar `HardwareToggleGroup`, `HardwareSwitchPad` və `HardwareBankSelector` komponentləri ilə əvəz edildi (`CustomSelect.tsx` silindi; 0 `<select>`, 0 `type="range"`, 0 `type="checkbox"`, 0 `window.alert/confirm/open`).
- **Ekvalazer Matrisi (Scrollsuz, `-10..+10 dB`, `+`/`-` Düymələri):** `16` (`1×16`), `32` (`2×16` / `1×32`), `64` (`4×16` / `2×32`) tam pəncərə miqyaslaması, `-10..+10 dB` (`0.1` addım) faderlər + çeviricilər və basılı saxlanılan `+`/`-` düymələri quruldu.
- **Kitabxana, ID3v1/v2 Oxuma-Yazma & Akustik Mühafizə (`LibraryPanel`, `TrackId3Modal`, `id3Tags.ts`, `trackAnalyzer.ts`, `trackStorage.ts`):**
  - `Music2` ikonu alt panel ilə sinxronlaşdırıldı, daxili dalğa barı və pleylistlərarası keçid çıxarıldı.
  - Siyahı alt zolağına `Sırala` (+ tərs ox), `Filtr`, `Görünüş` (`Default`, `Compact`, `Card`); siyahı altına `Default`, `İstifadəçi`, `Qarışıq` (siyahını dərhal qarışdırır), `Təkrar`, `URL`, `Musiqi`, `Qovluq` düzüldü.
  - Bütün treklərin əvvəlcədən analizi (`duration`, `ID3` + `APIC`, `bpm`, `musicalKey`, `gainDb`, `waveform`, `fingerprint`), `GripVertical` sürükləmə sıralaması, `Endir`, `İnfo` (`TrackId3Modal`) və `Sil` (`User`) aktivləşdirildi.
  - Default treklər üçün təkrar yüklənib redaktəyə qarşı `TrackAudioFingerprint` mühafizəsi və tam ekran xəbərdarlıq dialoqu əlavə edildi.

## Açıq Məhdudiyyətlər
- ID3v2.3 binar fayl yazılması (`writeId3v2ToAudioBlob`) ID3 tag blokunuMP3 konteynerində yenidən yazır; `.wav`/`.ogg`/`.flac` kimi qeyri-MP3 konteynerlərdə yenilənmiş teqlər IndexedDB/tətbiq verilənlər bazasında saxlanır.
- `150px` real brauzer renderi, toxunuşla `GripVertical` sürükləməsi, WebGL1/WebGL2 kadrları və canlı audio səsləndirmə bu mühitdə headless brauzer olmadığı üçün istifadəçi tərəfindən brauzerdə sınanmalıdır.
