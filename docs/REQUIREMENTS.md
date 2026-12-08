# Tələblər və Qəbul Meyarları (REQUIREMENTS)

> Son yenilənmə: 2026-12-08

## 1. Daxil Olmuş Promptlar və Tapşırıqlar
- **Tapşırıq #1:** Kritik Təlimat Kitabı prinsiplərinə uyğun `docs/` strukturunun qurulması.
- **Tapşırıq #2:** Təqdim edilmiş HTML (`MilkDrop Studio`) əsasında tam funksional təksəhifəli Web App (`AuraVis Studio`) hazırlanması:
  - Tam funksional Audio Pleyer + EQ + Pleylist + Sintezator + Mikrofon.
  - "Görüntü" düyməsi ilə vizualizasiya/video sahəsinə keçid və vizualizasiya daxilində Tam Ekran (`Fullscreen`) düyməsi.
  - İstəyə uyğun audio-dan videoya çevirmə və endirmə (`MediaRecorder` ilə WebM/MP4).
  - Mövcud vizualizasiya formatlarının (`.milk`, `.json`, `.glsl`, `.frag`, `.fs`, `.js`, `.vis`, `.ini`) və qabaqcıl pleyer (Winamp, Poweramp, jetAudio, AIMP, ProjectM) üslublarının çoxmühərrikli dəstəyi.
  - Real-vaxt redaktor (kod + ikiistiqamətli vizual parametrlər), import/export və brauzerdə yadda saxlama.

## 2. Funksional Tələblər və Qəbul Meyarları
- [x] **FR-001:** Audio Pleyer (fayl yükləmə, pleylist, oynat/dayandır, irəli/geri, vaxt çubuğu, sürət, səs/mute, shuffle/repeat, 10-zolaqlı EQ, sintezator, mikrofon).
- [x] **FR-002:** Görüntü açma/bağlama (`Audio Pleyer` / `Görüntü (Studiyası)` / `Video Ekranı`) və Fullscreen API (`Tam Ekran` + `F` qısayolu).
- [x] **FR-003:** Audio-nu videoya çevirmə (30/60 FPS, Kanvas/720p/1080p, səs+görüntü birləşdirilmiş fayl endirməsi) və PNG kadr şəkli.
- [x] **FR-004:** 5 müstəqil vizualizasiya mühərriki (`MilkDropEngine`, `GlslShaderEngine`, `ClassicSpectrumEngine`, `Spatial3DEngine`, `ScriptedCanvasEngine`).
- [x] **FR-005:** Universal format import/export (`.milk` INI + JSON, `.glsl`/`.frag`, `.js`, `.vis`/`.ini`) və binar `.dll`/`.avs`/`.so` faylları üçün dürüst xəbərdarlıq.
- [x] **FR-006:** Real-vaxt kod redaktoru (`Ctrl+Enter` və canlı avto-tətbiq) + vizual parametr sürüşdürücüləri + `localStorage` kitabxanası.
- [x] **NFR-001:** `tsc --noEmit` və `vite build` xətasız keçir.
