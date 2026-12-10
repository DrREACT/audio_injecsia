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
6. **Poweramp `.milk` HLSL Dəstəyi — ProjectM v4.1.8 WASM (`@koel-project/projectm-wasm`) + Asinxron `milkdrop-preset-converter` Düzəlişi:**  
   `milkdrop-preset-converter@0.1.2` paketində `convertPreset()` asinxron (`Promise`) qaytardığı halda əvvəl sinxron kimi çağırılırdı və daxilindəki `hlslparser-js` Poweramp-ın mürəkkəb HLSL riyaziyyatını korlayırdı (`bvec2 && bvec2`, `ivec3`). Buna görə:
   - Mövcud 5 vizualizasiya mühərriki qorunmaqla `MilkDropEngine` daxilinə **ProjectM v4.1.8 WASM** (`ProjectMWasmRenderer`) əlavə edildi;
   - `milkRendererMode` (`auto` default, `projectm`, `butterchurn`) üzrə bütün `.milk` INI + HLSL presetləri avtomatik olaraq **ProjectM WASM** mühərrikində işləyir, Butterchurn JSON presetləri isə **Butterchurn**-də qalır;
   - `Butterchurn` və `ProjectM WASM` bir `<canvas>` WebGL2 kontekstində toqquşmasın deyə `VisualizerViewport` kanvası `milkdrop-${activeMilkBackend}` açarı ilə izolyasiya edilir və `preserveDrawingBuffer: true` patch-i tətbiq olunur;
   - `milkdrop-preset-converter` fallback/ixrac yolu `await Promise.resolve(convertFn(...))` ilə düzəldildi;
   - ProjectM v4.1.8 Poweramp-ın özünəməxsus `bars_*` açarlarını dəstəkləmədiyi üçün bu açarlar aşkarlandıqda istifadəçiyə məlumat xəbərdarlığı göstərilir.
7. **Vite Dev Server Proxy Host İcazəsi (`allowedHosts: true`):**  
   Xarici preview `Host` başlıqları Vite-ın host yoxlamasından `403 Blocked request` almaması üçün `vite.config.ts` daxilində `server.allowedHosts: true` və `host: '0.0.0.0'` təyin edildi; `scanPublicAudioDir` və `attachAudioMimeMiddleware` gücləndirildi.
