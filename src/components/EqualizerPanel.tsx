import React from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { EQ_FREQUENCIES, EQ_PRESETS } from '../audio/AudioEngine';

interface EqualizerPanelProps {
  gains: number[];
  activePreset: string;
  onChangeBand: (index: number, value: number) => void;
  onApplyPreset: (name: string, values: number[]) => void;
}

function formatFreqLabel(hz: number): string {
  return hz >= 1000 ? `${hz / 1000}k` : `${hz}`;
}

export const EqualizerPanel: React.FC<EqualizerPanelProps> = ({
  gains,
  activePreset,
  onChangeBand,
  onApplyPreset,
}) => {
  return (
    <div className="bg-[#11161f] border border-[#232b38] rounded-xl p-4">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#f0f6fc]">
          <SlidersHorizontal className="w-4 h-4 text-[#f0883e]" aria-hidden="true" />
          <span>10 Zolaqlı Ekvalayzer (EQ)</span>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {Object.entries(EQ_PRESETS).map(([name, values]) => (
            <button
              key={name}
              type="button"
              onClick={() => onApplyPreset(name, values)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                activePreset === name
                  ? 'bg-[#f0883e] text-[#090c12] font-semibold'
                  : 'bg-[#171e29] text-[#8b949e] hover:text-[#e6edf3] border border-[#232b38]'
              }`}
            >
              {name}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-5 sm:grid-cols-10 gap-2 pt-1">
        {EQ_FREQUENCIES.map((hz, idx) => {
          const val = gains[idx] ?? 0;
          return (
            <div
              key={hz}
              className="flex flex-col items-center gap-2 bg-[#090c12] border border-[#232b38] rounded-lg py-2.5 px-1"
            >
              <span className="font-mono-code text-[11px] text-[#38bdf8] tabular-nums">
                {val > 0 ? `+${val.toFixed(1)}` : val.toFixed(1)}
              </span>

              <div className="h-24 flex items-center justify-center">
                <input
                  type="range"
                  min={-12}
                  max={12}
                  step={0.5}
                  value={val}
                  aria-label={`${formatFreqLabel(hz)} Hz EQ`}
                  onChange={(e) => onChangeBand(idx, Number(e.target.value))}
                  className="studio-range w-20 -rotate-90 origin-center"
                />
              </div>

              <span className="font-mono-code text-[11px] text-[#8b949e] tabular-nums">
                {formatFreqLabel(hz)}Hz
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
