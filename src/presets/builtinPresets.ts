import butterchurnPresetsPkg from 'butterchurn-presets';
import type { VisualizerPreset } from '../types/visualizer';

function getButterchurnPresetMap(): Record<string, Record<string, unknown>> {
  const mod = butterchurnPresetsPkg as unknown as {
    default?: { getPresets?: () => Record<string, Record<string, unknown>> };
    getPresets?: () => Record<string, Record<string, unknown>>;
  };
  if (typeof mod?.getPresets === 'function') {
    return mod.getPresets();
  }
  if (mod?.default && typeof mod.default.getPresets === 'function') {
    return mod.default.getPresets();
  }
  const winMod = (
    window as unknown as {
      butterchurnPresets?: { getPresets?: () => Record<string, Record<string, unknown>> };
    }
  ).butterchurnPresets;
  if (winMod && typeof winMod.getPresets === 'function') {
    return winMod.getPresets();
  }
  return {};
}

const CLASSIC_PRESETS: VisualizerPreset[] = [
  {
    id: 'classic-winamp-bars',
    name: 'Winamp Classic Fire Bars',
    engine: 'classic',
    format: 'classic-json',
    originTag: 'Winamp 2.x / 5.x Style',
    description: 'Klassik Winamp seqmentli alov spektr analizatoru və düşən pik qapaqları.',
    code: JSON.stringify(
      {
        engine: 'classic',
        name: 'Winamp Classic Fire Bars',
        mode: 'winamp-bars',
        barCount: 48,
        sensitivity: 1.3,
        smoothing: 0.72,
        peakFalloff: 1.4,
        mirror: true,
        glow: 10,
        primaryColor: '#22c55e',
        secondaryColor: '#eab308',
        accentColor: '#ef4444',
        backgroundColor: '#090c12',
        lineWidth: 2.5,
        rotationSpeed: 0,
      },
      null,
      2
    ),
    parsedClassic: {
      engine: 'classic',
      name: 'Winamp Classic Fire Bars',
      mode: 'winamp-bars',
      barCount: 48,
      sensitivity: 1.3,
      smoothing: 0.72,
      peakFalloff: 1.4,
      mirror: true,
      glow: 10,
      primaryColor: '#22c55e',
      secondaryColor: '#eab308',
      accentColor: '#ef4444',
      backgroundColor: '#090c12',
      lineWidth: 2.5,
      rotationSpeed: 0,
    },
  },
  {
    id: 'classic-aimp-vu',
    name: 'AIMP Analog VU & Mirror Spectrum',
    engine: 'classic',
    format: 'classic-json',
    originTag: 'AIMP Style',
    description: 'AIMP üslubunda ikili analoq VU əqrəbləri və simmetrik güzgülü spektr.',
    code: JSON.stringify(
      {
        engine: 'classic',
        name: 'AIMP Analog VU & Mirror Spectrum',
        mode: 'aimp-vu-mirror',
        barCount: 64,
        sensitivity: 1.35,
        smoothing: 0.76,
        peakFalloff: 1.2,
        mirror: true,
        glow: 12,
        primaryColor: '#f0883e',
        secondaryColor: '#38bdf8',
        accentColor: '#fb7185',
        backgroundColor: '#090c12',
        lineWidth: 2.5,
        rotationSpeed: 0,
      },
      null,
      2
    ),
    parsedClassic: {
      engine: 'classic',
      name: 'AIMP Analog VU & Mirror Spectrum',
      mode: 'aimp-vu-mirror',
      barCount: 64,
      sensitivity: 1.35,
      smoothing: 0.76,
      peakFalloff: 1.2,
      mirror: true,
      glow: 12,
      primaryColor: '#f0883e',
      secondaryColor: '#38bdf8',
      accentColor: '#fb7185',
      backgroundColor: '#090c12',
      lineWidth: 2.5,
      rotationSpeed: 0,
    },
  },
  {
    id: 'classic-jetaudio-ribbon',
    name: 'jetAudio Horizon Wave & Bars',
    engine: 'classic',
    format: 'classic-json',
    originTag: 'jetAudio Style',
    description: 'jetAudio stilində üfüq şəbəkəli spektr sütunları və üst dalğa lenti.',
    code: JSON.stringify(
      {
        engine: 'classic',
        name: 'jetAudio Horizon Wave & Bars',
        mode: 'jetaudio-ribbon',
        barCount: 56,
        sensitivity: 1.25,
        smoothing: 0.74,
        peakFalloff: 1.3,
        mirror: true,
        glow: 14,
        primaryColor: '#38bdf8',
        secondaryColor: '#818cf8',
        accentColor: '#f59e0b',
        backgroundColor: '#070a10',
        lineWidth: 2.6,
        rotationSpeed: 0,
      },
      null,
      2
    ),
    parsedClassic: {
      engine: 'classic',
      name: 'jetAudio Horizon Wave & Bars',
      mode: 'jetaudio-ribbon',
      barCount: 56,
      sensitivity: 1.25,
      smoothing: 0.74,
      peakFalloff: 1.3,
      mirror: true,
      glow: 14,
      primaryColor: '#38bdf8',
      secondaryColor: '#818cf8',
      accentColor: '#f59e0b',
      backgroundColor: '#070a10',
      lineWidth: 2.6,
      rotationSpeed: 0,
    },
  },
  {
    id: 'classic-poweramp-radial',
    name: 'Poweramp Pro Radial Beat Ring',
    engine: 'classic',
    format: 'classic-json',
    originTag: 'Poweramp Style',
    description: 'Poweramp üslubunda fırlanan dairəvi spektr və zərbə dalğası halqaları.',
    code: JSON.stringify(
      {
        engine: 'classic',
        name: 'Poweramp Pro Radial Beat Ring',
        mode: 'poweramp-radial',
        barCount: 72,
        sensitivity: 1.4,
        smoothing: 0.7,
        peakFalloff: 1.5,
        mirror: true,
        glow: 16,
        primaryColor: '#f0883e',
        secondaryColor: '#38bdf8',
        accentColor: '#f43f5e',
        backgroundColor: '#080b11',
        lineWidth: 3.0,
        rotationSpeed: 0.45,
      },
      null,
      2
    ),
    parsedClassic: {
      engine: 'classic',
      name: 'Poweramp Pro Radial Beat Ring',
      mode: 'poweramp-radial',
      barCount: 72,
      sensitivity: 1.4,
      smoothing: 0.7,
      peakFalloff: 1.5,
      mirror: true,
      glow: 16,
      primaryColor: '#f0883e',
      secondaryColor: '#38bdf8',
      accentColor: '#f43f5e',
      backgroundColor: '#080b11',
      lineWidth: 3.0,
      rotationSpeed: 0.45,
    },
  },
  {
    id: 'classic-oscilloscope-xy',
    name: 'Studio Dual Oscilloscope & XY Vector',
    engine: 'classic',
    format: 'classic-json',
    originTag: 'Laboratory Scope',
    description: 'Zaman oxu ossiloskopu və Lissajous X-Y faza vektor analizatoru.',
    code: JSON.stringify(
      {
        engine: 'classic',
        name: 'Studio Dual Oscilloscope & XY Vector',
        mode: 'oscilloscope-xy',
        barCount: 64,
        sensitivity: 1.25,
        smoothing: 0.65,
        peakFalloff: 1.2,
        mirror: false,
        glow: 12,
        primaryColor: '#10b981',
        secondaryColor: '#38bdf8',
        accentColor: '#f59e0b',
        backgroundColor: '#060a0e',
        lineWidth: 2.2,
        rotationSpeed: 0,
      },
      null,
      2
    ),
    parsedClassic: {
      engine: 'classic',
      name: 'Studio Dual Oscilloscope & XY Vector',
      mode: 'oscilloscope-xy',
      barCount: 64,
      sensitivity: 1.25,
      smoothing: 0.65,
      peakFalloff: 1.2,
      mirror: false,
      glow: 12,
      primaryColor: '#10b981',
      secondaryColor: '#38bdf8',
      accentColor: '#f59e0b',
      backgroundColor: '#060a0e',
      lineWidth: 2.2,
      rotationSpeed: 0,
    },
  },
];

const GLSL_PRESETS: VisualizerPreset[] = [
  {
    id: 'glsl-plasma-spectrum',
    name: 'Audio Plasma & Polar Spectrum',
    engine: 'glsl',
    format: 'glsl',
    originTag: 'GLSL Fragment Shader',
    description: 'Shadertoy uyğun iChannel0 FFT teksturası ilə polyar plazma halqası.',
    code: `// Shadertoy / GLSL Sandbox uyğun səs-reaktiv fragment shader
// Uniformlar: iResolution, iTime, iBass, iMid, iTreble, iBeat, iAudioAmp, iChannel0

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
  vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;
  float r = length(uv);
  float a = atan(uv.y, uv.x);

  float normAngle = abs(a) / 3.14159265;
  float fft = texture(iChannel0, vec2(normAngle * 0.75, 0.25)).r;
  float wave = texture(iChannel0, vec2(fragCoord.x / iResolution.x, 0.75)).r - 0.5;

  float targetRadius = 0.24 + fft * 0.26 + iBass * 0.09;
  float ring = exp(-36.0 * abs(r - targetRadius));
  float innerGlow = exp(-9.0 * abs(r - (0.12 + iBeat * 0.05)));

  vec3 baseCol = 0.5 + 0.5 * cos(iTime * 0.7 + a * 2.0 + vec3(0.0, 1.8, 3.6));
  vec3 col = vec3(0.03, 0.05, 0.08);
  col += baseCol * ring * (1.2 + iTreble * 1.4);
  col += vec3(0.95, 0.53, 0.24) * innerGlow * (0.8 + iBass);
  col += vec3(0.22, 0.74, 0.97) * exp(-45.0 * abs(uv.y - wave * 0.45)) * 0.65;

  fragColor = vec4(col, 1.0);
}`,
  },
  {
    id: 'glsl-fractal-warp',
    name: 'Beat Kaleidoscope Tunnel (GLSL)',
    engine: 'glsl',
    format: 'glsl',
    originTag: 'WebGL2 Shader',
    description: 'Bas zərbələrinə reaksiya verən kaleydoskopik fraktal tunel shaderi.',
    code: `void mainImage(out vec4 fragColor, in vec2 fragCoord) {
  vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;
  vec3 col = vec3(0.0);
  vec2 p = uv;

  for (int i = 0; i < 4; i++) {
    p = fract(p * (1.45 + iBass * 0.35)) - 0.5;
    float d = length(p) * exp(-length(uv));
    float fft = texture(iChannel0, vec2(float(i) * 0.22 + 0.05, 0.25)).r;
    vec3 c = 0.5 + 0.5 * cos(vec3(0.2, 0.6, 1.1) * (length(uv) * 3.0 + iTime * 0.8 + float(i)));
    d = sin(d * 8.0 - iTime * (1.4 + iMid * 2.0)) / 8.0;
    d = abs(d);
    d = pow(0.012 / max(d, 0.002), 1.15);
    col += c * d * (0.35 + fft * 0.85 + iBeat * 0.35);
  }

  fragColor = vec4(col * 0.55, 1.0);
}`,
  },
];

const SPATIAL_PRESETS: VisualizerPreset[] = [
  {
    id: 'spatial-terrain-mesh',
    name: '3D Audio Terrain Horizon',
    engine: 'spatial3d',
    format: 'spatial3d-json',
    originTag: '3D Spatial Engine',
    description: 'Spektr yüksəklikləri ilə dalğalanan 3D perspektiv topoqrafik şəbəkə.',
    code: JSON.stringify(
      {
        engine: 'spatial3d',
        name: '3D Audio Terrain Horizon',
        scene: 'terrain-mesh',
        density: 28,
        speed: 1.2,
        reactivity: 1.4,
        fov: 380,
        particleSize: 2.5,
        primaryColor: '#38bdf8',
        secondaryColor: '#f0883e',
        backgroundColor: '#07090f',
        wireframe: true,
        bloom: 10,
      },
      null,
      2
    ),
    parsedSpatial: {
      engine: 'spatial3d',
      name: '3D Audio Terrain Horizon',
      scene: 'terrain-mesh',
      density: 28,
      speed: 1.2,
      reactivity: 1.4,
      fov: 380,
      particleSize: 2.5,
      primaryColor: '#38bdf8',
      secondaryColor: '#f0883e',
      backgroundColor: '#07090f',
      wireframe: true,
      bloom: 10,
    },
  },
  {
    id: 'spatial-warp-tunnel',
    name: '3D Hyperdrive Beat Tunnel',
    engine: 'spatial3d',
    format: 'spatial3d-json',
    originTag: '3D Spatial Engine',
    description: 'Ulduz sahəsi və musiqi ritmi ilə sürətlənən 3D həndəsi tunel.',
    code: JSON.stringify(
      {
        engine: 'spatial3d',
        name: '3D Hyperdrive Beat Tunnel',
        scene: 'warp-tunnel',
        density: 24,
        speed: 1.5,
        reactivity: 1.5,
        fov: 360,
        particleSize: 3,
        primaryColor: '#f0883e',
        secondaryColor: '#38bdf8',
        backgroundColor: '#06080d',
        wireframe: true,
        bloom: 12,
      },
      null,
      2
    ),
    parsedSpatial: {
      engine: 'spatial3d',
      name: '3D Hyperdrive Beat Tunnel',
      scene: 'warp-tunnel',
      density: 24,
      speed: 1.5,
      reactivity: 1.5,
      fov: 360,
      particleSize: 3,
      primaryColor: '#f0883e',
      secondaryColor: '#38bdf8',
      backgroundColor: '#06080d',
      wireframe: true,
      bloom: 12,
    },
  },
  {
    id: 'spatial-harmonic-sphere',
    name: '3D Harmonic Fibonacci Sphere',
    engine: 'spatial3d',
    format: 'spatial3d-json',
    originTag: '3D Spatial Engine',
    description: 'Tezlik zolaqlarına görə nəfəs alan 3D Fibonacci nöqtə kürəsi.',
    code: JSON.stringify(
      {
        engine: 'spatial3d',
        name: '3D Harmonic Fibonacci Sphere',
        scene: 'harmonic-sphere',
        density: 32,
        speed: 1.1,
        reactivity: 1.35,
        fov: 420,
        particleSize: 2.6,
        primaryColor: '#38bdf8',
        secondaryColor: '#f43f5e',
        backgroundColor: '#070a10',
        wireframe: true,
        bloom: 12,
      },
      null,
      2
    ),
    parsedSpatial: {
      engine: 'spatial3d',
      name: '3D Harmonic Fibonacci Sphere',
      scene: 'harmonic-sphere',
      density: 32,
      speed: 1.1,
      reactivity: 1.35,
      fov: 420,
      particleSize: 2.6,
      primaryColor: '#38bdf8',
      secondaryColor: '#f43f5e',
      backgroundColor: '#070a10',
      wireframe: true,
      bloom: 12,
    },
  },
  {
    id: 'spatial-cymatic-grid',
    name: '3D Cymatic Wave Matrix',
    engine: 'spatial3d',
    format: 'spatial3d-json',
    originTag: '3D Spatial Engine',
    description: 'Akustik rezonans dalğaları yaradan 3D simatik hissəcik matrisi.',
    code: JSON.stringify(
      {
        engine: 'spatial3d',
        name: '3D Cymatic Wave Matrix',
        scene: 'cymatic-grid',
        density: 26,
        speed: 1.0,
        reactivity: 1.45,
        fov: 400,
        particleSize: 2.8,
        primaryColor: '#10b981',
        secondaryColor: '#f59e0b',
        backgroundColor: '#070a0f',
        wireframe: false,
        bloom: 10,
      },
      null,
      2
    ),
    parsedSpatial: {
      engine: 'spatial3d',
      name: '3D Cymatic Wave Matrix',
      scene: 'cymatic-grid',
      density: 26,
      speed: 1.0,
      reactivity: 1.45,
      fov: 400,
      particleSize: 2.8,
      primaryColor: '#10b981',
      secondaryColor: '#f59e0b',
      backgroundColor: '#070a0f',
      wireframe: false,
      bloom: 10,
    },
  },
];

const SCRIPT_PRESETS: VisualizerPreset[] = [
  {
    id: 'script-kaleido-particles',
    name: 'Live JS: Harmonic Orbitals',
    engine: 'script',
    format: 'js-script',
    originTag: 'Canvas2D JS Script',
    description: 'Real-vaxt JavaScript ilə redaktə edilə bilən orbital dalğa və spektr skripti.',
    code: `// Canlı JavaScript Canvas2D Vizualizasiya Skripti
// Parametrlər: ctx, audio ({ frequencyData, timeDomainData, bass, mid, treble, beat, elapsed }), size ({ width, height })

function renderFrame(ctx, audio, size) {
  const { width, height } = size;
  ctx.fillStyle = 'rgba(9, 12, 18, 0.24)';
  ctx.fillRect(0, 0, width, height);

  const cx = width / 2;
  const cy = height / 2;
  const baseR = Math.min(width, height) * 0.24;

  // Dairəvi orbital zərrəciklər
  const count = 48;
  for (let i = 0; i < count; i++) {
    const bin = Math.floor((i / count) * 180);
    const energy = audio.frequencyData[bin] / 255;
    const angle = (i / count) * Math.PI * 2 + audio.elapsed * 0.5;
    const radius = baseR + energy * baseR * 0.85 + audio.bass * 30;
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;

    ctx.fillStyle = i % 2 === 0 ? '#f0883e' : '#38bdf8';
    ctx.beginPath();
    ctx.arc(x, y, 2.5 + energy * 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Mərkəzi dalğa forması
  ctx.strokeStyle = audio.beat ? '#fb7185' : '#e2e8f0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  const len = audio.timeDomainData.length;
  for (let i = 0; i < len; i += 4) {
    const t = (i / len) * Math.PI * 2;
    const sample = (audio.timeDomainData[i] - 128) / 128;
    const r = baseR * 0.6 + sample * 52;
    const px = cx + Math.cos(t) * r;
    const py = cy + Math.sin(t) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();
}`,
  },
];

const SAMPLE_RAW_MILK_INI: VisualizerPreset = {
  id: 'milk-raw-ini-demo',
  name: 'Classic .milk INI — Neon Spiral',
  engine: 'milkdrop',
  format: 'milk',
  originTag: '.milk INI (Winamp/Poweramp)',
  description: 'Birbaşa Winamp / Poweramp .milk INI sintaksisi ilə redaktə oluna bilən preset.',
  code: `MILKDROP_PRESET_VERSION=201
PSVERSION=2
PSVERSION_WARP=2
PSVERSION_COMP=2
[preset00]
fRating=4.000
fGammaAdj=1.900
fDecay=0.980
fVideoEchoZoom=1.000
fVideoEchoAlpha=0.000
nVideoEchoOrientation=3
nWaveMode=0
bAdditiveWaves=1
bWaveDots=0
bWaveThick=1
bModWaveAlphaByVolume=1
bMaximizeWaveColor=1
bTexWrap=1
bDarkenCenter=0
bRedBlueStereo=0
bBrighten=0
bDarken=0
bSolarize=0
bInvert=0
fWaveAlpha=1.200
fWaveScale=1.286
fWaveSmoothing=0.630
fWaveParam=0.000
fModWaveAlphaStart=0.710
fModWaveAlphaEnd=1.300
fWarpAnimSpeed=1.000
fWarpScale=1.331
fZoomExponent=1.00000
fShader=0.000
zoom=1.01800
rot=0.01500
cx=0.500
cy=0.500
dx=0.00000
dy=0.00000
warp=0.02000
sx=1.00000
sy=1.00000
wave_r=0.850
wave_g=0.450
wave_b=0.250
wave_x=0.500
wave_y=0.500
per_frame_1=wave_r = 0.6 + 0.4*sin(time*1.2);
per_frame_2=wave_g = 0.5 + 0.4*sin(time*0.9 + 2.1);
per_frame_3=wave_b = 0.7 + 0.3*cos(time*1.5);
per_frame_4=rot = rot + 0.025*sin(time*0.7) + 0.02*bass;
per_frame_5=zoom = zoom + 0.02*bass_att;`,
};

const POWERAMP_HLSL_DEMO_PRESET: VisualizerPreset = {
  id: 'milk-poweramp-hlsl-demo',
  name: 'Poweramp / MilkDrop2 HLSL — Glacial Spectrum (PS3)',
  engine: 'milkdrop',
  format: 'milk',
  originTag: 'Poweramp / MilkDrop2 HLSL (ProjectM WASM)',
  description:
    'PSVERSION=3 HLSL warp və comp şaderləri ilə yazılmış, ProjectM v4.1.8 WASM mühərrikində işləyən orijinal .milk preseti.',
  code: `MILKDROP_PRESET_VERSION=201
PSVERSION=3
PSVERSION_WARP=3
PSVERSION_COMP=3
[preset00]
fRating=4.500
fGammaAdj=1.800
fDecay=0.975
fVideoEchoZoom=1.007
fVideoEchoAlpha=0.320
nVideoEchoOrientation=1
nWaveMode=7
bAdditiveWaves=1
bWaveDots=0
bWaveThick=1
bModWaveAlphaByVolume=1
bMaximizeWaveColor=1
bTexWrap=1
bDarkenCenter=0
fWaveAlpha=1.350
fWaveScale=1.220
fWaveSmoothing=0.600
fWarpAnimSpeed=1.000
fWarpScale=1.331
fZoomExponent=1.00000
zoom=1.01600
rot=0.01000
cx=0.500
cy=0.500
warp=0.03500
wave_r=0.450
wave_g=0.800
wave_b=1.000
per_frame_1=wave_r = 0.55 + 0.45*sin(time*1.3 + bass);
per_frame_2=wave_g = 0.65 + 0.35*cos(time*0.9 + mid);
per_frame_3=wave_b = 0.80 + 0.20*sin(time*1.7 + treb);
per_frame_4=rot = rot + 0.02*sin(time*0.6) + 0.015*bass_att;
per_frame_5=zoom = zoom + 0.02*bass_att;
warp_1=shader_body
warp_2={
warp_3=    float2 d = uv - float2(0.5, 0.5);
warp_4=    float2 flow = float2(-d.y, d.x) * (0.004 + 0.008 * bass);
warp_5=    float2 sample_uv = lerp(uv_orig, uv + flow, 0.72);
warp_6=    ret = tex2D(sampler_main, sample_uv).xyz * 0.965;
warp_7=    float r = length(d) + 0.001;
warp_8=    float pulse = 0.015 * sin(r * 24.0 - time * 3.0);
warp_9=    ret += float3(0.02, 0.05, 0.08) * (0.5 + pulse + bass * 0.4);
warp_10=}
comp_1=shader_body
comp_2={
comp_3=    float3 base = GetPixel(uv);
comp_4=    float3 blur1 = GetBlur1(uv);
comp_5=    float3 glow = base + blur1 * (0.45 + 0.35 * treb);
comp_6=    float2 p = uv - 0.5;
comp_7=    float vig = 1.0 - dot(p, p) * 0.45;
comp_8=    ret = glow * vig;
comp_9=}`,
};

export function buildBuiltinPresets(): VisualizerPreset[] {
  const bcMap = getButterchurnPresetMap();
  const milkPresets: VisualizerPreset[] = Object.entries(bcMap).map(([name, obj], idx) => ({
    id: `bc-${idx}`,
    name,
    engine: 'milkdrop',
    format: 'butterchurn-json',
    originTag: 'MilkDrop / Butterchurn',
    description: 'Butterchurn WebGL2 mühərriki ilə işləyən Winamp/MilkDrop/ProjectM preseti.',
    code: JSON.stringify(obj, null, 2),
    parsedMilk: obj,
  }));

  return [
    ...milkPresets.slice(0, 1),
    POWERAMP_HLSL_DEMO_PRESET,
    SAMPLE_RAW_MILK_INI,
    ...CLASSIC_PRESETS,
    ...GLSL_PRESETS,
    ...SPATIAL_PRESETS,
    ...SCRIPT_PRESETS,
    ...milkPresets.slice(1),
  ];
}
