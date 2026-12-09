# Tələblər və Qəbul Meyarları (REQUIREMENTS)

## Funksional Tələblər
1. **Üst Panel:** Proyekt adı `Audio INJECSIA`, qarşısında 2 bölmə (`audio`, `vizual`), Gecə/Gündüz tema dəyişdiricisi, yalnız ikonlu İnfo düyməsi (üst paneldə "Audio Yüklə" düyməsi yoxdur).
2. **Sabit Alt Panel:** Bütün bölmələrdə ekranın aşağısına sabit (`fixed`) panel: Menyu düyməsi (yuxarıya açılan dropdown; geniş ekranda `audio` elementləri alt paneldə birbaşa düzülür), animasiyalı mahnı adı (klikdə müvafiq Kitabxana tabına keçid), Prev / Play-Pause / Next düymələri.
3. **Audio Bölməsi (`audio`):**
   - **Ekvalazer:** 16, 32 (default), 64 band (5Hz–20kHz), 36 hazır preset (hər biri 16/32/64 band üçün hesablanmış), limitsiz fərdi preset əlavə/silmə, Preamp, Alçaq/Yüksək tezlik tənzimləyicisi, Bypass, Sıfırla.
   - **Mikşer:** Master səs/Mute, Giriş Trim, File/Synth/Mic kanal səviyyələri, L/R Stereo VU metrlər, Balans/Pan, Stereo Genişlik, L/R Dəyiş, Mono, 3-Band DJ İzolyator, Kompressor, Limiter, Reverb, Stereo Delay, Oxutma sürəti, Crossfade.
   - **Kitabxana:** 2 tab — `Default` (`public/audio/*.wav`) və `İstifadəçi` (fayl, qovluq `webkitdirectory`, URL əlavəsi). Axtarış, düzülüş filtrləri, çeşidləmə, silmə, `Növbəti oxunan təyin et`, Shuffle, Repeat, vaxt çubuğu.
   - **Əlavə:** Daxili Groove Sintezator (BPM, ritm şablonu, dalğa forması, qamma, cutoff, rezonans, sub-bass, swing) və Mikrofon ayarları (cihaz seçimi, gain, noise gate, AEC/NS/AGC).
   - **Boş Sahə Qaydası:** Audio bölməsində aktiv alt panel seçilməyibsə, üst və alt panel arasında vizualizasiya göstərilir.
4. **Vizual Bölməsi (`vizual`) və Səhnə:**
   - **Drawer (`VisualDrawer`):** Mobil ekranda altdan üst sərhəddən dartılaraq hündürlüyü dəyişdirilə bilən drawer, tablet/PC-də yan drawer. Yalnız özünün `X` düyməsi ilə bağlanır (kənara kliklə bağlanmır).
   - **Redaktor:** Yüklə, Endir, Yeni yarat (template siyahısı), Yadda saxla dropdown (`Mövcud Preseti Dəyiş` / `Yeni Kimi Yadda Saxla...`), Sıfırla, Canlı tətbiq vs `Tətbiq et`, Kod & Parametr inspektoru.
   - **Vizualizasiya Menyusu:** Mühərrik seçimi, preset siyahısı, favoritlər, axtarış, ad/favorit sıralaması, Avtokeçid (vaxt `15s/30s/60s` və ya əl ilə `>=10s`, trek dəyişikliyi, ardıcıl və ya random).
   - **Video Çək:** Format/kodek, FPS, Bitrate, tam Aspect Ratio siyahısı (Default Kanvas, 16:9, 9:16, 1:1, 4:3, 21:9, 4:5), dinamik Resolution siyahısı, canlı Default Kanvas ölçüsü.
   - **Vizualizasiya Ekranı Üzəri:** Yalnız `Tam Ekran`, `Ekran Şəkli (PNG)`, `REC` düymələri və canlı telemetriya (`Bas`, `Orta`, `Zil`, düzəldilmiş canlı `BPM`, `FPS`).
