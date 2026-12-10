# Kritik Texniki Qərarlar (DECISIONS)

1. **Audio Keyfiyyəti, EQ Kaskad Q Kalibrləməsi & Ekran Kilidi Stabilliyi:**  
   Əvvəlki versiyada 64-band rejimində sabit `Q=3.2` + `Q=0.85` alt-bas zolaqları bir-birinin üzərinə minərək `All +5dB` testində `+47.66 dB` pik güclənmə və kəskin rəqəmsal kəsmə yaradırdı. V4-də:
   - Hər zolağın `Q` əmsalı qonşu tezlik nisbətinə (`stepRatio = (20000/5)^(1/(N-1))`) görə hesablanır (`idealQ * 1.25`) — `All +5dB` simulyasiyasında bütün band rejimləri ~`+5 dB` səviyyəsində qalır;
   - Bütün 77 preset 16, 32 və 64 band üçün 3 ayrı faylda (`eqPresets16/32/64.ts`) ayrıca hesablanmış əyrilər və `preamp16/32/64` ilə saxlanılır;
   - `latencyHint: 'playback'`, bit-şəffaf bypass-lar, `MediaSession` və `visibilitychange` bərpası qorunur.
2. **Sıfır Native Range/Select & Hardware DJ Kontroller UI:**  
   Bütün `<input type="range">` elementləri `RotaryKnob`, `VerticalFader` və `DjCrossfader` ilə əvəzlənib. Bütün DJ elementləri pointer capture ilə sürüşdürmə, mouse wheel, klaviatura oxları, ikiqat kliklə sıfırlama və `Shift` basılı olduqda `0.1x` incə tənzimləmə dəstəkləyir.
3. **7 Mühərrikli Vizualizasiya + Disk Qovluqları (`/public/visuals/<engine>/`) & Lazy Hydration:**  
   `butterchurn-presets` runtime paketindən tam imtina edilib; bütün 100+ preset diskdə (`/public/visuals/<engine>/`) saxlanır, `/api/visual-presets` vasitəsilə canlı aşkarlanır və yalnız seçiləndə/redaktə olunanda `fetch` ilə yüklənir. `WaveSurferEngine` (`wavesurfer.js` WebAudio peak dekoder) və `AudioMotionEngine` (`audiomotion-analyzer` offscreen canvas + blit) vahid `VisualizerViewport` kanvası və `VideoExporter` axını ilə tam inteqrasiya edilib.
4. **Birləşdirilmiş Alt Panel & Üst-Üstə Düşməyən Flex Arxitektura (`150px`+ Responsiv):**  
   `TopBar` ləğv edilərək `FixedBottomBar` daxilinə birləşdirilib; `<main>` konteyneri `fixed` əvəzinə `h-screen flex-col` daxilində `flex-1 min-h-0` kimi qurulub ki, alt panel heç bir en ölçüsündə (`150px` daxil) kontentin və ya `VisualDrawer`-in üzərini örtməsin.
5. **Klient-Tərəfli Audio Analizator (`trackAnalyzer.ts`) & Format Nişanları:**  
   Treklərin `Key`, `BPM` və `Gain dB` göstəriciləri `AudioContext.decodeAudioData` + Goertzel chromagram (Krumhansl-Schmuckler) + spectral onset avtokorrelyasiyası ilə növbəli hesablanır və `localStorage`-də keşlənir.
6. **Poweramp `.milk` HLSL Dəstəyi (ProjectM v4.1.8 WASM) & Vite Host İcazəsi:**  
   `MilkDropEngine` daxilində ikili backend (`ProjectMWasmRenderer` + Butterchurn), WebGL2 kanvas izolyasiyası (`preserveDrawingBuffer: true`) və `vite.config.ts` `server.allowedHosts: true` tam qorunub.
