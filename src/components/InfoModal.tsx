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
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-[#11161f] border border-[#2d3748] rounded-2xl max-w-2xl w-full max-h-[86vh] overflow-y-auto p-6 text-[#c9d1d9]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#232b38] pb-4 mb-5">
          <div>
            <h2
              id="info-modal-title"
              className="font-display text-xl font-bold text-[#f0f6fc]"
            >
              AuraVis Studio — Çoxmühərrikli Audio & Vizualizasiya Bələdçisi
            </h2>
            <p className="text-xs text-[#8b949e] mt-1">
              5 müstəqil render mühərriki · Real-vaxt redaktor · Audio-dan Video ixracı
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Bağla"
            className="p-1.5 rounded-lg text-[#8b949e] hover:text-[#f0f6fc] hover:bg-[#171e29] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-5 text-sm leading-relaxed">
          <section>
            <h3 className="font-display font-semibold text-[#f0f6fc] mb-2">
              1. Dəstəklənən 5 Vizualizasiya Mühərriki
            </h3>
            <ul className="space-y-1.5 text-xs text-[#c9d1d9]">
              <li>
                <strong className="text-[#f0883e]">MilkDrop / Butterchurn:</strong> Winamp, ProjectM və Poweramp-da istifadə olunan orijinal <code className="font-mono-code text-[#38bdf8]">.milk</code> INI fayllarını və <code className="font-mono-code text-[#38bdf8]">.json</code> Butterchurn presetlərini WebGL2 ilə göstərir.
              </li>
              <li>
                <strong className="text-[#f0883e]">GLSL Fragment Shader:</strong> Shadertoy, GLSL Sandbox və Kodi üslublu <code className="font-mono-code text-[#38bdf8]">.glsl</code>, <code className="font-mono-code text-[#38bdf8]">.frag</code>, <code className="font-mono-code text-[#38bdf8]">.fs</code> shaderlərini <code className="font-mono-code text-[#38bdf8]">iChannel0</code> audio teksturası və <code className="font-mono-code text-[#38bdf8]">iBass/iMid/iTreble/iBeat</code> uniformları ilə işlədir.
              </li>
              <li>
                <strong className="text-[#f0883e]">Klassik Pleyer Analizatoru:</strong> Winamp alov spektri, AIMP ikili analoq VU əqrəbləri, jetAudio üfüqi dalğa, Poweramp dairəvi beat halqası və X-Y faza ossiloskopu (<code className="font-mono-code text-[#38bdf8]">.vis</code>, <code className="font-mono-code text-[#38bdf8]">.ini</code>, <code className="font-mono-code text-[#38bdf8]">.json</code>).
              </li>
              <li>
                <strong className="text-[#f0883e]">3D Spatial Mühərrik:</strong> 3D Audio Terrain, Hyperdrive Tunel, Fibonacci Kürə və Simatik Dalğa Matrisi.
              </li>
              <li>
                <strong className="text-[#f0883e]">Canlı JavaScript Skript:</strong> Öz <code className="font-mono-code text-[#38bdf8]">renderFrame(ctx, audio, size)</code> funksiyanızı yazıb <code className="font-mono-code text-[#38bdf8]">.js</code> kimi import/export edin.
              </li>
            </ul>
            <p className="text-xs text-[#8b949e] mt-2">
              Qeyd: Winamp <code className="font-mono-code">.dll</code> / <code className="font-mono-code">.avs</code> və Poweramp nativ <code className="font-mono-code">.so</code> kimi kompilasiya edilmiş binar plaginlər brauzer təhlükəsizlik mühitində birbaşa icra oluna bilməz; fayl seçildikdə binar yoxlama xəbərdarlığı göstərilir.
            </p>
          </section>

          <section>
            <h3 className="font-display font-semibold text-[#f0f6fc] mb-2">
              2. Audio-nu Videoya Çevirmə (Video İxracı)
            </h3>
            <p className="text-xs text-[#c9d1d9]">
              <strong>Görüntü (Studiyası)</strong> və ya <strong>Video Ekranı</strong> rejiminə keçdikdən sonra vizualizasiya panelinin yuxarı sağ küncündəki <strong>Video Çək</strong> düyməsini sıxın. 30/60 FPS və Canvas / 720p HD / 1080p Full HD ölçüsündə həm görüntünü, həm də EQ-dan keçmiş audionu birləşdirərək <code className="font-mono-code text-[#38bdf8]">.webm</code> / <code className="font-mono-code text-[#38bdf8]">.mp4</code> faylı kimi endirə bilərsiniz.
            </p>
          </section>

          <section>
            <h3 className="font-display font-semibold text-[#f0f6fc] mb-2">
              3. Klaviatura Qısayolları
            </h3>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-[#090c12] border border-[#232b38] rounded-lg px-3 py-2 flex justify-between">
                <span>Oynat / Dayandır</span>
                <kbd className="font-mono-code text-[#f0883e]">Space</kbd>
              </div>
              <div className="bg-[#090c12] border border-[#232b38] rounded-lg px-3 py-2 flex justify-between">
                <span>Tam Ekran</span>
                <kbd className="font-mono-code text-[#f0883e]">F</kbd>
              </div>
              <div className="bg-[#090c12] border border-[#232b38] rounded-lg px-3 py-2 flex justify-between">
                <span>Görüntü Rejimi Dəyiş</span>
                <kbd className="font-mono-code text-[#f0883e]">V</kbd>
              </div>
              <div className="bg-[#090c12] border border-[#232b38] rounded-lg px-3 py-2 flex justify-between">
                <span>Redaktoru Tətbiq Et</span>
                <kbd className="font-mono-code text-[#f0883e]">Ctrl + Enter</kbd>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
