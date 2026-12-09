# Layihə Pasportu (PROJECT_PASSPORT)

## 1. Ümumi Məlumat
- **Layihənin Adı:** Audio INJECSIA
- **Növü:** Təksəhifəli Web Tətbiqi (SPA — React 19 + TypeScript + Vite 8 + Tailwind CSS v4)
- **Şrift:** `Exo 2` (Google Fonts, bütün interfeys üzrə vahid tətbiq)
- **Məqsəd:** Çoxmühərrikli real-vaxt audio vizualizasiya studiyası, pro audio pleyer (16/32/64-band EQ, 72+ preset, dairəvi fırlanan kontrollerlər, tam DSP Pro Mikşer, sintezator, mikrofon, avtomatik Default qovluq kəşfi + IndexedDB kitabxana) və audionun vizualizasiya ilə birlikdə videoya ixracı.

## 2. Əsas Bölmələr və Dizayn Sistemi
- **Üst Panel (`TopBar`):** `Audio INJECSIA` adı, 2 əsas bölmə (`audio` və `vizual`), Gecə/Gündüz rejimi düyməsi və yalnız ikonlu İnfo düyməsi.
- **Dinamik Rəng Sistemi:** `audio` bölməsində **Cyan**, `vizual` bölməsində **Emerald**, video yazılması (`REC`) aktiv olduqda isə hər iki bölmədə **Narıncı (`orange`)**.
- **Sabit Alt Panel (`FixedBottomBar`):** Menyu düyməsi ləğv edilib. Panelin üst sərhədindən dərhal yuxarıda nazik **Marquee zolağı** yerləşir (uzun mahnı adı sürüşür, klikləndikdə trekin aid olduğu Kitabxana tabını açır). Panelin özündə sol tərəfdə aktiv bölmənin ikon düymələri (`audio`: EQ/Mikşer/Kitabxana/Əlavə; `vizual`: Redaktor/Vizualizasiya/Video Çək), sağda isə Prev / Play-Pause / Next düymələri yerləşir.
- **Xüsusi UI Primitivləri (`src/components/ui/`):** Bütün proyekt üzrə brauzerin native `<select>` elementləri tam çıxarılıb (`CustomSelect`), dairəvi `RotaryKnob` və tam-hündürlüklü `VerticalFader` komponentləri tətbiq edilib.
- **Responsivlik:** `150px` enindən geniş masaüstü monitorlara qədər horizontal daşma olmadan uyğunlaşır.
