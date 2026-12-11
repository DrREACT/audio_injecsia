import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronLeft, ChevronRight, Layers, Search, X } from 'lucide-react';

export interface HardwareOption<T extends string | number = string> {
  value: T;
  label: string;
  shortLabel?: string;
  badge?: string;
}

interface HardwareToggleGroupProps<T extends string | number = string> {
  options: HardwareOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  compact?: boolean;
  columns?: number;
}

/**
 * Pioneer DDJ / Allen & Heath Xone / Traktor Kontrol tactile backlit toggle pads
 * for discrete hardware states (zero selectbox dropdown).
 */
export function HardwareToggleGroup<T extends string | number = string>({
  options,
  value,
  onChange,
  ariaLabel,
  compact = false,
  columns,
}: HardwareToggleGroupProps<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={`bg-[#090d14] border border-[var(--border-subtle)] rounded-lg p-1 shadow-[inset_0_2px_6px_rgba(0,0,0,0.75)] ${
        columns ? 'grid gap-1' : 'flex flex-wrap items-center gap-1'
      }`}
      style={columns ? { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` } : undefined}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={String(opt.value)}
            type="button"
            role="radio"
            aria-checked={active}
            title={opt.label}
            onClick={() => onChange(opt.value)}
            className={`relative flex-1 min-w-0 flex flex-col items-center justify-center rounded-md border transition-all duration-150 select-none ${
              compact ? 'px-1.5 py-1 text-[10px]' : 'px-2 py-1.5 text-[11px]'
            } ${
              active
                ? 'bg-[var(--accent)]/18 border-[var(--accent)] text-[var(--accent)] font-bold shadow-[0_0_10px_var(--accent-soft),inset_0_1px_0_rgba(255,255,255,0.18)]'
                : 'bg-[linear-gradient(180deg,#1f2634_0%,#121720_100%)] border-white/10 text-slate-300 hover:text-white hover:border-white/25 font-medium'
            }`}
          >
            {/* Hardware Top LED Strip */}
            <span
              aria-hidden="true"
              className={`w-5 h-[2px] rounded-full mb-0.5 transition-all ${
                active
                  ? 'bg-[var(--accent)] shadow-[0_0_6px_var(--accent)]'
                  : 'bg-slate-600/60'
              }`}
            />
            <span className="truncate max-w-full whitespace-nowrap">
              {opt.shortLabel || opt.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

interface HardwareSwitchPadProps {
  label: string;
  checked?: boolean;
  active?: boolean;
  onChange?: (checked: boolean) => void;
  onToggle?: () => void;
  icon?: React.ReactNode;
  compact?: boolean;
  title?: string;
}

/**
 * Single tactile DJ cue/parameter toggle pad with LED indicator light.
 */
export const HardwareSwitchPad: React.FC<HardwareSwitchPadProps> = ({
  label,
  checked,
  active,
  onChange,
  onToggle,
  icon,
  compact = false,
  title,
}) => {
  const isOn = active ?? checked ?? false;

  const handleClick = () => {
    onToggle?.();
    onChange?.(!isOn);
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isOn}
      title={title || label}
      onClick={handleClick}
      className={`w-full flex items-center justify-between gap-2 rounded-lg border transition-all duration-150 select-none ${
        compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1.5 text-xs'
      } ${
        isOn
          ? 'bg-[var(--accent)]/16 border-[var(--accent)] text-[var(--text-primary)] font-semibold shadow-[0_0_10px_var(--accent-soft)]'
          : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--accent)]/40'
      }`}
    >
      <span className="flex items-center gap-1.5 min-w-0">
        {icon && <span className="shrink-0">{icon}</span>}
        <span className="truncate text-left">{label}</span>
      </span>
      <span className="flex items-center gap-1.5 shrink-0">
        <span
          className={`text-[9px] font-bold tracking-wider px-1.5 py-0.5 rounded border ${
            isOn
              ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent'
              : 'bg-[#0b1018] text-slate-400 border-white/10'
          }`}
        >
          {isOn ? 'ON' : 'OFF'}
        </span>
      </span>
    </button>
  );
};

interface HardwareBankSelectorProps<T extends string | number = string> {
  options: HardwareOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  bankTitle?: string;
  bankLabel?: string;
  searchable?: boolean;
  compact?: boolean;
  disabled?: boolean;
}

/**
 * Pioneer CDJ / Serato / Traktor OLED Bank Selector with tactile [◀] [OLED] [▶]
 * hardware steppers + full-screen/portaled hardware matrix pad bank on click.
 */
export function HardwareBankSelector<T extends string | number = string>({
  options,
  value,
  onChange,
  ariaLabel,
  bankTitle,
  bankLabel,
  searchable,
  compact = false,
  disabled = false,
}: HardwareBankSelectorProps<T>) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const effectiveSearchable = searchable ?? options.length > 6;
  const resolvedTitle = bankTitle || bankLabel || ariaLabel;

  const currentIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value)
  );
  const currentOption = options[currentIndex] ?? options[0];

  const stepOption = (dir: -1 | 1) => {
    if (disabled || options.length === 0) return;
    const nextIdx = (currentIndex + dir + options.length) % options.length;
    onChange(options[nextIdx].value);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        (o.badge && o.badge.toLowerCase().includes(q))
    );
  }, [options, query]);

  return (
    <>
      <div
        aria-label={ariaLabel}
        className={`flex items-stretch rounded-lg bg-[#090d14] border border-[var(--border-subtle)] shadow-[inset_0_2px_6px_rgba(0,0,0,0.8)] overflow-hidden min-w-0 ${
          disabled ? 'opacity-45 pointer-events-none' : ''
        }`}
      >
        <button
          type="button"
          onClick={() => stepOption(-1)}
          aria-label={`${ariaLabel}: Əvvəlki`}
          title="Əvvəlki"
          className={`px-1.5 flex items-center justify-center border-r border-white/10 text-slate-300 hover:text-[var(--accent)] hover:bg-white/5 transition-colors shrink-0 ${
            compact ? 'py-1' : 'py-1.5'
          }`}
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={() => {
            setQuery('');
            setOpen(true);
          }}
          title={`${resolvedTitle} bankını aç`}
          className={`flex-1 min-w-0 px-2 flex items-center justify-between gap-1.5 text-left hover:bg-white/[0.04] transition-colors ${
            compact ? 'py-1 text-[11px]' : 'py-1.5 text-xs'
          }`}
        >
          <span className="flex items-center gap-1.5 min-w-0">
            {bankLabel && (
              <span className="text-[9px] font-bold px-1 py-0.5 rounded bg-white/10 text-slate-300 shrink-0 tracking-wider">
                {bankLabel}
              </span>
            )}
            <span className="truncate font-semibold text-[var(--accent)] tabular-nums">
              {currentOption?.label ?? 'Seçin...'}
            </span>
          </span>
          <span className="flex items-center gap-1 shrink-0 text-[10px] text-slate-400 tabular-nums">
            <span>
              {options.length > 0 ? `${currentIndex + 1}/${options.length}` : '0'}
            </span>
            <Layers className="w-3 h-3 text-[var(--accent)]" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => stepOption(1)}
          aria-label={`${ariaLabel}: Növbəti`}
          title="Növbəti"
          className={`px-1.5 flex items-center justify-center border-l border-white/10 text-slate-300 hover:text-[var(--accent)] hover:bg-white/5 transition-colors shrink-0 ${
            compact ? 'py-1' : 'py-1.5'
          }`}
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {open &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={resolvedTitle}
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl max-h-[85dvh] bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl shadow-2xl flex flex-col overflow-hidden"
            >
              {/* Hardware Bank Modal Header */}
              <div className="px-3 py-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Layers className="w-4 h-4 text-[var(--accent)] shrink-0" />
                  <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] truncate">
                    {resolvedTitle}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Bağla"
                  className="p-1.5 rounded-lg bg-rose-600/15 hover:bg-rose-600 text-rose-500 hover:text-white border border-rose-500/45 transition-colors shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {effectiveSearchable && (
                <div className="p-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-input)]">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      autoFocus
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Bank daxilində axtar..."
                      className="w-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] focus:border-[var(--accent)] rounded-lg pl-8 pr-3 py-1.5 text-xs text-[var(--text-primary)] outline-none"
                    />
                  </div>
                </div>
              )}

              <div className="p-2.5 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {filtered.length === 0 ? (
                  <div className="col-span-full py-6 text-center text-xs text-[var(--text-muted)]">
                    Nəticə tapılmadı.
                  </div>
                ) : (
                  filtered.map((opt) => {
                    const selected = opt.value === value;
                    return (
                      <button
                        key={String(opt.value)}
                        type="button"
                        onClick={() => {
                          onChange(opt.value);
                          setOpen(false);
                        }}
                        className={`px-3 py-2 rounded-lg text-left text-xs flex items-center justify-between gap-2 border transition-all ${
                          selected
                            ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)] font-bold shadow-[0_0_8px_var(--accent-soft)]'
                            : 'bg-[var(--bg-input)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--accent)]/50 hover:bg-[var(--bg-elevated)]'
                        }`}
                      >
                        <span className="truncate flex items-center gap-1.5 min-w-0">
                          {opt.badge && (
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-black/25 border border-white/10 text-[var(--text-muted)] shrink-0">
                              {opt.badge}
                            </span>
                          )}
                          <span className="truncate">{opt.label}</span>
                        </span>
                        {selected && <Check className="w-3.5 h-3.5 shrink-0 text-[var(--accent)]" />}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
