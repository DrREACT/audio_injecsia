# Layihə Pasportu (PROJECT_PASSPORT)

## 1. Ümumi Məlumat
- **Layihənin Adı:** Audio INJECSIA
- **Növü:** Təksəhifəli Web Tətbiqi (SPA — React 19 + TypeScript + Vite 8 + Tailwind CSS v4)
- **Şrift:** `Exo 2` (Google Fonts, bütün interfeys üzrə vahid tətbiq)
- **Məqsəd:** Çoxmühərrikli real-vaxt audio vizualizasiya studiyası, pro audio pleyer (16/32/64-band EQ, tam DSP mikşer, sintezator, mikrofon, kitabxana) və audionun vizualizasiya ilə birlikdə videoya ixracı.

## 2. Əsas Bölmələr və Dizayn Sistemi
- **Üst Panel (`TopBar`):** `Audio INJECSIA` adı, 2 əsas bölmə (`audio` və `vizual`), Gecə/Gündüz rejimi düyməsi və yalnız ikonlu İnfo düyməsi.
- **Dinamik Rəng Sistemi:** `audio` bölməsində **Cyan**, `vizual` bölməsində **Emerald**, video yazılması (`REC`) aktiv olduqda isə hər iki bölmədə **Narıncı (`orange`)**.
- **Sabit Alt Panel (`FixedBottomBar`):** Hər iki bölmədə ekranın altında sabitdir; sol tərəfdə menyu (geniş ekranda `audio` menyusu ikon+yazı ilə birbaşa düzülür, kiçik ekranda və `vizual`-da yuxarıya açılan dropdown), ortada Winamp/Poweramp üslubunda axan (marquee) və klikləndikdə trekin aid olduğu Kitabxana tabını açan mahnı adı, sağda isə Prev / Play-Pause / Next düymələri yerləşir.
- **Responsivlik:** `150px` enindən geniş masaüstü monitorlara qədər horizontal daşma olmadan uyğunlaşır.
