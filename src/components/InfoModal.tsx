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
              7 render mühərriki · 16/32/64-band kalibrasiyalı EQ (77 preset) · Pro DJ DSP Mikşer · Video İxrac Studiyası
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
              1. Bölmələr, Vahid Alt Panel və DJ Kontroler İdarəsi
            </h3>
            <ul className="space-y-1.5 text-xs">
              <li>
                <strong className="text-[var(--accent)]">Vahid Alt Panel & Alt-Dok:</strong> Üst menyu yığışdırılaraq bütün əsas nəzarət elementləri (Audio INJECSIA, audio/vizual, Tema, İnfo, panel düymələri, pleyer) ekranın altına sabitləndi. Hemen üstündə oxunan trekin kliklənən adı və interaktiv zaman slayderi yerləşir.
              </li>
              <li>
                <strong className="text-[var(--accent)]">audio (Cyan):</strong> 16/32/64-band kalibrasiyalı Ekvalazer (5Hz–20kHz, 77 preset), Pioneer/Xone DJ kontroler stili Pro Mikşer (Shift = 0.1x incə tənzimləmə), avtomatik BPM/Tonallıq/Gain təhlilli Kitabxana və Sintezator/Mikrofon daxildir.
              </li>
              <li>
                <strong className="text-[var(--accent)]">vizual (Emerald):</strong> Redaktor, 7 mühərrikli Vizualizasiya siyahısı (avtomatik qovluq aşkarlama) və Video Çək panelləri açılır. Kanvasın sağ aşağı küncündə REC, Ekran şəkli, HUD gizlətmə və Tam Ekran düymələri yerləşir.
              </li>
              <li>
                <strong className="text-[#f97316]">REC Aktiv (Narıncı):</strong> Video yazılması aktiv olduqda bütün proqram vurğu rəngi avtomatik narıncıya keçir.
              </li>
            </ul>
          </section>

          <section>
            <h3 className="font-bold text-[var(--text-primary)] mb-2">
              2. Dəstəklənən 7 Vizualizasiya Mühərriki
            </h3>
            <ul className="space-y-1.5 text-xs">
              <li>
                <strong className="text-[var(--accent)]">MilkDrop (ProjectM WASM + Butterchurn):</strong> Winamp, ProjectM və Poweramp-da istifadə olunan <code className="text-[var(--text-primary)] font-semibold">.milk</code> INI / HLSL şaderlərini ProjectM v4.1.8 WASM (WebGL2) ilə, <code className="text-[var(--text-primary)] font-semibold">.milk.json</code> presetlərini Butterchurn ilə işlədir.
              </li>
              <li>
                <strong className="text-[var(--accent)]">AudioMotion-Analyzer & WaveSurfer.js:</strong> Real-vaxt oktava LED spektr analizatoru (<code className="text-[var(--text-primary)] font-semibold">.am.json</code>) və audio dalğa forması mühərriki (<code className="text-[var(--text-primary)] font-semibold">.ws.json</code>).
              </li>
              <li>
                <strong className="text-[var(--accent)]">GLSL Fragment Shader:</strong> <code className="text-[var(--text-primary)] font-semibold">.glsl</code>, <code className="text-[var(--text-primary)] font-semibold">.frag</code>, <code className="text-[var(--text-primary)] font-semibold">.fs</code> shaderlərini canlı audio tekstura və uniformlarla işlədir.
              </li>
              <li>
                <strong className="text-[var(--accent)]">Klassik Pleyer, 3D Spatial & JS Skript:</strong> Winamp, AIMP VU, jetAudio, Poweramp radial, X-Y ossiloskop, 3D səhnələr və canlı <code className="text-[var(--text-primary)] font-semibold">.js</code> kanvas skriptləri.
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
