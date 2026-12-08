# Kritik Texniki Qərarlar (DECISIONS)

> Son yenilənmə: 2026-12-08

## ADR-001: Məcburi `docs/` Sənədləşdirmə Strukturunun Yaradılması
- **Status:** Tətbiq edilib (2026-12-08).

## ADR-002: Məhsul Funksionallığının İstifadəçi Tələbləri Əsasında Qurulması
- **Status:** Tətbiq edilib (2026-12-08).

## ADR-003: 5 Müstəqil Mühərrikli Vizualizasiya Arxitekturası
- **Qərar:** Bir mühərriklə kifayətlənməyib 5 ixtisaslaşmış mühərrik (`MilkDropEngine`, `GlslShaderEngine`, `ClassicSpectrumEngine`, `Spatial3DEngine`, `ScriptedCanvasEngine`) quruldu.
- **Səbəb:** `.milk` (Winamp/Poweramp/ProjectM), `.glsl`/`.frag` (Shadertoy/Kodi), klassik spektr/VU/ossiloskop (Winamp/AIMP/jetAudio/Poweramp), 3D səhnələr və canlı JS skriptləri tam fərqli render modelləri tələb edir.

## ADR-004: Kanvas Kontekst Qrupuna Görə `<canvas key={contextGroup}>` Yenilənməsi
- **Qərar:** WebGL (`milkdrop`, `glsl`) və Canvas2D (`classic`, `spatial3d`, `script`) mühərrikləri arasında keçid zamanı `<canvas>` elementi `key` ilə yenidən mount edilir.
- **Səbəb:** HTML5 `<canvas>` bir dəfə WebGL konteksti aldıqdan sonra `getContext('2d')` `null` qaytarır.

## ADR-005: UMD Paketlərin (`butterchurn`, `milkdrop-preset-converter`) Təhlükəsiz ESM/CJS Həlli
- **Qərar:** `resolveButterchurn()` və `resolveConvertPreset()` köməkçiləri ilə həm `default`, həm birbaşa modul eksportları dəstəkləndi.
- **Səbəb:** Runtime testində `milkdrop-preset-converter` paketinin named ESM eksportu əvəzinə `module.exports` obyekti qaytardığı aşkarlandı və kök səbəbdən düzəldildi.

## ADR-006: Binar Plaginlərə (`.dll`, `.avs`, `.so`) Qarşı Dürüst Mühafizə
- **Qərar:** `isLikelyBinaryBuffer()` binar faylları aşkar edib istifadəçiyə niyə brauzerdə icra oluna bilmədiyini aydın izah edir.
- **Səbəb:** Kritik Təlimat Kitabı Bölmə 1 və 19 — mümkün olmayan funksionallığı saxta şəkildə "işləyir" kimi təqdim etmək qadağandır.
