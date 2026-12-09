# Yoxlama və Test Nəticələri (VERIFICATION)

> Son yenilənmə: 2026-12-09  
> Qayda: Burada yalnız faktiki icra edilmiş yoxlamalar və onların real nəticələri qeyd olunur.

## 1. İcra Edilmiş Yoxlamalar (2026-12-09 — Audio INJECSIA V3.1)

| Yoxlama | Alət / Komanda | Status | Nəticə / Qeyd |
| :--- | :--- | :--- | :--- |
| TypeScript tip və sintaksis analizi | `lint_applet` (`tsc --noEmit`) | Uğurlu | 0 xəta |
| Production build & manifest generasiyası | `compile_applet` (`vite build`) | Uğurlu | `Build succeeded - the applet is compiled` |
| `dist/audio/manifest.json` və fayl bütövlüyü | `npx tsx -e` | Uğurlu | 2 `.mp3` faylı (`OKABER _ Rip Van Winkle(MP3_320K).mp3` 7,606,138 bayt, `Rəmiş - Meyxanalar (KranK Remix) (320kbps).mp3` 6,545,424 bayt) həm `public/audio/`, həm də `dist/audio/` daxilində təsdiqləndi; 56 audio uzantısı təyin edildi |
| Canlı dev server (`/api/default-audio` + HTTP Range 206 + Unicode URL) | `restart_dev_server` + `curl` (`http://127.0.0.1:3000`) | Uğurlu | `/api/default-audio` JSON qaytardı; hər iki trek (`Rəmiş` Unicode daxil) `Range: 0-1023` ilə `206 Partial Content`, `Content-Type: audio/mpeg` olaraq verildi |
| Brauzer içi DOM / Audio dinləmə / `decodeAudioData` fallback / 3s canlı polling testi | — | İcra edilməyib | Headless brauzer E2E aləti bu mühitdə mövcud olmadığı üçün brauzerdə real səs oxutma və yeni fayl əlavə etmə ssenarisi istifadəçi tərəfindən yoxlanılmalıdır |

## 2. Aşkarlanmış və Həll Edilmiş Kök Səbəblər (V3.1)
1. **Ölü `FALLBACK_DEFAULT_TRACKS` & Keçməyən `activeTrackId`:** `App.tsx`-də mövcud olmayan 3 `.wav` faylı ilkin state-də verilirdi və `activeTrackId` həmin ölü ID-də qalırdı (`refreshDefaultAudioFolder` onu yeniləmirdi). `virtual:default-audio-manifest` və `activeTrackId` etibarlılıq yoxlaması ilə kökündən həll edildi.
2. **Məhdud uzantı siyahısı & gizli gecikmə:** `vite.config.ts`-də yalnız 8 uzantı qəbul edilirdi və səhifə açıq olanda yeni fayllar avtomatik sorğulanmırdı. Qeyri-audio/sistem fayllar xaric bütün faylların aşkarlanması, MIME middleware və 3s canlı polling + focus/visibility yeniləməsi əlavə edildi.
