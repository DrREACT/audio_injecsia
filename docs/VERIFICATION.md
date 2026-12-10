# Yoxlama və Test Nəticələri (VERIFICATION)

> Son yenilənmə: 2026-12-10  
> Qayda: Burada yalnız faktiki icra edilmiş yoxlamalar və onların real nəticələri qeyd olunur.

## 1. İcra Edilmiş Yoxlamalar (2026-12-10 — Audio INJECSIA V4.0)

| Yoxlama | Alət / Komanda | Status | Nəticə / Qeyd |
| :--- | :--- | :--- | :--- |
| TypeScript tip və sintaksis analizi | `lint_applet` (`tsc --noEmit`) | Uğurlu | 0 xəta (`AudioMotionEngine` `AudioNode \| null` düzəlişindən sonra təkrar təsdiqləndi) |
| Production build & manifest/WASM çıxışı | `compile_applet` (`vite build`) | Uğurlu | `Build succeeded - the applet is compiled`; `dist/audio/manifest.json` (3.4K), `dist/visuals/manifest.json` (62K), `dist/wasm/projectm/koel_projectm.wasm` (920K) yaradıldı |
| Native `<select>` / `input[type="range"]` yoxlaması | `grep -rnE '<select\|<input[^>]*type=["'\'']range\|studio-range' src/` | Uğurlu | 0 uyğunluq (`CLEAN_ZERO_NATIVE_CONTROLS`) |
| Dev server `Host` yoxlaması & endpoint testləri | `restart_dev_server` + `http://127.0.0.1:3000` (`Host: ais-dev-...run.app`) | Uğurlu | `/` (`200`), `/api/default-audio` (`200`, 14 trek), `/api/visual-presets` (`200`, 124 preset: `milkdrop:102`, `audiomotion:4`, `wavesurfer:4`, `classic:5`, `glsl:3`, `spatial3d:4`, `script:2`), `/visuals/audiomotion/Octave_LED_Pro.am.json` (`200`, 569B), `/visuals/wavesurfer/Studio_Neon_Bars.ws.json` (`200`, 356B), `/visuals/milkdrop/Glacial_Spectrum.milk` (`200`, 1531B), `/wasm/projectm/koel_projectm.wasm` (`200`, 941,261B) |
| 16/32/64-band EQ kaskad riyazi simulyasiyası | Node biquad DSP simulyasiyası (`All +5dB`) | Uğurlu | Köhnə 64-band (`Q=3.2`): `+47.66 dB` pik; Yeni oktava-kalibrlənmiş `idealQ * 1.25`: bütün 16/32/64 band rejimləri təxminən `+5 dB` civarında sabit qaldı |
| Brauzer içi WebGL2 / `WaveSurfer` / `AudioMotion` / `150px` UI & `Shift 0.1x` / Real Audio E2E | — | İcra edilməyib | Bu mühitdə headless brauzer / real GPU WebGL2 konteksti olmadığı üçün canlı brauzer renderi, `decodeAudioData` Key/BPM/Gain dəqiqliyi, toxunuş/siçan `Shift 0.1x` davranışı və `150px` görünüşü istifadəçi tərəfindən yoxlanılmalıdır |
