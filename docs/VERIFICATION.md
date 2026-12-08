# Yoxlama və Test Nəticələri (VERIFICATION)

> Son yenilənmə: 2026-12-08  
> Qayda: Burada yalnız faktiki icra edilmiş yoxlamalar və onların real nəticələri qeyd olunur.

## 1. İcra Edilmiş Yoxlamalar (2026-12-08)

| Yoxlama | Alət / Komanda | Status | Nəticə / Qeyd |
| :--- | :--- | :--- | :--- |
| TypeScript tip və sintaksis analizi | `lint_applet` (`tsc --noEmit`) | Uğurlu | 0 xəta |
| Production build | `compile_applet` (`vite build`) | Uğurlu | `Build succeeded - the applet is compiled` |
| Format parser & binar qoruyucu runtime testi | `npx tsx -e` (`formatParser.ts`) | Uğurlu | `ALL_FORMAT_PARSER_TESTS_PASSED` (`.milk` INI, `.frag` GLSL, `.vis` INI, `.viz.js`, `MZ` binar yoxlaması, ixrac payload testi) |
| Preset kataloqu & 5 mühərrik yoxlaması | `npx tsx -e` (`builtinPresets.ts`) | Uğurlu | Bütün 5 mühərrik və Butterchurn preset paketi yükləndi |
| Brauzer içi WebGL2 / Web Audio / MediaRecorder E2E | — | İcra edilməyib | Headless brauzer E2E aləti işə salınmayıb; real Web Audio, WebGL2 və MediaRecorder istifadəçi brauzerində işləyir |

## 2. Aşkarlanmış və Həll Edilmiş Xəta
- **Tapıntı:** İlkin runtime yoxlamasında `import { convertPreset } from 'milkdrop-preset-converter'` ESM mühitində `SyntaxError` verdi, çünki paket UMD/CJS formatındadır.
- **Həll:** `src/engines/MilkDropEngine.ts` daxilində default import + `resolveConvertPreset()` əlavə edildi və `tsc`, `vite build` və runtime parser testləri yenidən keçirildi.
