# Kritik Texniki Qərarlar (DECISIONS)

1. **Audio Keyfiyyəti, EQ Kaskad Q Kalibrləməsi & Ekran Kilidi Stabilliyi:**  
   16/32/64-band rejimlərinin hamısında `Q` əmsalı qonşu tezlik nisbətinə görə hesablanır (`idealQ * 1.25`), 77 preset 3 ayrıca faylda (`eqPresets16/32/64.ts`) saxlanır.
2. **Sıfır Native Range/Select & Hardware DJ Kontroller UI:**  
   Bütün `<input type="range">` elementləri `RotaryKnob`, `VerticalFader` və `DjCrossfader` ilə əvəzlənib (`Shift = 0.1x`).
3. **20 Mühərrikli Vizualizasiya + Webvs Vendor Middleware & Suite Arxitekturası:**
   - **`WebvsEngine.ts`:** `webvs` v3.0.0 Webpack 3 / PEGJS qloballarına söykəndiyi üçün Vite bundlerindən kənar `/vendor/webvs/webvs.min.js` + `/vendor/webvs/resources/*.bmp` kimi servis edilir; `Webvs.AnalyserAdapter` birbaşa `AudioAnalysisFrame` alır və `VisualizerViewport`-da ayrıca `canvasKey === 'webvs'` WebGL1 konteksti ilə izolyasiya olunur.
   - **`WaveJsEngine.ts`:** `@foobar404/wave` v2.0.5 `new Wave(null, canvas, true)` kimi inisializasiya edilir ki, xarici RAF və dublikat AudioContext yaranmasın; bütün 10 animasiya (`Arcs`..`Wave`) vahid RAF dövründən işləyir.
   - **`ReactAudioVisualizeEngine.ts` & `SuiteVisualEngines.ts`:** `react-audio-visualize`-ın `calculateBarData` / rounded-pill alqoritmi və desktop/video proqramların (`Libvisual`, `GLava`, `VSXu`, `Magic`, `VSDC`, `Renderforest`, `Winamp`, `MediaMonkey`, `PotPlayer`, `VLC`) vizual üslubları eyni Canvas2D və `VideoExporter` kanvasında birləşdirilib.
   - **Startup Default `INJECSIA_v1_3_7.milk`:** `vite.config.ts` sıralamasında `-1` prioriteti alır və `App.tsx`-də ilkin `activePresetId` kimi seçilir.
4. **Həqiqi Sabit Alt Panel, `--bottom-bar-h` & SoundCloud/Poweramp Dalğa Xəritəsi (`150px`+ Responsiv):**  
   Alt panel `fixed bottom-0 left-0 right-0 z-40` + `100dvh` kök konteyner + `ResizeObserver` vasitəsilə `--bottom-bar-h` ölçüsünü dərc edir ki, mobil/desktop viewport dəyişdikdə belə panel həmişə ekranın alt kənarında sabit qalsın və `<main>` məzmunu örtülməsin. Sub-dok sol tərəfdə `ResizeObserver` marquee trek adını, sağ tərəfdə isə `trackAnalyzer.ts` tərəfindən hesablanan 96-bin dalğa xəritəsini göstərən `WaveformScrubBar` komponentini saxlayır.
5. **Klient-Tərəfli Audio Analizator (`trackAnalyzer.ts`) & Poweramp `.milk` HLSL (ProjectM v4.1.8 WASM):**  
   `Key/BPM/Gain (dB)` analizinə əlavə olaraq `computeWaveformPeaks` ilə 96-bin stereo peak+RMS envelope hesablanır (`injecsia_track_analysis_v2` IndexedDB keşi).
6. **UI Kontroller Standartı & Audio/Mikrofon Təhlükəsizliyi:**  
   Bütün bağlama (`X`) düymələri qırmızı, sıfırlama (`Sıfırla`) düymələri aktiv `--accent` rəngindədir; kitabxanada əl ilə yeniləmə düyməsi ləğv edilib. `AudioEngine.ts`-də `micGateGain` noise gate (`28ms` histerezis), speaker monitor izolyasiyası (`monitorToSpeakers`) və `pitchModSplitter` təmizləməsi tətbiq olunub.
