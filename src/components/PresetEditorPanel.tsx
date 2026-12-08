import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Code2,
  Download,
  FolderOpen,
  RotateCcw,
  Save,
  Sliders,
  Sparkles,
  UploadCloud,
} from 'lucide-react';
import { isMilkIniText } from '../engines/MilkDropEngine';
import type {
  ClassicMode,
  ClassicPresetConfig,
  EngineDiagnostic,
  SpatialPresetConfig,
  SpatialSceneMode,
  VisualizerPreset,
} from '../types/visualizer';

interface PresetEditorPanelProps {
  preset: VisualizerPreset;
  code: string;
  liveAutoApply: boolean;
  diagnostic: EngineDiagnostic | null;
  onChangeCode: (next: string) => void;
  onToggleLiveAutoApply: () => void;
  onApplyCode: () => void;
  onResetPreset: () => void;
  onSaveToLibrary: () => void;
  onImportFiles: (files: FileList) => void;
  onExportPreset: (target?: 'native' | 'milk-ini' | 'butterchurn-json') => void;
}

type EditorTab = 'code' | 'params' | 'io';

export const PresetEditorPanel: React.FC<PresetEditorPanelProps> = ({
  preset,
  code,
  liveAutoApply,
  diagnostic,
  onChangeCode,
  onToggleLiveAutoApply,
  onApplyCode,
  onResetPreset,
  onSaveToLibrary,
  onImportFiles,
  onExportPreset,
}) => {
  const [tab, setTab] = useState<EditorTab>('code');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const lineCount = useMemo(() => Math.max(1, code.split('\n').length), [code]);

  // Parse classic or spatial JSON for two-way visual parameter sliders
  const parsedClassic = useMemo<ClassicPresetConfig | null>(() => {
    if (preset.engine !== 'classic') return null;
    try {
      const obj = JSON.parse(code) as Partial<ClassicPresetConfig>;
      if (obj && typeof obj === 'object') {
        return {
          engine: 'classic',
          name: obj.name || preset.name,
          mode: obj.mode || 'winamp-bars',
          barCount: Number(obj.barCount ?? 48),
          sensitivity: Number(obj.sensitivity ?? 1.3),
          smoothing: Number(obj.smoothing ?? 0.72),
          peakFalloff: Number(obj.peakFalloff ?? 1.4),
          mirror: Boolean(obj.mirror ?? true),
          glow: Number(obj.glow ?? 10),
          primaryColor: obj.primaryColor || '#f0883e',
          secondaryColor: obj.secondaryColor || '#38bdf8',
          accentColor: obj.accentColor || '#f43f5e',
          backgroundColor: obj.backgroundColor || '#090c12',
          lineWidth: Number(obj.lineWidth ?? 2.5),
          rotationSpeed: Number(obj.rotationSpeed ?? 0.4),
        };
      }
    } catch {
      // invalid JSON while typing
    }
    return preset.parsedClassic ?? null;
  }, [code, preset]);

  const parsedSpatial = useMemo<SpatialPresetConfig | null>(() => {
    if (preset.engine !== 'spatial3d') return null;
    try {
      const obj = JSON.parse(code) as Partial<SpatialPresetConfig>;
      if (obj && typeof obj === 'object') {
        return {
          engine: 'spatial3d',
          name: obj.name || preset.name,
          scene: obj.scene || 'terrain-mesh',
          density: Number(obj.density ?? 26),
          speed: Number(obj.speed ?? 1.2),
          reactivity: Number(obj.reactivity ?? 1.4),
          fov: Number(obj.fov ?? 380),
          particleSize: Number(obj.particleSize ?? 2.5),
          primaryColor: obj.primaryColor || '#38bdf8',
          secondaryColor: obj.secondaryColor || '#f0883e',
          backgroundColor: obj.backgroundColor || '#07090f',
          wireframe: Boolean(obj.wireframe ?? true),
          bloom: Number(obj.bloom ?? 10),
        };
      }
    } catch {
      // invalid JSON
    }
    return preset.parsedSpatial ?? null;
  }, [code, preset]);

  const parsedMilkBaseVals = useMemo<Record<string, number> | null>(() => {
    if (preset.engine !== 'milkdrop' || isMilkIniText(code)) return null;
    try {
      const obj = JSON.parse(code) as { baseVals?: Record<string, number> };
      if (obj && typeof obj === 'object' && obj.baseVals && typeof obj.baseVals === 'object') {
        return obj.baseVals;
      }
    } catch {
      // ignore
    }
    return null;
  }, [code, preset.engine]);

  const updateClassicField = <K extends keyof ClassicPresetConfig>(
    key: K,
    val: ClassicPresetConfig[K]
  ) => {
    if (!parsedClassic) return;
    const next = { ...parsedClassic, [key]: val };
    onChangeCode(JSON.stringify(next, null, 2));
  };

  const updateSpatialField = <K extends keyof SpatialPresetConfig>(
    key: K,
    val: SpatialPresetConfig[K]
  ) => {
    if (!parsedSpatial) return;
    const next = { ...parsedSpatial, [key]: val };
    onChangeCode(JSON.stringify(next, null, 2));
  };

  const updateMilkBaseVal = (key: string, val: number) => {
    try {
      const obj = JSON.parse(code) as Record<string, unknown>;
      const baseVals = ((obj.baseVals as Record<string, unknown>) || {});
      const updated = {
        ...obj,
        baseVals: {
          ...baseVals,
          [key]: val,
        },
      };
      onChangeCode(JSON.stringify(updated, null, 2));
    } catch {
      // ignore
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      onApplyCode();
    }
  };

  const handlePrettifyJson = () => {
    try {
      const obj = JSON.parse(code);
      onChangeCode(JSON.stringify(obj, null, 2));
    } catch {
      // ignore if not JSON
    }
  };

  return (
    <aside
      aria-label="Vizualizasiya redaktoru"
      className="w-full lg:w-[440px] xl:w-[470px] shrink-0 bg-[#0d1117] border-t lg:border-t-0 lg:border-l border-[#232b38] flex flex-col min-h-0"
    >
      {/* Editor Header + Tabs */}
      <div className="px-3.5 py-2.5 bg-[#11161f] border-b border-[#232b38] flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1 bg-[#090c12] p-0.5 rounded-lg border border-[#232b38]">
          <button
            type="button"
            onClick={() => setTab('code')}
            className={`px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              tab === 'code'
                ? 'bg-[#171e29] text-[#f0f6fc]'
                : 'text-[#8b949e] hover:text-[#e6edf3]'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>Kod</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('params')}
            className={`px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              tab === 'params'
                ? 'bg-[#171e29] text-[#f0f6fc]'
                : 'text-[#8b949e] hover:text-[#e6edf3]'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Parametrlər</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('io')}
            className={`px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              tab === 'io'
                ? 'bg-[#171e29] text-[#f0f6fc]'
                : 'text-[#8b949e] hover:text-[#e6edf3]'
            }`}
          >
            <UploadCloud className="w-3.5 h-3.5" />
            <span>İmport / İxrac</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleLiveAutoApply}
            title="Yazdıqca avtomatik tətbiq et"
            className={`px-2 py-1 rounded-md text-[11px] font-medium border flex items-center gap-1 whitespace-nowrap ${
              liveAutoApply
                ? 'bg-[#238636]/20 border-[#2ea043] text-[#3fb950]'
                : 'bg-[#171e29] border-[#232b38] text-[#8b949e]'
            }`}
          >
            <Sparkles className="w-3 h-3" />
            <span>Canlı</span>
          </button>

          <button
            type="button"
            onClick={onApplyCode}
            title="Tətbiq et (Ctrl+Enter)"
            className="px-2.5 py-1 rounded-md text-xs font-semibold bg-[#238636] hover:bg-[#2ea043] text-white flex items-center gap-1 whitespace-nowrap"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Tətbiq et</span>
          </button>
        </div>
      </div>

      {/* Diagnostic Banner */}
      {diagnostic && !diagnostic.ok && (
        <div
          role="alert"
          className="px-3.5 py-2 bg-[#da3633]/15 border-b border-[#da3633]/40 text-xs text-[#f85149] flex items-start gap-2 shrink-0"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="min-w-0 flex-1 break-words font-mono-code text-[11px]">
            {diagnostic.line ? `Sətir ${diagnostic.line}: ` : ''}
            {diagnostic.message}
          </div>
        </div>
      )}

      {/* Tab Content */}
      {tab === 'code' && (
        <div className="flex-1 min-h-0 flex flex-col p-2.5 gap-2">
          <div className="flex items-center justify-between text-[11px] text-[#8b949e] px-1">
            <span className="truncate">
              {preset.name} · {preset.originTag}
            </span>
            <div className="flex items-center gap-2 shrink-0">
              {code.trim().startsWith('{') && (
                <button
                  type="button"
                  onClick={handlePrettifyJson}
                  className="hover:text-[#e6edf3] underline"
                >
                  JSON Formatla
                </button>
              )}
              <span className="font-mono-code tabular-nums">{lineCount} sətir</span>
            </div>
          </div>

          <textarea
            value={code}
            onChange={(e) => onChangeCode(e.target.value)}
            onKeyDown={handleKeyDown}
            spellCheck={false}
            aria-label="Vizualizasiya preset kodu"
            className="flex-1 min-h-0 w-full bg-[#090c12] text-[#e6edf3] border border-[#232b38] focus:border-[#38bdf8] rounded-lg p-3 font-mono-code text-xs leading-relaxed resize-none outline-none"
          />

          <div className="flex items-center justify-between gap-2 pt-0.5">
            <button
              type="button"
              onClick={onResetPreset}
              className="px-2.5 py-1.5 rounded-md text-xs text-[#c9d1d9] hover:text-white bg-[#171e29] border border-[#232b38] flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Sıfırla</span>
            </button>

            <button
              type="button"
              onClick={onSaveToLibrary}
              className="px-2.5 py-1.5 rounded-md text-xs text-[#38bdf8] hover:bg-[#171e29] border border-[#232b38] flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Kitabxanaya Saxla</span>
            </button>
          </div>
        </div>
      )}

      {tab === 'params' && (
        <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
          {preset.engine === 'classic' && parsedClassic && (
            <>
              <div>
                <label className="block text-[#8b949e] mb-1.5">Pleyer Analizator Rejimi</label>
                <select
                  value={parsedClassic.mode}
                  onChange={(e) => updateClassicField('mode', e.target.value as ClassicMode)}
                  className="w-full bg-[#090c12] border border-[#232b38] rounded-lg px-3 py-2 text-[#e6edf3]"
                >
                  <option value="winamp-bars">Winamp Classic Fire Bars</option>
                  <option value="aimp-vu-mirror">AIMP Analog VU & Mirror</option>
                  <option value="jetaudio-ribbon">jetAudio Horizon Ribbon</option>
                  <option value="poweramp-radial">Poweramp Radial Beat Ring</option>
                  <option value="oscilloscope-xy">Dual Oscilloscope & XY Vector</option>
                </select>
              </div>

              <SliderRow
                label="Zolaq sayı (Bars)"
                value={parsedClassic.barCount}
                min={12}
                max={128}
                step={2}
                onChange={(v) => updateClassicField('barCount', v)}
              />
              <SliderRow
                label="Həssaslıq (Sensitivity)"
                value={parsedClassic.sensitivity}
                min={0.4}
                max={3.0}
                step={0.05}
                onChange={(v) => updateClassicField('sensitivity', v)}
              />
              <SliderRow
                label="Hamarlama (Smoothing)"
                value={parsedClassic.smoothing}
                min={0.1}
                max={0.92}
                step={0.02}
                onChange={(v) => updateClassicField('smoothing', v)}
              />
              <SliderRow
                label="Parıltı (Glow)"
                value={parsedClassic.glow}
                min={0}
                max={32}
                step={1}
                onChange={(v) => updateClassicField('glow', v)}
              />
              <SliderRow
                label="Xətt qalınlığı"
                value={parsedClassic.lineWidth}
                min={1}
                max={8}
                step={0.5}
                onChange={(v) => updateClassicField('lineWidth', v)}
              />
              <SliderRow
                label="Fırlanma sürəti"
                value={parsedClassic.rotationSpeed}
                min={-2}
                max={2}
                step={0.05}
                onChange={(v) => updateClassicField('rotationSpeed', v)}
              />

              <label className="flex items-center justify-between bg-[#11161f] border border-[#232b38] rounded-lg px-3 py-2.5 cursor-pointer">
                <span>Güzgü əksi (Mirror)</span>
                <input
                  type="checkbox"
                  checked={parsedClassic.mirror}
                  onChange={(e) => updateClassicField('mirror', e.target.checked)}
                  className="accent-[#f0883e]"
                />
              </label>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <ColorField
                  label="Əsas Rəng"
                  value={parsedClassic.primaryColor}
                  onChange={(v) => updateClassicField('primaryColor', v)}
                />
                <ColorField
                  label="İkinci Rəng"
                  value={parsedClassic.secondaryColor}
                  onChange={(v) => updateClassicField('secondaryColor', v)}
                />
                <ColorField
                  label="Pik / Vurğu"
                  value={parsedClassic.accentColor}
                  onChange={(v) => updateClassicField('accentColor', v)}
                />
                <ColorField
                  label="Arxa Fon"
                  value={parsedClassic.backgroundColor}
                  onChange={(v) => updateClassicField('backgroundColor', v)}
                />
              </div>
            </>
          )}

          {preset.engine === 'spatial3d' && parsedSpatial && (
            <>
              <div>
                <label className="block text-[#8b949e] mb-1.5">3D Səhnə Tipi</label>
                <select
                  value={parsedSpatial.scene}
                  onChange={(e) => updateSpatialField('scene', e.target.value as SpatialSceneMode)}
                  className="w-full bg-[#090c12] border border-[#232b38] rounded-lg px-3 py-2 text-[#e6edf3]"
                >
                  <option value="terrain-mesh">3D Audio Terrain Mesh</option>
                  <option value="warp-tunnel">3D Hyperdrive Beat Tunnel</option>
                  <option value="harmonic-sphere">3D Harmonic Fibonacci Sphere</option>
                  <option value="cymatic-grid">3D Cymatic Wave Matrix</option>
                </select>
              </div>

              <SliderRow
                label="Sıxlıq (Density)"
                value={parsedSpatial.density}
                min={10}
                max={48}
                step={2}
                onChange={(v) => updateSpatialField('density', v)}
              />
              <SliderRow
                label="Sürət (Speed)"
                value={parsedSpatial.speed}
                min={0.2}
                max={3.5}
                step={0.1}
                onChange={(v) => updateSpatialField('speed', v)}
              />
              <SliderRow
                label="Reaktivlik"
                value={parsedSpatial.reactivity}
                min={0.3}
                max={3.0}
                step={0.05}
                onChange={(v) => updateSpatialField('reactivity', v)}
              />
              <SliderRow
                label="Kamera FOV"
                value={parsedSpatial.fov}
                min={200}
                max={700}
                step={10}
                onChange={(v) => updateSpatialField('fov', v)}
              />
              <SliderRow
                label="Hissəcik ölçüsü"
                value={parsedSpatial.particleSize}
                min={1}
                max={7}
                step={0.2}
                onChange={(v) => updateSpatialField('particleSize', v)}
              />
              <SliderRow
                label="Bloom parıltısı"
                value={parsedSpatial.bloom}
                min={0}
                max={28}
                step={1}
                onChange={(v) => updateSpatialField('bloom', v)}
              />

              <label className="flex items-center justify-between bg-[#11161f] border border-[#232b38] rounded-lg px-3 py-2.5 cursor-pointer">
                <span>Karkas xətləri (Wireframe)</span>
                <input
                  type="checkbox"
                  checked={parsedSpatial.wireframe}
                  onChange={(e) => updateSpatialField('wireframe', e.target.checked)}
                  className="accent-[#f0883e]"
                />
              </label>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <ColorField
                  label="Əsas Rəng"
                  value={parsedSpatial.primaryColor}
                  onChange={(v) => updateSpatialField('primaryColor', v)}
                />
                <ColorField
                  label="İkinci Rəng"
                  value={parsedSpatial.secondaryColor}
                  onChange={(v) => updateSpatialField('secondaryColor', v)}
                />
                <ColorField
                  label="Arxa Fon"
                  value={parsedSpatial.backgroundColor}
                  onChange={(v) => updateSpatialField('backgroundColor', v)}
                />
              </div>
            </>
          )}

          {preset.engine === 'milkdrop' && (
            <>
              {parsedMilkBaseVals ? (
                <div className="space-y-3">
                  <p className="text-[#8b949e]">
                    MilkDrop <code className="font-mono-code text-[#38bdf8]">baseVals</code> parametrləri real vaxtda JSON koduna yazılır:
                  </p>
                  <SliderRow
                    label="Zoom"
                    value={Number(parsedMilkBaseVals.zoom ?? 1)}
                    min={0.9}
                    max={1.15}
                    step={0.005}
                    onChange={(v) => updateMilkBaseVal('zoom', v)}
                  />
                  <SliderRow
                    label="Fırlanma (rot)"
                    value={Number(parsedMilkBaseVals.rot ?? 0)}
                    min={-0.15}
                    max={0.15}
                    step={0.005}
                    onChange={(v) => updateMilkBaseVal('rot', v)}
                  />
                  <SliderRow
                    label="Sönmə (decay)"
                    value={Number(parsedMilkBaseVals.decay ?? 0.98)}
                    min={0.85}
                    max={1.0}
                    step={0.002}
                    onChange={(v) => updateMilkBaseVal('decay', v)}
                  />
                  <SliderRow
                    label="Gamma (gammaadj)"
                    value={Number(parsedMilkBaseVals.gammaadj ?? 1.5)}
                    min={0.5}
                    max={3.0}
                    step={0.05}
                    onChange={(v) => updateMilkBaseVal('gammaadj', v)}
                  />
                  <SliderRow
                    label="Warp"
                    value={Number(parsedMilkBaseVals.warp ?? 0.01)}
                    min={0}
                    max={1.5}
                    step={0.02}
                    onChange={(v) => updateMilkBaseVal('warp', v)}
                  />
                  <SliderRow
                    label="Dalğa miqyası (wavescale)"
                    value={Number(parsedMilkBaseVals.wavescale ?? 1)}
                    min={0.1}
                    max={4.0}
                    step={0.05}
                    onChange={(v) => updateMilkBaseVal('wavescale', v)}
                  />
                  <SliderRow
                    label="Dalğa şəffaflığı (wave_a)"
                    value={Number(parsedMilkBaseVals.wave_a ?? 1)}
                    min={0}
                    max={2.0}
                    step={0.05}
                    onChange={(v) => updateMilkBaseVal('wave_a', v)}
                  />
                </div>
              ) : (
                <div className="bg-[#11161f] border border-[#232b38] rounded-lg p-3.5 text-[#c9d1d9] space-y-2">
                  <p className="font-semibold text-[#f0f6fc]">.milk INI Redaktoru Aktivdir</p>
                  <p className="text-[#8b949e]">
                    Bu preset orijinal Winamp/MilkDrop <code className="font-mono-code text-[#38bdf8]">[preset00]</code> INI sintaksisi ilə yazılıb. Kod sekmesində <code className="font-mono-code">zoom=</code>, <code className="font-mono-code">rot=</code>, <code className="font-mono-code">per_frame_1=</code> sətirlərini birbaşa redaktə edə bilərsiniz.
                  </p>
                </div>
              )}
            </>
          )}

          {(preset.engine === 'glsl' || preset.engine === 'script') && (
            <div className="bg-[#11161f] border border-[#232b38] rounded-lg p-4 space-y-3 text-[#c9d1d9]">
              <h3 className="font-display font-semibold text-[#f0f6fc]">
                {preset.engine === 'glsl'
                  ? 'GLSL Audio Uniformları'
                  : 'JavaScript Audio Dəyişənləri'}
              </h3>
              {preset.engine === 'glsl' ? (
                <ul className="font-mono-code text-[11px] space-y-1.5 text-[#8b949e]">
                  <li><span className="text-[#38bdf8]">uniform vec3 iResolution</span> — Kanvas ölçüsü (px)</li>
                  <li><span className="text-[#38bdf8]">uniform float iTime</span> — Keçən vaxt (saniyə)</li>
                  <li><span className="text-[#38bdf8]">uniform float iBass / iMid / iTreble</span> — Tezlik enerjisi (0..1)</li>
                  <li><span className="text-[#38bdf8]">uniform float iBeat</span> — Zərbə impulsu (0..1)</li>
                  <li><span className="text-[#38bdf8]">uniform sampler2D iChannel0</span> — Sətir 0.25: FFT · Sətir 0.75: Dalğa</li>
                </ul>
              ) : (
                <ul className="font-mono-code text-[11px] space-y-1.5 text-[#8b949e]">
                  <li><span className="text-[#38bdf8]">audio.frequencyData</span> — Uint8Array (0..255 FFT)</li>
                  <li><span className="text-[#38bdf8]">audio.timeDomainData</span> — Uint8Array (Dalğa forması)</li>
                  <li><span className="text-[#38bdf8]">audio.bass / mid / treble</span> — Zolaq enerjisi (0..1)</li>
                  <li><span className="text-[#38bdf8]">audio.beat / audio.bpm</span> — Zərbə və temp</li>
                  <li><span className="text-[#38bdf8]">size.width / size.height</span> — Kanvas ölçüləri</li>
                </ul>
              )}
            </div>
          )}
        </div>
      )}

      {tab === 'io' && (
        <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".milk,.json,.glsl,.frag,.fs,.shader,.js,.vis,.ini,.txt,.avs,.dll"
            className="hidden"
            onChange={(e) => {
              if (e.target.files && e.target.files.length > 0) {
                onImportFiles(e.target.files);
              }
              e.target.value = '';
            }}
          />

          <div className="bg-[#11161f] border border-[#232b38] rounded-xl p-4 space-y-3">
            <h3 className="font-display text-sm font-semibold text-[#f0f6fc]">
              Vizualizasiya Faylı İmport Et
            </h3>
            <p className="text-[#8b949e] leading-relaxed">
              Dəstəklənən formatlar: <code className="font-mono-code text-[#38bdf8]">.milk</code>,{' '}
              <code className="font-mono-code text-[#38bdf8]">.json</code>,{' '}
              <code className="font-mono-code text-[#38bdf8]">.glsl</code>,{' '}
              <code className="font-mono-code text-[#38bdf8]">.frag</code>,{' '}
              <code className="font-mono-code text-[#38bdf8]">.fs</code>,{' '}
              <code className="font-mono-code text-[#38bdf8]">.js</code>,{' '}
              <code className="font-mono-code text-[#38bdf8]">.vis</code>,{' '}
              <code className="font-mono-code text-[#38bdf8]">.ini</code>.
            </p>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-2.5 px-4 rounded-lg font-semibold bg-[#f0883e] hover:bg-[#f59a58] text-[#090c12] flex items-center justify-center gap-2 transition-colors"
            >
              <FolderOpen className="w-4 h-4" />
              <span>Kompüterdən Fayl Aç</span>
            </button>
          </div>

          <div className="bg-[#11161f] border border-[#232b38] rounded-xl p-4 space-y-2.5">
            <h3 className="font-display text-sm font-semibold text-[#f0f6fc]">
              İxrac Et (Export)
            </h3>

            {preset.engine === 'milkdrop' ? (
              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  onClick={() => onExportPreset('milk-ini')}
                  className="w-full py-2 px-3 rounded-lg font-medium bg-[#171e29] hover:bg-[#222b3a] text-[#e6edf3] border border-[#2d3748] flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4 text-[#f0883e]" />
                  <span>Orijinal .milk (Winamp / Poweramp INI) Endir</span>
                </button>
                <button
                  type="button"
                  onClick={() => onExportPreset('butterchurn-json')}
                  className="w-full py-2 px-3 rounded-lg font-medium bg-[#171e29] hover:bg-[#222b3a] text-[#e6edf3] border border-[#2d3748] flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4 text-[#38bdf8]" />
                  <span>Butterchurn .milk.json Endir</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onExportPreset('native')}
                className="w-full py-2.5 px-3 rounded-lg font-medium bg-[#171e29] hover:bg-[#222b3a] text-[#e6edf3] border border-[#2d3748] flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4 text-[#38bdf8]" />
                <span>Cari Preseti Fayl Kimi Endir</span>
              </button>
            )}

            <button
              type="button"
              onClick={onSaveToLibrary}
              className="w-full py-2 px-3 rounded-lg font-medium bg-[#238636] hover:bg-[#2ea043] text-white flex items-center justify-center gap-2"
            >
              <Save className="w-4 h-4" />
              <span>Brauzer Kitabxanasında Saxla</span>
            </button>
          </div>
        </div>
      )}
    </aside>
  );
};

interface SliderRowProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (val: number) => void;
}

const SliderRow: React.FC<SliderRowProps> = ({ label, value, min, max, step, onChange }) => (
  <div className="space-y-1">
    <div className="flex justify-between text-[#c9d1d9]">
      <span>{label}</span>
      <span className="font-mono-code text-[#38bdf8] tabular-nums">
        {Number.isInteger(step) ? value : value.toFixed(2)}
      </span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="studio-range w-full"
    />
  </div>
);

interface ColorFieldProps {
  label: string;
  value: string;
  onChange: (val: string) => void;
}

const ColorField: React.FC<ColorFieldProps> = ({ label, value, onChange }) => (
  <label className="flex items-center justify-between bg-[#11161f] border border-[#232b38] rounded-lg px-2.5 py-1.5 cursor-pointer">
    <span className="text-[#c9d1d9] truncate">{label}</span>
    <input
      type="color"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-6 h-6 bg-transparent border-0 cursor-pointer"
    />
  </label>
);
