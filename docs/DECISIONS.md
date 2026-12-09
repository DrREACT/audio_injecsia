# Kritik Texniki Qərarlar (DECISIONS)

1. **Vahid Konteynerdə Dinamik Accent & Tema (Tailwind v4 `@custom-variant dark` + CSS Variables):**  
   `html.dark` sinfi ilə Gecə/Gündüz fonları, kök konteynerdə `data-accent="cyan|emerald|orange"` atributu ilə isə bütün komponentlərdə sinxron dinamik vurğu rəngi təmin edildi.
2. **Ayrı WebGL və Canvas2D `<canvas>` Kontekst İzolyasiyası:**  
   `VisualizerViewport.tsx` daxilində `<canvas key={contextGroup}>` istifadə olunaraq WebGL2 və 2D kontekst toqquşması istisna edildi.
3. **Real 16/32/64-band EQ & Tam DSP Audio Qrafı:**  
   `5Hz–20kHz` diapazonu loqarifmik paylanır; Hər hazır preset 16, 32 və 64 zolaq üçün kosinus interpolyasiyası ilə hesablanır. Bütün EQ/Mixer effektləri `analysisBus` node-dan əvvəl yerləşir ki, həm vizualizasiya, həm də video yazılması EQ/DSP təsirini real əks etdirsin.
4. **Düzəldilmiş Spektral-Flux BPM Detektoru:**  
   Aşağı/orta tezliklərdə (`20Hz–320Hz`) müsbət spektral dəyişim (`spectralFlux`), adaptiv orta/standart kənarlaşma həddi və 65–175 BPM pəncərə qatlanması (half/double-time folding) ilə canlı BPM hesablanır.
5. **Sabit Alt Panel + Müstəqil Visual Drawer:**  
   `VisualDrawer` klik-xaric bağlanma hadisəsi olmadan yalnız özünün `X` düyməsi ilə bağlanır; mobil cihazda üst sərhədi `PointerEvent` ilə dartılıb hündürlüyü tənzimlənə bilir.
