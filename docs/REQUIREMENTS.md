# Tələblər və Qəbul Meyarları (REQUIREMENTS)

## Funksional Tələblər
1. **Təksətirli Sabit Alt Panel & 150px+ Mütənasib Miqyaslama:** Bütün bölmə başlıqları (`[Başlıq] ... [Axtarış] [Sıfırla] [X]`), alət sətirləri, sabit alt panel və köməkçi sub-dok `150px`-dən yuxarı bütün ekranlarda toqquşmasız və sürüşməsiz tək sətirdə mütənasib miqyaslanır (`FitSingleRow`). Alt paneldə kitabxana ikonu `Music2` ilə sinxronlaşdırılıb.
2. **DJ Avadanlıq Kontrollerləri (0 Selectbox / Range / Checkbox / Native Dialoq):** EQ, Mikşer, Əlavə və Vizual bölmələrində bütün selectbox və checkbox elementləri Pioneer/Xone/Traktor üslubunda `HardwareToggleGroup`, `HardwareSwitchPad` və `HardwareBankSelector` komponentləri ilə əvəz edilib.
3. **Ekvalazer Matrisi (Scrollsuz, `-10..+10 dB`, `0.1` addım):**
   - `16` band: bütün ekranlarda `1×16` tək sətir.
   - `32` band: portretdə `2×16`, landscape-də `1×32`.
   - `64` band: portretdə `4×16`, landscape-də `2×32`.
   - Hər band üzərində `+`, altında `-` (basılı saxladıqda davamlı artma/azalma), `RotaryKnob` çeviricilərində də `-10..+10 dB` (`0.1` addım).
4. **Musiqi Kitabxanası, ID3 Teqləri & Akustik Mühafizə:**
   - Başlıqda `[Musiqi Kitabxanası] ... [Saf Axtarış] [Sıfırla] [X]`; daxili dalğa barı və pleylistlərarası keçid ləğv edilib (`Default` və `İstifadəçi` tam izolyasiya).
   - Siyahı qutusunun alt zolağında `Sırala` + tərs istiqamət oxu, `Filtr` və `Görünüş` (`Default`, `Compact`, `Card`).
   - Siyahı altında vahid sıra: `Default`, `İstifadəçi`, `Qarışıq` (aktiv pleylisti dərhal qarışdırır), `Təkrar`, `URL`, `Musiqi`, `Qovluq`.
   - Hər iki pleylistdə sıra nömrəsindən əvvəl `GripVertical` sürükləmə tutacağı; sağda yalnız `Endir`, `İnfo`, `Sil` (`User` üçün) və əvvəlcədən analiz edilmiş `Müddət`.
   - Bütün treklər əvvəlcədən analiz edilir (`duration`, `ID3v1/v2` + `APIC`, `bpm`, `musicalKey`, `gainDb`, `waveform`, `fingerprint`).
   - `TrackId3Modal`: Tam ID3 baxışı + `User` trekləri üçün redaktə (MP3 faylın özünə ID3v2.3 yazılışı, çıxışda təsdiq dialoqu); Default trekin İstifadəçi bölməsinə yüklənərək redaktə edilməsi cəhdində tam ekran müəllif hüququ xəbərdarlığı göstərilir.
5. **Vizual Bölməsi (20 Mühərrik, 495 Preset, Default `INJECSIA v1.3.7`):** Qorunur; `VisualDrawer` vahid başlıqda axtarış + sıfırlama + qırmızı bağlama düymələrini mərkəzləşdirir.
