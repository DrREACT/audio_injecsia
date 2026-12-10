import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface InfoModalProps {
  open: boolean;
  onClose: () => void;
}

export const InfoModal: React.FC<InfoModalProps> = ({ open, onClose }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="info-modal-title"
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl max-w-2xl w-full max-h-[86vh] overflow-y-auto p-4 sm:p-6 text-[var(--text-secondary)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-4 mb-5">
          <div>
            <h2
              id="info-modal-title"
              className="text-lg sm:text-xl font-bold text-[var(--text-primary)]"
            >
              Audio INJECSIA — Bələdçi və İmkanlar
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              5 render mühərriki · 16/32/64-band EQ (72+ preset) · Pro DSP Mikşer · Video İxrac Studiyası
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Bağla"
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-5 text-sm leading-relaxed">
          <section>
            <h3 className="font-bold text-[var(--text-primary)] mb-2">
              1. Bölmələr və Rəng Sistemi
            </h3>
            <ul className="space-y-1.5 text-xs">
              <li>
                <strong className="text-[var(--accent)]">audio (Cyan):</strong> Sabit alt paneldəki ikon düymələrdən Ekvalazer (16/32/64 band, 5Hz–20kHz, dairəvi Preamp/Low/High, 72+ hazır və fərdi preset), Pro Mikşer (Temp/Tonallıq, DJ Filtr, Sub/Clarity, Kanal Marşrutu, Kompressor/Limiter, Reverb/Delay, Pik dBFS), Kitabxana (avtomatik tanınan Default qovluğu + İstifadəçi siyahısı/URL/Qovluq, Tab Keçidi nəzarəti) və Əlavə (Sintezator & Mikrofon) açılır.
              </li>
              <li>
                <strong className="text-[var(--accent)]">vizual (Emerald):</strong> Alt paneldəki ikonlardan Redaktor, Vizualizasiya siyahısı & Avtokeçid və Video Çək panelləri açılır. Kanvasın sağ aşağı küncündə REC, Ekran şəkli, HUD gizlətmə və Tam Ekran düymələri yerləşir.
              </li>
              <li>
                <strong className="text-[var(--text-primary)]">Üst Marquee Zolağı:</strong> Sabit alt panelin üst sərhədində oxunan trekin adı sürüşür; üzərinə klik etdikdə birbaşa aktiv trekin siyahı tabına keçilir.
              </li>
              <li>
                <strong className="text-[#f97316]">REC Aktiv (Narıncı):</strong> Video yazılması aktiv olduqda bütün proqram vurğu rəngi avtomatik narıncıya keçir.
              </li>
            </ul>
          </section>

          <section>
            <h3 className="font-bold text-[var(--text-primary)] mb-2">
              2. Dəstəklənən 5 Vizualizasiya Mühərriki
            </h3>
            <ul className="space-y-1.5 text-xs">
              <li>
                <strong className="text-[var(--accent)]">MilkDrop (ProjectM WASM + Butterchurn):</strong> Winamp, ProjectM və Poweramp-da istifadə olunan <code className="text-[var(--text-primary)] font-semibold">.milk</code> INI / HLSL şaderlərini birbaşa ProjectM v4.1.8 WASM (WebGL2) ilə, <code className="text-[var(--text-primary)] font-semibold">.json</code> presetlərini isə Butterchurn ilə işlədir.
              </li>
              <li>
                <strong className="text-[var(--accent)]">GLSL Fragment Shader:</strong> <code className="text-[var(--text-primary)] font-semibold">.glsl</code>, <code className="text-[var(--text-primary)] font-semibold">.frag</code>, <code className="text-[var(--text-primary)] font-semibold">.fs</code> shaderlərini canlı audio tekstura və uniformlarla işlədir.
              </li>
              <li>
                <strong className="text-[var(--accent)]">Klassik Pleyer Analizatoru:</strong> Winamp, AIMP VU, jetAudio, Poweramp dairəvi spektr və X-Y ossiloskopu.
              </li>
              <li>
                <strong className="text-[var(--accent)]">3D Spatial & JS Skript:</strong> 3D Terrain/Tunel/Kürə və canlı <code className="text-[var(--text-primary)] font-semibold">.js</code> kanvas skriptləri.
              </li>
            </ul>
          </section>

          <section>
            <h3 className="font-bold text-[var(--text-primary)] mb-2">
              3. Klaviatura Qısayolları
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div className="bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-lg px-3 py-2 flex justify-between">
                <span>Oynat / Dayandır</span>
                <kbd className="font-semibold text-[var(--accent)]">Space</kbd>
              </div>
              <div className="bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-lg px-3 py-2 flex justify-between">
                <span>Tam Ekran</span>
                <kbd className="font-semibold text-[var(--accent)]">F</kbd>
              </div>
              <div className="bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-lg px-3 py-2 flex justify-between">
                <span>Bölmə Dəyiş (audio / vizual)</span>
                <kbd className="font-semibold text-[var(--accent)]">V</kbd>
              </div>
              <div className="bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-lg px-3 py-2 flex justify-between">
                <span>Redaktoru Tətbiq Et</span>
                <kbd className="font-semibold text-[var(--accent)]">Ctrl + Enter</kbd>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
