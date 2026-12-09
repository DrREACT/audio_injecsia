# Kritik Texniki Qərarlar (DECISIONS)

1. **Audio Keyfiyyəti və Ekran Kilidi Stabilliyi (Bit-Şəffaf DSP Bypass + `playback` Latency):**  
   Köhnə V2 versiyada `latencyHint` standart (`interactive`), Kompressor/Limiter daimi açıq (`-18dB`), `ConvolverNode` + `DelayNode` miks 0 olanda belə daimi qoşulu idi və 5–15Hz yüksək-Q biquad filtrləri IEEE-754 kəsmə təhrifi yaradırdı. V3-də `latencyHint: 'playback'`, EQ flat/bypass olduqda tam bypass, Kompressor/Limiter default bağlı (`false`), Reverb/Delay yalnız `mix > 0` olduqda zəncirə qoşulur, aşağı tezlik biquadları `>=16Hz` və yumşaq Q ilə stabilləşdirilib, `analysisBus` üzərindən çıxış (`speakerGain`) analizator nodunun içindən keçmədən paralel verilir. Həmçinin `MediaSession` API və `visibilitychange` bərpası əlavə edilib.
2. **Real-Vaxt Tonallıq (Dual-Delay Hann-Windowed Pitch Shifter):**  
   `HTMLAudioElement.playbackRate` və `preservesPitch` ilə Temp müstəqil tənzimlənir; Tonallıq (`±12` yarımton + `±50` sent) isə AudioEngine daxilində iki fazaca sürüşdürülmüş LFO modulyasiyalı gecikmə xətti və üçbucaqlı crossfade pəncərəsi ilə sıfır əlavə kitabxanasız real vaxtda işləyir (`0 ST / 0 ct` olduqda tam bypass).
3. **Default Audio Qovluğunun Avtomatik Tanınması:**  
   `vite.config.ts` içindəki `default-audio-manifest` plagini dev/preview-də `/api/default-audio` vasitəsilə `public/audio/` qovluğunu dinamik skan edir, production build-də isə `dist/audio/manifest.json` yaradır.
4. **Tam Tab İzolyasiyası (`crossTabPlayback: false` default):**  
   `App.tsx`-də `onEnded`, `handlePrevTrack` və `handleNextTrack` trekləri `crossTabPlayback === false` olduqda yalnız aktiv trekin aid olduğu `sourceTab` (`default` və ya `user`) daxilində seçir.
5. **Sıfır Native Browser Dropdown (`CustomSelect`) + IndexedDB:**  
   Bütün native `<select>` elementləri portallaşdırılmış `CustomSelect` ilə əvəzlənib; istifadəçinin yüklədiyi audio fayl blobları `IndexedDB`-də, bütün UI/DSP ayarları isə `localStorage`-də saxlanılır.
