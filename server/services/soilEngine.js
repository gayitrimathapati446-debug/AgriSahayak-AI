// Scientific Soil Health Analysis & Crop Suitability Engine (EN / KN / HI)

import { evaluateSoilCriticalAlerts } from './soilCriticalAdvisor.js';
import { getSiteConfig } from '../config.js';

export const SOIL_TYPES_CATALOG = [
  {
    id: 'alluvial',
    nameEn: 'Alluvial Soil',
    nameKn: 'ಮೆಕ್ಕಲು ಮಣ್ಣು',
    nameHi: 'जलोढ़ मिट्टी',
    descEn: 'Fertile river basin soil rich in potash and humus, ideal for paddy, wheat, sugarcane, and maize.',
    descKn: 'ನದಿ ಕಣಿವೆಯ ಫಲವತ್ತಾದ ಮಣ್ಣು, ಭತ್ತ, ಗೋಧಿ, ಕಬ್ಬು ಮತ್ತು ಮೆಕ್ಕೆಜೋಳಕ್ಕೆ ಅತ್ಯುತ್ತಮ.',
    descHi: 'पोटाश और ह्यूमस से भरपूर उपजाऊ नदी घाटी मिट्टी, धान, गेहूं, गन्ना और मक्का के लिए उत्तम।'
  },
  {
    id: 'black',
    nameEn: 'Black Soil',
    nameKn: 'ಕಪ್ಪು ಮಣ್ಣು',
    nameHi: 'काली मिट्टी (रेगुर)',
    descEn: 'Deep moisture-retentive clay soil (Regur), ideal for cotton, sugarcane, pulses, soybean, and wheat.',
    descKn: 'ತೇವಾಂಶ ಹಿಡಿದಿಟ್ಟುಕೊಳ್ಳುವ ಕಪ್ಪು ಎರೆ ಮಣ್ಣು, ಹತ್ತಿ, ಕಬ್ಬು, ಬೇಳೆಕಾಳುಗಳು, ಸೋಯಾಬೀನ್ ಮತ್ತು ಗೋಧಿಗೆ ಸೂಕ್ತ.',
    descHi: 'अधिक नमी धारण करने वाली गहरी रेगुर मिट्टी, कपास, गन्ना, दलहन, सोयाबीन और गेहूं के लिए उपयुक्त।'
  },
  {
    id: 'red',
    nameEn: 'Red Soil',
    nameKn: 'ಕೆಂಪು ಮಣ್ಣು',
    nameHi: 'लाल मिट्टी',
    descEn: 'Porous friable loam rich in iron oxide, ideal for ragi, groundnut, maize, millets, and vegetables.',
    descKn: 'ಕಬ್ಬಿಣಾಂಶ ಭರಿತ ಸಡಿಲ ಕೆಂಪು ಮಣ್ಣು, ರಾಗಿ, ಕಡಲೆಕಾಯಿ, ಮೆಕ್ಕೆಜೋಳ, ಸಿರಿಧಾನ್ಯಗಳು ಮತ್ತು ತರಕಾರಿಗಳಿಗೆ ಸೂಕ್ತ.',
    descHi: 'आयरन ऑक्साइड युक्त भुरभुरी दोमट मिट्टी, रागी, मूंगफली, मक्का, बाजरा और सब्जियों के लिए उपयुक्त।'
  },
  {
    id: 'laterite',
    nameEn: 'Laterite Soil',
    nameKn: 'ಜಂಬಿಟ್ಟಿಗೆ ಮಣ್ಣು',
    nameHi: 'लैटेराइट मिट्टी',
    descEn: 'Leached acidic soil of high rainfall tracts, ideal for cashew, coffee, arecanut, coconut, and ragi.',
    descKn: 'ಹೆಚ್ಚು ಮಳೆಯಾಗುವ ಮಲೆನಾಡು ಮತ್ತು ಕರಾವಳಿಯ ಜಂಬಿಟ್ಟಿಗೆ ಮಣ್ಣು, ಗೋಡಂಬಿ, ಕಾಫಿ, ಅಡಿಕೆ ಮತ್ತು ತೆಂಗಿಗೆ ಸೂಕ್ತ.',
    descHi: 'अधिक वर्षा वाले क्षेत्रों की अम्लीय मिट्टी, काजू, कॉफी, सुपारी, नारियल और रागी के लिए उपयुक्त।'
  },
  {
    id: 'sandy',
    nameEn: 'Sandy Soil',
    nameKn: 'ಮರಳು ಮಣ್ಣು',
    nameHi: 'बलुई मिट्टी',
    descEn: 'Light textured well-drained soil with rapid drainage, ideal for groundnut, potato, watermelon, and onion.',
    descKn: 'ಉತ್ತಮ ನೀರು ಬಸಿದುಹೋಗುವ ಮರಳು ಮಣ್ಣು, ಕಡಲೆಕಾಯಿ, ಆಲೂಗಡ್ಡೆ, ಕಲ್ಲಂಗಡಿ ಮತ್ತು ಈರುಳ್ಳಿಗೆ ಸೂಕ್ತ.',
    descHi: 'तेज जल निकासी वाली हल्की मिट्टी, मूंगफली, आलू, तरबूज और प्याज के लिए उपयुक्त।'
  },
  {
    id: 'clay',
    nameEn: 'Clay Soil',
    nameKn: 'ಜೇಡಿ ಮಣ್ಣು',
    nameHi: 'चिकनी मिट्टी',
    descEn: 'Heavy fine-textured soil with high water retention, ideal for wetland rice, pulses, and sugarcane.',
    descKn: 'ಹೆಚ್ಚು ನೀರು ಹಿಡಿದಿಟ್ಟುಕೊಳ್ಳುವ ಜೇಡಿ ಮಣ್ಣು, ಭತ್ತ, ದ್ವಿದಳ ಧಾನ್ಯಗಳು ಮತ್ತು ಕಬ್ಬಿಗೆ ಸೂಕ್ತ.',
    descHi: 'उच्च जल धारण क्षमता वाली भारी मिट्टी, धान, दलहन और गन्ने के लिए उपयुक्त।'
  },
  {
    id: 'loamy',
    nameEn: 'Loamy Soil',
    nameKn: 'ಲೋಮ ಮಣ್ಣು',
    nameHi: 'दोमट मिट्टी',
    descEn: 'Balanced mix of sand, silt and clay with high fertility and aeration, suitable for most crops.',
    descKn: 'ಮರಳು, ಹೂಳು ಮತ್ತು ಜೇಡಿಯ ಸಮತೋಲಿತ ಮಿಶ್ರಣ, ಹೆಚ್ಚಿನ ಎಲ್ಲಾ ಬೆಳೆಗಳಿಗೆ ಅತ್ಯುತ್ತಮ.',
    descHi: 'बालू, गाद और चिकनी मिट्टी का संतुलित मिश्रण, अधिकांश फसलों के लिए सर्वोत्तम।'
  },
  {
    id: 'silty',
    nameEn: 'Silty Soil',
    nameKn: 'ಹೂಳು ಮಣ್ಣು',
    nameHi: 'गाद युक्त मिट्टी',
    descEn: 'Smooth fertile soil with high moisture retention and fine particles, ideal for vegetables and cereals.',
    descKn: 'ಅತಿ ನಯವಾದ ಫಲವತ್ತಾದ ಹೂಳು ಮಣ್ಣು, ತರಕಾರಿಗಳು ಮತ್ತು ಧಾನ್ಯಗಳಿಗೆ ಸೂಕ್ತ.',
    descHi: 'उच्च नमी धारण क्षमता वाली महीन उपजाऊ मिट्टी, सब्जियों और अनाजों के लिए उपयुक्त।'
  }
];

export function resolveSoilType(inputSoil) {
  if (!inputSoil) return SOIL_TYPES_CATALOG[2]; // Default Red Soil
  const raw = String(inputSoil).trim();
  const s = raw.toLowerCase();
  const match = SOIL_TYPES_CATALOG.find(
    st =>
      st.id === s ||
      st.nameEn.toLowerCase() === s ||
      st.nameKn === raw ||
      new RegExp(`\\b${st.id}\\b`, 'i').test(s) ||
      s.includes(st.nameEn.toLowerCase())
  );
  if (match) return match;
  if (/\bloam\b/i.test(s)) return SOIL_TYPES_CATALOG.find(st => st.id === 'loamy');
  if (/\bsand\b/i.test(s)) return SOIL_TYPES_CATALOG.find(st => st.id === 'sandy');
  if (/\bsilt\b/i.test(s)) return SOIL_TYPES_CATALOG.find(st => st.id === 'silty');
  if (/\bregur\b/i.test(s)) return SOIL_TYPES_CATALOG.find(st => st.id === 'black');
  return {
    id: 'custom',
    nameEn: raw,
    nameKn: raw,
    descEn: 'Custom soil classification',
    descKn: 'ವಿಶಿಷ್ಟ ಮಣ್ಣಿನ ಮಾದರಿ'
  };
}

// Comprehensive Agronomic Crop Profiles (24 Crops Evaluated)
export const AGRONOMIC_CROPS = [
  {
    id: 'cotton',
    nameEn: 'Cotton',
    nameKn: 'ಹತ್ತಿ',
    categoryEn: 'Fiber & Commercial',
    categoryKn: 'ನಾರಿನ ಬೆಳೆ ಮತ್ತು ವಾಣಿಜ್ಯ',
    preferredSoilIds: ['black', 'alluvial', 'clay'],
    compatibleSoilIds: ['loamy', 'silty'],
    minPh: 6.0,
    maxPh: 8.5,
    minN: 80,
    minP: 40,
    minK: 40,
    ecTolerance: 2.5,
    waterRequirementEn: 'Medium (600 - 850 mm)',
    waterRequirementKn: 'ಮಧ್ಯಮ (600 - 850 ಮಿಮೀ)',
    reasonsEnTemplate: (ph, soil) =>
      `Thrives in moisture-retentive ${soil.nameEn}. Deep taproot system leverages soil moisture reserve. Soil reaction pH ${ph} ensures high quality fiber and boll retention.`,
    reasonsKnTemplate: (ph, soil) =>
      `${soil.nameKn}ದಲ್ಲಿ ಹತ್ತಿ ಬೆಳೆ ಅತ್ಯುತ್ತಮವಾಗಿ ಬೆಳೆಯುತ್ತದೆ. ತೇವಾಂಶ ಹಿಡಿದಿಟ್ಟುಕೊಳ್ಳುವ ಗುಣ ಮತ್ತು pH ${ph} ಕಾಯಿ ಕಟ್ಟಲು ಪೂರಕವಾಗಿದೆ.`
  },
  {
    id: 'sugarcane',
    nameEn: 'Sugarcane',
    nameKn: 'ಕಬ್ಬು',
    categoryEn: 'Commercial Cash Crop',
    categoryKn: 'ವಾಣಿಜ್ಯ ನಗದು ಬೆಳೆ',
    preferredSoilIds: ['black', 'alluvial', 'clay', 'loamy'],
    compatibleSoilIds: ['silty', 'red'],
    minPh: 6.0,
    maxPh: 8.2,
    minN: 150,
    minP: 60,
    minK: 80,
    ecTolerance: 2.2,
    waterRequirementEn: 'High (1500 - 2200 mm)',
    waterRequirementKn: 'ಹೆಚ್ಚು (1500 - 2200 ಮಿಮೀ)',
    reasonsEnTemplate: (ph, soil) =>
      `Optimal match for ${soil.nameEn}. High nutrient buffer and moisture capacity maximize cane tonnage and sucrose accumulation.`,
    reasonsKnTemplate: (ph, soil) =>
      `${soil.nameKn}ದಲ್ಲಿ ಕಬ್ಬಿನ ಇಳುವರಿ ಅತ್ಯುತ್ತಮವಾಗಿರುತ್ತದೆ. ಮಣ್ಣಿನ ತೇವಾಂಶ ಮತ್ತು ಪೋಷಕಾಂಶಗಳು ಸಕ್ಕರೆ ಅಂಶ ಹೆಚ್ಚಿಸಲು ಸಹಕಾರಿ.`
  },
  {
    id: 'rice',
    nameEn: 'Rice (Paddy)',
    nameKn: 'ಭತ್ತ',
    categoryEn: 'Cereals & Foodgrains',
    categoryKn: 'ಆಹಾರ ಧಾನ್ಯಗಳು',
    preferredSoilIds: ['alluvial', 'clay', 'loamy', 'silty'],
    compatibleSoilIds: ['red', 'black'],
    minPh: 5.5,
    maxPh: 7.5,
    minN: 80,
    minP: 40,
    minK: 40,
    ecTolerance: 1.5,
    waterRequirementEn: 'High (1200 - 1500 mm)',
    waterRequirementKn: 'ಹೆಚ್ಚು (1200 - 1500 ಮಿಮೀ)',
    reasonsEnTemplate: (ph, soil) =>
      `Excellent match for wetland cultivation in ${soil.nameEn}. Soil pH ${ph} supports active tillering and nutrient absorption.`,
    reasonsKnTemplate: (ph, soil) =>
      `${soil.nameKn}ದಲ್ಲಿ ಭತ್ತದ ನಾಟಿ ಮತ್ತು ನೀರಿನ ಹಿಡಿದಿಡುವಿಕೆ ಅತ್ಯುತ್ತಮವಾಗಿರುತ್ತದೆ. ಪ್ರಸ್ತುತ pH ${ph} ಸಾರಜನಕ ಹೀರಿಕೆಗೆ ಸೂಕ್ತವಾಗಿದೆ.`
  },
  {
    id: 'ragi',
    nameEn: 'Ragi (Finger Millet)',
    nameKn: 'ರಾಗಿ',
    categoryEn: 'Nutri-Cereals / Millets',
    categoryKn: 'ಸಿರಿಧಾನ್ಯ / ರಾಗಿ',
    preferredSoilIds: ['red', 'laterite', 'sandy', 'loamy'],
    compatibleSoilIds: ['silty', 'alluvial'],
    minPh: 5.0,
    maxPh: 7.5,
    minN: 40,
    minP: 20,
    minK: 20,
    ecTolerance: 1.8,
    waterRequirementEn: 'Low (300 - 450 mm)',
    waterRequirementKn: 'ಕಡಿಮೆ (300 - 450 ಮಿಮೀ)',
    reasonsEnTemplate: (ph, soil) =>
      `Well-suited to porous ${soil.nameEn}. High drought tolerance and low nutrient requirement guarantee assured yield.`,
    reasonsKnTemplate: (ph, soil) =>
      `${soil.nameKn}ದಲ್ಲಿ ರಾಗಿ ಬೆಳೆ ಅತ್ಯುತ್ತಮ ಇಳುವರಿ ನೀಡುತ್ತದೆ. ಬರ ನಿರೋಧಕತೆ ಮತ್ತು ಕಡಿಮೆ ರಸಗೊಬ್ಬರ ಬೇಡಿಕೆಯಿಂದ ಖಚಿತ ಲಾಭ.`
  },
  {
    id: 'groundnut',
    nameEn: 'Groundnut',
    nameKn: 'ಕಡಲೆಕಾಯಿ',
    categoryEn: 'Oilseeds & Legumes',
    categoryKn: 'ಎಣ್ಣೆಕಾಳು ಮತ್ತು ದ್ವಿದಳ ಧಾನ್ಯ',
    preferredSoilIds: ['red', 'sandy', 'loamy'],
    compatibleSoilIds: ['alluvial', 'laterite'],
    minPh: 6.0,
    maxPh: 7.5,
    minN: 20,
    minP: 40,
    minK: 40,
    ecTolerance: 1.2,
    waterRequirementEn: 'Low-Medium (400 - 600 mm)',
    waterRequirementKn: 'ಕಡಿಮೆ-ಮಧ್ಯಮ (400 - 600 ಮಿಮೀ)',
    reasonsEnTemplate: (ph, soil) =>
      `Friable aerated texture of ${soil.nameEn} enables rapid peg penetration and uninhibited pod formation.`,
    reasonsKnTemplate: (ph, soil) =>
      `${soil.nameKn}ದ ಸಡಿಲ ರಚನೆಯು ಕಡಲೆಕಾಯಿ ಕಾಯಿ ಕಟ್ಟಲು (Pegging) ಮತ್ತು ಗಿಣ್ಣುಗಳು ಬೆಳೆಯಲು ಅತ್ಯಂತ ಅನುಕೂಲಕರವಾಗಿದೆ.`
  },
  {
    id: 'maize',
    nameEn: 'Maize',
    nameKn: 'ಮೆಕ್ಕೆಜೋಳ',
    categoryEn: 'Cereals & Coarse Grains',
    categoryKn: 'ಧಾನ್ಯ ಬೆಳೆಗಳು',
    preferredSoilIds: ['red', 'alluvial', 'loamy', 'black'],
    compatibleSoilIds: ['silty', 'clay'],
    minPh: 5.8,
    maxPh: 7.8,
    minN: 90,
    minP: 45,
    minK: 40,
    ecTolerance: 1.6,
    waterRequirementEn: 'Medium (500 - 700 mm)',
    waterRequirementKn: 'ಮಧ್ಯಮ (500 - 700 ಮಿಮೀ)',
    reasonsEnTemplate: (ph, soil) =>
      `High vegetative vigor in ${soil.nameEn}. Fast 95-day cycle makes optimal use of soil phosphorus reserves.`,
    reasonsKnTemplate: (ph, soil) =>
      `${soil.nameKn}ದಲ್ಲಿ ಮೆಕ್ಕೆಜೋಳವು ಶೀಘ್ರವಾಗಿ ಬೆಳೆಯುತ್ತದೆ. ಮಣ್ಣಿನ ಫಲವತ್ತತೆಯು ದಪ್ಪ ತೆನೆ ಮೂಡಲು ಸಹಕಾರಿ.`
  },
  {
    id: 'wheat',
    nameEn: 'Wheat',
    nameKn: 'ಗೋಧಿ',
    categoryEn: 'Cereals & Foodgrains',
    categoryKn: 'ಆಹಾರ ಧಾನ್ಯಗಳು',
    preferredSoilIds: ['alluvial', 'black', 'loamy', 'silty'],
    compatibleSoilIds: ['clay', 'red'],
    minPh: 6.0,
    maxPh: 8.0,
    minN: 100,
    minP: 50,
    minK: 40,
    ecTolerance: 2.0,
    waterRequirementEn: 'Medium (450 - 600 mm)',
    waterRequirementKn: 'ಮಧ್ಯಮ (450 - 600 ಮಿಮೀ)',
    reasonsEnTemplate: (ph, soil) =>
      `Superior tillering and grain weight in fertile ${soil.nameEn}. Balanced pH ${ph} enhances nitrogen conversion.`,
    reasonsKnTemplate: (ph, soil) =>
      `${soil.nameKn}ದಲ್ಲಿ ಗೋಧಿ ಬೆಳೆಯು ಉತ್ತಮ ತೆನೆ ಮತ್ತು ಕಾಳು ತುಂಬಿಕೊಳ್ಳುವಿಕೆಯನ್ನು ಪ್ರದರ್ಶಿಸುತ್ತದೆ.`
  },
  {
    id: 'soybean',
    nameEn: 'Soybean',
    nameKn: 'ಸೋಯಾಬೀನ್',
    categoryEn: 'Oilseeds & Pulses',
    categoryKn: 'ಎಣ್ಣೆಕಾಳು ಮತ್ತು ಕಾಳುಗಳು',
    preferredSoilIds: ['black', 'alluvial', 'loamy'],
    compatibleSoilIds: ['clay', 'red'],
    minPh: 6.0,
    maxPh: 7.5,
    minN: 30,
    minP: 60,
    minK: 40,
    ecTolerance: 1.5,
    waterRequirementEn: 'Medium (450 - 650 mm)',
    waterRequirementKn: 'ಮಧ್ಯಮ (450 - 650 ಮಿಮೀ)',
    reasonsEnTemplate: (ph, soil) =>
      `Biological nitrogen fixation thrives in ${soil.nameEn}. Moisture retention provides reliable buffer during flowering.`,
    reasonsKnTemplate: (ph, soil) =>
      `${soil.nameKn}ದಲ್ಲಿ ಸೋಯಾಬೀನ್ ಬೇರಿನ ಗಂಟುಗಳು ಉತ್ತಮ ಸಾರಜನಕ ಸ್ಥಿರೀಕರಣ ಮಾಡುತ್ತವೆ.`
  },
  {
    id: 'gram',
    nameEn: 'Gram / Chickpea',
    nameKn: 'ಕಡಲೆ',
    categoryEn: 'Pulses & Legumes',
    categoryKn: 'ದ್ವಿದಳ ಧಾನ್ಯಗಳು',
    preferredSoilIds: ['black', 'loamy', 'alluvial'],
    compatibleSoilIds: ['red', 'silty'],
    minPh: 6.0,
    maxPh: 8.0,
    minN: 20,
    minP: 40,
    minK: 20,
    ecTolerance: 1.4,
    waterRequirementEn: 'Low (250 - 400 mm)',
    waterRequirementKn: 'ಕಡಿಮೆ (250 - 400 ಮಿಮೀ)',
    reasonsEnTemplate: (ph, soil) =>
      `Utilizes residual moisture in ${soil.nameEn}. Low fertilizer inputs yield high economic returns.`,
    reasonsKnTemplate: (ph, soil) =>
      `${soil.nameKn}ದಲ್ಲಿ ಉಳಿಯುವ ತೇವಾಂಶದಿಂದ ಕಡಲೆ ಬೆಳೆ ಉತ್ತಮವಾಗಿ ಬರುತ್ತದೆ.`
  },
  {
    id: 'tomato',
    nameEn: 'Tomato',
    nameKn: 'ಟೊಮೇಟೊ',
    categoryEn: 'Vegetables & Horticulture',
    categoryKn: 'ತರಕಾರಿ ಬೆಳೆಗಳು',
    preferredSoilIds: ['red', 'loamy', 'silty', 'alluvial'],
    compatibleSoilIds: ['black', 'sandy'],
    minPh: 6.0,
    maxPh: 7.2,
    minN: 100,
    minP: 60,
    minK: 80,
    ecTolerance: 1.3,
    waterRequirementEn: 'Medium (500 - 700 mm)',
    waterRequirementKn: 'ಮಧ್ಯಮ (500 - 700 ಮಿಮೀ)',
    reasonsEnTemplate: (ph, soil) =>
      `Well-drained ${soil.nameEn} with balanced pH ${ph} ensures firm fruit quality and reduces fungal diseases.`,
    reasonsKnTemplate: (ph, soil) =>
      `${soil.nameKn}ದ ಉತ್ತಮ ಬಸಿಗಾಲುವೆ ಮತ್ತು ಸಮತೋಲಿತ pH ${ph} ಟೊಮೇಟೊ ಹಣ್ಣುಗಳ ಗುಣಮಟ್ಟ ಹೆಚ್ಚಿಸುತ್ತದೆ.`
  },
  {
    id: 'potato',
    nameEn: 'Potato',
    nameKn: 'ಆಲೂಗಡ್ಡೆ',
    categoryEn: 'Vegetables & Tubers',
    categoryKn: 'ಗಡ್ಡೆ ತರಕಾರಿಗಳು',
    preferredSoilIds: ['sandy', 'loamy', 'alluvial', 'silty'],
    compatibleSoilIds: ['red'],
    minPh: 5.2,
    maxPh: 6.8,
    minN: 120,
    minP: 60,
    minK: 100,
    ecTolerance: 1.3,
    waterRequirementEn: 'Medium (500 - 700 mm)',
    waterRequirementKn: 'ಮಧ್ಯಮ (500 - 700 ಮಿಮೀ)',
    reasonsEnTemplate: (ph, soil) =>
      `Loose friable structure of ${soil.nameEn} supports uniform tuber development without skin scab.`,
    reasonsKnTemplate: (ph, soil) =>
      `${soil.nameKn}ದ ಸಡಿಲ ಮಣ್ಣಿನಲ್ಲಿ ಆಲೂಗಡ್ಡೆ ಗಡ್ಡೆಗಳು ಏಕರೂಪವಾಗಿ ಬೆಳೆಯುತ್ತವೆ.`
  },
  {
    id: 'onion',
    nameEn: 'Onion',
    nameKn: 'ಈರುಳ್ಳಿ',
    categoryEn: 'Vegetables & Cash',
    categoryKn: 'ವಾಣಿಜ್ಯ ತರಕಾರಿಗಳು',
    preferredSoilIds: ['loamy', 'alluvial', 'red', 'sandy'],
    compatibleSoilIds: ['silty', 'black'],
    minPh: 6.0,
    maxPh: 7.5,
    minN: 80,
    minP: 50,
    minK: 60,
    ecTolerance: 1.4,
    waterRequirementEn: 'Medium (350 - 550 mm)',
    waterRequirementKn: 'ಮಧ್ಯಮ (350 - 550 ಮಿಮೀ)',
    reasonsEnTemplate: (ph, soil) =>
      `Light loam in ${soil.nameEn} prevents bulb rotting and improves bulb size and storage life.`,
    reasonsKnTemplate: (ph, soil) =>
      `${soil.nameKn}ದಲ್ಲಿ ಈರುಳ್ಳಿ ಗಡ್ಡೆಗಳು ಗಟ್ಟಿಯಾಗಿ ಬೆಳೆಯುತ್ತವೆ ಮತ್ತು ದೀರ್ಘಕಾಲ ಸಂಗ್ರಹಕ್ಕೆ ಸೂಕ್ತ.`
  },
  {
    id: 'turmeric',
    nameEn: 'Turmeric',
    nameKn: 'ಅರಿಶಿನ',
    categoryEn: 'Spices & Cash Crop',
    categoryKn: 'ಮಸಾಲೆ ಬೆಳೆ',
    preferredSoilIds: ['loamy', 'alluvial', 'red', 'silty'],
    compatibleSoilIds: ['clay', 'black'],
    minPh: 6.0,
    maxPh: 7.5,
    minN: 60,
    minP: 50,
    minK: 90,
    ecTolerance: 1.4,
    waterRequirementEn: 'Medium-High (800 - 1200 mm)',
    waterRequirementKn: 'ಮಧ್ಯಮ-ಹೆಚ್ಚು (800 - 1200 ಮಿಮೀ)',
    reasonsEnTemplate: (ph, soil) =>
      `Aerated ${soil.nameEn} promotes thick rhizome branching and high curcumin concentration.`,
    reasonsKnTemplate: (ph, soil) =>
      `${soil.nameKn}ದಲ್ಲಿ ಅರಿಶಿನದ ಕೊಂಬುಗಳು ದಪ್ಪವಾಗಿ ಬೆಳೆಯುತ್ತವೆ ಮತ್ತು ಗುಣಮಟ್ಟ ಹೆಚ್ಚಾಗುತ್ತದೆ.`
  },
  {
    id: 'chilli',
    nameEn: 'Chilli',
    nameKn: 'ಮೆಣಸಿನಕಾಯಿ',
    categoryEn: 'Spices & Cash Crop',
    categoryKn: 'ಮಸಾಲೆ ಮತ್ತು ವಾಣಿಜ್ಯ ಬೆಳೆ',
    preferredSoilIds: ['red', 'black', 'loamy', 'sandy'],
    compatibleSoilIds: ['silty', 'alluvial'],
    minPh: 6.0,
    maxPh: 7.5,
    minN: 80,
    minP: 40,
    minK: 50,
    ecTolerance: 1.5,
    waterRequirementEn: 'Medium (500 - 750 mm)',
    waterRequirementKn: 'ಮಧ್ಯಮ (500 - 750 ಮಿಮೀ)',
    reasonsEnTemplate: (ph, soil) =>
      `Deep friable ${soil.nameEn} supports prolific flowering and rich capsaicin content.`,
    reasonsKnTemplate: (ph, soil) =>
      `${soil.nameKn}ದಲ್ಲಿ ಮೆಣಸಿನಕಾಯಿ ಗಿಡಗಳು ಅಧಿಕ ಹೂವು ಮತ್ತು ಕಾಯಿ ಬಿಡುತ್ತವೆ.`
  },
  {
    id: 'mustard',
    nameEn: 'Mustard',
    nameKn: 'ಸಾಸಿವೆ',
    categoryEn: 'Oilseeds',
    categoryKn: 'ಎಣ್ಣೆಕಾಳು ಬೆಳೆ',
    preferredSoilIds: ['alluvial', 'loamy', 'silty', 'sandy'],
    compatibleSoilIds: ['black', 'red'],
    minPh: 6.0,
    maxPh: 8.0,
    minN: 60,
    minP: 30,
    minK: 20,
    ecTolerance: 2.0,
    waterRequirementEn: 'Low (250 - 400 mm)',
    waterRequirementKn: 'ಕಡಿಮೆ (250 - 400 ಮಿಮೀ)',
    reasonsEnTemplate: (ph, soil) =>
      `Requires minimal water on fertile ${soil.nameEn}; thrives on winter residual moisture.`,
    reasonsKnTemplate: (ph, soil) =>
      `${soil.nameKn}ದಲ್ಲಿ ಕಡಿಮೆ ನೀರಿನಲ್ಲಿ ಸಮೃದ್ಧ ಸಾಸಿವೆ ಇಳುವರಿ ದೊರೆಯುತ್ತದೆ.`
  },
  {
    id: 'sunflower',
    nameEn: 'Sunflower',
    nameKn: 'ಸೂರ್ಯಕಾಂತಿ',
    categoryEn: 'Oilseeds',
    categoryKn: 'ಎಣ್ಣೆಕಾಳು ಬೆಳೆ',
    preferredSoilIds: ['black', 'alluvial', 'red', 'loamy'],
    compatibleSoilIds: ['clay', 'silty'],
    minPh: 6.0,
    maxPh: 8.0,
    minN: 60,
    minP: 40,
    minK: 30,
    ecTolerance: 1.8,
    waterRequirementEn: 'Medium (400 - 600 mm)',
    waterRequirementKn: 'ಮಧ್ಯಮ (400 - 600 ಮಿಮೀ)',
    reasonsEnTemplate: (ph, soil) =>
      `Deep taproots in ${soil.nameEn} withstand drought spells and deliver high seed oil content.`,
    reasonsKnTemplate: (ph, soil) =>
      `${soil.nameKn}ದಲ್ಲಿ ಸೂರ್ಯಕಾಂತಿ ಹೂವುಗಳು ದೊಡ್ಡದಾಗಿ ಮೂಡಿ ಎಣ್ಣೆ ಅಂಶ ಹೆಚ್ಚುತ್ತದೆ.`
  },
  {
    id: 'pulses',
    nameEn: 'Pulses / Green Gram',
    nameKn: 'ಹೆಸರುಕಾಳು / ದ್ವಿದಳ ಧಾನ್ಯ',
    categoryEn: 'Pulses & Legumes',
    categoryKn: 'ದ್ವಿದಳ ಧಾನ್ಯಗಳು',
    preferredSoilIds: ['red', 'black', 'loamy', 'alluvial'],
    compatibleSoilIds: ['silty', 'sandy'],
    minPh: 6.0,
    maxPh: 7.5,
    minN: 20,
    minP: 40,
    minK: 20,
    ecTolerance: 1.2,
    waterRequirementEn: 'Low (300 - 450 mm)',
    waterRequirementKn: 'ಕಡಿಮೆ (300 - 450 ಮಿಮೀ)',
    reasonsEnTemplate: (ph, soil) =>
      `Quick 65-day short duration crop in ${soil.nameEn} fixes soil nitrogen and enriches farmland.`,
    reasonsKnTemplate: (ph, soil) =>
      `${soil.nameKn}ದಲ್ಲಿ ಅಲ್ಪಾವಧಿ ದ್ವಿದಳ ಧಾನ್ಯಗಳು ಮಣ್ಣಿನ ಫಲವತ್ತತೆ ಸುಧಾರಿಸುತ್ತವೆ.`
  },
  {
    id: 'banana',
    nameEn: 'Banana',
    nameKn: 'ಬಾಳೆಹಣ್ಣು',
    categoryEn: 'Horticultural Fruits',
    categoryKn: 'ಹಣ್ಣಿನ ಬೆಳೆ',
    preferredSoilIds: ['alluvial', 'clay', 'loamy', 'black'],
    compatibleSoilIds: ['red', 'silty'],
    minPh: 6.0,
    maxPh: 7.8,
    minN: 150,
    minP: 50,
    minK: 200,
    ecTolerance: 1.4,
    waterRequirementEn: 'High (1800 - 2400 mm)',
    waterRequirementKn: 'ಹೆಚ್ಚು (1800 - 2400 ಮಿಮೀ)',
    reasonsEnTemplate: (ph, soil) =>
      `High potash uptake in ${soil.nameEn} ensures massive bunches and high sweetness index.`,
    reasonsKnTemplate: (ph, soil) =>
      `${soil.nameKn}ದಲ್ಲಿ ಬಾಳೆ ಗೊನೆಗಳು ತೂಕವಾಗಿ ಬೆಳೆಯುತ್ತವೆ ಮತ್ತು ಪೊಟ್ಯಾಷ್ ಲಭ್ಯತೆ ಸಹಕಾರಿ.`
  },
  {
    id: 'coffee',
    nameEn: 'Coffee',
    nameKn: 'ಕಾಫಿ',
    categoryEn: 'Plantation Crops',
    categoryKn: 'ತೋಟಗಾರಿಕಾ ಬೆಳೆ',
    preferredSoilIds: ['laterite', 'red'],
    compatibleSoilIds: ['loamy'],
    minPh: 5.0,
    maxPh: 6.5,
    minN: 80,
    minP: 40,
    minK: 60,
    ecTolerance: 1.2,
    waterRequirementEn: 'High (1500 - 2500 mm)',
    waterRequirementKn: 'ಹೆಚ್ಚು (1500 - 2500 ಮಿಮೀ)',
    reasonsEnTemplate: (ph, soil) =>
      `Acidic humus-rich ${soil.nameEn} in hill terrain provides ideal micro-environment for premium bean aroma.`,
    reasonsKnTemplate: (ph, soil) =>
      `${soil.nameKn}ದ ಆಮ್ಲೀಯ ಫಲವತ್ತತೆಯು ಮಲೆನಾಡಿನ ಕಾಫಿ ಗಿಡಗಳ ಸಮೃದ್ಧ ಬೆಳವಣಿಗೆಗೆ ಸೂಕ್ತ.`
  },
  {
    id: 'cashew',
    nameEn: 'Cashew',
    nameKn: 'ಗೋಡಂಬಿ',
    categoryEn: 'Plantation & Nuts',
    categoryKn: 'ತೋಟಗಾರಿಕಾ ಬೆಳೆ',
    preferredSoilIds: ['laterite', 'sandy', 'red'],
    compatibleSoilIds: ['loamy'],
    minPh: 5.0,
    maxPh: 7.0,
    minN: 40,
    minP: 20,
    minK: 30,
    ecTolerance: 1.8,
    waterRequirementEn: 'Low-Medium (600 - 1000 mm)',
    waterRequirementKn: 'ಕಡಿಮೆ-ಮಧ್ಯಮ (600 - 1000 ಮಿಮೀ)',
    reasonsEnTemplate: (ph, soil) =>
      `Thrives in porous ${soil.nameEn} on undulating terrain with outstanding drought resilience.`,
    reasonsKnTemplate: (ph, soil) =>
      `${soil.nameKn}ದ ಕರಾವಳಿ ಮತ್ತು ಮಲೆನಾಡು ಪ್ರದೇಶಗಳಲ್ಲಿ ಗೋಡಂಬಿ ಅತ್ಯುತ್ತಮ ಇಳುವರಿ ನೀಡುತ್ತದೆ.`
  },
  {
    id: 'arecanut',
    nameEn: 'Arecanut',
    nameKn: 'ಅಡಿಕೆ',
    categoryEn: 'Plantation Crops',
    categoryKn: 'ತೋಟಗಾರಿಕಾ ಬೆಳೆ',
    preferredSoilIds: ['laterite', 'red', 'alluvial', 'clay'],
    compatibleSoilIds: ['loamy'],
    minPh: 5.5,
    maxPh: 7.2,
    minN: 100,
    minP: 40,
    minK: 140,
    ecTolerance: 1.4,
    waterRequirementEn: 'High (1500 - 2200 mm)',
    waterRequirementKn: 'ಹೆಚ್ಚು (1500 - 2200 ಮಿಮೀ)',
    reasonsEnTemplate: (ph, soil) =>
      `Deep well-drained ${soil.nameEn} supports long productive palm life and high nut weight.`,
    reasonsKnTemplate: (ph, soil) =>
      `${soil.nameKn}ದಲ್ಲಿ ಅಡಿಕೆ ತೋಟಗಳು ಸಮೃದ್ಧವಾಗಿ ಬೆಳೆದು ಉತ್ತಮ ಕೊಳೆ ರೋಗ ನಿರೋಧಕತೆ ತೋರುತ್ತವೆ.`
  },
  {
    id: 'coconut',
    nameEn: 'Coconut',
    nameKn: 'ತೆಂಗಿನಕಾಯಿ',
    categoryEn: 'Plantation Crops',
    categoryKn: 'ತೋಟಗಾರಿಕಾ ಬೆಳೆ',
    preferredSoilIds: ['alluvial', 'red', 'sandy', 'laterite'],
    compatibleSoilIds: ['loamy', 'black'],
    minPh: 5.5,
    maxPh: 8.0,
    minN: 80,
    minP: 40,
    minK: 120,
    ecTolerance: 2.2,
    waterRequirementEn: 'High (1200 - 2000 mm)',
    waterRequirementKn: 'ಹೆಚ್ಚು (1200 - 2000 ಮಿಮೀ)',
    reasonsEnTemplate: (ph, soil) =>
      `High salt tolerance in coastal and inland ${soil.nameEn}. Potash reserves boost copra and water content.`,
    reasonsKnTemplate: (ph, soil) =>
      `${soil.nameKn}ದಲ್ಲಿ ತೆಂಗಿನ ಮರಗಳು ದೃಢವಾಗಿ ಬೆಳೆಯುತ್ತವೆ ಮತ್ತು ಅಧಿಕ ಕಾಯಿ ನೀಡುತ್ತವೆ.`
  },
  {
    id: 'ginger',
    nameEn: 'Ginger',
    nameKn: 'ಶುಂಠಿ',
    categoryEn: 'Spices & Tubers',
    categoryKn: 'ಮಸಾಲೆ ಬೆಳೆ',
    preferredSoilIds: ['red', 'loamy', 'laterite', 'alluvial'],
    compatibleSoilIds: ['silty'],
    minPh: 5.5,
    maxPh: 6.8,
    minN: 80,
    minP: 50,
    minK: 80,
    ecTolerance: 1.2,
    waterRequirementEn: 'Medium-High (1200 - 1800 mm)',
    waterRequirementKn: 'ಮಧ್ಯಮ-ಹೆಚ್ಚು (1200 - 1800 ಮಿಮೀ)',
    reasonsEnTemplate: (ph, soil) =>
      `Friable humus-rich ${soil.nameEn} prevents rhizome soft-rot and increases essential oils.`,
    reasonsKnTemplate: (ph, soil) =>
      `${soil.nameKn}ದಲ್ಲಿ ಶುಂಠಿ ಗಡ್ಡೆಗಳು ದಪ್ಪವಾಗಿ ಬೆಳೆಯುತ್ತವೆ ಮತ್ತು ಕೊಳೆತ ರೋಗ ತಡೆಯುತ್ತದೆ.`
  },
  {
    id: 'garlic',
    nameEn: 'Garlic',
    nameKn: 'ಬೆಳ್ಳುಳ್ಳಿ',
    categoryEn: 'Spices & Horticulture',
    categoryKn: 'ಮಸಾಲೆ ಬೆಳೆ',
    preferredSoilIds: ['loamy', 'alluvial', 'red', 'sandy'],
    compatibleSoilIds: ['silty', 'black'],
    minPh: 6.0,
    maxPh: 7.5,
    minN: 70,
    minP: 40,
    minK: 50,
    ecTolerance: 1.3,
    waterRequirementEn: 'Medium (350 - 500 mm)',
    waterRequirementKn: 'ಮಧ್ಯಮ (350 - 500 ಮಿಮೀ)',
    reasonsEnTemplate: (ph, soil) =>
      `Loose aerated ${soil.nameEn} facilitates uniform clove enlargement and pungency.`,
    reasonsKnTemplate: (ph, soil) =>
      `${soil.nameKn}ದಲ್ಲಿ ಬೆಳ್ಳುಳ್ಳಿ ಎಸಳುಗಳು ಬಿಗಿಯಾಗಿ ಕಟ್ಟಿ ಉತ್ತಮ ಮಾರುಕಟ್ಟೆ ಮೌಲ್ಯ ಪಡೆಯುತ್ತವೆ.`
  }
];

function parseBoundedSoilNum(val, fallback, min = 0, max = 10000) {
  if (val === null || val === undefined || val === '') return fallback;
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

// Perform Comprehensive Soil Health & Suitability Evaluation
export function calculateSoilHealth(params = {}) {
  const {
    soilType = 'red',
    ph = 6.5,
    nitrogen = 280,
    phosphorus = 24,
    potassium = 190,
    organicCarbon = 0.55,
    electricalConductivity = 0.6,
    soilMoisture = 35,
    location = {},
    farmerName = '',
    isLaboratoryVerified = false,
    testType = 'estimate',
    labName = ''
  } = params || {};

  const safeLoc = location && typeof location === 'object' ? location : {};
  const siteCfg = getSiteConfig();

  const phVal = Number(parseBoundedSoilNum(ph, 6.5, 0, 14).toFixed(2));
  const nVal = Number(parseBoundedSoilNum(nitrogen, 280, 0, 5000).toFixed(1));
  const pVal = Number(parseBoundedSoilNum(phosphorus, 24, 0, 1000).toFixed(1));
  const kVal = Number(parseBoundedSoilNum(potassium, 190, 0, 5000).toFixed(1));
  const ocVal = Number(parseBoundedSoilNum(organicCarbon, 0.55, 0, 15).toFixed(2));
  const ecVal = Number(parseBoundedSoilNum(electricalConductivity, 0.6, 0, 30).toFixed(2));
  const moistureVal = Number(parseBoundedSoilNum(soilMoisture, 35, 0, 100).toFixed(1));
  const isLabVerified = Boolean(isLaboratoryVerified || testType === 'laboratory');

  const soilObj = resolveSoilType(soilType);

  // 1. pH Interpretation (aligned strictly with criticalAlertAdvisor: <5.5 critical acidic, >=8.5 critical alkaline)
  let phCategory = 'Neutral (Ideal)';
  let phCategoryKn = 'ತಟಸ್ಥ (ಅತ್ಯುತ್ತಮ)';
  let phCategoryHi = 'तटस्थ (उत्तम)';
  let phAdviceEn = 'Soil pH is well-balanced for broad nutrient availability and microbial health.';
  let phAdviceKn = 'ಮಣ್ಣಿನ pH ಸಮತೋಲಿತವಾಗಿದ್ದು ಎಲ್ಲಾ ಪೋಷಕಾಂಶಗಳ ಹೀರಿಕೆಗೆ ಅತ್ಯುತ್ತಮವಾಗಿದೆ.';
  let phAdviceHi = 'मिट्टी का pH संतुलित है और सभी पोषक तत्वों के अवशोषण के लिए उत्तम है।';
  let phScore = 20;

  if (phVal < 5.5) {
    phCategory = 'Strongly Acidic';
    phCategoryKn = 'ತೀವ್ರ ಆಮ್ಲೀಯ (Acidic)';
    phCategoryHi = 'अत्यधिक अम्लीय';
    phAdviceEn = 'Soil is strongly acidic. Apply Agricultural Lime (CaCO3) @ 350-450 kg/acre to reduce toxic aluminum and unlock phosphorus.';
    phAdviceKn = 'ಮಣ್ಣು ತೀವ್ರ ಆಮ್ಲೀಯವಾಗಿದೆ. ಆಮ್ಲೀಯತೆ ಕಡಿಮೆ ಮಾಡಲು ಪ್ರತಿ ಎಕರೆಗೆ 350-450 ಕೆಜಿ ಕೃಷಿ ಸುಣ್ಣ (ಲೈಮ್) ಬೆರೆಸಿ.';
    phAdviceHi = 'मिट्टी अत्यधिक अम्लीय है। प्रति एकड़ 350-450 किग्रा कृषि चूना (CaCO3) मिलाएं।';
    phScore = 6;
  } else if (phVal < 6.5) {
    phCategory = 'Slightly Acidic';
    phCategoryKn = 'ಸ್ವಲ್ಪ ಆಮ್ಲೀಯ';
    phCategoryHi = 'हल्की अम्लीय';
    phAdviceEn = 'Soil is mildly acidic. Suitable for most crops; apply Dolomite/Lime @ 150-200 kg/acre if cultivating sensitive pulses.';
    phAdviceKn = 'ಮಣ್ಣು ಸ್ವಲ್ಪ ಆಮ್ಲೀಯವಾಗಿದೆ. ಹೆಚ್ಚಿನ ಬೆಳೆಗಳಿಗೆ ಸೂಕ್ತ; ದ್ವಿದಳ ಧಾನ್ಯಗಳಿಗೆ 150-200 ಕೆಜಿ/ಎಕರೆ ಸುಣ್ಣ ಬಳಸಿ.';
    phAdviceHi = 'मिट्टी हल्की अम्लीय है। दलहन फसलों के लिए 150-200 किग्रा/एकड़ चूना मिलाएं।';
    phScore = 16;
  } else if (phVal <= 7.5) {
    phCategory = 'Neutral (Ideal)';
    phCategoryKn = 'ತಟಸ್ಥ (ಅತ್ಯುತ್ತಮ)';
    phCategoryHi = 'तटस्थ (उत्तम)';
    phAdviceEn = 'Soil reaction is ideal (6.5 - 7.5). Optimal macro and micro nutrient uptake guaranteed.';
    phAdviceKn = 'ಮಣ್ಣಿನ pH ಸಮತೋಲಿತವಾಗಿದ್ದು ಎಲ್ಲಾ ಪೋಷಕಾಂಶಗಳು ಸಸ್ಯಗಳಿಗೆ ಸುಲಭವಾಗಿ ಸಿಗುತ್ತವೆ.';
    phAdviceHi = 'मिट्टी की प्रतिक्रिया आदर्श (6.5 - 7.5) है; सभी पोषक तत्व आसानी से मिलते हैं।';
    phScore = 20;
  } else if (phVal < 8.5) {
    phCategory = 'Alkaline';
    phCategoryKn = 'ಕ್ಷಾರೀಯ (Alkaline)';
    phCategoryHi = 'क्षारीय';
    phAdviceEn = 'Soil is moderately alkaline. Apply Agricultural Gypsum @ 250-300 kg/acre and incorporate organic pressmud/FYM.';
    phAdviceKn = 'ಮಣ್ಣು ಕ್ಷಾರೀಯವಾಗಿದೆ. ಸುಧಾರಣೆಗೆ ಪ್ರತಿ ಎಕರೆಗೆ 250-300 ಕೆಜಿ ಜಿಪ್ಸಮ್ ಮತ್ತು ಹಸಿರೆಲೆ ಗೊಬ್ಬರ ಬಳಸಿ.';
    phAdviceHi = 'मिट्टी मध्यम क्षारीय है। सुधार के लिए प्रति एकड़ 250-300 किग्रा जिप्सम व गोबर खाद मिलाएं।';
    phScore = 13;
  } else {
    phCategory = 'Strongly Alkaline / Saline';
    phCategoryKn = 'ತೀವ್ರ ಕ್ಷಾರೀಯ / ಲವಣಯುಕ್ತ';
    phCategoryHi = 'अत्यधिक क्षारीय / ऊसर';
    phAdviceEn = 'High alkalinity hazard (>= 8.5). Gypsum @ 350-500 kg/acre with deep drainage channels and Dhaincha green manuring is required.';
    phAdviceKn = 'ತೀವ್ರ ಕ್ಷಾರೀಯತೆಯಿಂದ ಬೇರುಗಳಿಗೆ ಹಾನಿ. ಪ್ರತಿ ಎಕರೆಗೆ 350-500 ಕೆಜಿ ಜಿಪ್ಸಮ್ ಮತ್ತು ಬಸಿಗಾಲುವೆ ನಿರ್ವಹಣೆ ಅಗತ್ಯ.';
    phAdviceHi = 'अधिक क्षारीयता (>= 8.5) से जड़ों को नुकसान होता है। 350-500 किग्रा/एकड़ जिप्सम और जल निकासी नालियां बनाएं।';
    phScore = 5;
  }

  // 2. Nitrogen (N) Status - ICAR National Benchmark
  let nStatus = 'Medium';
  let nStatusKn = 'ಸಾಧಾರಣ';
  let nStatusHi = 'मध्यम';
  let nDescEn = 'Optimal vegetative growth support (280 - 560 kg/ha).';
  let nDescKn = 'ಉತ್ತಮ ಸಸ್ಯ ಬೆಳವಣಿಗೆಗೆ ಪೂರಕವಾದ ಸಾಧಾರಣ ಮಟ್ಟ (280 - 560 kg/ha).';
  let nDescHi = 'पौधों के संतुलित विकास के लिए उपयुक्त स्तर (280 - 560 kg/ha)।';
  let nScore = 15;
  if (nVal < 280) {
    nStatus = 'Low';
    nStatusKn = 'ಕಡಿಮೆ';
    nStatusHi = 'कम';
    nDescEn = 'Deficient (< 280 kg/ha): Risk of stunted foliage and leaf chlorosis. Apply split urea.';
    nDescKn = 'ಕಡಿಮೆ (< 280 kg/ha): ಎಲೆಗಳು ಹಳದಿಯಾಗುವುದು ಮತ್ತು ಬೆಳವಣಿಗೆ ಕುಂಠಿತಗೊಳ್ಳಬಹುದು. ಕಂತುಗಳಲ್ಲಿ ಯೂರಿಯಾ ನೀಡಿ.';
    nDescHi = 'कम (< 280 kg/ha): पत्तियां पीली पड़ने व विकास रुकने का खतरा। विभाजित खुराक में यूरिया दें।';
    nScore = 7;
  } else if (nVal > 560) {
    nStatus = 'High';
    nStatusKn = 'ಹೆಚ್ಚು';
    nStatusHi = 'अधिक';
    nDescEn = 'High (> 560 kg/ha): May delay flowering and increase pest susceptibility.';
    nDescKn = 'ಹೆಚ್ಚು (> 560 kg/ha): ಅತಿಯಾದ ಸೊಂಪಾದ ಬೆಳವಣಿಗೆ ಮತ್ತು ಕೀಟ ಬಾಧೆ ಸಂಭವಿಸಬಹುದು.';
    nDescHi = 'अधिक (> 560 kg/ha): फूल आने में देरी और कीट प्रकोप बढ़ सकता है।';
    nScore = 13;
  }

  // 3. Phosphorus (P) Status - ICAR National Benchmark
  let pStatus = 'Medium';
  let pStatusKn = 'ಸಾಧಾರಣ / ಉತ್ತಮ';
  let pStatusHi = 'मध्यम / उत्तम';
  let pDescEn = 'Adequate (23 - 56 kg/ha) for robust root branching and early vigor.';
  let pDescKn = 'ಬೇರುಗಳ ಬಲವರ್ಧನೆ ಮತ್ತು ಆರಂಭಿಕ ಬೆಳವಣಿಗೆಗೆ ಸಹಕಾರಿ (23 - 56 kg/ha).';
  let pDescHi = 'मजबूत जड़ विकास के लिए पर्याप्त (23 - 56 kg/ha)।';
  let pScore = 15;
  if (pVal < 23) {
    pStatus = 'Low';
    pStatusKn = 'ಕಡಿಮೆ';
    pStatusHi = 'कम';
    pDescEn = 'Deficient (< 23 kg/ha): Weak root systems and delayed crop maturity. Apply SSP/DAP with PSB.';
    pDescKn = 'ಕಡಿಮೆ (< 23 kg/ha): ಬೇರುಗಳ ಬೆಳವಣಿಗೆ ದುರ್ಬಲ ಮತ್ತು ತಡವಾಗಿ ಹೂವು ಬಿಡುತ್ತದೆ. SSP/DAP ಜೊತೆಗೆ PSB ಬಳಸಿ.';
    pDescHi = 'कम (< 23 kg/ha): कमजोर जड़ें और देर से पकना। SSP/DAP के साथ PSB प्रयोग करें।';
    pScore = 6;
  } else if (pVal > 56) {
    pStatus = 'High';
    pStatusKn = 'ಹೆಚ್ಚು';
    pStatusHi = 'अधिक';
    pDescEn = 'Rich phosphorus reserves (> 56 kg/ha) in topsoil.';
    pDescKn = 'ಹೆಚ್ಚು (> 56 kg/ha): ಮಣ್ಣಿನಲ್ಲಿ ರಂಜಕದ ಸಮೃದ್ಧ ಸಂಗ್ರಹವಿದೆ.';
    pDescHi = 'ऊपरी मिट्टी में फास्फोरस की प्रचुर मात्रा (> 56 kg/ha) है।';
    pScore = 14;
  }

  // 4. Potassium (K) Status - ICAR National Benchmark
  let kStatus = 'Medium';
  let kStatusKn = 'ಸಾಧಾರಣ / ಉತ್ತಮ';
  let kStatusHi = 'मध्यम / उत्तम';
  let kDescEn = 'Adequate (130 - 330 kg/ha): Disease resistance, drought buffer, and grain weight.';
  let kDescKn = 'ಸಾಧಾರಣ (130 - 330 kg/ha): ರೋಗ ನಿರೋಧಕ ಶಕ್ತಿ, ಬರ ಸಹಿಷ್ಣುತೆ ಮತ್ತು ಕಾಳು ತುಂಬಲು ಸಹಕಾರಿ.';
  let kDescHi = 'पर्याप्त (130 - 330 kg/ha): रोग प्रतिरोधकता, सूखा सहनशीलता एवं दाने के वजन के लिए सहायक।';
  let kScore = 15;
  if (kVal < 130) {
    kStatus = 'Low';
    kStatusKn = 'ಕಡಿಮೆ';
    kStatusHi = 'कम';
    kDescEn = 'Deficient (< 130 kg/ha): Scorched leaf margins and poor grain firmness. Apply MOP @ 40-50 kg/acre.';
    kDescKn = 'ಕಡಿಮೆ (< 130 kg/ha): ಎಲೆಯ ಅಂಚುಗಳು ಒಣಗುವುದು. ಎಕರೆಗೆ 40-50 ಕೆಜಿ MOP ಗೊಬ್ಬರ ನೀಡಿ.';
    kDescHi = 'कम (< 130 kg/ha): पत्तियों के किनारे झुलसना। प्रति एकड़ 40-50 किग्रा MOP डालें।';
    kScore = 6;
  } else if (kVal > 330) {
    kStatus = 'High';
    kStatusKn = 'ಹೆಚ್ಚು';
    kStatusHi = 'अधिक';
    kDescEn = 'High potash buffer (> 330 kg/ha); superior quality support.';
    kDescKn = 'ಹೆಚ್ಚು (> 330 kg/ha): ಮಣ್ಣಿನಲ್ಲಿ ಅತ್ಯುತ್ತಮ ಪೊಟ್ಯಾಷ್ ಲಭ್ಯತೆ.';
    kDescHi = 'अधिक (> 330 kg/ha): मिट्टी में पोटाश की उच्च उपलब्धता।';
    kScore = 15;
  }

  // 5. Electrical Conductivity (EC) Status
  let ecStatus = 'Normal / Non-saline';
  let ecStatusKn = 'ಸಾಮಾನ್ಯ / ಲವಣ ಮುಕ್ತ';
  let ecStatusHi = 'सामान्य / लवणीय नहीं';
  let ecDescEn = 'Salinity is within safe range (< 1.0 dS/m). All field crops safe.';
  let ecDescKn = 'ಲವಣಾಂಶ ಸಾಮಾನ್ಯ ಮಟ್ಟದಲ್ಲಿದೆ (< 1.0 dS/m). ಎಲ್ಲಾ ಬೆಳೆಗಳಿಗೆ ಸುರಕ್ಷಿತ.';
  let ecDescHi = 'लवणता सुरक्षित स्तर (< 1.0 dS/m) में है। सभी फसलें सुरक्षित हैं।';
  let ecScore = 15;
  if (ecVal >= 1.0 && ecVal <= 2.0) {
    ecStatus = 'Slightly Saline / Elevated';
    ecStatusKn = 'ಸ್ವಲ್ಪ ಲವಣಾಂಶ';
    ecStatusHi = 'हल्की लवणीय';
    ecDescEn = 'Elevated salinity (1.0 - 2.0 dS/m). Sensitive legumes/vegetables may show minor yield drop.';
    ecDescKn = 'ಸ್ವಲ್ಪ ಹೆಚ್ಚಿನ ಲವಣಾಂಶ. ಸೂಕ್ಷ್ಮ ತರಕಾರಿ/ದ್ವಿದಳ ಧಾನ್ಯಗಳಿಗೆ ಲಘು ಪರಿಣಾಮ.';
    ecDescHi = 'बढ़ी हुई लवणता (1.0 - 2.0 dS/m); संवेदनशील दलहन और सब्जियों में हल्की कमी संभव।';
    ecScore = 9;
  } else if (ecVal > 2.0) {
    ecStatus = 'High Salinity';
    ecStatusKn = 'ಹೆಚ್ಚಿನ ಲವಣಾಂಶ';
    ecStatusHi = 'अधिक लवणीय';
    ecDescEn = 'Critical salinity (> 2.0 dS/m). Restricts water absorption; flush with freshwater and provide drainage.';
    ecDescKn = 'ಹೆಚ್ಚಿನ ಲವಣಾಂಶ. ಬೇರುಗಳು ನೀರು ಹೀರುವುದನ್ನು ತಡೆಯುತ್ತದೆ; ಬಸಿಗಾಲುವೆ ನಿರ್ವಹಣೆ ಅಗತ್ಯ.';
    ecDescHi = 'गंभीर लवणता (> 2.0 dS/m)। जड़ों से जल अवशोषण रुकता है; ताजे पानी से धुलाई करें।';
    ecScore = 3;
  }

  // 6. Organic Carbon (OC) Status
  let ocStatus = 'Medium';
  let ocStatusKn = 'ಸಾಧಾರಣ';
  let ocStatusHi = 'मध्यम';
  let ocDescEn = 'Moderate microbial activity and good nutrient recycling.';
  let ocDescKn = 'ಸಾಧಾರಣ ಸಾವಯವ ಇಂಗಾಲ ಮತ್ತು ಸೂಕ್ಷ್ಮಾಣುಜೀವಿ ಚಟುವಟಿಕೆ.';
  let ocDescHi = 'मध्यम सूक्ष्मजीव गतिविधि और अच्छा पोषक तत्व चक्र।';
  let ocScore = 15;
  if (ocVal < 0.50) {
    ocStatus = 'Low';
    ocStatusKn = 'ಕಡಿಮೆ';
    ocStatusHi = 'कम';
    ocDescEn = 'Low organic matter (< 0.50%). Apply 2-3 tonnes FYM/vermicompost per acre.';
    ocDescKn = 'ಸಾವಯವ ಇಂಗಾಲ ಕಡಿಮೆಯಿದೆ. ಪ್ರತಿ ಎಕರೆಗೆ 2-3 ಟನ್ ಕೊಟ್ಟಿಗೆ ಅಥವಾ ಎರೆಹುಳು ಗೊಬ್ಬರ ಸೇರಿಸಿ.';
    ocDescHi = 'कम जैविक पदार्थ (< 0.50%)। प्रति एकड़ 2-3 टन गोबर/वर्मीकम्पोस्ट मिलाएं।';
    ocScore = 6;
  } else if (ocVal > 0.75) {
    ocStatus = 'High';
    ocStatusKn = 'ಹೆಚ್ಚು';
    ocStatusHi = 'अधिक';
    ocDescEn = 'Rich organic matter (> 0.75%). Superb biological activity and moisture buffering.';
    ocDescKn = 'ಅತ್ಯುತ್ತಮ ಸಾವಯವ ಇಂಗಾಲ ಮಟ್ಟ ಮತ್ತು ತೇವಾಂಶ ಹಿಡಿಯುವ ಸಾಮರ್ಥ್ಯ.';
    ocDescHi = 'समृद्ध जैविक कार्बन (> 0.75%); उत्तम नमी संरक्षण क्षमता।';
    ocScore = 20;
  }

  // Overall Health Index Calculation (cap severely sodic/acidic/saline toxic soils honestly below Moderate)
  const rawIndex = phScore + nScore + pScore + kScore + ecScore + ocScore;
  const hasSevereToxicity = phVal >= 8.5 || phVal < 5.0 || ecVal > 2.5;
  const healthIndex = hasSevereToxicity
    ? Math.min(54, Math.max(15, rawIndex - 15))
    : Math.min(98, Math.max(15, rawIndex));

  let overallHealth = 'Good';
  let overallHealthKn = 'ಉತ್ತಮ (Good)';
  let overallHealthHi = 'उत्तम (Good)';
  if (healthIndex < 60) {
    overallHealth = 'Needs Attention';
    overallHealthKn = 'ಗಮನ ಅಗತ್ಯವಿದೆ (Needs Attention)';
    overallHealthHi = 'ध्यान देने की आवश्यकता (Needs Attention)';
  } else if (healthIndex < 78) {
    overallHealth = 'Moderate';
    overallHealthKn = 'ಸಾಧಾರಣ (Moderate)';
    overallHealthHi = 'मध्यम (Moderate)';
  }

  // 7. Dynamic Crop Suitability Scoring Engine (Evaluates ALL 24 Crops)
  const evaluatedCrops = AGRONOMIC_CROPS.map(crop => {
    let score = 0;

    // A. Soil Type Matching (0 - 35 pts)
    if (crop.preferredSoilIds.includes(soilObj.id)) {
      score += 35;
    } else if (crop.compatibleSoilIds.includes(soilObj.id)) {
      score += 22;
    } else {
      score += 8;
    }

    // B. pH Compatibility (0 - 25 pts)
    if (phVal >= crop.minPh && phVal <= crop.maxPh) {
      score += 25;
    } else if (phVal >= crop.minPh - 0.4 && phVal <= crop.maxPh + 0.4) {
      score += 15;
    } else if (phVal >= crop.minPh - 0.8 && phVal <= crop.maxPh + 0.8) {
      score += 8;
    } else {
      score += 2;
    }

    // C. NPK Adequacy (0 - 20 pts)
    if (nVal >= crop.minN) score += 7;
    else score += Math.max(2, Math.round((nVal / crop.minN) * 7));

    if (pVal >= crop.minP) score += 7;
    else score += Math.max(2, Math.round((pVal / crop.minP) * 7));

    if (kVal >= crop.minK) score += 6;
    else score += Math.max(2, Math.round((kVal / crop.minK) * 6));

    // D. EC / Salinity Tolerance (0 - 10 pts; severe excess penalizes sensitive crops)
    const ecTol = crop.ecTolerance || 1.5;
    if (ecVal <= 1.0) {
      score += 10;
    } else if (ecVal <= ecTol) {
      score += 7;
    } else if (ecVal <= ecTol + 1.0) {
      score -= 8;
    } else {
      score -= 22;
    }

    // E. Organic Carbon (0 - 10 pts)
    if (ocVal >= 0.75) score += 10;
    else if (ocVal >= 0.50) score += 7;
    else score += 4;

    const matchPercentage = Math.min(98, Math.max(15, score));
    const withinSafeSalinity = ecVal <= (ecTol + 1.2);
    const withinSafePh = phVal >= (crop.minPh - 1.1) && phVal <= (crop.maxPh + 1.1);

    const reasonsEn = crop.reasonsEnTemplate(phVal, soilObj, ecVal, kVal, nVal, pVal, ocVal);
    const reasonsKn = crop.reasonsKnTemplate(phVal, soilObj, ecVal, kVal, nVal, pVal, ocVal);
    const soilHiLabel = soilObj.nameHi || soilObj.nameEn;
    const HI_CROP_NAMES = {
      cotton: 'कपास', sugarcane: 'गन्ना', rice: 'धान (चावल)', ragi: 'रागी (मडुआ)',
      groundnut: 'मूंगफली', maize: 'मक्का', wheat: 'गेहूं', soybean: 'सोयाबीन',
      gram: 'चना', tomato: 'टमाटर', potato: 'आलू', onion: 'प्याज',
      turmeric: 'हल्दी', chilli: 'मिर्च', mustard: 'सरसों', sunflower: 'सूरजमुखी',
      pulses: 'अरहर / दलहन', banana: 'केला', coffee: 'कॉफी', cashew: 'काजू',
      arecanut: 'सुपारी', coconut: 'नारियल', ginger: 'अदरक', garlic: 'लहसुन'
    };
    const reasonsHi = crop.reasonsHiTemplate
      ? crop.reasonsHiTemplate(phVal, soilObj, ecVal, kVal, nVal, pVal, ocVal)
      : `${soilHiLabel} और वर्तमान pH ${phVal} के साथ ${matchPercentage}% उपयुक्तता (N: ${nVal}, P: ${pVal}, K: ${kVal} kg/ha, EC: ${ecVal} dS/m)।`;

    return {
      id: crop.id,
      name: crop.nameEn,
      nameEn: crop.nameEn,
      nameKn: crop.nameKn,
      nameHi: crop.nameHi || HI_CROP_NAMES[crop.id] || crop.nameEn,
      category: crop.categoryEn,
      categoryEn: crop.categoryEn,
      categoryKn: crop.categoryKn,
      categoryHi: crop.categoryHi || crop.categoryEn,
      matchPercentage,
      isSuitable: matchPercentage >= 65 && withinSafeSalinity && withinSafePh,
      waterRequirementEn: crop.waterRequirementEn,
      waterRequirementKn: crop.waterRequirementKn,
      waterRequirementHi: crop.waterRequirementHi || crop.waterRequirementEn,
      reasonsEn,
      reasonsKn,
      reasonsHi
    };
  });

  const totalEvaluatedCrops = evaluatedCrops.length; // 24 crops evaluated

  // Filter suitable crops (>= 65% match) and sort descending
  const suitableCrops = evaluatedCrops
    .filter(c => c.isSuitable)
    .sort((a, b) => b.matchPercentage - a.matchPercentage);
  const suitableCropsCount = suitableCrops.length;

  const displayCrops = suitableCrops;

  // 8. Soil Amendments Guidelines (EN / KN / HI)
  const amendmentsEn = [];
  const amendmentsKn = [];
  const amendmentsHi = [];

  if (phVal < 6.0) {
    const limeQty = phVal < 5.2 ? '350' : '250';
    amendmentsEn.push(`Apply Agricultural Lime (CaCO3) @ ${limeQty} kg/acre to neutralize acidity and enhance P uptake.`);
    amendmentsKn.push(`ಮಣ್ಣಿನ ಆಮ್ಲೀಯತೆ ಕಡಿಮೆ ಮಾಡಲು ಪ್ರತಿ ಎಕರೆಗೆ ${limeQty} ಕೆಜಿ ಕೃಷಿ ಸುಣ್ಣ ಬೆರೆಸಿ.`);
    amendmentsHi.push(`अम्लता कम करने और फॉस्फोरस उपलब्धता बढ़ाने हेतु प्रति एकड़ ${limeQty} किग्रा कृषि चूना (CaCO3) मिलाएं।`);
  } else if (phVal > 7.8) {
    const gypQty = phVal > 8.5 ? '400' : '300';
    amendmentsEn.push(`Incorporate Agricultural Gypsum @ ${gypQty} kg/acre to displace excess exchangeable sodium.`);
    amendmentsKn.push(`ಕ್ಷಾರೀಯತೆ ಕಡಿಮೆ ಮಾಡಲು ಪ್ರತಿ ಎಕರೆಗೆ ${gypQty} ಕೆಜಿ ಕೃಷಿ ಜಿಪ್ಸಮ್ ಬೆರೆಸಿ.`);
    amendmentsHi.push(`अधिक क्षारीयता व सोडियम कम करने के लिए प्रति एकड़ ${gypQty} किग्रा कृषि जिप्सम मिलाएं।`);
  } else {
    amendmentsEn.push('Soil reaction is well-balanced. Maintain neutral buffer using organic compost.');
    amendmentsKn.push('ಮಣ್ಣಿನ pH ಸಮತೋಲನವಾಗಿದೆ. ನಿಯಮಿತ ಸಾವಯವ ಗೊಬ್ಬರ ಬಳಕೆಯಿಂದ ಈ ಸ್ಥಿತಿಯನ್ನು ಕಾಪಾಡಿ.');
    amendmentsHi.push('मिट्टी का pH संतुलित है। नियमित जैविक खाद से यह संतुलन बनाए रखें।');
  }

  if (ocVal < 0.50) {
    amendmentsEn.push('Incorporate 2-3 tonnes/acre of well-rotted FYM or Vermicompost with green manure mulching.');
    amendmentsKn.push('ಸಾವಯವ ಇಂಗಾಲ ಹೆಚ್ಚಿಸಲು ಎಕರೆಗೆ 2-3 ಟನ್ ಕೊಟ್ಟಿಗೆ ಗೊಬ್ಬರ ಅಥವಾ ಎರೆಹುಳು ಗೊಬ್ಬರ ಸೇರಿಸಿ.');
    amendmentsHi.push('जैविक कार्बन बढ़ाने हेतु प्रति एकड़ 2-3 टन सड़ी गोबर खाद या वर्मीकम्पोस्ट और हरी खाद मिलाएं।');
  } else {
    amendmentsEn.push('Continue regular crop residue recycling to maintain active microbial biomass.');
    amendmentsKn.push('ಸಾವಯವ ಸಮೃದ್ಧಿಯನ್ನು ಕಾಪಾಡಿಕೊಳ್ಳಲು ಬೆಳೆ ತ್ಯಾಜ್ಯಗಳ ಹೊದಿಕೆ (Mulching) ಮುಂದುವರಿಸಿ.');
    amendmentsHi.push('सूक्ष्मजीव गतिविधि बनाए रखने हेतु फसल अवशेषों की मल्चिंग जारी रखें।');
  }

  if (nStatus === 'Low') {
    amendmentsEn.push('Apply Neem-Coated Urea in split doses (Basal, Tillering, and Panicle Initiation).');
    amendmentsKn.push('ಬೇವಿನ ಲೇಪಿತ ಯೂರಿಯಾವನ್ನು ಬಿತ್ತನೆ, ಸಸಿ ಒಡೆಯುವ ಮತ್ತು ತೆನೆ ಬರುವ ಹಂತಗಳಲ್ಲಿ ಕಂತುಗಳಲ್ಲಿ ನೀಡಿ.');
    amendmentsHi.push('नीम लेपित यूरिया को बुवाई, कल्ले निकलने और बाली/फूल अवस्था में विभाजित खुराक में दें।');
  }

  if (pStatus === 'Low') {
    amendmentsEn.push('Apply Single Super Phosphate (SSP) or DAP at sowing with PSB (Phosphorus Solubilizing Bacteria).');
    amendmentsKn.push('ಬಿತ್ತನೆ ಸಮಯದಲ್ಲಿ ಸಿಂಗಲ್ ಸೂಪರ್ ಫಾಸ್ಫೇಟ್ (SSP) ಅಥವಾ DAP ಜೊತೆಗೆ PSB ಜೈವಿಕ ಗೊಬ್ಬರ ನೀಡಿ.');
    amendmentsHi.push('बुवाई के समय सिंगल सुपर फॉस्फेट (SSP) या DAP के साथ PSB जैव उर्वरक दें।');
  }

  if (kStatus === 'Low') {
    amendmentsEn.push('Apply Muriate of Potash (MOP @ 40-50 kg/acre) during basal dressing.');
    amendmentsKn.push('ಬುಡ ಗೊಬ್ಬರವಾಗಿ ಮ್ಯೂರಿಯೇಟ್ ಆಫ್ ಪೊಟ್ಯಾಷ್ (MOP ಎಕರೆಗೆ 40-50 ಕೆಜಿ) ಒದಗಿಸಿ.');
    amendmentsHi.push('बेसल खाद के रूप में म्यूरेट ऑफ पोटाश (MOP 40-50 किग्रा/एकड़) डालें।');
  }

  if (ecVal > 1.8) {
    amendmentsEn.push('Create surface field drainage trenches and flush with freshwater before high-value sowings.');
    amendmentsKn.push('ಲವಣಾಂಶ ತಗ್ಗಿಸಲು ಹೊಲದಲ್ಲಿ ಬಸಿಗಾಲುವೆಗಳನ್ನು ನಿರ್ಮಿಸಿ ಶುದ್ಧ ನೀರಿನಿಂದ ತೊಳೆಯಿರಿ.');
    amendmentsHi.push('लवणता कम करने हेतु खेत में जल निकासी नालियां बनाएं और ताजे पानी से सिंचाई द्वारा धुलाई करें।');
  }

  return {
    soilTypeId: soilObj.id,
    soilTypeNameEn: soilObj.nameEn,
    soilTypeNameKn: soilObj.nameKn,
    soilTypeNameHi: soilObj.nameHi || soilObj.nameEn,
    soilType: `${soilObj.nameEn} / ${soilObj.nameKn}`,
    ph: phVal,
    phCategory,
    phCategoryKn,
    phCategoryHi,
    phAdviceEn,
    phAdviceKn,
    phAdviceHi,
    nitrogen: {
      value: nVal,
      unit: 'kg/ha',
      status: nStatus,
      statusKn: nStatusKn,
      statusHi: nStatusHi,
      descEn: nDescEn,
      descKn: nDescKn,
      descHi: nDescHi
    },
    phosphorus: {
      value: pVal,
      unit: 'kg/ha',
      status: pStatus,
      statusKn: pStatusKn,
      statusHi: pStatusHi,
      descEn: pDescEn,
      descKn: pDescKn,
      descHi: pDescHi
    },
    potassium: {
      value: kVal,
      unit: 'kg/ha',
      status: kStatus,
      statusKn: kStatusKn,
      statusHi: kStatusHi,
      descEn: kDescEn,
      descKn: kDescKn,
      descHi: kDescHi
    },
    electricalConductivity: {
      value: ecVal,
      unit: 'dS/m',
      status: ecStatus,
      statusKn: ecStatusKn,
      statusHi: ecStatusHi,
      descEn: ecDescEn,
      descKn: ecDescKn,
      descHi: ecDescHi
    },
    organicCarbon: {
      value: ocVal,
      unit: '%',
      status: ocStatus,
      statusKn: ocStatusKn,
      statusHi: ocStatusHi,
      descEn: ocDescEn,
      descKn: ocDescKn,
      descHi: ocDescHi
    },
    soilMoisture: {
      value: moistureVal,
      unit: '%',
      status: moistureVal >= 85 ? 'Waterlogged (Excess)' : moistureVal >= 76 ? 'Wet / High' : moistureVal >= 30 ? 'Adequate' : moistureVal >= 15 ? 'Dry' : 'Critically Dry',
      statusKn: moistureVal >= 85 ? 'ನೀರು ನಿಂತಿದೆ (ಅಧಿಕ)' : moistureVal >= 76 ? 'ಹೆಚ್ಚು ತೇವಾಂಶ' : moistureVal >= 30 ? 'ಸಾಕಷ್ಟು ತೇವಾಂಶ' : moistureVal >= 15 ? 'ಒಣ ಮಣ್ಣು' : 'ತೀವ್ರ ಒಣ ಮಣ್ಣು',
      statusHi: moistureVal >= 85 ? 'जलभराव (अधिक)' : moistureVal >= 76 ? 'अधिक नमी' : moistureVal >= 30 ? 'पर्याप्त नमी' : moistureVal >= 15 ? 'सूखी मिट्टी' : 'अत्यंत सूखी'
    },
    healthIndex,
    overallSoilHealth: overallHealth,
    overallSoilHealthKn: overallHealthKn,
    overallSoilHealthHi: overallHealthHi,
    totalEvaluatedCrops,
    suitableCropsCount,
    cropSuitability: displayCrops,
    suitableCrops: displayCrops.map(c => c.nameEn),
    evaluatedCrops,
    amendmentsEn,
    amendmentsKn,
    amendmentsHi,
    ...(() => {
      const alertInput = { ph: phVal, nitrogen: nVal, phosphorus: pVal, potassium: kVal, organicCarbon: ocVal, electricalConductivity: ecVal, soilMoisture: moistureVal };
      const enAlerts = evaluateSoilCriticalAlerts(alertInput, 'en');
      const knAlerts = evaluateSoilCriticalAlerts(alertInput, 'kn');
      const hiAlerts = evaluateSoilCriticalAlerts(alertInput, 'hi');
      return {
        criticalAlertsEn: enAlerts.alerts,
        criticalAlertsKn: knAlerts.alerts,
        criticalAlertsHi: hiAlerts.alerts,
        hasCriticalAlert: enAlerts.hasCriticalAlert,
        criticalAlertSignature: enAlerts.signature
      };
    })(),
    testedAt: new Date().toISOString(),
    isLaboratoryVerified: isLabVerified,
    testType: isLabVerified ? 'laboratory' : 'estimate',
    labName: isLabVerified ? (labName || 'ICAR-KVK Authorized District Soil Testing Laboratory') : 'Field Test Kit / Rapid Estimation',
    dataSource: isLabVerified
      ? 'Certified Soil Testing Laboratory (ICAR & National Soil Health Card Standard)'
      : 'Rapid Field Test Kit / Farmer Estimation',
    dataSourceKn: isLabVerified
      ? 'ಪ್ರಮಾಣೀಕೃತ ಮಣ್ಣು ಪರೀಕ್ಷಾ ಪ್ರಯೋಗಾಲಯ (ICAR ಮತ್ತು ಮಣ್ಣು ಆರೋಗ್ಯ ಕಾರ್ಡ್ ಮಾನದಂಡ)'
      : 'ತ್ವರಿತ ಫೀಲ್ಡ್ ಟೆಸ್ಟ್ ಕಿಟ್ / ರೈತರ ಅಂದಾಜು',
    dataSourceHi: isLabVerified
      ? 'प्रमाणित मृदा परीक्षण प्रयोगशाला (ICAR मानक)'
      : 'फील्ड टेस्ट किट / किसान अनुमान',
    testingMethods: {
      nitrogen: 'Alkaline Permanganate Method (Subbiah & Asija)',
      phosphorus: 'Olsen Spectrophotometry (0.5M NaHCO3)',
      potassium: 'Neutral 1N Ammonium Acetate Flame Photometry',
      ph: '1:2.5 Soil-Water Suspension Potentiometry'
    },
    farmerName: farmerName || 'Farmer Member',
    location: {
      village: safeLoc.village || '',
      taluk: safeLoc.taluk || '',
      district: safeLoc.district || siteCfg.defaultDistrict,
      state: safeLoc.state || siteCfg.defaultState
    }
  };
}
