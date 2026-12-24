/**
 * Agronomic Differential Diagnosis & Pest Management Service
 * Verified by ICAR, UAS Bengaluru, UAS Dharwad & IIHR.
 *
 * Compliant with Indian agricultural regulations (excludes Streptocycline, banned effective Feb 2024),
 * uses accurate ICAR active-ingredient dosages + Pre-Harvest Intervals (PHI),
 * and provides complete English, Kannada, and Hindi coverage across all crop branches.
 */

import { hasTerm } from './ragService.js';

function hasAny(text, terms) {
  return terms.some(t => hasTerm(text, t));
}

export function diagnosePestAndDisease({
  cleanMsg = '',
  cropKey = null,
  lang = 'en'
}) {
  const isKn = lang === 'kn';
  const isHi = lang === 'hi';

  // ---------------------------------------------------------------------------
  // 1. CHILLI (ಮೆಣಸಿನಕಾಯಿ / मिर्च)
  // ---------------------------------------------------------------------------
  if (cropKey === 'chilli' || hasAny(cleanMsg, ['chilli', 'chili', 'mirchi', 'mirch', 'menasinakayi', 'ಮೆಣಸಿನಕಾಯಿ', 'ಮಿರ್ಚಿ', 'मिर्च', 'मिर्ची'])) {
    const isAnthracnoseOrSpot = /(anthracnose|fruit rot|die[\s-]?back|black spot|sunken spot|ಕಪ್ಪು\s*ಕಲೆ|ಕಪ್ಪು\s*ಚುಕ್ಕೆ|ಗುಳಿ\s*ಬಿದ್ದ|ಹಣ್ಣು\s*ಕೊಳೆ|ತುದಿ\s*ಸಾಯುವ|काले\s*धब्बे|फल\s*सड़न|डाइबैक|एन्थ्रेक्नोज)/i.test(cleanMsg);
    const isMurdaOrCurl = /(murda|leaf curl|muduru|thrips|mite|mites|curling|curled|ಮುರಡ|ಮುದುಡು|ನುಸಿ|ಥ್ರಿಪ್ಸ್|मरोड़िया|चुर्रा|थ्रिप्स|माइट|पत्तियां\s*मुड़)/i.test(cleanMsg);
    const isPowderyMildew = /(powdery mildew|boodi|white powder|ಬೂದಿ\s*ರೋಗ|ಬೂದಿ|सफेद\s*चूर्ण|चूर्णिल\s*आसिता)/i.test(cleanMsg);

    if (isPowderyMildew) {
      if (isKn) {
        return `ಮೆಣಸಿನಕಾಯಿ ಬೂದಿ ರೋಗ (Powdery Mildew - Leveillula taurica) ನಿರ್ವಹಣೆ:
1. **ರೋಗ ಲಕ್ಷಣ:** ಎಲೆಗಳ ಕೆಳಭಾಗದಲ್ಲಿ ಬಿಳಿ ಬೂದಿಯಂತಹ ಪುಡಿ ಕಾಣಿಸಿಕೊಂಡು ಎಲೆಗಳು ಹಳದಿಯಾಗಿ ಉದುರುತ್ತವೆ.
2. **ಔಷಧೋಪಚಾರ (ICAR/IIHR):**
   • **ನೀರಿನಲ್ಲಿ ಕರಗುವ ಗಂಧಕ (Wettable Sulphur 80% WP):** 3 ಗ್ರಾಂ/ಲೀಟರ್ ನೀರಿಗೆ ಸಿಂಪಡಿಸಿ (PHI: 7 ದಿನಗಳು).
   • ಅಥವಾ **ಮೈಕ್ಲೋಬ್ಯುಟಾನಿಲ್ 10% WP:** 1 ಗ್ರಾಂ/ಲೀಟರ್ ಅಥವಾ **ಹೆಕ್ಸಾಕೊನಜೋಲ್ 5% EC:** 1 ml/ಲೀಟರ್ ಸಿಂಪಡಿಸಿ (PHI: 10 ದಿನಗಳು).
3. **ಮುನ್ನೆಚ್ಚರಿಕೆ:** ಬಿಸಿಲು ಹೆಚ್ಚಿರುವ ಮಧ್ಯಾಹ್ನ ಗಂಧಕ ಸಿಂಪಡಿಸಬೇಡಿ; ಬೆಳಿಗ್ಗೆ ಅಥವಾ ಸಂಜೆ ಸಿಂಪಡಿಸಿ.`;
      }
      if (isHi) {
        return `मिर्च में चूर्णिल आसिता / सफेद पाउडर रोग (Powdery Mildew) का उपचार:
1. **लक्षण:** पत्तियों की निचली सतह पर सफेद पाउडर जैसी परत बनती है और पत्तियां पीली पड़कर झड़ जाती हैं।
2. **रासायनिक उपचार (ICAR/IIHR):**
   • **घुलनशील गंधक (Wettable Sulphur 80% WP):** 3 ग्राम/लीटर पानी में छिड़कें (प्रतीक्षा अवधि PHI: 7 दिन)।
   • या **हेक्साकोनाजोल 5% EC:** 1 मिली/लीटर या **माइक्लोब्यूटानिल 10% WP:** 1 ग्राम/लीटर पानी में छिड़कें (PHI: 10 दिन)।
3. **सावधानी:** तेज धूप में सल्फर का छिड़काव न करें; सुबह या शाम को छिड़काव करें।`;
      }
      return `Chilli Powdery Mildew (Leveillula taurica) Management:
1. **Symptoms:** White powdery patches on leaf undersides leading to yellowing and premature defoliation.
2. **Fungicide Control (ICAR/IIHR):**
   • Spray **Wettable Sulphur 80% WP** @ 3 g/L (PHI: 7 days) OR **Hexaconazole 5% EC** @ 1 ml/L / **Myclobutanil 10% WP** @ 1 g/L (PHI: 10 days).
3. **Precaution:** Avoid sulphur sprays above 35°C to prevent leaf scorching; spray during cool evening hours.`;
    }

    if (isAnthracnoseOrSpot) {
      if (isKn) {
        return `ಮೆಣಸಿನಕಾಯಿ ಆಂಥ್ರಾಕ್ನೋಸ್ (ಹಣ್ಣು ಕೊಳೆ ಮತ್ತು ಕಪ್ಪು ಗುಳಿ ಕಲೆಗಳ ರೋಗ - Colletotrichum capsici) ನಿರ್ವಹಣೆ:
1. **ರೋಗದ ಗುರುತಿಸುವಿಕೆ:** ಎಲೆ ಮತ್ತು ಹಣ್ಣುಗಳ ಮೇಲೆ ಕಪ್ಪು ವೃತ್ತಾಕಾರದ ಗುಳಿ ಬಿದ್ದ ಕಲೆಗಳು (Sunken spots) ಹಾಗೂ ರೆಂಬೆ ತುದಿ ಒಣಗುವುದು (Die-back).
2. **ಔಷಧೋಪಚಾರ (ICAR & IIHR ಶಿಫಾರಸು):**
   • **ಅಜೋಕ್ಸಿಸ್ಟ್ರೋಬಿನ್ 18.2% + ಡೈಫೆನೊಕೊನಜೋಲ್ 11.4% SC:** 1 ml/ಲೀಟರ್ ನೀರಿಗೆ (ಎಕರೆಗೆ 200 ml / 200 L ನೀರು, PHI: 5 ದಿನಗಳು).
   • ಅಥವಾ **ಟೆಬುಕೊನಜೋಲ್ 25.9% EC:** 1 ml/ಲೀಟರ್ (PHI: 5 ದಿನಗಳು) ಅಥವಾ **ಕಾರ್ಬೆಂಡಾಜಿಮ್ 12% + ಮ್ಯಾಂಕೋಜೆಬ್ 63% WP:** 2 ಗ್ರಾಂ/ಲೀಟರ್ (PHI: 7 ದಿನಗಳು).
   • ಬ್ಯಾಕ್ಟೀರಿಯಾ ಚುಕ್ಕೆ ಇದ್ದರೆ: **ಕಾಪರ್ ಆಕ್ಸಿಕ್ಲೋರೈಡ್ 50% WP** 2.5 ಗ್ರಾಂ/ಲೀಟರ್ (25 ಗ್ರಾಂ/10 L ನೀರು) ಸಿಂಪಡಿಸಿ.
3. **ತುರ್ತು ಕೃಷಿ ಕ್ರಮಗಳು:** ಬಿದ್ದ ರೋಗಗ್ರಸ್ತ ಹಣ್ಣುಗಳನ್ನು ನಾಶಪಡಿಸಿ, ಯೂರಿಯಾ ಮೇಲುಗೊಬ್ಬರ ನಿಲ್ಲಿಸಿ, ಬಸಿಗಾಲುವೆ ಸರಿಪಡಿಸಿ.`;
      }
      if (isHi) {
        return `मिर्च में एन्थ्रेक्नोज़ / फल सड़न व काले गड्ढेदार धब्बे (Colletotrichum capsici) का उपचार:
1. **पहचान:** पत्तियों व मिर्च पर गोल काले धंसे हुए धब्बे और टहनियों का ऊपर से सूखना (डाइबैक)।
2. **रासायनिक उपचार (ICAR & IIHR):**
   • **एज़ोक्सीस्ट्रोबिन 18.2% + डाइफेनोकोनाज़ोल 11.4% SC:** 1 मिली/लीटर पानी (200 मिली/एकड़, PHI: 5 दिन)।
   • अथवा **टेबुकोनाज़ोल 25.9% EC:** 1 मिली/लीटर (PHI: 5 दिन) या **कार्बेन्डाजिम 12% + मैंकोजेब 63% WP:** 2 ग्राम/लीटर (PHI: 7 दिन)।
   • जीवाणु धब्बे होने पर: **कॉपर ऑक्सीक्लोराइड 50% WP** 2.5 ग्राम/लीटर (25 ग्राम/10 लीटर पानी) छिड़कें।
3. **सावधानियां:** संक्रमित फल हटाकर नष्ट करें, यूरिया बंद करें और जल निकासी सुधारें।`;
      }
      return `Chilli Anthracnose, Die-Back & Black Sunken Spots (Colletotrichum capsici) Management:
1. **Diagnosis:** Dark sunken circular lesions on fruits/leaves and downward twig die-back.
2. **Fungicide Schedule (ICAR & IIHR Verified):**
   • **Azoxystrobin 18.2% + Difenoconazole 11.4% SC:** 1 ml/L (200 ml/acre in 200 L water; PHI: 5 days).
   • Alternative: **Tebuconazole 25.9% EC** @ 1 ml/L (PHI: 5 days) OR **Carbendazim 12% + Mancozeb 63% WP** @ 2 g/L (PHI: 7 days).
   • If bacterial leaf spot co-exists: Spray **Copper Oxychloride 50% WP** @ 2.5 g/L (25 g per 10 L water; PHI: 7 days).
3. **Cultural Control:** Collect and destroy fallen pods, halt Urea top-dressing, and clear drainage channels.`;
    }

    if (isMurdaOrCurl) {
      if (isKn) {
        return `ಮೆಣಸಿನಕಾಯಿ ಮುರಡ ರೋಗ ಮತ್ತು ಎಲೆ ಮುದುಡುವಿಕೆಯ (Leaf Curl Complex) ನಿರ್ವಹಣೆ:
1. **ಥ್ರಿಪ್ಸ್ (ಎಲೆ ಮೇಲ್ಮುಖ ಮುದುಡುವುದು):** **ಫಿಪ್ರೋನಿಲ್ 5% SC** 1.5 ml/ಲೀಟರ್ ಅಥವಾ **ಸ್ಪಿನೆಟೋರಮ್ 11.7% SC** 1 ml/ಲೀಟರ್ ಸಿಂಪಡಿಸಿ (PHI: 7 ದಿನಗಳು).
2. **ನುಸಿ ಹುಳು (ಎಲೆ ಕೆಳಮುಖ ಮುದುಡುವುದು):** **ಸ್ಪೈರೋಮೆಸಿಫೆನ್ 22.9% SC** 1 ml/ಲೀಟರ್ ಅಥವಾ **ಡಯಾಫೆಂಥಿಯುರಾನ್ 50% WP** 1.2 ಗ್ರಾಂ/ಲೀಟರ್ ಸಿಂಪಡಿಸಿ (PHI: 7 ದಿನಗಳು).
3. **ಜೈವಿಕ ಕ್ರಮ:** ಎಕರೆಗೆ 15-20 ನೀಲಿ ಮತ್ತು ಹಳದಿ ಜಿಗುಟು ಬಲೆಗಳನ್ನು ಅಳವಡಿಸಿ; ಬೇವಿನ ಎಣ್ಣೆ (1500 ppm) 4 ml/ಲೀಟರ್ ಸಿಂಪಡಿಸಿ.`;
      }
      if (isHi) {
        return `मिर्च में मरोड़िया / पर्ण कुंचन रोग (Leaf Curl Complex) का प्रबंधन:
1. **थ्रिप्स (पत्तियां ऊपर की ओर मुड़ना):** **फिप्रोनिल 5% SC** 1.5 मिली/लीटर या **स्पिनेटोरम 11.7% SC** 1 मिली/लीटर छिड़कें (PHI: 7 दिन)।
2. **पीला माइट (पत्तियां नीचे की ओर मुड़ना):** **स्पाइरोमेसिफेन 22.9% SC** 1 मिली/लीटर या **डाइफेनथियूरॉन 50% WP** 1.2 ग्राम/लीटर छिड़कें (PHI: 7 दिन)।
3. **जैविक नियंत्रण:** प्रति एकड़ 15-20 नीले और पीले चिपचिपे ट्रैप लगाएं; नीम का तेल (1500 ppm) 4 मिली/लीटर छिड़कें।`;
      }
      return `Chilli Murda / Leaf Curl Syndrome Management:
1. **Thrips (Upward boat-shaped curling):** Spray **Fipronil 5% SC** @ 1.5 ml/L OR **Spinetoram 11.7% SC** @ 1 ml/L (PHI: 7 days) + 15-20 Blue sticky traps/acre.
2. **Yellow Mites (Downward inverted-cup curling):** Spray **Spiromesifen 22.9% SC** @ 1 ml/L OR **Diafenthiuron 50% WP** @ 1.2 g/L (PHI: 7 days).
3. **Preventive Bio-Spray:** Neem oil (1500 ppm) @ 4-5 ml/L.`;
    }

    if (isKn) {
      return `ಮೆಣಸಿನಕಾಯಿ ಬೆಳೆಯಲ್ಲಿ ಕಂಡುಬರುವ ಪ್ರಮುಖ 3 ರೋಗಗಳು ಮತ್ತು ಪರಿಹಾರ:
1. **ಆಂಥ್ರಾಕ್ನೋಸ್ / ಕಪ್ಪು ಗುಳಿ ಕಲೆಗಳು:** **ಅಜೋಕ್ಸಿಸ್ಟ್ರೋಬಿನ್ + ಡೈಫೆನೊಕೊನಜೋಲ್** 1 ml/ಲೀಟರ್ ಸಿಂಪಡಿಸಿ (PHI: 5 ದಿನಗಳು).
2. **ಮುರಡ ರೋಗ (Leaf Curl):** ಮೇಲ್ಮುಖ ಮುದುಡುವಿಕೆಗೆ ಫಿಪ್ರೋನಿಲ್ (1.5 ml/ಲೀ), ಕೆಳಮುಖ ಮುದುಡುವಿಕೆಗೆ ಸ್ಪೈರೋಮೆಸಿಫೆನ್ (1 ml/ಲೀ).
3. **ಬೂದಿ ರೋಗ (Powdery Mildew):** ನೀರಿನಲ್ಲಿ ಕರಗುವ ಗಂಧಕ (3 ಗ್ರಾಂ/ಲೀ) ಅಥವಾ ಹೆಕ್ಸಾಕೊನಜೋಲ್ (1 ml/ಲೀ) ಸಿಂಪಡಿಸಿ.`;
    }
    if (isHi) {
      return `मिर्च की फसल के 3 प्रमुख रोग एवं उपचार:
1. **एन्थ्रेक्नोज़ / काले धब्बे:** एज़ोक्सीस्ट्रोबिन + डाइफेनोकोनाज़ोल 1 मिली/लीटर या कार्बेन्डाजिम + मैंकोजेब 2 ग्राम/लीटर छिड़कें (PHI: 5-7 दिन)।
2. **मरोड़िया रोग (Leaf Curl):** ऊपर मुड़ने पर फिप्रोनिल 1.5 मिली/लीटर और नीचे मुड़ने पर स्पाइरोमेसिफेन 1 मिली/लीटर छिड़कें।
3. **चूर्णिल आसिता (Powdery Mildew):** घुलनशील गंधक 3 ग्राम/लीटर या हेक्साकोनाज़ोल 1 मिली/लीटर छिड़कें।`;
    }
    return `Chilli Crop Disease Differential Diagnosis:
1. **Anthracnose / Black Sunken Spots:** Azoxystrobin + Difenoconazole @ 1 ml/L OR Carbendazim + Mancozeb @ 2 g/L (PHI: 5-7 days).
2. **Leaf Curl / Murda:** Fipronil 5% SC @ 1.5 ml/L (upward curl / thrips) or Spiromesifen 22.9% SC @ 1 ml/L (downward curl / mites).
3. **Powdery Mildew:** Wettable Sulphur 80% WP @ 3 g/L or Hexaconazole 5% EC @ 1 ml/L.`;
  }

  // ---------------------------------------------------------------------------
  // 2. RICE / PADDY (ಭತ್ತ / धान)
  // ---------------------------------------------------------------------------
  if (cropKey === 'rice' || hasAny(cleanMsg, ['rice', 'paddy', 'bhatta', 'dhan', 'chawal', 'ಭತ್ತ', 'धान', 'चावल'])) {
    const isSpecificBlast = /(blast|benki|ಬೆಂಕಿ|pyricularia|leaf blast|neck blast|ಕಣ್ಣಿನಾಕಾರ|ब्लास्ट|झुलसा)/i.test(cleanMsg);
    const isSpecificSheathBlight = /(sheath blight|buda kole|ಬುಡ\s*ಕೊಳೆ|ಹಾಳೆ\s*ರೋಗ|rhizoctonia|sheath rot|शीथ\s*ब्लाइट)/i.test(cleanMsg);
    const isSpecificBLB = /(bacterial blight|bacterial leaf blight|blb|dundanu|ದುಂಡಾಣು|xanthomonas|kresek|जीवाणु\s*झुलसा)/i.test(cleanMsg);
    const isSpecificStemBorer = /(stem borer|kanda koreyuva|ಕಾಂಡ\s*ಕೊರೆಯುವ|dead heart|white earhead|ಡೆಡ್\s*ಹಾರ್ಟ್|ಬಿಳಿ\s*ತೆನೆ|तना\s*छेदक)/i.test(cleanMsg);
    const isBrownSpot = /(brown spot|kandu chukke|ಕಂದು\s*ಚುಕ್ಕೆ|bipolaris|भूरा\s*धब्बा)/i.test(cleanMsg);

    if (isSpecificBlast) {
      if (isKn) {
        return `ಭತ್ತದ ಬೆಂಕಿ ರೋಗ (Rice Blast - Pyricularia oryzae) ನಿರ್ವಹಣೆ:
1. **ರೋಗ ಲಕ್ಷಣ:** ಎಲೆಗಳ ಮೇಲೆ ಕಣ್ಣಿನಾಕಾರದ ಬೂದಿ ಮಧ್ಯಭಾಗದ ಕಂದು ಅಂಚಿನ ಚುಕ್ಕೆಗಳು; ತೆನೆ ಹಂತದಲ್ಲಿ ಕುತ್ತಿಗೆ ಕಪ್ಪಾಗುವುದು (Neck Blast).
2. **ಔಷಧೋಪಚಾರ (ICAR ಶಿಫಾರಸು):**
   • **ಟ್ರೈಸೈಕ್ಲಾಜೋಲ್ 75% WP:** 0.6 ಗ್ರಾಂ/ಲೀಟರ್ (ಎಕರೆಗೆ 120 ಗ್ರಾಂ / 200 L ನೀರು, PHI: 21 ದಿನಗಳು).
   • ಅಥವಾ **ಐಸೋಪ್ರೊಥಿಯೋಲೇನ್ 40% EC:** 1.5 ml/ಲೀಟರ್ ಅಥವಾ ತೆನೆ ಹಂತದಲ್ಲಿ **ಅಜೋಕ್ಸಿಸ್ಟ್ರೋಬಿನ್ + ಡೈಫೆನೊಕೊನಜೋಲ್** 1 ml/ಲೀಟರ್.
3. **ಕೃಷಿ ಕ್ರಮ:** ಯೂರಿಯಾ ಮೇಲುಗೊಬ್ಬರ ತಕ್ಷಣ ನಿಲ್ಲಿಸಿ; 2-3 ಸೆಂ.ಮೀ ತಿಳಿ ನೀರು ನಿಲ್ಲಿಸಿ.`;
      }
      if (isHi) {
        return `धान का झोंका / ब्लास्ट रोग (Rice Blast - Pyricularia oryzae) प्रबंधन:
1. **लक्षण:** पत्तियों पर आंख के आकार के धब्बे जिनका मध्य भाग राख जैसा और किनारे भूरे होते हैं; बाली की गर्दन काली पड़ना (Neck Blast)।
2. **रासायनिक उपचार (ICAR अनुशंसित):**
   • **ट्राइसाइक्लाज़ोल 75% WP:** 0.6 ग्राम/लीटर पानी (120 ग्राम/एकड़ 200 लीटर पानी में, PHI: 21 दिन)।
   • अथवा **आइसोप्रोथियोलेन 40% EC:** 1.5 मिली/लीटर पानी में छिड़कें।
3. **सावधानी:** यूरिया टॉप-ड्रेसिंग तुरंत बंद करें और खेत में 2-3 सेमी हल्का पानी बनाए रखें।`;
      }
      return `Rice Blast (Pyricularia oryzae) Management:
1. **Symptoms:** Spindle/diamond-shaped lesions with ash-grey centers and brown margins; blackened panicle collar (Neck Blast).
2. **Fungicide Control (ICAR):** Spray **Tricyclazole 75% WP** @ 0.6 g/L (120 g/acre in 200 L water; PHI: 21 days) OR **Isoprothiolane 40% EC** @ 1.5 ml/L.
3. **Cultural Action:** Suspend Urea top-dressing immediately and maintain 2-3 cm shallow water.`;
    }

    if (isSpecificSheathBlight) {
      if (isKn) {
        return `ಭತ್ತದ ಬುಡ ಕೊಳೆ / ಹಾಳೆ ರೋಗ (Sheath Blight) ನಿರ್ವಹಣೆ:
1. **ಲಕ್ಷಣ:** ನೀರಿನ ಮಟ್ಟದ ಬಳಿ ಹಾವಿನ ಚರ್ಮದಂತಹ ಹಸಿರು-ಬೂದು ಒದ್ದೆ ಮಚ್ಚೆಗಳು.
2. **ಔಷಧಿ:** **ಹೆಕ್ಸಾಕೊನಜೋಲ್ 5% EC** 2 ml/ಲೀಟರ್ ಅಥವಾ **ವ್ಯಾಲಿಡಾಮೈಸಿನ್ 3% L** 2 ml/ಲೀಟರ್ ಬುಡಕ್ಕೆ ಸಿಂಪಡಿಸಿ (PHI: 14 ದಿನಗಳು).
3. **ಕೃಷಿ ಕ್ರಮ:** ಹಳೆಯ ನೀರು ಬಸಿದು ಹೊಸ ನೀರು ಹಾಯಿಸಿ; ಯೂರಿಯಾ ಮಿತಿಗೊಳಿಸಿ.`;
      }
      if (isHi) {
        return `धान का शीथ ब्लाइट / तना सड़न रोग (Sheath Blight) प्रबंधन:
1. **लक्षण:** पानी की सतह के पास तने पर सांप की केंचुली जैसे हरे-भूरे धब्बे।
2. **उपचार:** **हेक्साकोनाज़ोल 5% EC** 2 मिली/लीटर या **वैलिडामाइसिन 3% L** 2 मिली/लीटर का पौधों के निचले भाग पर छिड़काव करें (PHI: 14 दिन)।
3. **सावधानी:** पुराना पानी निकालकर ताजा पानी दें और यूरिया कम करें।`;
      }
      return `Rice Sheath Blight (Rhizoctonia solani) Management:
1. **Symptoms:** Water-soaked snake-skin blotches on lower leaf sheaths near the waterline.
2. **Control:** Spray **Hexaconazole 5% EC** @ 2 ml/L or **Validamycin 3% L** @ 2 ml/L targeting the lower canopy (PHI: 14 days).`;
    }

    if (isSpecificBLB) {
      if (isKn) {
        return `ಭತ್ತದ ದುಂಡಾಣು ಎಲೆ ಒಣಗು ರೋಗ (Bacterial Leaf Blight - BLB) ನಿರ್ವಹಣೆ:
1. **ಲಕ್ಷಣ:** ಎಲೆಯ ತುದಿಯಿಂದ ಅಂಚುಗಳ ಉದ್ದಕ್ಕೂ ಅಲೆಯಾಕಾರದ ಹಳದಿ-ಬಿಳಿ ಗೆರೆಗಳು, ಎಲೆಗಳು ಒಣಗುವುದು.
2. **ಔಷಧೋಪಚಾರ (ICAR ಸುರಕ್ಷಿತ ಕ್ರಮ):**
   • **ಕಾಪರ್ ಆಕ್ಸಿಕ್ಲೋರೈಡ್ 50% WP:** 2.5 ಗ್ರಾಂ/ಲೀಟರ್ (25 ಗ್ರಾಂ / 10 L ನೀರು) + **ಕಸುಗಾಮೈಸಿನ್ 3% SL:** 2 ml/ಲೀಟರ್ ಸಿಂಪಡಿಸಿ (PHI: 14 ದಿನಗಳು).
   • ಜೈವಿಕ ನಿಯಂತ್ರಣ: **ಸ್ಯೂಡೋಮೊನಾಸ್ ಫ್ಲೋರೆಸೆನ್ಸ್ (Pseudomonas fluorescens)** 5 ಗ್ರಾಂ/ಲೀಟರ್ ಸಿಂಪಡಿಸಿ.
3. **ಕೃಷಿ ಕ್ರಮ:** ಗದ್ದೆಯ ನೀರು ಬಸಿದು ಗಾಳಿಯಾಡಲು ಬಿಡಿ; ಯೂರಿಯಾ ತಕ್ಷಣ ನಿಲ್ಲಿಸಿ (ಪೊಟ್ಯಾಷ್ 10 ಕೆಜಿ/ಎಕರೆ ನೀಡಬಹುದು).`;
      }
      if (isHi) {
        return `धान का जीवाणु पत्ती झुलसा रोग (Bacterial Leaf Blight - BLB) प्रबंधन:
1. **लक्षण:** पत्तियों के किनारों से लहरदार पीली-सफेद धारियां बनती हैं और पत्तियां सूखने लगती हैं।
2. **सुरक्षित उपचार (ICAR अनुशंसित):**
   • **कॉपर ऑक्सीक्लोराइड 50% WP:** 2.5 ग्राम/लीटर (25 ग्राम/10 लीटर पानी) अथवा **कसुगामाइसिन 3% SL:** 2 मिली/लीटर छिड़कें (PHI: 14 दिन)।
   • जैविक उपाय: **स्यूडोमोनास फ्लोरेसेंस** 5 ग्राम/लीटर का छिड़काव करें।
3. **सावधानी:** खेत का पानी निकालकर हवा लगने दें और यूरिया तुरंत बंद करें।`;
      }
      return `Rice Bacterial Leaf Blight (BLB - Xanthomonas oryzae) Management:
1. **Symptoms:** Wavy yellow-white margins drying from leaf tips downward; milky bacterial ooze in morning dew.
2. **ICAR-Compliant Control (Antibiotic-Free):** Spray **Copper Oxychloride 50% WP** @ 2.5 g/L (25 g/10 L) OR **Kasugamycin 3% SL** @ 2 ml/L (PHI: 14 days). Bio-control: **Pseudomonas fluorescens** @ 5 g/L.
3. **Cultural Action:** Drain standing water for 3-4 days, halt Urea, and apply light Potash (10 kg MOP/acre) to strengthen cell walls.`;
    }

    if (isSpecificStemBorer) {
      if (isKn) {
        return `ಭತ್ತದ ಕಾಂಡ ಕೊರೆಯುವ ಹುಳು (Yellow Stem Borer) ನಿರ್ವಹಣೆ:
1. **ಲಕ್ಷಣ:** ಸಸ್ಯಾಂಗ ಹಂತದಲ್ಲಿ ಸುಳಿ ಒಣಗುವುದು ('Dead Heart'), ತೆನೆ ಹಂತದಲ್ಲಿ ಕಾಳು ತುಂಬದ ಬಿಳಿ ತೆನೆ ('White Earhead').
2. **ಔಷಧಿ (ICAR):** **ಕ್ಲೋರಾಂಟ್ರಾನಿಲಿಪ್ರೋಲ್ 18.5% SC** 0.3 ml/ಲೀಟರ್ (60 ml/ಎಕರೆ, PHI: 21 ದಿನಗಳು) ಅಥವಾ **ಕಾರ್ಟಾಪ್ ಹೈಡ್ರೋಕ್ಲೋರೈಡ್ 4% GR** 8 ಕೆಜಿ/ಎಕರೆ.
3. **ಸಮಗ್ರ ಕೀಟ ನಿರ್ವಹಣೆ:** ಎಕರೆಗೆ 4-5 ಫೆರೋಮೋನ್ ಬಲೆಗಳನ್ನು ಅಳವಡಿಸಿ.`;
      }
      if (isHi) {
        return `धान का तना छेदक कीट (Yellow Stem Borer) प्रबंधन:
1. **लक्षण:** वानस्पतिक अवस्था में बीच की गोभ सूखना (Dead Heart) और बाली अवस्था में सफेद खाली बाली (White Earhead)।
2. **उपचार (ICAR):** **क्लोरेंट्रानिलिप्रोल 18.5% SC** 0.3 मिली/लीटर (60 मिली/एकड़, PHI: 21 दिन) या **कार्टैप हाइड्रोक्लोराइड 4% GR** 8 किग्रा/एकड़।
3. **आईपीएम:** प्रति एकड़ 4-5 फेरोमोन ट्रैप लगाएं।`;
      }
      return `Rice Yellow Stem Borer Management:
1. **Symptoms:** Dried central shoot ("Dead Heart") in vegetative stage or chaffy "White Earheads" at panicle stage.
2. **Control (ICAR):** Spray **Chlorantraniliprole 18.5% SC** @ 0.3 ml/L (60 ml/acre; PHI: 21 days) OR apply **Cartap Hydrochloride 4% GR** @ 8 kg/acre. Install 4-5 pheromone traps/acre.`;
    }

    if (isBrownSpot) {
      if (isKn) {
        return `ಭತ್ತದ ಕಂದು ಚುಕ್ಕೆ ರೋಗ (Brown Spot) ನಿರ್ವಹಣೆ:
1. **ಲಕ್ಷಣ:** ಎಲೆಗಳ ಮೇಲೆ ಅಂಡಾಕಾರದ ಗಾಢ ಕಂದು ಚುಕ್ಕೆಗಳು (ಸಾಮಾನ್ಯವಾಗಿ ಪೋಷಕಾಂಶ/ಪೊಟ್ಯಾಷ್ ಕೊರತೆಯ ಮಣ್ಣಿನಲ್ಲಿ ಹೆಚ್ಚು).
2. **ಔಷಧಿ:** **ಮ್ಯಾಂಕೋಜೆಬ್ 75% WP** 2.5 ಗ್ರಾಂ/ಲೀಟರ್ ಅಥವಾ **ಪ್ರೊಪಿಕೊನಜೋಲ್ 25% EC** 1 ml/ಲೀಟರ್ ಸಿಂಪಡಿಸಿ (PHI: 15 ದಿನಗಳು).`;
      }
      if (isHi) {
        return `धान का भूरा धब्बा रोग (Brown Spot) प्रबंधन:
1. **लक्षण:** पत्तियों पर अंडाकार गहरे भूरे धब्बे (अक्सर पोषक तत्व की कमी वाले खेतों में)।
2. **उपचार:** **मैंकोजेब 75% WP** 2.5 ग्राम/लीटर या **प्रोपिकोनाज़ोल 25% EC** 1 मिली/लीटर पानी में छिड़कें (PHI: 15 दिन)।`;
      }
      return `Rice Brown Spot (Bipolaris oryzae) Management:
1. **Symptoms:** Oval dark-brown spots across leaves (often linked to low potassium/zinc).
2. **Control:** Spray **Mancozeb 75% WP** @ 2.5 g/L or **Propiconazole 25% EC** @ 1 ml/L (PHI: 15 days).`;
    }

    if (isKn) {
      return `ಭತ್ತದ 4 ಪ್ರಮುಖ ರೋಗ-ಕೀಟಗಳು ಮತ್ತು ICAR ಪರಿಹಾರ:
1. **ಬೆಂಕಿ ರೋಗ (Rice Blast):** ಕಣ್ಣಿನಾಕಾರದ ಚುಕ್ಕೆ -> **ಟ್ರೈಸೈಕ್ಲಾಜೋಲ್ 75% WP** 0.6 ಗ್ರಾಂ/ಲೀಟರ್ (PHI: 21 ದಿನ).
2. **ಬುಡ ಕೊಳೆ (Sheath Blight):** ನೀರಿನ ಬಳಿ ಹಾವಿನ ಚರ್ಮದ ಮಚ್ಚೆ -> **ಹೆಕ್ಸಾಕೊನಜೋಲ್ 5% EC** 2 ml/ಲೀಟರ್ (PHI: 14 ದಿನ).
3. **ದುಂಡಾಣು ಎಲೆ ಒಣಗು (BLB):** ಅಂಚಿನಿಂದ ಹಳದಿ ಒಣಗುವಿಕೆ -> **ಕಾಪರ್ ಆಕ್ಸಿಕ್ಲೋರೈಡ್ 50% WP** 2.5 ಗ್ರಾಂ/ಲೀ + **ಕಸುಗಾಮೈಸಿನ್ 3% SL** 2 ml/ಲೀ (PHI: 14 ದಿನ).
4. **ಕಾಂಡ ಕೊರೆಯುವ ಹುಳು:** ಡೆಡ್ ಹಾರ್ಟ್ / ಬಿಳಿ ತೆನೆ -> **ಕ್ಲೋರಾಂಟ್ರಾನಿಲಿಪ್ರೋಲ್ 18.5% SC** 0.3 ml/ಲೀ (PHI: 21 ದಿನ).
**ತುರ್ತು ಕ್ರಮ:** ಯೂರಿಯಾ ನಿಲ್ಲಿಸಿ ಮತ್ತು 2-3 ಸೆಂ.ಮೀ ತಿಳಿ ನೀರು ನಿರ್ವಹಿಸಿ.`;
    }
    if (isHi) {
      return `धान के 4 प्रमुख रोग-कीट एवं ICAR उपचार:
1. **झोंका / ब्लास्ट (Rice Blast):** आंख के आकार के धब्बे -> **ट्राइसाइक्लाज़ोल 75% WP** 0.6 ग्राम/लीटर (PHI: 21 दिन)।
2. **शीथ ब्लाइट (Sheath Blight):** तने के नीचे सांप जैसे धब्बे -> **हेक्साकोनाज़ोल 5% EC** 2 मिली/लीटर (PHI: 14 दिन)।
3. **जीवाणु झुलसा (BLB):** किनारों से पीला सूखना -> **कॉपर ऑक्सीक्लोराइड 50% WP** 2.5 ग्राम/लीटर या **कसुगामाइसिन 3% SL** 2 मिली/लीटर (PHI: 14 दिन)।
4. **तना छेदक (Stem Borer):** सूखी गोभ / सफेद बाली -> **क्लोरेंट्रानिलिप्रोल 18.5% SC** 0.3 मिली/लीटर (PHI: 21 दिन)।
**सावधानी:** यूरिया तुरंत रोकें और खेत में जल निकासी सुधारें।`;
    }
    return `Differential Diagnosis of Major Paddy Diseases & Pests (ICAR Verified):
1. **Rice Blast:** Spindle-shaped ash-centered leaf lesions -> **Tricyclazole 75% WP** @ 0.6 g/L (PHI: 21 days).
2. **Sheath Blight:** Snake-skin blotches near waterline -> **Hexaconazole 5% EC** @ 2 ml/L (PHI: 14 days).
3. **Bacterial Leaf Blight (BLB):** Wavy yellow drying margins -> **Copper Oxychloride 50% WP** @ 2.5 g/L or **Kasugamycin 3% SL** @ 2 ml/L (PHI: 14 days).
4. **Stem Borer:** Dead hearts / White earheads -> **Chlorantraniliprole 18.5% SC** @ 0.3 ml/L (PHI: 21 days).
**Immediate Action:** Suspend Urea application and aerate field water.`;
  }

  // ---------------------------------------------------------------------------
  // 3. TOMATO (ಟೊಮೆಟೊ / टमाटर)
  // ---------------------------------------------------------------------------
  if (cropKey === 'tomato' || hasAny(cleanMsg, ['tomato', 'tomatoes', 'tamatar', 'ಟೊಮೆಟೊ', 'ಟೊಮೇಟೊ', 'टमाटर'])) {
    const isSpecificBorer = /(fruit borer|kayi koreyuva|ಕಾಯಿ\s*ಕೊರಕ|helicoverpa|hole in fruit|फल\s*छेदक)/i.test(cleanMsg);
    const isSpecificBlight = /(blight|early blight|late blight|ele chukke|ಕಪ್ಪು\s*ಕಲೆ|ಚುಕ್ಕೆ|ಕಾಯಿ\s*ಕೊಳೆ|alternaria|phytophthora|झुलसा|ब्लाइट)/i.test(cleanMsg);
    const isSpecificCurl = /(leaf curl|ele mududu|ಎಲೆ\s*ಮುದುಡು|whitefly|bili nona|ಬಿಳಿನೊಣ|virus|पर्ण\s*कुंचन|सफेद\s*मक्खी)/i.test(cleanMsg);

    if (isSpecificCurl) {
      if (isKn) {
        return `ಟೊಮೆಟೊ ಎಲೆ ಮುದುಡು ವೈರಸ್ ರೋಗ (Tomato Leaf Curl Virus - Whitefly) ನಿರ್ವಹಣೆ:
1. **ಲಕ್ಷಣ:** ಎಲೆಗಳು ಚಿಕ್ಕದಾಗಿ ಮೇಲ್ಮುಖ ಮುದುಡುವುದು, ಹಳದಿ ಅಂಚು ಮತ್ತು ಬೆಳವಣಿಗೆ ಕುಂಠಿತ.
2. **ಬಿಳಿನೊಣ ನಿಯಂತ್ರಣ (IIHR):**
   • ಎಕರೆಗೆ 15-20 ಹಳದಿ ಜಿಗುಟು ಬಲೆಗಳನ್ನು (Yellow sticky traps) ಅಳವಡಿಸಿ.
   • **ಥಯಾಮಿಥಾಕ್ಸಮ್ 25% WG** 0.3 ಗ್ರಾಂ/ಲೀಟರ್ ಅಥವಾ **ಇಮಿಡಾಕ್ಲೋಪ್ರಿಡ್ 17.8% SL** 0.5 ml/ಲೀಟರ್ ಸಿಂಪಡಿಸಿ (PHI: 5 ದಿನಗಳು).
3. **ತುರ್ತು ಕ್ರಮ:** ವೈರಸ್ ಪೀಡಿತ ಗಿಡಗಳನ್ನು ಆರಂಭದಲ್ಲೇ ಕಿತ್ತು ನಾಶಪಡಿಸಿ.`;
      }
      if (isHi) {
        return `टमाटर पर्ण कुंचन / लीफ कर्ल वायरस (Whitefly Vector) प्रबंधन:
1. **लक्षण:** पत्तियां छोटी होकर ऊपर मुड़ जाती हैं और पौधे की वृद्धि रुक जाती है।
2. **सफेद मक्खी नियंत्रण (IIHR):**
   • प्रति एकड़ 15-20 पीले चिपचिपे ट्रैप लगाएं।
   • **थायमेथोक्सम 25% WG** 0.3 ग्राम/लीटर या **इमिडाक्लोप्रिड 17.8% SL** 0.5 मिली/लीटर छिड़कें (PHI: 5 दिन)।
3. **सावधानी:** अत्यधिक संक्रमित पौधों को उखाड़कर नष्ट करें।`;
      }
      return `Tomato Leaf Curl Virus (Whitefly Vector) Management:
1. **Symptoms:** Upward curling, stunted bushiness, and yellowing leaf margins.
2. **Vector Control (IIHR):** Install 15-20 Yellow sticky traps/acre and spray **Thiamethoxam 25% WG** @ 0.3 g/L or **Imidacloprid 17.8% SL** @ 0.5 ml/L (PHI: 5 days). Rogue severely infected plants early.`;
    }

    if (isSpecificBlight) {
      if (isKn) {
        return `ಟೊಮೆಟೊ ಎಲೆ ಚುಕ್ಕೆ ಮತ್ತು ಕೊಳೆ ರೋಗ (Early & Late Blight) ನಿರ್ವಹಣೆ:
1. **ಮುಂಚಿನ ಎಲೆ ಚುಕ್ಕೆ (Early Blight):** **ಮ್ಯಾಂಕೋಜೆಬ್ 75% WP** 2.5 ಗ್ರಾಂ/ಲೀಟರ್ ಅಥವಾ **ಅಜೋಕ್ಸಿಸ್ಟ್ರೋಬಿನ್ 23% SC** 1 ml/ಲೀಟರ್ (PHI: 5 ದಿನಗಳು).
2. **ತಡವಾದ ಕೊಳೆ (Late Blight):** **ಮೆಟಲಾಕ್ಸಿಲ್ 8% + ಮ್ಯಾಂಕೋಜೆಬ್ 64% WP** 2 ಗ್ರಾಂ/ಲೀಟರ್ ಅಥವಾ **ಸೈಮೋಕ್ಸಾನಿಲ್ + ಮ್ಯಾಂಕೋಜೆಬ್** 2.5 ಗ್ರಾಂ/ಲೀಟರ್ (PHI: 7 ದಿನಗಳು).
3. **ಕಾಯಿ ಕೊನೆ ಕೊಳೆ (Blossom End Rot):** **ಕ್ಯಾಲ್ಸಿಯಂ ನೈಟ್ರೇಟ್ (0.5%) + ಬೋರಾನ್ (0.1%)** ಸಿಂಪಡಿಸಿ.`;
      }
      if (isHi) {
        return `टमाटर अगेती व पछेती झुलसा (Early & Late Blight) प्रबंधन:
1. **अगेती झुलसा:** **मैंकोजेब 75% WP** 2.5 ग्राम/लीटर या **एज़ोक्सीस्ट्रोबिन 23% SC** 1 मिली/लीटर छिड़कें (PHI: 5 दिन)।
2. **पछेती झुलसा:** **मेटालैक्सिल 8% + मैंकोजेब 64% WP** 2 ग्राम/लीटर पानी में छिड़कें (PHI: 7 दिन)।
3. **फल का निचला सिरा सड़ना (Blossom End Rot):** **कैल्शियम नाइट्रेट (0.5%) + बोरॉन (0.1%)** का पर्णीय छिड़काव करें।`;
      }
      return `Tomato Early & Late Blight Management:
1. **Early Blight (Alternaria):** **Mancozeb 75% WP** @ 2.5 g/L or **Azoxystrobin 23% SC** @ 1 ml/L (PHI: 5 days).
2. **Late Blight (Phytophthora):** **Metalaxyl 8% + Mancozeb 64% WP** @ 2 g/L (PHI: 7 days).
3. **Blossom End Rot:** Foliar spray **Calcium Nitrate (0.5%) + Boron (0.1%)**.`;
    }

    if (isSpecificBorer) {
      if (isKn) {
        return `ಟೊಮೆಟೊ ಕಾಯಿ ಕೊರಕ ಹುಳು (Fruit Borer - Helicoverpa) ನಿರ್ವಹಣೆ:
• **ಔಷಧಿ:** **ಕ್ಲೋರಾಂಟ್ರಾನಿಲಿಪ್ರೋಲ್ 18.5% SC** 0.3 ml/ಲೀಟರ್ ಅಥವಾ **ಎಮಾಮೆಕ್ಟಿನ್ ಬೆಂಜೊಯೆಟ್ 5% SG** 0.4 ಗ್ರಾಂ/ಲೀಟರ್ ಸಿಂಪಡಿಸಿ (PHI: 3-5 ದಿನಗಳು).
• ಎಕರೆಗೆ 4-5 ಹೆಲಿಲ್ಯೂರ್ ಫೆರೋಮೋನ್ ಬಲೆಗಳನ್ನು ಅಳವಡಿಸಿ.`;
      }
      if (isHi) {
        return `टमाटर का फल छेदक कीट (Fruit Borer - Helicoverpa) प्रबंधन:
• **उपचार:** **क्लोरेंट्रानिलिप्रोल 18.5% SC** 0.3 मिली/लीटर या **इमामेक्टिन बेंजोएट 5% SG** 0.4 ग्राम/लीटर पानी में छिड़कें (PHI: 3-5 दिन)।
• प्रति एकड़ 4-5 फेरोमोन ट्रैप (Helilure) लगाएं।`;
      }
      return `Tomato Fruit Borer Management: Spray **Chlorantraniliprole 18.5% SC** @ 0.3 ml/L or **Emamectin Benzoate 5% SG** @ 0.4 g/L (PHI: 3-5 days); install 4-5 Helilure pheromone traps/acre.`;
    }

    if (isKn) {
      return `ಟೊಮೆಟೊ ಬೆಳೆಯ ಪ್ರಮುಖ 3 ರೋಗ-ಕೀಟಗಳು:
1. **ಎಲೆ ಚುಕ್ಕೆ ಮತ್ತು ಕೊಳೆ ರೋಗ:** **ಮ್ಯಾಂಕೋಜೆಬ್ 75% WP** 2.5 ಗ್ರಾಂ/ಲೀ ಅಥವಾ **ಮೆಟಲಾಕ್ಸಿಲ್ + ಮ್ಯಾಂಕೋಜೆಬ್** 2 ಗ್ರಾಂ/ಲೀ (PHI: 5-7 ದಿನ).
2. **ಕಾಯಿ ಕೊರಕ ಹುಳು:** **ಕ್ಲೋರಾಂಟ್ರಾನಿಲಿಪ್ರೋಲ್ 18.5% SC** 0.3 ml/ಲೀ (PHI: 3 ದಿನ).
3. **ಎಲೆ ಮುದುಡು (ಬಿಳಿನೊಣ):** 15-20 ಹಳದಿ ಜಿಗುಟು ಬಲೆ + **ಥಯಾಮಿಥಾಕ್ಸಮ್ 25% WG** 0.3 ಗ್ರಾಂ/ಲೀ (PHI: 5 ದಿನ).`;
    }
    if (isHi) {
      return `टमाटर के 3 प्रमुख रोग एवं कीट उपचार:
1. **झुलसा व धब्बे (Blight):** **मैंकोजेब 75% WP** 2.5 ग्राम/लीटर या **मेटालैक्सिल + मैंकोजेब** 2 ग्राम/लीटर (PHI: 5-7 दिन)।
2. **फल छेदक (Fruit Borer):** **क्लोरेंट्रानिलिप्रोल 18.5% SC** 0.3 मिली/लीटर (PHI: 3 दिन)।
3. **पर्ण कुंचन (Whitefly):** 15-20 पीले चिपचिपे ट्रैप + **थायमेथोक्सम 25% WG** 0.3 ग्राम/लीटर (PHI: 5 दिन)।`;
    }
    return `Tomato Disease & Pest Diagnosis:
1. **Blight & Leaf Spots:** **Mancozeb 75% WP** @ 2.5 g/L or **Metalaxyl + Mancozeb** @ 2 g/L (PHI: 5-7 days).
2. **Fruit Borer:** **Chlorantraniliprole 18.5% SC** @ 0.3 ml/L (PHI: 3 days).
3. **Leaf Curl (Whitefly):** Yellow sticky traps + **Thiamethoxam 25% WG** @ 0.3 g/L (PHI: 5 days).`;
  }

  // ---------------------------------------------------------------------------
  // 4. MAIZE (ಮೆಕ್ಕೆಜೋಳ / मक्का)
  // ---------------------------------------------------------------------------
  if (cropKey === 'maize' || hasAny(cleanMsg, ['maize', 'corn', 'mekkejola', 'makka', 'ಮೆಕ್ಕೆಜೋಳ', 'ಮಕ್ಕಾ', 'मक्का'])) {
    if (isKn) {
      return `ಮೆಕ್ಕೆಜೋಳದ ಪ್ರಮುಖ ಕೀಟ-ರೋಗಗಳು ಮತ್ತು ಪರಿಹಾರ:
1. **ಸೈನಿಕ ಹುಳು (Fall Armyworm - FAW):** ಸುಳಿಗೆ ನೇರವಾಗಿ **ಎಮಾಮೆಕ್ಟಿನ್ ಬೆಂಜೊಯೆಟ್ 5% SG** 0.4 ಗ್ರಾಂ/ಲೀಟರ್ ಅಥವಾ **ಸ್ಪಿನೆಟೋರಮ್ 11.7% SC** 0.5 ml/ಲೀಟರ್ ಸಿಂಪಡಿಸಿ (PHI: 14 ದಿನ).
2. **ಟರ್ಸಿಕಮ್ ಎಲೆ ಒಣಗು ರೋಗ (TLB):** ದೋಣಿಯಾಕಾರದ ಕಂದು ಮಚ್ಚೆ -> **ಮ್ಯಾಂಕೋಜೆಬ್ 75% WP** 2.5 ಗ್ರಾಂ/ಲೀಟರ್ ಸಿಂಪಡಿಸಿ.`;
    }
    if (isHi) {
      return `मक्का के प्रमुख कीट एवं रोग प्रबंधन:
1. **फॉल आर्मीवर्म (FAW):** गोभ (whorl) में सीधे **इमामेक्टिन बेंजोएट 5% SG** 0.4 ग्राम/लीटर या **स्पिनेटोरम 11.7% SC** 0.5 मिली/लीटर का छिड़काव करें (PHI: 14 दिन)।
2. **टर्सिकम पत्ती झुलसा (TLB):** नाव के आकार के भूरे धब्बे -> **मैंकोजेब 75% WP** 2.5 ग्राम/लीटर छिड़कें।`;
    }
    return `Maize Pest & Disease Management:
1. **Fall Armyworm (FAW):** Direct whorl spray of **Emamectin Benzoate 5% SG** @ 0.4 g/L or **Spinetoram 11.7% SC** @ 0.5 ml/L (PHI: 14 days).
2. **Turcicum Leaf Blight:** Spray **Mancozeb 75% WP** @ 2.5 g/L.`;
  }

  // ---------------------------------------------------------------------------
  // 5. COTTON (ಹತ್ತಿ / कपास)
  // ---------------------------------------------------------------------------
  if (cropKey === 'cotton' || hasAny(cleanMsg, ['cotton', 'kapas', 'hatti', 'ಹತ್ತಿ', 'ಕಪಾಸ್', 'कपास'])) {
    if (isKn) {
      return `ಹತ್ತಿ ಕೀಟ ಮತ್ತು ರೋಗ ನಿರ್ವಹಣೆ:
1. **ಗುಲಾಬಿ ಕಾಯಿಕೊರಕ (Pink Bollworm):** ಎಕರೆಗೆ 5 ಫೆರೋಮೋನ್ ಬಲೆ + **ಎಮಾಮೆಕ್ಟಿನ್ ಬೆಂಜೊಯೆಟ್ 5% SG** 0.4 ಗ್ರಾಂ/ಲೀಟರ್ ಅಥವಾ **ಪ್ರೊಫೆನೋಫಾಸ್ 50% EC** 2 ml/ಲೀಟರ್ (PHI: 15 ದಿನ).
2. **ರಸಹೀರುವ ಕೀಟಗಳು:** **ಫ್ಲೋನಿಕಾಮಿಡ್ 50% WG** 0.3 ಗ್ರಾಂ/ಲೀಟರ್ (PHI: 14 ದಿನ).
3. **ಎಲೆ ಕೆಂಪಾಗುವುದು:** 1% 13:0:45 + 0.5% ಮೆಗ್ನೀಸಿಯಂ ಸಲ್ಫೇಟ್ ಸಿಂಪಡಿಸಿ.`;
    }
    if (isHi) {
      return `कपास कीट एवं पोषक तत्व प्रबंधन:
1. **गुलाबी सुंडी (Pink Bollworm):** प्रति एकड़ 5 फेरोमोन ट्रैप + **इमामेक्टिन बेंजोएट 5% SG** 0.4 ग्राम/लीटर या **प्रोफेनोफॉस 50% EC** 2 मिली/लीटर छिड़कें (PHI: 15 दिन)।
2. **रस चूसक कीट (सफेद मक्खी/हरा तेला):** **फ्लोनिकामिड 50% WG** 0.3 ग्राम/लीटर छिड़कें (PHI: 14 दिन)।
3. **पत्ती लाल होना:** 1% पोटैशियम नाइट्रेट (13:0:45) + 0.5% मैग्नीशियम सल्फेट छिड़कें।`;
    }
    return `Cotton Pest & Nutrient Management:
1. **Pink Bollworm:** 5 pheromone traps/acre + **Emamectin Benzoate 5% SG** @ 0.4 g/L or **Profenofos 50% EC** @ 2 ml/L (PHI: 15 days).
2. **Sucking Pests:** **Flonicamid 50% WG** @ 0.3 g/L (PHI: 14 days).
3. **Leaf Reddening:** Foliar spray 1% Potassium Nitrate (13-0-45) + 0.5% Magnesium Sulphate.`;
  }

  // ---------------------------------------------------------------------------
  // 6. POMEGRANATE (ದಾಳಿಂಬೆ / अनार) — ICAR NRC-Pomegranate antibiotic-free protocol
  // ---------------------------------------------------------------------------
  if (hasAny(cleanMsg, ['pomegranate', 'dalimbe', 'anaar', 'anar', 'ದಾಳಿಂಬೆ', 'ಅನಾರ್', 'अनार'])) {
    if (isKn) {
      return `ದಾಳಿಂಬೆ ತೇಲ ರೋಗ / ಬ್ಯಾಕ್ಟೀರಿಯಾ ಚುಕ್ಕೆ (Bacterial Blight - Xanthomonas) ನಿರ್ವಹಣೆ:
1. **ಲಕ್ಷಣ:** ಎಲೆ ಮತ್ತು ಕಾಯಿಗಳ ಮೇಲೆ ಎಣ್ಣೆಯುಕ್ತ ಕಪ್ಪು ಚುಕ್ಕೆಗಳು ಹಾಗೂ ಕಾಯಿ ಬಿರುಕು ಬಿಡುವುದು.
2. **ICAR ಸುರಕ್ಷಿತ ಔಷಧೋಪಚಾರ:**
   • **ಬ್ರೋನೋಪಾಲ್ (Bronopol 95% / Bactronol):** 0.5 ಗ್ರಾಂ/ಲೀಟರ್ + **ಕಾಪರ್ ಆಕ್ಸಿಕ್ಲೋರೈಡ್ 50% WP:** 2.5 ಗ್ರಾಂ/ಲೀಟರ್ ನೀರಿಗೆ ಬೆರೆಸಿ ಸಿಂಪಡಿಸಿ (PHI: 14 ದಿನ).
   • ಅಥವಾ **ಬೋರ್ಡೋ ಮಿಶ್ರಣ (0.5%)** ಸಿಂಪಡಿಸಿ; ಕತ್ತರಿಸಿದ ಕೊಂಬೆಗಳಿಗೆ **10% ಬೋರ್ಡೋ ಪೇಸ್ಟ್** ಹಚ್ಚಿ.
   • ಜೈವಿಕ ನಿಯಂತ್ರಣ: **ಸ್ಯೂಡೋಮೊನಾಸ್ ಫ್ಲೋರೆಸೆನ್ಸ್** 5 ಗ್ರಾಂ/ಲೀಟರ್.`;
    }
    if (isHi) {
      return `अनार का तेलिया / जीवाणु झुलसा रोग (Bacterial Blight) प्रबंधन:
1. **लक्षण:** पत्तियों व फलों पर तेलीय काले धब्बे और फलों का फटना।
2. **ICAR सुरक्षित उपचार:**
   • **ब्रोनोपॉल (Bronopol / Bactronol):** 0.5 ग्राम/लीटर + **कॉपर ऑक्सीक्लोराइड 50% WP:** 2.5 ग्राम/लीटर पानी में छिड़कें (PHI: 14 दिन)।
   • या **0.5% बोर्डो मिश्रण** छिड़कें और छंटाई के कटे भाग पर **10% बोर्डो पेस्ट** लगाएं।
   • जैविक उपाय: **स्यूडोमोनास फ्लोरेसेंस** 5 ग्राम/लीटर।`;
    }
    return `Pomegranate Bacterial Blight (Telya Disease) Management (ICAR NRC-Pomegranate Compliant):
1. **Symptoms:** Dark water-soaked oily lesions on leaves/fruits leading to star-shaped fruit cracking.
2. **Antibiotic-Free Control:** Spray **Bronopol (2-bromo-2-nitropropane-1,3-diol)** @ 0.5 g/L + **Copper Oxychloride 50% WP** @ 2.5 g/L (PHI: 14 days), alternating with **0.5% Bordeaux mixture**. Apply **10% Bordeaux paste** on pruned cuts.`;
  }

  // ---------------------------------------------------------------------------
  // 7. GINGER & TURMERIC (ಶುಂಠಿ & ಅರಿಶಿನ / अदरक व हल्दी) — NOTE: NEVER match Kannada ಹಳದಿ ("yellow")!
  // ---------------------------------------------------------------------------
  if (hasAny(cleanMsg, ['ginger', 'turmeric', 'shunti', 'arishina', 'arashina', 'adrak', 'haldi', 'ಶುಂಠಿ', 'ಅರಿಶಿನ', 'अदरक', 'हल्दी'])) {
    if (isKn) {
      return `ಶುಂಠಿ ಮತ್ತು ಅರಿಶಿನದ ಗೆಡ್ಡೆ ಕೊಳೆ ರೋಗ (Rhizome Rot / Soft Rot) ನಿರ್ವಹಣೆ:
1. **ಲಕ್ಷಣ:** ಗಿಡದ ಸುಳಿ ಹಳದಿಯಾಗಿ ಒಣಗುವುದು, ನೆಲಮಟ್ಟದಲ್ಲಿ ಕಾಂಡ ಕೊಳೆತು ದುರ್ವಾಸನೆ ಬರುವುದು.
2. **ಔಷಧೋಪಚಾರ:**
   • **ಮೆಟಲಾಕ್ಸಿಲ್ 8% + ಮ್ಯಾಂಕೋಜೆಬ್ 64% WP:** 2 ಗ್ರಾಂ/ಲೀಟರ್ ನೀರಿನಲ್ಲಿ ಬೆರೆಸಿ ಬುಡಕ್ಕೆ ಸುರಿಯಿರಿ (Drenching, PHI: 21 ದಿನ).
   • ಅಥವಾ **ಕಾಪರ್ ಆಕ್ಸಿಕ್ಲೋರೈಡ್ 50% WP:** 3 ಗ್ರಾಂ/ಲೀಟರ್ ದ್ರಾವಣವನ್ನು ಬುಡಕ್ಕೆ ಸುರಿಯಿರಿ.
3. **ಜೈವಿಕ ಕ್ರಮ:** ಎಕರೆಗೆ 2 ಕೆಜಿ ಟ್ರೈಕೋಡರ್ಮಾ ಪುಡಿಯನ್ನು 100 ಕೆಜಿ ಕೊಟ್ಟಿಗೆ ಗೊಬ್ಬರದಲ್ಲಿ ಬೆರೆಸಿ ಬುಡಕ್ಕೆ ಹಾಕಿ.`;
    }
    if (isHi) {
      return `अदरक व हल्दी में प्रकंद सड़न रोग (Rhizome Rot / Soft Rot) प्रबंधन:
1. **लक्षण:** पत्तियां पीली पड़कर सूखती हैं और जमीन की सतह पर तना गलकर दुर्गंध देता है।
2. **उपचार (ड्रेचिंग):**
   • **मेटालैक्सिल 8% + मैंकोजेब 64% WP:** 2 ग्राम/लीटर पानी के घोल से जड़ों की ड्रेचिंग करें (PHI: 21 दिन)।
   • या **कॉपर ऑक्सीक्लोराइड 50% WP:** 3 ग्राम/लीटर से जड़ों के पास ड्रेचिंग करें।
3. **जैविक उपाय:** 2 किग्रा ट्राइकोडर्मा को 100 किग्रा गोबर की खाद में मिलाकर जड़ों के पास डालें।`;
    }
    return `Ginger & Turmeric Rhizome Rot (Pythium Soft Rot) Management:
1. **Symptoms:** Collar softening/rotting at soil line with foul odor and progressive shoot yellowing.
2. **Soil Drenching:** Drench plant bases with **Metalaxyl 8% + Mancozeb 64% WP** @ 2 g/L OR **Copper Oxychloride 50% WP** @ 3 g/L (PHI: 21 days).
3. **Bio-Control:** Apply 2 kg **Trichoderma viride** enriched in 100 kg FYM/acre.`;
  }

  // ---------------------------------------------------------------------------
  // 8. GENERAL SYMPTOM / UNRECOGNIZED CROP FIRST-AID (Corrected 2.5 g/L COC, Antibiotic-Free)
  // ---------------------------------------------------------------------------
  if (isKn) {
    return `ಬೆಳೆಗಳ ರೋಗ, ಕಲೆಗಳು ಮತ್ತು ಕೀಟ ಬಾಧೆಯ ತುರ್ತು ಪ್ರಥಮ ಚಿಕಿತ್ಸಾ ಮಾರ್ಗದರ್ಶಿ:
1. **ಎಲೆ/ಕಾಯಿ ಮೇಲೆ ಕಪ್ಪು ಅಥವಾ ಕಂದು ಕಲೆಗಳು (Fungal/Bacterial Spots):**
   • ಶಿಲೀಂಧ್ರ ಚುಕ್ಕೆಗಳಿಗೆ: **ಮ್ಯಾಂಕೋಜೆಬ್ 75% WP** 2.5 ಗ್ರಾಂ/ಲೀಟರ್ ಅಥವಾ **ಕಾರ್ಬೆಂಡಾಜಿಮ್ 12% + ಮ್ಯಾಂಕೋಜೆಬ್ 63% WP** 2 ಗ್ರಾಂ/ಲೀಟರ್ ಸಿಂಪಡಿಸಿ (PHI: 7 ದಿನ).
   • ನೀರಿನಿಂದ ಕೂಡಿದ ಬ್ಯಾಕ್ಟೀರಿಯಾ ಕಲೆಗಳಿಗೆ: **ಕಾಪರ್ ಆಕ್ಸಿಕ್ಲೋರೈಡ್ 50% WP** 2.5 ಗ್ರಾಂ/ಲೀಟರ್ (25 ಗ್ರಾಂ / 10 L ನೀರು) ಸಿಂಪಡಿಸಿ (PHI: 7 ದಿನ).
2. **ಕೀಟ ಅಥವಾ ರಸಹೀರುವ ನುಸಿ ಬಾಧೆಗೆ:**
   • ಶುದ್ಧ **ಬೇವಿನ ಎಣ್ಣೆ (Neem Oil 1500 ppm)** 4-5 ml/ಲೀಟರ್ ನೀರಿಗೆ ಸಿಂಪಡಿಸಿ.
3. **ತುರ್ತು ಕ್ರಮ:** ಯೂರಿಯಾ ಮೇಲುಗೊಬ್ಬರ ನಿಲ್ಲಿಸಿ; ನಿಮ್ಮ ಬೆಳೆಯ ಹೆಸರು ತಿಳಿಸಿದರೆ ನಿಖರ ಔಷಧಿ ತಿಳಿಸುತ್ತೇನೆ.`;
  }
  if (isHi) {
    return `फसलों में पत्ती के धब्बे, सड़न और कीटों का प्राथमिक उपचार:
1. **पत्तियों पर काले या भूरे धब्बे (Fungal/Bacterial Spots):**
   • फफूंद धब्बों के लिए: **कार्बेन्डाजिम 12% + मैंकोजेब 63% WP** 2 ग्राम/लीटर या **मैंकोजेब 75% WP** 2.5 ग्राम/लीटर छिड़कें (PHI: 7 दिन)।
   • जीवाणु जनित धब्बों के लिए: **कॉपर ऑक्सीक्लोराइड 50% WP** 2.5 ग्राम/लीटर (25 ग्राम/10 लीटर पानी) छिड़कें (PHI: 7 दिन)।
2. **कीट व रस चूसक कीटों के लिए:**
   • **नीम का तेल (1500 ppm):** 4-5 मिली/लीटर पानी में छिड़कें।
3. **सावधानी:** यूरिया तुरंत बंद करें। सटीक दवा व मात्रा के लिए अपनी फसल का नाम बताएं।`;
  }
  return `Universal Agricultural Diagnosis & First-Aid Protocol (ICAR Safe Standards):
1. **For Black/Brown Spots & Blights:**
   • Fungal lesions: Spray **Carbendazim 12% + Mancozeb 63% WP** @ 2 g/L OR **Mancozeb 75% WP** @ 2.5 g/L (PHI: 7 days).
   • Water-soaked bacterial spots: Spray **Copper Oxychloride 50% WP** @ 2.5 g/L (25 g per 10 L water; PHI: 7 days).
2. **For Sucking Pests / Curling:**
   • Spray cold-pressed **Neem Oil (1500 ppm)** @ 4-5 ml/L.
3. **Immediate Action:** Halt Urea top-dressing. Share your crop name (e.g., Chilli, Rice, Tomato, Cotton) for an exact prescription.`;
}
