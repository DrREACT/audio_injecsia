# Layihənin Texniki Pasportu (PROJECT_PASSPORT)

> Status: **Reallaşdırılıb — Build, Tip Yoxlaması və Parser/Preset Testləri Keçib**  
> Son yenilənmə: 2026-12-08

## 1. Ümumi Məlumat
- **Layihənin adı:** AuraVis Studio
- **Təsvir:** Təksəhifəli Web App (SPA) — Audio Pleyer, 10-Zolaqlı Ekvalayzer, Görüntü/Tam Ekran Rejimi, 5 Müstəqil Vizualizasiya Mühərriki (`.milk`, GLSL, Winamp/AIMP/jetAudio/Poweramp klassik spektr/VU, 3D Spatial, Canlı JS Skript), Real-Vaxt Redaktor və Audio-dan Video İxrac Studiyası.
- **Hədəf platforma:** Müasir Desktop və Mobil Veb Brauzerlər (WebGL2, Web Audio API, MediaRecorder API, Fullscreen API).

## 2. Texnoloji Baza
- **Dil & Framework:** React 19.0.1, TypeScript 7.0.2, Vite 8.3.0, Tailwind CSS 4.3.3
- **Vizualizasiya Asılılıqları:** `butterchurn` (`^2.6.7`), `butterchurn-presets` (`^2.4.7`), `milkdrop-preset-converter` (`^0.1.2`), `lucide-react` (`^0.546.0`)
- **Şriftlər:** `Plus Jakarta Sans`, `DM Sans`, `JetBrains Mono`

## 3. Funksional Modullar
1. **AudioEngine (`src/audio/AudioEngine.ts`):**
   - `HTMLAudioElement` fayl oxutma (MP3, WAV, FLAC, OGG, M4A, AAC, Opus, WebM) + sürüklə-burax pleylist.
   - 10-zolaqlı BiquadFilter qrafik ekvalayzer (32Hz–16kHz, 6 hazır profil).
   - Daxili çoxsəsli ritmik Groove Sintezator (tənzimlənən BPM) və Canlı Mikrofon/Line-In girişi.
   - Real-vaxt `AnalyserNode` (FFT 2048, Bass/Mid/Treble, RMS, Peak, enerji əsaslı Beat & BPM hesablayıcısı).
   - `MediaStreamAudioDestinationNode` vasitəsilə video yazılmasına təmiz audio axını.
2. **5 Vizualizasiya Mühərriki (`src/engines/`):**
   - `MilkDropEngine`: Butterchurn WebGL2 + `milkdrop-preset-converter` (`.milk` INI və Butterchurn `.json`).
   - `GlslShaderEngine`: Shadertoy uyğun WebGL2 fragment shader (`iChannel0` 256×2 audio tekstura, `iBass`, `iMid`, `iTreble`, `iBeat`, xətt nömrəli kompilyasiya xətası).
   - `ClassicSpectrumEngine`: Winamp alov spektri, AIMP ikili analoq VU + güzgü spektr, jetAudio üfüq dalğası, Poweramp dairəvi zərbə halqaları, Dual Ossiloskop + Lissajous X-Y vektor analizatoru.
   - `Spatial3DEngine`: 3D Audio Terrain Mesh, Hyperdrive Beat Tunnel, Harmonic Fibonacci Sphere, Cymatic Wave Matrix.
   - `ScriptedCanvasEngine`: Canlı `renderFrame(ctx, audio, size)` JavaScript Canvas2D mühərriki.
3. **VideoExporter (`src/video/VideoExporter.ts`):**
   - `canvas.captureStream(fps)` + `AudioEngine` audio axınının `MediaRecorder` ilə `.webm` (VP9/VP8 + Opus) və ya brauzer dəstəklədikdə `.mp4` formatına birləşdirilməsi (Kanvas, 720p HD, 1080p Full HD; 30/60 FPS).
4. **FormatParser & BuiltinPresets (`src/presets/`):**
   - `.milk`, `.json`, `.glsl`, `.frag`, `.fs`, `.shader`, `.js`, `.vis`, `.ini` formatlarının avtomatik tanınması, import/export və binar `.dll`/`.avs`/`.so` faylları üçün təhlükəsizlik yoxlaması.
