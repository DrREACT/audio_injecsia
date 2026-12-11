# Layihənin Cari Vəziyyəti (STATUS)

> Son yenilənmə: 2026-12-10

## Cari Mərhələ
**Audio INJECSIA V4.2 — Sabit Alt Panel (`100dvh` + `fixed`), Dalğa Xəritəli Proqress Bar, Qırmızı Bağlama / Akcent Sıfırlama Düymələri və Audio/Vizual Mühərrik Bərkitməsi Tamamlandı (Real Brauzer GPU/Audio E2E İstifadəçi Yoxlaması Tələb Olunur)**

## Tamamlanmış İşlər
- **Həqiqi Sabit Alt Panel & Səs Xəritəli Sub-Dok (`FixedBottomBar.tsx`, `WaveformScrubBar.tsx`, `App.tsx`):**
  - Alt panel `fixed bottom-0 left-0 right-0 z-40` + `100dvh` + `ResizeObserver` (`--bottom-bar-h`) ilə mobil və masaüstü brauzerlərdə ekranın altına tam sabitləndi.
  - Köməkçi sub-dok iki zonaya bölündü: sol tərəfdə aktiv trek adı (`ResizeObserver` ilə dar enlərdə avtomatik `.animate-track-marquee`), sağ tərəfdə isə SoundCloud / Poweramp üslubunda ikili-üzlü analiz olunmuş dalğa xəritəsi (`WaveformScrubBar`, 96 bin peak+RMS envelope `trackAnalyzer.ts`-də hesablanır).
- **UI Kontroller Təmizləməsi (`LibraryPanel.tsx`, bütün bölmə panelləri):**
  - Kitabxanada əl ilə "Yenilə" düyməsi silindi (`App.tsx`-də `public/audio` avtomatik fon aşkarlaması saxlanıldı).
  - Bütün panellərdə və modallarda bağlama (`X`) düymələri qırmızı, sıfırlama (`Sıfırla`) düymələri isə aktiv `--accent` (`cyan` / `emerald` / `orange`) rənginə keçirildi.
- **Audio, Vizual Mühərrik & Video Bərkitməsi:**
  - `AudioEngine.ts`: `pitchModSplitter` düyün sızması aradan qaldırıldı, `micSettings.noiseGateDb` üçün real `28ms` histerezisli `micGateGain` səs qapısı və `micSettings.monitorToSpeakers` dinamikə ötürmə keçidi quruldu.
  - `VisualizerViewport.tsx`, `SuiteVisualEngines.ts`, `WaveSurferEngine.ts`, `GlslShaderEngine.ts`, `ScriptedCanvasEngine.ts`, `WebvsEngine.ts`, `VideoExporter.ts`, `PresetEditorPanel.tsx`: ilkin hidratasiyada boş kod xətası qarşısı alındı, `iMouse`/`iSampleRate` uniformları və `ctx.save/restore` izolyasiyası əlavə edildi, `MediaRecorder` mirror track-ləri təmiz bağlandı.
- **Mövcud 20 Vizualizasiya Mühərriki (495 Preset) & Başlanğıc `INJECSIA v1.3.7`:** Bütün 20 mühərrik, 77 kalibrasiyalı EQ preseti (`16/32/64` band) və `0` native `<select>` / `<input type="range">` qaydası qorunur.

## Açıq Məhdudiyyətlər
- Poweramp `bars_*` açarları və binar `.dll/.avs/.so` masaüstü/mobil plaginlər brauzerdə icra edilmir.
- `Webvs` (`webgl` default `preserveDrawingBuffer: false`) üzərində `REC` video çəkilişi fasiləsiz işləyir, tək PNG ekran şəkli isə draw dövrünə bağlıdır.
- Real GPU WebGL1/WebGL2 kadr çıxışı, mikrofon səs qapısı və dalğa sürüşdürmə davranışı bu mühitdə headless brauzer olmadığı üçün istifadəçi tərəfindən canlı brauzerdə yoxlanılmalıdır.
