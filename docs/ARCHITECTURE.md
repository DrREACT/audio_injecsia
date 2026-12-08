# Arxitektura və Real Fayl Strukturu (ARCHITECTURE)

> Son yenilənmə: 2026-12-08

## 1. Real Fayl Strukturu
```text
/
├── index.html
├── metadata.json
├── package.json
├── src/
│   ├── App.tsx                             # Mərkəzi dövlət idarəetməsi, fayl qəbulu, qısayollar
│   ├── index.css                           # Tailwind v4 + studiya şriftləri və range stilləri
│   ├── main.tsx                            # React giriş nöqtəsi
│   ├── types/
│   │   ├── vendors.d.ts                    # UMD paket tip elanları
│   │   └── visualizer.ts                   # Mühərrik, audio, preset və video tipləri
│   ├── audio/
│   │   └── AudioEngine.ts                  # Web Audio qrafı, 10-band EQ, Beat/FFT, Synth, Mic
│   ├── video/
│   │   └── VideoExporter.ts                # Canvas + Audio MediaRecorder video ixracı
│   ├── engines/
│   │   ├── MilkDropEngine.ts               # Butterchurn + milkdrop-preset-converter (.milk INI/JSON)
│   │   ├── GlslShaderEngine.ts             # WebGL2 Shadertoy-uyğun GLSL mühərriki
│   │   ├── ClassicSpectrumEngine.ts        # Winamp, AIMP VU, jetAudio, Poweramp, XY Scope
│   │   ├── Spatial3DEngine.ts              # 3D Terrain, Tunnel, Fibonacci Sphere, Cymatic Grid
│   │   └── ScriptedCanvasEngine.ts         # Canlı JavaScript Canvas2D renderFrame mühərriki
│   ├── presets/
│   │   ├── builtinPresets.ts               # Butterchurn + 5 mühərrik üzrə hazır preset kataloqu
│   │   └── formatParser.ts                 # Format tanıma, binar qoruyucu, import/export
│   └── components/
│       ├── TopBar.tsx                      # 3-zonalı başlıq və rejim seçicisi
│       ├── AudioPlayerWorkspace.tsx        # Audio pleyer, pleylist, kompakt transport paneli
│       ├── EqualizerPanel.tsx              # 10-zolaqlı qrafik ekvalayzer
│       ├── VisualizerViewport.tsx          # Kanvas səhnəsi, Fullscreen, Video Çək, HUD
│       ├── PresetEditorPanel.tsx           # Kod redaktoru, 2-tərəfli parametr paneli, I/O
│       └── InfoModal.tsx                   # Format bələdçisi və qısayollar
└── docs/                                   # 8 məcburi layihə sənədi
```

## 2. Kritik Arxitektura Həlləri
- **Kanvas Kontekst İzolyasiyası:** Brauzerdə eyni `<canvas>` elementi həm `webgl2`, həm `2d` konteksti ala bilmədiyi üçün `VisualizerViewport` aktiv mühərrikin kontekst qrupuna (`milkdrop | glsl | canvas2d`) görə `<canvas key={contextGroup}>` yeniləyir.
- **Audio Qrafının Bütövlüyü:** `AudioEngine` `MediaElementAudioSourceNode`-u yalnız bir dəfə yaradır və `analyserNode` + `recordingDest`-i `speakerGain`-dən əvvələ yerləşdirir ki, istifadəçi səsi mute etdikdə belə vizualizasiya və video yazılması davam etsin.
