# Yoxlama və Test Nəticələri (VERIFICATION)

> Son yenilənmə: 2026-12-09  
> Qayda: Burada yalnız faktiki icra edilmiş yoxlamalar və onların real nəticələri qeyd olunur.

## 1. İcra Edilmiş Yoxlamalar (2026-12-09 — Audio INJECSIA V3)

| Yoxlama | Alət / Komanda | Status | Nəticə / Qeyd |
| :--- | :--- | :--- | :--- |
| Native `<select>` auditi | `grep -rn "<select" src/` | Uğurlu | `ZERO_NATIVE_SELECTS` (0 native `<select>` elementi) |
| TypeScript tip və sintaksis analizi | `lint_applet` (`tsc --noEmit`) | Uğurlu | 0 tip/sintaksis xətası |
| Production build & manifest generasiyası | `compile_applet` (`vite build`) | Uğurlu | `Build succeeded - the applet is compiled`, `dist/audio/manifest.json` yaradıldı |
| EQ, AudioEngine, Parser & Manifest runtime testi | `npx tsx -e` | Uğurlu | `eqPresets: 72` (16/32/64 band, `5–20000 Hz`), `DEFAULT_MIXER_STATE` bit-şəffaf bypass (`compEnabled: false, limiterEnabled: false, reverbMix: 0, delayMix: 0, preservesPitch: true`), `visPresets: 113`, `.milk`/`.glsl` parser keçdi, `dist/audio/manifest.json` 3 default `.wav` faylını qaytardı |
| Brauzer içi Web Audio / Ekran Kilidi / MediaSession / Pitch Shifter / E2E UI testi | — | İcra edilməyib | Headless brauzer E2E mühiti mövcud olmadığı üçün real səslənmə, mobil ekran kilidi davranışı, IndexedDB fayl bərpası və touch/drag qarşılıqlı əlaqəsi istifadəçi brauzerində yoxlanılmalıdır |

## 2. Aşkarlanmış və Həll Edilmiş Xətalar (V3)
1. V2-də daimi qoşulu kompressor (`-18dB`), limiter (`1ms/60ms`), 0 mix-də belə qoşulu `ConvolverNode`/`DelayNode`, `5–15Hz` kəskin-Q biquad filtrləri və `interactive` latency səs təhrifinə və fon qırılmalarına səbəb olurdu -> true-bypass, `latencyHint: 'playback'`, `>=16Hz` filtr stabilləşdirməsi və `MediaSession` ilə aradan qaldırıldı.
2. `PresetEditorPanel.tsx`-də qalan son 2 native `<select>` elementi `CustomSelect` ilə əvəzləndi.
3. Node-da `npx tsx -e` testi zamanı `butterchurn` UMD-nin `window` tələb etməsi aşkarlandı; testdə dinamik importdan əvvəl `globalThis.window` təyin edilərək modul yoxlaması tamamlandı (brauzer mühitində `window` standart mövcuddur).
