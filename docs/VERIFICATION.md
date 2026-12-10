# Yoxlama və Test Nəticələri (VERIFICATION)

> Son yenilənmə: 2026-12-10  
> Qayda: Burada yalnız faktiki icra edilmiş yoxlamalar və onların real nəticələri qeyd olunur.

## 1. İcra Edilmiş Yoxlamalar (2026-12-10 — Audio INJECSIA V4.1)

| Yoxlama | Alət / Komanda | Status | Nəticə / Qeyd |
| :--- | :--- | :--- | :--- |
| TypeScript tip və sintaksis analizi | `lint_applet` (`tsc --noEmit`) | Uğurlu | 0 xəta (`tsc --noEmit` tam təmiz) |
| Production build & asset çıxışı | `compile_applet` (`vite build`) | Uğurlu | `Build succeeded - the applet is compiled` (`dist/vendor/webvs/` və `dist/visuals/manifest.json` daxil) |
| Native `<select>` / `input[type="range"]` yoxlaması | `grep -rnE '<select\|<input[^>]*type=["'\'']range\|studio-range' src/` | Uğurlu | `CLEAN_ZERO_NATIVE_CONTROLS` (0 uyğunluq) |
| Dev server & `/api/visual-presets` yoxlaması | `restart_dev_server` + Node `fetch` (`127.0.0.1:3000`) | Uğurlu | `/` (`200`), `/api/default-audio` (`200`), `/api/visual-presets` (`200`, cəmi `495` preset, `20` mühərrik). İlk preset: `fs-milkdrop-injecsia_v1_3_7_milk` (`INJECSIA v1.3.7`). Bölgü: `milkdrop:398, webvs:8, wavejs:10, react-audio-visualize:5, audiomotion:4, wavesurfer:4, classic:5, glsl:3, spatial3d:4, script:2, libvisual:6, glava:6, vsxu:5, magic:5, vsdc:5, renderforest:5, winamp:5, mediamonkey:5, potplayer:5, vlc:5` |
| Webvs vendor & yeni mühərrik preset fayl yoxlamaları | Node `fetch` (`127.0.0.1:3000`) | Uğurlu | `/vendor/webvs/webvs.min.js` (`200`), `/vendor/webvs/resources/avsres_texer_square_sharp_64x64.bmp` (`200`), `/visuals/milkdrop/INJECSIA_v1_3_7.milk` (`200`), `/visuals/webvs/JelloCube.webvs.json` (`200`), `/visuals/wavejs/WaveJS_Turntable_Neon.wavejs.json` (`200`), `/visuals/react-audio-visualize/Live_Cyan_Bars.rav.json` (`200`), `/visuals/glava/GLava_Radial_Cyan.glava.json` (`200`), `/visuals/libvisual/Libvisual_Infinite_Swirl.libvis.json` (`200`), `/visuals/magic/Magic_Audio_Kaleidoscope.magic.json` (`200`), `/visuals/winamp/Winamp_Classic_Fire.winamp.json` (`200`), `/visuals/vlc/VLC_Goom_Vortex.vlc.json` (`200`) |
| 16/32/64-band EQ kaskad riyazi simulyasiyası | Node biquad DSP simulyasiyası (`All +5dB`) | Uğurlu | V4 testindən qorunur: bütün 16/32/64 band rejimləri təxminən `+5 dB` civarında sabit qaldı |
| Brauzer içi WebGL1/WebGL2 (`Webvs`, `MilkDrop`, `Wave.js`, Suite) canlı kadr renderi | — | İcra edilməyib | Bu mühitdə headless brauzer / real GPU olmadığı üçün bütün 20 mühərrikin canlı brauzer kadrları istifadəçi tərəfindən yoxlanılmalıdır |
