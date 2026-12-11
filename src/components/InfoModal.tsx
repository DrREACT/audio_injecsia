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
              20 vizualizasiya mühərriki · 16/32/64-band kalibrasiyalı EQ (77 preset) · Pro DJ DSP Mikşer · Video İxrac Studiyası
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Bağla"
            title="Bağla"
            className="p-1.5 rounded-lg bg-rose-600/15 hover:bg-rose-600 text-rose-600 dark:text-rose-400 hover:text-white border border-rose-500/45 hover:border-rose-500 transition-colors shrink-0"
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
                <strong className="text-[var(--accent)]">Vahid Alt Panel & Alt-Dok:</strong> Bütün əsas nəzarət elementləri (Audio INJECSIA, audio/vizual, Tema, İnfo, panel düymələri, pleyer) ekranın altına sabitləndi. Üstündəki köməkçi paneldə solda oxunan trekin kliklənən adı (dar ekranlarda avtomatik marquee), sağda isə SoundCloud/Poweramp üslublu analiz edilmiş səs xəritəsi yerləşir.
              </li>
              <li>
                <strong className="text-[var(--accent)]">audio (Cyan):</strong> 16/32/64-band kalibrasiyalı Ekvalazer (5Hz–20kHz, 77 preset), Pioneer/Xone DJ kontroler stili Pro Mikşer (Shift = 0.1x incə tənzimləmə), avtomatik BPM/Tonallıq/Gain təhlilli Kitabxana və Sintezator/Mikrofon daxildir.
              </li>
              <li>
                <strong className="text-[var(--accent)]">vizual (Emerald):</strong> Redaktor, 20 mühərrikli Vizualizasiya siyahısı (avtomatik qovluq aşkarlama, başlanğıcda default olaraq <strong>INJECSIA v1.3.7</strong>) və Video Çək panelləri açılır. Kanvasın sağ aşağı küncündə REC, Ekran şəkli, HUD gizlətmə və Tam Ekran düymələri yerləşir.
              </li>
              <li>
                <strong className="text-[#f97316]">REC Aktiv (Narıncı):</strong> Video yazılması aktiv olduqda bütün proqram vurğu rəngi avtomatik narıncıya keçir.
              </li>
            </ul>
          </section>

          <section>
            <h3 className="font-bold text-[var(--text-primary)] mb-2">
              2. Dəstəklənən 20 Vizualizasiya Mühərriki
            </h3>
            <ul className="space-y-1.5 text-xs">
              <li>
                <strong className="text-[var(--accent)]">MilkDrop (ProjectM WASM + Butterchurn WebGL2):</strong> Winamp, ProjectM və Poweramp-da istifadə olunan <code className="text-[var(--text-primary)] font-semibold">.milk</code> INI / HLSL şaderlərini ProjectM v4.1.8 WASM ilə, 450+ <code className="text-[var(--text-primary)] font-semibold">.milk.json</code> presetlərini Butterchurn WebGL2 ilə işlədir.
              </li>
              <li>
                <strong className="text-[var(--accent)]">Webvs (Winamp AVS WebGL1) & Wave.js (@foobar404/wave):</strong> Orijinal Webvs v3.0.0 WebGL1 AVS mühərriki (<code className="text-[var(--text-primary)] font-semibold">.webvs.json</code>) və 10 animasiya növünə malik rəsmi Wave.js (<code className="text-[var(--text-primary)] font-semibold">.wavejs.json</code>) mühərriki.
              </li>
              <li>
                <strong className="text-[var(--accent)]">AudioMotion-Analyzer, WaveSurfer.js & react-audio-visualize:</strong> Real-vaxt oktava LED spektr analizatoru (<code className="text-[var(--text-primary)] font-semibold">.am.json</code>), dalğa forması mühərriki (<code className="text-[var(--text-primary)] font-semibold">.ws.json</code>) və <code className="text-[var(--text-primary)] font-semibold">.rav.json</code> kanvas portu.
              </li>
              <li>
                <strong className="text-[var(--accent)]">GLSL Shader, 3D Spatial & JS Skript:</strong> WebGL2 fragment shaderləri (<code className="text-[var(--text-primary)] font-semibold">.glsl/.frag/.fs</code>), 3D səhnələr (<code className="text-[var(--text-primary)] font-semibold">.3d.json</code>) və canlı <code className="text-[var(--text-primary)] font-semibold">.js</code> kanvas skriptləri.
              </li>
              <li>
                <strong className="text-[var(--accent)]">Klassik Pleyer və Desktop/Video Suite Mühərrikləri:</strong> Libvisual, GLava, VSXu, Magic Music Visuals, VSDC, Renderforest, Winamp Classic, MediaMonkey, PotPlayer, VLC və Klassik Pleyer üslublarının JSON konfiqurasiyalı brauzer Kanvas mühərrikləri.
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
