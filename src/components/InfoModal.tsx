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
              Audio INJECSIA
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              Musiqi dinləmə, səs tənzimləmə, real-vaxt vizualizasiya və video ixrac studiyası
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
            <h3 className="font-bold text-[var(--text-primary)] mb-1.5">
              Proyektin Təyinatı və Məqsədi
            </h3>
            <p className="text-xs leading-relaxed">
              <strong className="text-[var(--text-primary)]">Audio INJECSIA</strong> — musiqini yüksək
              səs keyfiyyəti ilə dinləmək, DJ üslublu Ekvalazer və Mikşer vasitəsilə səsi canlı
              tənzimləmək, eyni zamanda musiqi ritminə uyğun müxtəlif vizualizasiyalar izləyib
              video kimi yazmaq üçün hazırlanmış vahid audio-vizual studiyadır.
            </p>
          </section>

          <section>
            <h3 className="font-bold text-[var(--text-primary)] mb-1.5">
              Əsas İmkanlar
            </h3>
            <ul className="space-y-1.5 text-xs list-disc pl-4">
              <li>
                <strong className="text-[var(--text-primary)]">Ekvalazer:</strong> 16, 32 və 64
                zolaq (5Hz–20kHz) rejimləri, Preamp / Alçaq / Yüksək tezlik fırlanan tənzimləyiciləri,
                77+ hazır preset və fərdi preset yaddaşı.
              </li>
              <li>
                <strong className="text-[var(--text-primary)]">Pro Mikşer:</strong> Master, Fayl,
                Sintezator və Mikrofon faderləri, Temp və Tonallıq (Pitch), DJ LPF/HPF filtri,
                3-Band İzolyator, Stereo Genişlik, Kompressor, Limiter, Reverb və Delay effektləri.
              </li>
              <li>
                <strong className="text-[var(--text-primary)]">Musiqi Kitabxanası:</strong> Default və
                İstifadəçi pleylistləri, fayl/qovluq və URL əlavə etmə, sürükləyərək sıralama, ID3
                teq redaktoru, BPM/Tonallıq/Gain təhlili və 3 görünüş rejimi (Default, Kompakt, Kart).
              </li>
              <li>
                <strong className="text-[var(--text-primary)]">Əlavə Mənbələr:</strong> Daxili ritm
                sintezatoru və səs qapılı canlı mikrofon girişi.
              </li>
              <li>
                <strong className="text-[var(--text-primary)]">Vizual Studiya & Video Çək:</strong>{' '}
                MilkDrop, ProjectM, Butterchurn, Webvs, GLSL, 3D səhnələr, spektr/dalğa mühərrikləri,
                canlı kod redaktoru, ekran şəkli və WebM/MP4 video yazılması.
              </li>
            </ul>
          </section>

          <section>
            <h3 className="font-bold text-[var(--text-primary)] mb-1.5">
              İstifadə Təlimatı
            </h3>
            <ol className="space-y-1.5 text-xs list-decimal pl-4">
              <li>
                Aşağıdakı paneldən <strong className="text-[var(--accent)]">audio</strong> və ya{' '}
                <strong className="text-[var(--accent)]">vizual</strong> bölməsini seçin.
              </li>
              <li>
                <strong className="text-[var(--text-primary)]">Musiqi Kitabxanası</strong>ndakı{' '}
                <em>Default</em> siyahıdan mahnı seçin və ya <em>İstifadəçi</em> siyahısına öz audio
                fayllarınızı / URL-lərinizi əlavə edin. Alt sətirdəki səs xəritəsinə klikləyərək istənilən
                hissəyə keçə bilərsiniz; mahnının adına kliklədikdə aktiv pleylist açılır.
              </li>
              <li>
                <strong className="text-[var(--text-primary)]">Ekvalazer</strong> və{' '}
                <strong className="text-[var(--text-primary)]">Mikşer</strong>də faderləri və
                dairəvi tənzimləyiciləri sürüşdürün (<kbd className="text-[var(--accent)]">Shift</kbd>{' '}
                + sürüşdürmə = incə tənzimləmə, 2x klik = ilkin vəziyyətə sıfırlama).
              </li>
              <li>
                <strong className="text-[var(--text-primary)]">vizual</strong> bölməsində hazır
                vizualizasiyalardan birini seçin, canlı dəyişiklik edin və ya sağ aşağı küncdəki
                düymələrlə tam ekran, HUD gizlətmə, şəkil çəkmə və video yazmanı başladın.
              </li>
            </ol>
          </section>

          <section>
            <h3 className="font-bold text-[var(--text-primary)] mb-2">
              Klaviatura Qısayolları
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
