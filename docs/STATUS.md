# Layihənin Cari Vəziyyəti (STATUS)

> Son yenilənmə: 2026-12-09

## Cari Mərhələ
**Audio INJECSIA V3.2 — ProjectM v4.1.8 WASM (.milk HLSL / Poweramp) + Dev Server Düzəlişi Tamamlandı (Yalnız Headless Brauzer WebGL2/Audio E2E Testi İstifadəçi Tərəfindən Yoxlanılmalıdır)**

## Tamamlanmış İşlər
- **V3.2 Poweramp `.milk` HLSL & ProjectM v4.1.8 WASM:** `@koel-project/projectm-wasm` (projectM 4.1.8) `MilkDropEngine` daxilinə inteqrasiya edildi (`ProjectMWasmRenderer.ts`), `milkdrop-preset-converter`-in asinxron `Promise` xətası düzəldildi, `VisualizerViewport`-da `milkdrop-projectm` / `milkdrop-butterchurn` WebGL2 kanvas izolyasiyası və zero-allocation `sampleMonoFloatPcm()` əlavə edildi, Redaktora `CustomSelect` əsaslı `MilkDrop Mühərriki` seçicisi (`Avtomatik`, `ProjectM WASM`, `Butterchurn`) və `PSVERSION=3` HLSL demo preseti əlavə edildi.
- **V3.2 Dev Server & Middleware Düzəlişi:** `vite.config.ts` içində `server.allowedHosts: true`, `host: '0.0.0.0'`, `/wasm/projectm/` servisi + `dist/wasm/projectm/` build kopyası, `scanPublicAudioDir` xəta qorunması və `attachAudioMimeMiddleware` `writeHead` düzəlişi tətbiq edildi.
- **V3.1 `public/audio` Dərhal Kəşf & Oynatma:** `virtual:default-audio-manifest`, 3s canlı polling + focus/visibility izləməsi, `/audio/*` MIME başlıq middleware-i və `decodeAudioData` buffer fallback pleyeri.
- **Sabit Alt Panel, EQ, Pro Mikşer, Kitabxana, Video Export & 0 Native `<select>`:** Bütün əvvəlki funksionallıq və 5 vizualizasiya mühərriki tam qorunub saxlanılıb.

## Açıq Məhdudiyyətlər
- Poweramp-ın özünəməxsus `bars_*` açarları (Poweramp spectrum bars əlavəsi) ProjectM v4.1.8 standartında render edilmir (qalan bütün `.milk` EEL2 və HLSL şaderlər işləyir; belə fayl yükləndikdə məlumat bildirişi göstərilir).
- Kompilasiya edilmiş binar masaüstü/mobil plaginlər (`.dll`, `.avs`, `.so`) brauzerdə icra edilmir.
- Real brauzer mühitində WebGL2 kadr çıxışı, ProjectM WASM shader renderi, audio/video ixracı və ekran kilidi E2E testi bu mühitdə headless brauzer olmadığı üçün icra olunmayıb.
