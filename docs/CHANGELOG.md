# Dəyişikliklər Tarixçəsi (CHANGELOG)

## [4.0.0] — 2026-12-10 (V4 Studio Upgrade: 64-Band EQ Calibration, DJ Hardware UI, 7 Engines & Unified Dock)
- **EQ 3-Fayllı Struktur & Kaskad Q Kalibrləməsi (`eqPresets16.ts`, `eqPresets32.ts`, `eqPresets64.ts`, `eqPresets.ts`, `AudioEngine.ts`):** 77 hazır EQ preseti hər band sıxlığı üçün ayrı faylda 14-nöqtəli əyri və `preamp16/32/64` ilə hesablandı; 16/32/64 band filtr `Q` dəyərləri oktava eninə uyğun kalibrlənərək əvvəlki `+47.66 dB` kaskad təhrifi aradan qaldırıldı (`All +5 dB` testində ~`+5 dB` sabit çıxış).
- **DJ Hardware Kontroller UI (`RotaryKnob.tsx`, `VerticalFader.tsx`, `DjCrossfader.tsx`, `index.css`):** Bütün standart `<input type="range">` elementləri tam ləğv edildi (`LibraryPanel`, `MixerPanel`, `ExtrasPanel`, `PresetEditorPanel`, `FixedBottomBar`). Hər kontrollerdə `Shift = 0.1x` incə tənzimləmə, ikiqat kliklə sıfırlama, LED halqa/işıqlandırma, mərkəzi notch detenti (`DjCrossfader`) və `.dj-led-btn` aktiv LED düymələr tətbiq olundu.
- **7 Vizualizasiya Mühərriki + Disk Qovluqları (`/public/visuals/<engine>/`, `WaveSurferEngine.ts`, `AudioMotionEngine.ts`, `vite.config.ts`):** `butterchurn-presets` runtime paket asılılığı ləğv edildi; 100+ preset `/public/visuals/<engine>/` qovluqlarına köçürüldü, `/api/visual-presets` canlı endpointi, lazy preset yüklənməsi (`ensurePresetHydrated`), `wavesurfer.js` (`WaveSurferEngine`) və `audiomotion-analyzer` (`AudioMotionEngine`) əlavə edildi.
- **Birləşdirilmiş Alt Panel & `150px` Responsivlik (`FixedBottomBar.tsx`, `App.tsx`, `VisualDrawer.tsx`, `EqualizerPanel.tsx`, `VideoRecorderPanel.tsx`, `CustomSelect.tsx`):** `TopBar.tsx` silinərək bütün elementləri alt panelə birləşdirildi; alt panelin dərhal üstünə trek marquee + interaktiv `DjCrossfader` vaxt çubuğu əlavə edildi; `<main className="flex-1 min-h-0">` flex arxitekturası ilə üst-üstə düşmə aradan qaldırıldı və `150px` eninə qədər uyğunlaşdırıldı.
- **Audio Analizator & Kitabxana Yenilikləri (`trackAnalyzer.ts`, `audioFormats.ts`, `LibraryPanel.tsx`):** `Tonallıq (Key)`, `BPM` və `Gain (dB)` Web Audio analizi (keşli), formatlara uyğun fərqli rəng nişanları, `ListPlus` ikonu və `Download` düyməsi əlavə edildi; `Audio INJECSIA Default · public/audio` sətri çıxarıldı.

## [3.2.0] — 2026-12-10 (Poweramp .milk HLSL / ProjectM v4.1.8 WASM + Dev Server Fix)
- ProjectM v4.1.8 WASM mühərriki, async `milkdrop-preset-converter` düzəlişi, WebGL2 kanvas izolyasiyası və `server.allowedHosts: true`.

## [3.1.0] — 2026-12-09 (public/audio Dərhal Aşkarlanma & İstənilən Format Dəstəyi)
- Virtual manifest, 3s `/api/default-audio` polling, 35+ MIME header middleware və `decodeAudioData` fallback.

## [3.0.0] — 2026-12-09 (Audio INJECSIA V3)
- Sabit alt panel, marquee zolağı, 4 sağ-aşağı vizualizasiya düyməsi, pro mikşer, IndexedDB kitabxana və `CustomSelect`.

## [2.0.0] — 2026-12-09 (Audio INJECSIA V2)
- `Audio INJECSIA` brendi, `Exo 2` şrifti, 2 bölmə, 16/32/64-band EQ, DSP Mikşer və Video Çək studiyası.

## [1.0.0] — 2026-12-08
- İlkin `AuraVis Studio` multi-mühərrikli audio vizualizator və video ixracı versiyası.
