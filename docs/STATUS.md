# Layihənin Cari Vəziyyəti (STATUS)

> Son yenilənmə: 2026-12-11

## Cari Mərhələ
**Audio INJECSIA V4.4 — ID3 Trek Sıralaması, Qovuşuq Pleylist Düymələri, Kart Üz Qabığı MIME/IDB Bərpası, Bütün Görünüşlərdə Marquee, Ekvalazer Landscape Vertikal Scroll & 20 Mikşer Preseti (100% Master) Tamamlandı**

## Tamamlanmış İşlər
- **ID3 `trackNumber` Default Sıralaması (`vite.config.ts`, `id3Tags.ts`, `App.tsx`):**
  - Default siyahı (`public/audio/`) ID3 `TRCK` / ID3v1.1 trek nömrələrinə görə avtomatik düzülür (`01`..`14`, `OKABER - Rip Van Winkle` #1).
  - `Qarışıq` söndürüldükdə siyahı dərhal default ID3 `trackNumber` ardıcıllığına qayıdır; çeşidləmə meyarında `"Default"` adı göstərilir.
- **Kitabxana UI, Kart Üz Qabığı & Marquee (`LibraryPanel.tsx`, `MarqueeText.tsx`, `trackStorage.ts`, `trackAnalyzer.ts`):**
  - `Default` və `İstifadəçi` düymələri alt paneldəki `audio | vizual` kimi vahid qoşa kapsulda birləşdirildi.
  - `Default`, `Kompakt` və `Kart` görünüşlərinin hamısında uzun treklər sətir qırmadan avtomatik marquee olur; dar ekranlarda (`150px`+) sətir hündürlüyü qorunur.
  - `image/jpg` -> `image/jpeg` normallaşdırılması, magic-byte MIME yoxlaması (4 MB limit), IndexedDB `track_covers` anbarı və kart görünüşündə avtomatik APIC bərpası tətbiq edildi.
- **Ekvalazer & Mikşer Yeniləmələri (`EqualizerPanel.tsx`, `MixerPanel.tsx`, `AudioEngine.ts`):**
  - Ekvalazer başlığı sadələşdirildi (`Ekvalazer`), preset axtarışı başlıq sətrinə köçürüldü (`EQ BANK` içi axtarışsız), `Aktiv` (Power ikon) və `+` düymələri yalnız ikon oldu.
  - Ekvalazer band sahəsində üfüqi scroll 0 saxlanılmaqla **vertikal scroll** (`overflow-y-auto overflow-x-hidden`) və minimum fader hündürlüyü quruldu ki, landscape ekranlarda da bütün zolaqlar rahat işləsin.
  - Mikşerdə standart `Master` həcmi `100%` (`1.0`), `MX BANK` axtarışsız edildi və preset sayı 20-yə çatdırıldı (`+12` praktiki preset).
- **İstifadəçi Bələdçisi (`InfoModal.tsx`):** Proyektin Təyinatı və Məqsədi, Əsas İmkanlar, İstifadə Təlimatı və Qısayollar formatında yenidən yazıldı.

## Açıq Məhdudiyyətlər
- ID3v2.3 binar fayl yazılması (`writeId3v2ToAudioBlob`) MP3 konteynerini yenidən yazır; `.wav`/`.ogg`/`.flac` formatlarında redaktə edilən teqlər tətbiqin IndexedDB bazasında saxlanır.
- Real mobil/desktop brauzer toxunuşlu scroll, `Card` görünüşü renderi, `150px`+ ekran ölçüləri və canlı audio/WebGL icrası headless brauzer olmadığı üçün istifadəçi tərəfindən brauzerdə yoxlanılmalıdır.
