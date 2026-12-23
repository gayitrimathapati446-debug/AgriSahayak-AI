// Centralized Soil Classification Dataset for AgriSahayak AI
// Supports stable IDs, English names, verified Kannada names, and descriptions.

export const SOIL_CLASSIFICATIONS = [
  {
    id: 'alluvial',
    nameEn: 'Alluvial Soil',
    nameKn: 'ಮೆಕ್ಕಲು ಮಣ್ಣು',
    nameHi: 'जलोढ़ मिट्टी',
    descEn: 'Fertile river basin soil rich in potash and humus, ideal for paddy, wheat, sugarcane, and maize.',
    descKn: 'ನದಿ ಕಣಿವೆಯ ಫಲವತ್ತಾದ ಮಣ್ಣು, ಭತ್ತ, ಗೋಧಿ, ಕಬ್ಬು ಮತ್ತು ಮೆಕ್ಕೆಜೋಳಕ್ಕೆ ಅತ್ಯುತ್ತಮ.',
    descHi: 'पोटाश व ह्यूमस से भरपूर उपजाऊ नदी घाटी की मिट्टी; धान, गेहूं, गन्ना और मक्का के लिए उत्तम।'
  },
  {
    id: 'black',
    nameEn: 'Black Soil',
    nameKn: 'ಕಪ್ಪು ಮಣ್ಣು',
    nameHi: 'काली मिट्टी',
    descEn: 'Deep moisture-retentive clay soil (Regur), ideal for cotton, sugarcane, pulses, soybean, and wheat.',
    descKn: 'ತೇವಾಂಶ ಹಿಡಿದಿಟ್ಟುಕೊಳ್ಳುವ ಕಪ್ಪು ಎರೆ ಮಣ್ಣು, ಹತ್ತಿ, ಕಬ್ಬು, ಬೇಳೆಕಾಳುಗಳು, ಸೋಯಾಬೀನ್ ಮತ್ತು ಗೋಧಿಗೆ ಸೂಕ್ತ.',
    descHi: 'नमी रोकने वाली गहरी चिकनी मिट्टी (रेगुर); कपास, गन्ना, दालें, सोयाबीन व गेहूं के लिए उपयुक्त।'
  },
  {
    id: 'red',
    nameEn: 'Red Soil',
    nameKn: 'ಕೆಂಪು ಮಣ್ಣು',
    nameHi: 'लाल मिट्टी',
    descEn: 'Porous friable loam rich in iron oxide, ideal for ragi, groundnut, maize, millets, and vegetables.',
    descKn: 'ಕಬ್ಬಿಣಾಂಶ ಭರಿತ ಸಡಿಲ ಕೆಂಪು ಮಣ್ಣು, ರಾಗಿ, ಕಡಲೆಕಾಯಿ, ಮೆಕ್ಕೆಜೋಳ, ಸಿರಿಧಾನ್ಯಗಳು ಮತ್ತು ತರಕಾರಿಗಳಿಗೆ ಸೂಕ್ತ.',
    descHi: 'लौह ऑक्साइड युक्त भुरभुरी दोमट मिट्टी; रागी, मूंगफली, मक्का, बाजरा और सब्जियों के लिए उपयुक्त।'
  },
  {
    id: 'laterite',
    nameEn: 'Laterite Soil',
    nameKn: 'ಜಂಬಿಟ್ಟಿಗೆ ಮಣ್ಣು',
    nameHi: 'लैटेराइट मिट्टी',
    descEn: 'Leached acidic soil of high rainfall tracts, ideal for cashew, coffee, arecanut, coconut, and ragi.',
    descKn: 'ಹೆಚ್ಚು ಮಳೆಯಾಗುವ ಮಲೆನಾಡು ಮತ್ತು ಕರಾವಳಿಯ ಜಂಬಿಟ್ಟಿಗೆ ಮಣ್ಣು, ಗೋಡಂಬಿ, ಕಾಫಿ, ಅಡಿಕೆ ಮತ್ತು ತೆಂಗಿಗೆ ಸೂಕ್ತ.',
    descHi: 'अधिक वर्षा वाले क्षेत्रों की अम्लीय मिट्टी; काजू, कॉफी, सुपारी, नारियल और रागी के लिए उपयुक्त।'
  },
  {
    id: 'sandy',
    nameEn: 'Sandy Soil',
    nameKn: 'ಮರಳು ಮಣ್ಣು',
    nameHi: 'बलुई मिट्टी',
    descEn: 'Light textured well-drained soil with rapid drainage, ideal for groundnut, potato, watermelon, and onion.',
    descKn: 'ಉತ್ತಮ ನೀರು ಬಸಿದುಹೋಗುವ ಮರಳು ಮಣ್ಣು, ಕಡಲೆಕಾಯಿ, ಆಲೂಗಡ್ಡೆ, ಕಲ್ಲಂಗಡಿ ಮತ್ತು ಈರುಳ್ಳಿಗೆ ಸೂಕ್ತ.',
    descHi: 'हल्की व अच्छी जल निकासी वाली मिट्टी; मूंगफली, आलू, तरबूज और प्याज के लिए उपयुक्त।'
  },
  {
    id: 'clay',
    nameEn: 'Clay Soil',
    nameKn: 'ಜೇಡಿ ಮಣ್ಣು',
    nameHi: 'चिकनी मिट्टी',
    descEn: 'Heavy fine-textured soil with high water retention, ideal for wetland rice, pulses, and sugarcane.',
    descKn: 'ಹೆಚ್ಚು ನೀರು ಹಿಡಿದಿಟ್ಟುಕೊಳ್ಳುವ ಜೇಡಿ ಮಣ್ಣು, ಭತ್ತ, ದ್ವಿದಳ ಧಾನ್ಯಗಳು ಮತ್ತು ಕಬ್ಬಿಗೆ ಸೂಕ್ತ.',
    descHi: 'उच्च जल धारण क्षमता वाली भारी मिट्टी; धान, दलहन और गन्ने के लिए उपयुक्त।'
  },
  {
    id: 'loamy',
    nameEn: 'Loamy Soil',
    nameKn: 'ಲೋಮ ಮಣ್ಣು',
    nameHi: 'दोमट मिट्टी',
    descEn: 'Balanced mix of sand, silt and clay with high fertility and aeration, suitable for most crops.',
    descKn: 'ಮರಳು, ಹೂಳು ಮತ್ತು ಜೇಡಿಯ ಸಮತೋಲಿತ ಮಿಶ್ರಣ, ಹೆಚ್ಚಿನ ಎಲ್ಲಾ ಬೆಳೆಗಳಿಗೆ ಅತ್ಯುತ್ತಮ.',
    descHi: 'रेत, गाद व चिकनी मिट्टी का संतुलित मिश्रण; अधिकांश फसलों के लिए सर्वाधिक उपजाऊ।'
  },
  {
    id: 'silty',
    nameEn: 'Silty Soil',
    nameKn: 'ಹೂಳು ಮಣ್ಣು',
    nameHi: 'गाद मिट्टी',
    descEn: 'Smooth fertile soil with high moisture retention and fine particles, ideal for vegetables and cereals.',
    descKn: 'ಅತಿ ನಯವಾದ ಫಲವತ್ತಾದ ಹೂಳು ಮಣ್ಣು, ತರಕಾರಿಗಳು ಮತ್ತು ಧಾನ್ಯಗಳಿಗೆ ಸೂಕ್ತ.',
    descHi: 'उच्च नमी वाली बारीक उपजाऊ मिट्टी; सब्जियों और अनाज फसलों के लिए उपयुक्त।'
  }
];

function getEffectiveLang(lang) {
  if (lang === 'en' || lang === 'kn' || lang === 'hi') return lang;
  try {
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem('agrisahayak_lang');
      if (saved === 'kn' || saved === 'en' || saved === 'hi') return saved;
    }
  } catch (e) {}
  return 'en';
}

// Helper: Formats soil for SearchableSelect options
export function getSoilClassificationOptions(language) {
  const lang = getEffectiveLang(language);
  return SOIL_CLASSIFICATIONS.map(soil => ({
    id: soil.id,
    value: soil.id,
    nameEn: soil.nameEn,
    nameKn: soil.nameKn,
    nameHi: soil.nameHi,
    label: lang === 'kn' ? (soil.nameKn || soil.nameEn) : lang === 'hi' ? (soil.nameHi || soil.nameEn) : (soil.nameEn || soil.nameKn)
  }));
}

// Find soil classification by ID or English/Kannada/Hindi/Legacy name
export function findSoilClassification(idOrName) {
  if (!idOrName) return null;
  const lower = String(idOrName).trim().toLowerCase();
  return (
    SOIL_CLASSIFICATIONS.find(
      s =>
        s.id.toLowerCase() === lower ||
        s.nameEn.toLowerCase() === lower ||
        s.nameKn === idOrName.trim() ||
        s.nameHi === idOrName.trim() ||
        lower.includes(s.id.toLowerCase()) ||
        lower.includes(s.nameEn.toLowerCase()) ||
        s.nameEn.toLowerCase().includes(lower)
    ) || null
  );
}

// Helper: Formats soil for single-language display
export function formatSoilDisplay(soil, language) {
  if (!soil) return '';
  const lang = getEffectiveLang(language);
  let item = soil;
  if (typeof soil === 'string') {
    item = findSoilClassification(soil);
    if (!item) return soil;
  }
  if (lang === 'kn') return item.nameKn || item.kn || item.nameEn || item.en;
  if (lang === 'hi') return item.nameHi || item.hi || item.nameEn || item.en;
  return item.nameEn || item.en || item.nameKn || item.kn;
}
