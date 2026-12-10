# Yoxlama və Test Nəticələri (VERIFICATION)

> Son yenilənmə: 2026-12-10  
> Qayda: Burada yalnız faktiki icra edilmiş yoxlamalar və onların real nəticələri qeyd olunur.

## 1. İcra Edilmiş Yoxlamalar (2026-12-10 — Audio INJECSIA V3.2)

| Yoxlama | Alət / Komanda | Status | Nəticə / Qeyd |
| :--- | :--- | :--- | :--- |
| TypeScript tip və sintaksis analizi | `lint_applet` (`tsc --noEmit`) | Uğurlu | 0 xəta |
| Production build & WASM/manifest çıxışı | `compile_applet` (`vite build`) + `ls -lh dist/wasm/projectm/` | Uğurlu | `Build succeeded - the applet is compiled`; `dist/wasm/projectm/koel_projectm.js` (115K) + `koel_projectm.wasm` (920K) və `dist/audio/manifest.json` mövcuddur |
| Dev server `Host` yoxlaması & restart | `restart_dev_server` + `curl -H "Host: ais-dev-...run.app" http://127.0.0.1:3000/` | Uğurlu | Əvvəlki `403 Blocked request` düzəldi → `200 OK`; `http://127.0.0.1:8080/` → `200 OK` |
| WASM & Audio endpoint yoxlamaları | `curl` (`http://127.0.0.1:3000`) | Uğurlu | `/wasm/projectm/koel_projectm.js` (`200`, `application/javascript`), `/wasm/projectm/koel_projectm.wasm` (`200`, `application/wasm`, 941,261 bayt), `/api/default-audio` (`200`, 2 trek), `/audio/Rəmiş...mp3` (`Range: 0-1023` → `206 Partial Content`, `audio/mpeg`) |
| Native `<select>` yoxlaması | `grep -rn "<select" src/` | Uğurlu | 0 native `<select>` elementi |
| Brauzer içi WebGL2 ProjectM WASM / Poweramp `.milk` render & Audio E2E testi | — | İcra edilməyib | Bu mühitdə headless brauzer / real GPU WebGL2 konteksti olmadığı üçün ProjectM WASM vizual kadr çıxışı, FPS və PNG/Video ixracı canlı brauzerdə istifadəçi tərəfindən yoxlanılmalıdır |

## 2. Əvvəlki Yoxlamalar (2026-12-09 — Audio INJECSIA V3.1)

## 2. Aşkarlanmış və Həll Edilmiş Kök Səbəblər (V3.1)
1. **Ölü `FALLBACK_DEFAULT_TRACKS` & Keçməyən `activeTrackId`:** `App.tsx`-də mövcud olmayan 3 `.wav` faylı ilkin state-də verilirdi və `activeTrackId` həmin ölü ID-də qalırdı (`refreshDefaultAudioFolder` onu yeniləmirdi). `virtual:default-audio-manifest` və `activeTrackId` etibarlılıq yoxlaması ilə kökündən həll edildi.
2. **Məhdud uzantı siyahısı & gizli gecikmə:** `vite.config.ts`-də yalnız 8 uzantı qəbul edilirdi və səhifə açıq olanda yeni fayllar avtomatik sorğulanmırdı. Qeyri-audio/sistem fayllar xaric bütün faylların aşkarlanması, MIME middleware və 3s canlı polling + focus/visibility yeniləməsi əlavə edildi.
