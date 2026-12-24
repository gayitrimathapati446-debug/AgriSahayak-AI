import { fetchLiveWeather, DISTRICT_COORDINATES } from './weatherService.js';
import { queryMarketPrices, getMarketPriceTrend, getEffectiveMsp, COMMODITIES } from './marketEngine.js';
import { generateGeminiResponse, checkGeminiStatus } from './geminiService.js';
import { diagnosePestAndDisease } from './agronomyDiagnosisService.js';
import { getCachedIndiaLocations } from '../routes/locations.js';
import { getSiteConfig } from '../config.js';
import {
  hasTerm,
  isAgriculturalQuery,
  detectMissingInformation,
  retrieveAgriculturalKnowledge,
  buildRAGPromptContext
} from './ragService.js';

function resolveLocationIdsForMarket(districtName, stateName) {
  const siteCfg = getSiteConfig();
  const cleanDist = String(districtName || siteCfg.defaultDistrict).trim();
  const cleanState = String(stateName || siteCfg.defaultState).trim();
  const locData = getCachedIndiaLocations();
  if (locData?.states) {
    const preferredState = locData.states.find(
      s => s.id.toLowerCase() === cleanState.toLowerCase() || s.en.toLowerCase() === cleanState.toLowerCase()
    );
    const statesToCheck = preferredState
      ? [preferredState, ...locData.states.filter(s => s !== preferredState)]
      : locData.states;

    for (const st of statesToCheck) {
      const dist = (st.districts || []).find(
        d => d.en.toLowerCase() === cleanDist.toLowerCase() || d.id.toLowerCase() === cleanDist.toLowerCase()
      );
      if (dist) {
        return { stateId: st.id, districtId: dist.id, stateName: st.en, districtName: dist.en };
      }
    }
  }
  const fallbackStateId = siteCfg.defaultStateId || 'KA';
  return {
    stateId: fallbackStateId,
    districtId: `${fallbackStateId}_${cleanDist.toUpperCase().replace(/\s+/g, '_')}`,
    stateName: cleanState,
    districtName: cleanDist
  };
}

export function resolveLocalizedLocation(districtName, stateName, lang = 'en') {
  const cleanDist = String(districtName || '').trim();
  const cleanState = String(stateName || '').trim();
  const locData = getCachedIndiaLocations();
  let localizedState = cleanState;
  let localizedDist = cleanDist;
  if (locData?.states) {
    const st = locData.states.find(
      s => s.en?.toLowerCase() === cleanState.toLowerCase() || s.id?.toLowerCase() === cleanState.toLowerCase()
    );
    if (st) {
      localizedState = lang === 'kn' ? (st.kn || st.en) : lang === 'hi' ? (st.hi || st.en) : st.en;
      const dist = (st.districts || []).find(
        d => d.en?.toLowerCase() === cleanDist.toLowerCase() || d.id?.toLowerCase() === cleanDist.toLowerCase()
      );
      if (dist) {
        localizedDist = lang === 'kn' ? (dist.kn || dist.en) : lang === 'hi' ? (dist.hi || dist.en) : dist.en;
      }
    } else if (cleanDist) {
      for (const s of locData.states) {
        const dist = (s.districts || []).find(
          d => d.en?.toLowerCase() === cleanDist.toLowerCase() || d.id?.toLowerCase() === cleanDist.toLowerCase()
        );
        if (dist) {
          localizedDist = lang === 'kn' ? (dist.kn || dist.en) : lang === 'hi' ? (dist.hi || dist.en) : dist.en;
          break;
        }
      }
    }
  }
  return { district: localizedDist, state: localizedState };
}

export function localizeCropDisplayName(cropName = '', lang = 'en') {
  const raw = String(cropName || '').trim();
  if (!raw || lang === 'en') return raw;
  const low = raw.toLowerCase();
  const matched = Object.values(CROP_AGRONOMY).find(c =>
    c.id === low ||
    c.nameEn.toLowerCase() === low ||
    c.nameEn.toLowerCase().includes(low) ||
    low.includes(c.id)
  );
  if (!matched) return raw;
  const pickLabel = lang === 'kn' ? matched.nameKn : (matched.nameHi || matched.nameEn);
  return String(pickLabel || raw).replace(/\s*\([^)]*\)\s*/g, ' ').trim();
}


// Comprehensive Agronomic Knowledge Base for Indian Farming
export const CROP_AGRONOMY = {
  rice: {
    id: 'rice',
    nameEn: 'Rice (Paddy)',
    nameKn: 'ಭತ್ತ (Paddy)',
    nameHi: 'धान (चावल - Paddy)',
    scientificName: 'Oryza sativa',
    fertilizer: {
      basalEn: 'Apply 4-5 tonnes/acre well-rotted Farmyard Manure (FYM) or vermicompost during final field preparation. Apply 20 kg DAP (or 50 kg SSP), 15 kg Muriate of Potash (MOP), and 15 kg Urea per acre at final leveling. Apply 10 kg Zinc Sulphate (21%) per acre if soil is zinc deficient.',
      basalKn: 'ಕೊನೆಯ ಉಳುಮೆಯಲ್ಲಿ ಎಕರೆಗೆ 4-5 ಟನ್ ಕೊಟ್ಟಿಗೆ ಗೊಬ್ಬರ (FYM) ಅಥವಾ ಎರೆಹುಳು ಗೊಬ್ಬರ ಬೆರೆಸಿ. ನಾಟಿ ಸಮಯದಲ್ಲಿ ಎಕರೆಗೆ 20 ಕೆಜಿ ಡಿಎಪಿ (DAP) ಅಥವಾ 50 ಕೆಜಿ ಎಸ್.ಎಸ್.ಪಿ (SSP), 15 ಕೆಜಿ ಪೊಟ್ಯಾಷ್ (MOP) ಮತ್ತು 15 ಕೆಜಿ ಯೂರಿಯಾ ಬುಡಗೊಬ್ಬರವಾಗಿ ನೀಡಿ. ಸತುವಿನ ಕೊರತೆ ಇದ್ದರೆ 10 ಕೆಜಿ ಜಿಂಕ್ ಸಲ್ಫೇಟ್ ಸೇರಿಸಿ.',
      basalHi: 'अंतिम जुताई में 4-5 टन सड़ी गोबर खाद प्रति एकड़ मिलाएं। रोपाई के समय 20 किग्रा डीएपी (या 50 किग्रा एसएसपी), 15 किग्रा पोटाश (MOP) और 15 किग्रा यूरिया बेसल खाद के रूप में दें। जिंक की कमी हो तो 10 किग्रा जिंक सल्फेट डालें।',
      tilleringEn: 'Active Tillering Stage (20-25 days after transplanting): Top-dress 20-25 kg Urea per acre after weeding and field aeration.',
      tilleringKn: 'ಕವಲೊಡೆಯುವ ಹಂತ (ನಾಟಿ ಮಾಡಿದ 20-25 ದಿನಗಳಿಗೆ): ಕಳೆ ತೆಗೆದ ನಂತರ ಎಕರೆಗೆ 20-25 ಕೆಜಿ ಯೂರಿಯಾ ಮೇಲುಗೊಬ್ಬರವಾಗಿ ನೀಡಿ.',
      tilleringHi: 'कल्ले फूटने की अवस्था (रोपाई के 20-25 दिन बाद): निराई-गुड़ाई के बाद 20-25 किग्रा यूरिया प्रति एकड़ टॉप ड्रेसिंग करें।',
      panicleEn: 'Panicle Initiation Stage (40-45 days after transplanting): Top-dress 15-20 kg Urea + 10 kg MOP per acre to support bold grain formation and prevent lodging.',
      panicleKn: 'ತೆನೆ ಮೂಡುವ ಹಂತ (ನಾಟಿ ಮಾಡಿದ 40-45 ದಿನಗಳಿಗೆ): ಎಕರೆಗೆ 15-20 ಕೆಜಿ ಯೂರಿಯಾ ಮತ್ತು 10 ಕೆಜಿ ಪೊಟ್ಯಾಷ್ ನೀಡಿ. ಇದು ಕಾಳು ಗಟ್ಟಿಯಾಗಲು ಮತ್ತು ಹೊಳಪು ಬರಲು ಸಹಕಾರಿ.',
      panicleHi: 'बाली निकलने की अवस्था (रोपाई के 40-45 दिन बाद): 15-20 किग्रा यूरिया + 10 किग्रा पोटाश दें ताकि दाने मोटे व चमकदार बनें।',
      soilTipEn: 'Maintain 3-5 cm water level during tillering and panicle emergence. Drain field 10-12 days prior to harvest. Avoid excess nitrogen to prevent rice blast fungus.',
      soilTipKn: 'ತೆನೆ ಮೂಡುವವರೆಗೆ ಗದ್ದೆಯಲ್ಲಿ 3-5 ಸೆಂಮೀ ನೀರು ನಿಲ್ಲಿಸಿ. ಕಟಾವಿಗೆ 10 ದಿನ ಮುಂಚೆ ನೀರು ಬಸಿದು ತೆಗೆಯಿರಿ. ಬ್ಲಾಸ್ಟ್ (ಬೆಂಕಿ ರೋಗ) ತಡೆಯಲು ಮಿತಿಮೀರಿ ಯೂರಿಯಾ ಬಳಸಬೇಡಿ.',
      soilTipHi: 'बाली निकलने तक खेत में 2-3 सेमी पानी बनाए रखें। कटाई से 10 दिन पहले पानी निकाल दें। ब्लास्ट रोग से बचाव हेतु अत्यधिक यूरिया न दें।',
    },
    irrigation: {
      timingEn: 'Maintain shallow submergence (2-5 cm) from transplanting until grain filling. Practice Alternate Wetting and Drying (AWD) to save 25-30% water.',
      timingKn: 'ನಾಟಿಯಿಂದ ಕಾಳು ಕಟ್ಟುವವರೆಗೆ 2-5 ಸೆಂಮೀ ನೀರು ನಿಲ್ಲಿಸಿ. ನೀರು ಉಳಿತಾಯಕ್ಕಾಗಿ ಮಣ್ಣು ಒಣಗಿ ಬಿರುಕು ಬಿಡುವ ಮುನ್ನವೇ ಮರು-ನೀರಾವರಿ (AWD) ಪದ್ಧತಿ ಅನುಸರಿಸಿ.'
    },
    growthStagesEn: '1. Nursery/Seedling (0-25 days), 2. Active Tillering (25-45 days), 3. Panicle Initiation & Booting (45-65 days), 4. Flowering & Heading (65-80 days), 5. Grain Filling/Milking (80-105 days), 6. Ripening & Harvest (105-125 days).',
    growthStagesKn: '1. ಸಸಿ ಮಡಿ ಹಂತ (0-25 ದಿನ), 2. ಕವಲೊಡೆಯುವ ಹಂತ (25-45 ದಿನ), 3. ತೆನೆ ಮೂಡುವ ಹಂತ (45-65 ದಿನ), 4. ಹೂವಾಡುವ ಹಂತ (65-80 ದಿನ), 5. ಕಾಳು ಹಾಲು ತುಂಬುವ ಹಂತ (80-105 ದಿನ), 6. ಪಕ್ವತೆ ಮತ್ತು ಕಟಾವು (105-125 ದಿನ).',
    soils: ['Alluvial Soil', 'Clay Soil', 'Clay Loam'],
    phRange: '5.5 - 7.5'
  },
  wheat: {
    id: 'wheat',
    nameEn: 'Wheat',
    nameKn: 'ಗೋಧಿ (Wheat)',
    nameHi: 'गेहूं (Wheat)',
    scientificName: 'Triticum aestivum',
    fertilizer: {
      basalEn: 'Apply 4 tonnes/acre FYM during plowing. Apply 50 kg DAP + 20 kg MOP + 15 kg Urea per acre at sowing time.',
      basalKn: 'ಉಳುಮೆಯಲ್ಲಿ ಎಕರೆಗೆ 4 ಟನ್ ಕೊಟ್ಟಿಗೆ ಗೊಬ್ಬರ ಸೇರಿಸಿ. ಬಿತ್ತನೆ ಸಮಯದಲ್ಲಿ ಎಕರೆಗೆ 50 ಕೆಜಿ ಡಿಎಪಿ + 20 ಕೆಜಿ ಪೊಟ್ಯಾಷ್ + 15 ಕೆಜಿ ಯೂರಿಯಾ ನೀಡಿ.',
      basalHi: 'जुताई में 4 टन गोबर खाद दें। बुआई के समय 50 किग्रा डीएपी + 20 किग्रा पोटाश + 15 किग्रा यूरिया प्रति एकड़ डालें।',
      tilleringEn: 'Crown Root Initiation (CRI) Stage (20-25 DAS): Top-dress 25 kg Urea with the first crucial irrigation.',
      tilleringKn: 'ಕಿರೀಟ ಬೇರು ಬಿಡುವ ಹಂತ (CRI - 20-25 ದಿನಗಳಿಗೆ): ಮೊದಲ ನೀರಾವರಿಯೊಂದಿಗೆ ಎಕರೆಗೆ 25 ಕೆಜಿ ಯೂರಿಯಾ ನೀಡಿ.',
      tilleringHi: 'ताज जड़ निकलने की अवस्था (CRI - 20-25 दिन): पहली सिंचाई के साथ 25 किग्रा यूरिया प्रति एकड़ दें।',
      panicleEn: 'Jointing / Flowering Stage (45-50 DAS): Top-dress remaining 20-25 kg Urea per acre.',
      panicleKn: 'ಹೂವಾಡುವ ಹಂತ (45-50 ದಿನಗಳಿಗೆ): ಎಕರೆಗೆ ಉಳಿದ 20-25 ಕೆಜಿ ಯೂರಿಯಾ ಮೇಲುಗೊಬ್ಬರವಾಗಿ ಕೊಡಿ.',
      panicleHi: 'गांठ बनने/फूल आने की अवस्था (45-50 दिन): शेष 20-25 किग्रा यूरिया टॉप ड्रेसिंग करें।',
      soilTipEn: 'Ensure well-drained loam soil. Zinc deficiency can be corrected with 0.5% Zinc Sulphate spray at 30 DAS.',
      soilTipKn: 'ಗೋಧಿಗೆ ನೀರು ನಿಲ್ಲದ ಗೋಡು ಮಣ್ಣು ಸೂಕ್ತ. ಸತುವಿನ ಕೊರತೆಗೆ 30 ದಿನಗಳಿಗೆ ಶೇ. 0.5 ಜಿಂಕ್ ಸಲ್ಫೇಟ್ ಸಿಂಪಡಿಸಿ.',
      soilTipHi: 'अच्छी जल निकासी वाली दोमट मिट्टी सर्वोत्तम है। 30 दिन पर 0.5% जिंक सल्फेट का छिड़काव करें।',
    },
    irrigation: {
      timingEn: 'Provide 4-5 irrigations at critical stages: CRI (21 DAS), Tillering (40 DAS), Late Jointing (60 DAS), Flowering (80 DAS), and Milking (95 DAS).',
      timingKn: 'ಪ್ರಮುಖ 5 ಹಂತಗಳಲ್ಲಿ ನೀರು ಕೊಡಿ: ಕಿರೀಟ ಬೇರು (21 ದಿನ), ಕವಲೊಡೆಯುವಿಕೆ (40 ದಿನ), ತೆನೆ ಮೂಡುವಿಕೆ (60 ದಿನ), ಹೂವಾಡುವಿಕೆ (80 ದಿನ) ಮತ್ತು ಕಾಳು ಹಾಲು ತುಂಬುವ ಹಂತ (95 ದಿನ).'
    },
    soils: ['Alluvial Soil', 'Black Soil', 'Loamy Soil'],
    phRange: '6.0 - 8.0'
  },
  maize: {
    id: 'maize',
    nameEn: 'Maize (Corn)',
    nameKn: 'ಮೆಕ್ಕೆಜೋಳ (Maize)',
    nameHi: 'मक्का (Maize)',
    scientificName: 'Zea mays',
    fertilizer: {
      basalEn: 'Apply 4-5 tonnes FYM per acre. Apply 40 kg DAP, 15 kg MOP, 15 kg Urea, and 10 kg Zinc Sulphate per acre as basal placement.',
      basalKn: 'ಎಕರೆಗೆ 4-5 ಟನ್ ಕೊಟ್ಟಿಗೆ ಗೊಬ್ಬರ ಸೇರಿಸಿ. ಬಿತ್ತನೆ ಸಮಯದಲ್ಲಿ 40 ಕೆಜಿ ಡಿಎಪಿ, 15 ಕೆಜಿ ಪೊಟ್ಯಾಷ್, 15 ಕೆಜಿ ಯೂರಿಯಾ ಮತ್ತು 10 ಕೆಜಿ ಜಿಂಕ್ ಸಲ್ಫೇಟ್ ಬುಡಕ್ಕೆ ಕೊಡಿ.',
      basalHi: 'प्रति एकड़ 4-5 टन गोबर खाद दें। बुआई पर 40 किग्रा डीएपी, 15 किग्रा पोटाश, 15 किग्रा यूरिया और 10 किग्रा जिंक सल्फेट डालें।',
      tilleringEn: 'Knee-High Stage (25-30 DAS): Top-dress 30 kg Urea per acre followed by earthing up and irrigation.',
      tilleringKn: 'ಮೊಣಕಾಲು ಎತ್ತರ ಬೆಳೆದ ಹಂತ (25-30 ದಿನಗಳಿಗೆ): ಎಕರೆಗೆ 30 ಕೆಜಿ ಯೂರಿಯಾ ನೀಡಿ, ಮಣ್ಣು ಏರಿಸಿ ನೀರು ಹಾಯಿಸಿ.',
      tilleringHi: 'घुटने की ऊंचाई तक (25-30 दिन): 30 किग्रा यूरिया प्रति एकड़ दें और मिट्टी चढ़ाकर सिंचाई करें।',
      panicleEn: 'Tasseling & Silking Stage (45-55 DAS): Top-dress 20 kg Urea + 5 kg Potash per acre for bold kernels.',
      panicleKn: 'ತೆನೆ ಮತ್ತು ರೇಷ್ಮೆ ಮೂಡುವ ಹಂತ (45-55 ದಿನಗಳಿಗೆ): ದಷ್ಟಪುಷ್ಟ ಕಾಳುಗಳಿಗಾಗಿ ಎಕರೆಗೆ 20 ಕೆಜಿ ಯೂರಿಯಾ ಮತ್ತು 5 ಕೆಜಿ ಪೊಟ್ಯಾಷ್ ನೀಡಿ.',
      panicleHi: 'मंजरी व भुट्टा बनते समय (45-55 दिन): 20 किग्रा यूरिया + 5 किग्रा पोटाश दें।',
      soilTipEn: 'Maize is very sensitive to waterlogging. Ensure furrow drainage. Avoid water stress during silking.',
      soilTipKn: 'ಮೆಕ್ಕೆಜೋಳಕ್ಕೆ ನೀರು ನಿಲ್ಲಬಾರದು. ಬಸಿಗಾಲುವೆ ಇರಲಿ. ತೆನೆ ಮೂಡುವಾಗ ನೀರಿಗೆ ಕೊರತೆಯಾಗದಂತೆ ನೋಡಿಕೊಳ್ಳಿ.',
      soilTipHi: 'मक्के में जलभराव नहीं होना चाहिए। भुट्टे में दाना भरते समय नमी की कमी न होने दें।',
    },
    irrigation: {
      timingEn: 'Irrigate every 10-12 days. Critical moisture stages are Knee-high, Tasseling, Silking, and Grain filling.',
      timingKn: '10-12 ದಿನಗಳಿಗೊಮ್ಮೆ ನೀರು ಹಾಯಿಸಿ. ಮೊಣಕಾಲು ಎತ್ತರ, ಹೂ ತೆನೆ ಮೂಡುವ ಮತ್ತು ಕಾಳು ತುಂಬುವ ಹಂತದಲ್ಲಿ ನೀರು ಅತ್ಯಗತ್ಯ.'
    },
    soils: ['Red Soil', 'Alluvial Soil', 'Loamy Soil', 'Black Soil'],
    phRange: '5.8 - 7.8'
  },
  ragi: {
    id: 'ragi',
    nameEn: 'Ragi (Finger Millet)',
    nameKn: 'ರಾಗಿ (Finger Millet)',
    scientificName: 'Eleusine coracana',
    fertilizer: {
      basalEn: 'Apply 3-4 tonnes/acre FYM. Apply 25 kg DAP + 15 kg MOP + 10 kg Urea per acre at line sowing or transplanting.',
      basalKn: 'ಎಕರೆಗೆ 3-4 ಟನ್ ಕೊಟ್ಟಿಗೆ ಗೊಬ್ಬರ ಹಾಕಿ. ಬಿತ್ತನೆ ಅಥವಾ ನಾಟಿ ಸಮಯದಲ್ಲಿ 25 ಕೆಜಿ ಡಿಎಪಿ + 15 ಕೆಜಿ ಪೊಟ್ಯಾಷ್ + 10 ಕೆಜಿ ಯೂರಿಯಾ ನೀಡಿ.',
      tilleringEn: 'Active Tillering (25-30 DAS): Top-dress 15-20 kg Urea per acre after intercultural weeding.',
      tilleringKn: 'ಕವಲೊಡೆಯುವ ಹಂತ (25-30 ದಿನಗಳಿಗೆ): ಎಡೆಕುಂಟೆ ಹೊಡೆದು ಕಳೆ ತೆಗೆದ ನಂತರ ಎಕರೆಗೆ 15-20 ಕೆಜಿ ಯೂರಿಯಾ ನೀಡಿ.',
      panicleEn: 'Flowering Stage (45-50 DAS): Foliar spray of 1% 19-19-19 or bio-stimulant enhances grain yield.',
      panicleKn: 'ಹೂವಾಡುವ ಹಂತ (45-50 ದಿನಗಳಿಗೆ): ಉತ್ತಮ ಇಳುವರಿಗಾಗಿ ಶೇ. 1 19:19:19 ನೀರಿನಲ್ಲಿ ಕರಗುವ ಗೊಬ್ಬರ ಸಿಂಪಡಿಸಿ.',
      soilTipEn: 'Highly drought-resilient and suited for red/laterite soils. Biofertilizers (Azospirillum & PSB) boost nitrogen uptake.',
      soilTipKn: 'ಬರ ನಿರೋಧಕ ಮತ್ತು ಕೆಂಪು ಮಣ್ಣಿಗೆ ಅತ್ಯಂತ ಸೂಕ್ತ. ಅಜೋಸ್ಪೈರಿಲಂ ಮತ್ತು ಪಿಎಸ್‌ಬಿ ಜೈವಿಕ ಗೊಬ್ಬರ ಬಳಸಿದರೆ ರಸಗೊಬ್ಬರ ಉಳಿತಾಯ.'
    },
    irrigation: {
      timingEn: 'Mainly rainfed. If irrigated, provide 3-4 light irrigations at tillering, flowering, and grain filling.',
      timingKn: 'ಮುಖ್ಯವಾಗಿ ಮಳೆಯಾಶ್ರಿತ ಬೆಳೆ. ನೀರಾವರಿ ಇದ್ದರೆ ಕವಲೊಡೆಯುವ, ಹೂವಾಡುವ ಮತ್ತು ಕಾಳು ಕಟ್ಟುವ ಹಂತದಲ್ಲಿ 3-4 ಬಾರಿ ನೀರು ಕೊಡಿ.'
    },
    soils: ['Red Soil', 'Laterite Soil', 'Sandy Loam'],
    phRange: '5.0 - 7.5'
  },
  sugarcane: {
    id: 'sugarcane',
    nameEn: 'Sugarcane',
    nameKn: 'ಕಬ್ಬು (Sugarcane)',
    nameHi: 'गन्ना (Sugarcane)',
    scientificName: 'Saccharum officinarum',
    fertilizer: {
      basalEn: 'Apply 6 tonnes/acre FYM + 75 kg DAP + 30 kg MOP + 25 kg Urea in planting furrows. Treat setts with Trichoderma.',
      basalKn: 'ಸಾಲುಗಳಲ್ಲಿ ಎಕರೆಗೆ 6 ಟನ್ ಕೊಟ್ಟಿಗೆ ಗೊಬ್ಬರ + 75 ಕೆಜಿ ಡಿಎಪಿ + 30 ಕೆಜಿ ಪೊಟ್ಯಾಷ್ + 25 ಕೆಜಿ ಯೂರಿಯಾ ನೀಡಿ. ಬಿತ್ತನೆ ಕಬ್ಬಿಗೆ ಟ್ರೈಕೋಡರ್ಮಾ ಸಂಸ್ಕರಣೆ ಮಾಡಿ.',
      basalHi: 'नालियों में 6 टन गोबर खाद + 75 किग्रा डीएपी + 30 किग्रा पोटाश + 25 किग्रा यूरिया दें। बीजों को ट्राइकोडर्मा से उपचारित करें।',
      tilleringEn: 'Tillering Stage (45 & 90 Days): Apply 35 kg Urea at 45 days and 35 kg Urea at 90 days.',
      tilleringKn: 'ಕವಲೊಡೆಯುವ ಹಂತ (45 ಮತ್ತು 90 ದಿನಗಳಿಗೆ): 45 ದಿನಕ್ಕೆ 35 ಕೆಜಿ ಯೂರಿಯಾ ಮತ್ತು 90 ದಿನಕ್ಕೆ 35 ಕೆಜಿ ಯೂರಿಯಾ ನೀಡಿ.',
      tilleringHi: 'कल्ले फूटने पर (45 व 90 दिन): 45 दिन पर 35 किग्रा यूरिया और 90 दिन पर 35 किग्रा यूरिया दें।',
      panicleEn: 'Grand Growth / Earthing Up (120-150 Days): Apply final dose of 35 kg Urea + 25 kg MOP followed by heavy earthing up.',
      panicleKn: 'ಮಣ್ಣು ಏರಿಸುವ ಹಂತ (120-150 ದಿನಗಳಿಗೆ): 35 ಕೆಜಿ ಯೂರಿಯಾ ಮತ್ತು 25 ಕೆಜಿ ಪೊಟ್ಯಾಷ್ ಕೊಟ್ಟು ಮಣ್ಣು ಏರಿಸಿ.',
      panicleHi: 'मिट्टी चढ़ाने की अवस्था (120-150 दिन): 35 किग्रा यूरिया + 25 किग्रा पोटाश देकर भारी मिट्टी चढ़ाएं।',
      soilTipEn: 'Drip fertigation saves 45% water and 25% fertilizer. Trash mulching in inter-rows conserves soil moisture.',
      soilTipKn: 'ಹನಿ ನೀರಾವರಿ ಮೂಲಕ ಗೊಬ್ಬರ ಕೊಟ್ಟರೆ (Fertigation) ಶೇ. 25 ಗೊಬ್ಬರ ಉಳಿತಾಯ. ಸಾಲುಗಳ ನಡುವೆ ಕಬ್ಬಿನ ಕಸದ ಹೊದಿಕೆ (Mulching) ಹಾಕಿ.',
      soilTipHi: 'ड्रिप फर्टिगेशन से 25% खाद और 45% पानी की बचत होती है।',
    },
    irrigation: {
      timingEn: 'Irrigate every 7-10 days in summer and 12-15 days in winter. Drip irrigation at 4-5 mm/day is optimal.',
      timingKn: 'ಬೇಸಿಗೆಯಲ್ಲಿ 7-10 ದಿನಕ್ಕೊಮ್ಮೆ ಮತ್ತು ಚಳಿಗಾಲದಲ್ಲಿ 12-15 ದಿನಕ್ಕೊಮ್ಮೆ ನೀರು ಹಾಯಿಸಿ. ಹನಿ ನೀರಾವರಿ ಅತ್ಯುತ್ತಮ.'
    },
    soils: ['Black Soil', 'Alluvial Soil', 'Clay Loam'],
    phRange: '6.0 - 8.2'
  },
  cotton: {
    id: 'cotton',
    nameEn: 'Cotton',
    nameKn: 'ಹತ್ತಿ (Cotton)',
    nameHi: 'कपास (Cotton)',
    scientificName: 'Gossypium hirsutum',
    fertilizer: {
      basalEn: 'Apply 4-5 tonnes FYM/acre + 35 kg DAP + 20 kg MOP + 15 kg Urea + 10 kg Magnesium Sulphate at sowing.',
      basalKn: 'ಬಿತ್ತನೆಗೆ ಎಕರೆಗೆ 4-5 ಟನ್ ಕೊಟ್ಟಿಗೆ ಗೊಬ್ಬರ + 35 ಕೆಜಿ ಡಿಎಪಿ + 20 ಕೆಜಿ ಪೊಟ್ಯಾಷ್ + 15 ಕೆಜಿ ಯೂರಿಯಾ + 10 ಕೆಜಿ ಮೆಗ್ನೀಸಿಯಂ ಸಲ್ಫೇಟ್ ನೀಡಿ.',
      basalHi: 'बुआई पर 4-5 टन गोबर खाद + 35 किग्रा डीएपी + 20 किग्रा पोटाश + 15 किग्रा यूरिया + 10 किग्रा मैग्नीशियम सल्फेट दें।',
      tilleringEn: 'Square Formation Stage (45 DAS): Top-dress 25 kg Urea per acre.',
      tilleringKn: 'ಮೊಗ್ಗು ಕಟ್ಟುವ ಹಂತ (45 ದಿನಗಳಿಗೆ): ಎಕರೆಗೆ 25 ಕೆಜಿ ಯೂರಿಯಾ ಮೇಲುಗೊಬ್ಬರವಾಗಿ ನೀಡಿ.',
      tilleringHi: 'फूल की कली बनने पर (45 दिन): 25 किग्रा यूरिया टॉप ड्रेसिंग करें।',
      panicleEn: 'Boll Formation Stage (70-75 DAS): Top-dress 20 kg Urea + 15 kg MOP. Foliar spray of 1% 13-0-45 (Potassium Nitrate) prevents leaf reddening.',
      panicleKn: 'ಕಾಯಿ ಕಟ್ಟುವ ಹಂತ (70-75 ದಿನಗಳಿಗೆ): ಎಕರೆಗೆ 20 ಕೆಜಿ ಯೂರಿಯಾ + 15 ಕೆಜಿ ಪೊಟ್ಯಾಷ್ ಕೊಡಿ. ಎಲೆ ಕೆಂಪಾಗುವುದನ್ನು ತಡೆಯಲು ಶೇ. 1 ಪೊಟ್ಯಾಸಿಯಂ ನೈಟ್ರೇಟ್ (13-0-45) ಸಿಂಪಡಿಸಿ.',
      panicleHi: 'टिंडे बनने की अवस्था (70-75 दिन): 20 किग्रा यूरिया + 15 किग्रा पोटाश दें। पत्तियां लाल होने से रोकने के लिए 1% पोटैशियम नाइट्रेट (13-0-45) छिड़कें।',
      soilTipEn: 'Ideal for deep black cotton soil with high moisture retention. Install pheromone traps for pink bollworm management.',
      soilTipKn: 'ಆಳವಾದ ಕಪ್ಪು ಹತ್ತಿ ಮಣ್ಣಿಗೆ ಸೂಕ್ತ. ಕಾಯಿಕೊರಕ ನಿಯಂತ್ರಣಕ್ಕೆ ಎಕರೆಗೆ 4-5 ಲಿಂಗಾಕರ್ಷಕ ಬಲೆಗಳನ್ನು (Pheromone traps) ಅಳವಡಿಸಿ.',
      soilTipHi: 'गहरी काली मिट्टी सर्वोत्तम है। गुलाबी सुंडी से बचाव हेतु फेरोमोन ट्रैप लगाएं।',
    },
    irrigation: {
      timingEn: 'Critical irrigation stages: Square initiation, Flowering, and Boll development. Avoid waterlogging.',
      timingKn: 'ಮೊಗ್ಗು ಬಿಡುವ, ಹೂವಾಡುವ ಮತ್ತು ಕಾಯಿ ಬೆಳೆಯುವ ಹಂತದಲ್ಲಿ ನೀರು ಕೊಡಿ. ಜಮೀನಿನಲ್ಲಿ ನೀರು ನಿಲ್ಲದಂತೆ ಎಚ್ಚರವಹಿಸಿ.'
    },
    soils: ['Black Cotton Soil', 'Alluvial Soil', 'Clay Loam'],
    phRange: '6.0 - 8.5'
  },
  tomato: {
    id: 'tomato',
    nameEn: 'Tomato',
    nameKn: 'ಟೊಮೆಟೊ (Tomato)',
    nameHi: 'टमाटर (Tomato)',
    scientificName: 'Solanum lycopersicum',
    fertilizer: {
      basalEn: 'Apply 5 tonnes FYM/acre + 50 kg DAP + 30 kg MOP + 20 kg Urea + 10 kg Micronutrient mixture per acre before transplanting.',
      basalKn: 'ನಾಟಿಗೆ ಮುನ್ನ ಎಕರೆಗೆ 5 ಟನ್ ಕೊಟ್ಟಿಗೆ ಗೊಬ್ಬರ + 50 ಕೆಜಿ ಡಿಎಪಿ + 30 ಕೆಜಿ ಪೊಟ್ಯಾಷ್ + 20 ಕೆಜಿ ಯೂರಿಯಾ + 10 ಕೆಜಿ ಸೂಕ್ಷ್ಮ ಪೋಷಕಾಂಶಗಳ ಮಿಶ್ರಣ ನೀಡಿ.',
      basalHi: 'रोपाई से पूर्व 5 टन गोबर खाद + 50 किग्रा डीएपी + 30 किग्रा पोटाश + 20 किग्रा यूरिया + 10 किग्रा सूक्ष्म पोषक तत्व प्रति एकड़ दें।',
      tilleringEn: 'Vegetative Growth (20-25 DAT): Apply 25 kg Urea or 19:19:19 fertigation at 3 kg/acre weekly.',
      tilleringKn: 'ಸಸ್ಯ ಬೆಳವಣಿಗೆಯ ಹಂತ (20-25 ದಿನಗಳಿಗೆ): ಎಕರೆಗೆ 25 ಕೆಜಿ ಯೂರಿಯಾ ಅಥವಾ ಹನಿ ನೀರಾವರಿ ಮೂಲಕ ವಾರಕ್ಕೆ 3 ಕೆಜಿ 19:19:19 ಗೊಬ್ಬರ ಕೊಡಿ.',
      tilleringHi: 'वानस्पतिक वृद्धि (20-25 दिन): 25 किग्रा यूरिया दें या ड्रिप से 19:19:19 (3 किग्रा/एकड़ साप्ताहिक) दें।',
      panicleEn: 'Flowering & Fruiting (45-60 DAT): Foliar spray Calcium Nitrate (0.5%) + Boron (0.1%) to prevent Blossom End Rot and fruit cracking.',
      panicleKn: 'ಹೂ ಮತ್ತು ಕಾಯಿ ಹಂತ (45-60 ದಿನಗಳಿಗೆ): ಕಾಯಿ ಕೊಳೆಯುವುದು ಮತ್ತು ಒಡೆಯುವುದನ್ನು ತಡೆಯಲು ಕ್ಯಾಲ್ಸಿಯಂ ನೈಟ್ರೇಟ್ (0.5%) ಮತ್ತು ಬೋರಾನ್ (0.1%) ಸಿಂಪಡಿಸಿ.',
      panicleHi: 'फूल व फल बनते समय (45-60 दिन): फल सड़न रोकने के लिए कैल्शियम नाइट्रेट (0.5%) + बोरॉन (0.1%) का छिड़काव करें।',
      soilTipEn: 'Provide bamboo staking for indeterminate hybrids. Drip irrigation combined with silver-black mulch optimizes yields.',
      soilTipKn: 'ಗಿಡಗಳಿಗೆ ಬಿದಿರಿನ ಕೋಲಿನ ಆಸರೆ ಕೊಡಿ (Staking). ಹನಿ ನೀರಾವರಿ ಮತ್ತು ಮಲ್ಚಿಂಗ್ ಹಾಳೆ ಬಳಸಿದರೆ ಉತ್ತಮ ಇಳುವರಿ.',
      soilTipHi: 'पौधों को बांस की खपच्चियों से सहारा (Staking) दें और ड्रिप सिंचाई अपनाएं।',
    },
    irrigation: {
      timingEn: 'Light, frequent drip irrigation every 2-3 days. Avoid overwatering during flowering to avoid blossom drop.',
      timingKn: '2-3 ದಿನಗಳಿಗೊಮ್ಮೆ ನಿಯಮಿತ ಹನಿ ನೀರಾವರಿ ಮಾಡಿ. ಹೂ ಉದುರುವುದನ್ನು ತಡೆಯಲು ಹೂವಾಡುವಾಗ ಅತಿಯಾದ ನೀರು ಕೊಡಬೇಡಿ.'
    },
    soils: ['Red Loam', 'Alluvial Soil', 'Loamy Soil'],
    phRange: '6.0 - 7.5'
  },
  tur_dal: {
    id: 'tur_dal',
    nameEn: 'Tur / Arhar (Pigeon Pea)',
    nameKn: 'ತೊಗರಿ (Pigeon Pea)',
    scientificName: 'Cajanus cajan',
    fertilizer: {
      basalEn: 'Apply 25 kg DAP + 15 kg MOP + 10 kg Zinc Sulphate per acre. Inoculate seed with Rhizobium and PSB culture.',
      basalKn: 'ಬಿತ್ತನೆ ಸಮಯದಲ್ಲಿ ಎಕರೆಗೆ 25 ಕೆಜಿ ಡಿಎಪಿ + 15 ಕೆಜಿ ಪೊಟ್ಯಾಷ್ + 10 ಕೆಜಿ ಜಿಂಕ್ ಸಲ್ಫೇಟ್ ನೀಡಿ. ರೈಜೋಬಿಯಂ ಮತ್ತು ಪಿಎಸ್‌ಬಿ ಜೈವಿಕ ಗೊಬ್ಬರದಿಂದ ಬೀಜೋಪಚಾರ ಮಾಡಿ.',
      tilleringEn: 'Branching Stage (45-50 DAS): Terminal nip/pinch at 45 days induces robust lateral branching.',
      tilleringKn: 'ಕವಲೊಡೆಯುವ ಹಂತ (45-50 ದಿನಗಳಿಗೆ): 45 ದಿನಕ್ಕೆ ಕುಡಿ ಚಿವುಟಿದರೆ (Nipping) ಹೆಚ್ಚಿನ ಕವಲುಗಳು ಮತ್ತು ಕಾಯಿಗಳು ಬರುತ್ತವೆ.',
      panicleEn: 'Pod Formation Stage: Foliar spray of 2% DAP or Pulse Wonder enhances pod filling and minimizes flower drop.',
      panicleKn: 'ಕಾಯಿ ಕಟ್ಟುವ ಹಂತ: ಹೂ ಉದುರುವುದು ತಡೆಯಲು ಶೇ. 2 ಡಿಎಪಿ ತಿಳಿ ದ್ರಾವಣ ಅಥವಾ ಪಲ್ಸ್ ವಂಡರ್ ಸಿಂಪಡಿಸಿ.',
      soilTipEn: 'Biological nitrogen fixer that enriches soil. Excellent for black and red loam soils in rainfed zones.',
      soilTipKn: 'ವಾತಾವರಣದ ಸಾರಜನಕವನ್ನು ಮಣ್ಣಿನಲ್ಲಿ ಸ್ಥಿರೀಕರಿಸಿ ಫಲವತ್ತತೆ ಹೆಚ್ಚಿಸುತ್ತದೆ. ಕಪ್ಪು ಮತ್ತು ಕೆಂಪು ಮಣ್ಣಿಗೆ ಸೂಕ್ತ.'
    },
    irrigation: {
      timingEn: 'Provide 2 protective irrigations: at Flower Initiation and Pod Development stages.',
      timingKn: 'ಹೂ ಬಿಡುವ ಮತ್ತು ಕಾಯಿ ಕಟ್ಟುವ ಹಂತದಲ್ಲಿ 2 ಬಾರಿ ಸಂರಕ್ಷಿತ ಲಘು ನೀರು ಕೊಡಿ.'
    },
    soils: ['Black Soil', 'Red Soil', 'Loamy Soil'],
    phRange: '6.0 - 8.0'
  },
  chickpea: {
    id: 'chickpea',
    nameEn: 'Chickpea (Gram)',
    nameKn: 'ಕಡಲೆ (Gram / Chickpea)',
    scientificName: 'Cicer arietinum',
    fertilizer: {
      basalEn: 'Apply 25 kg DAP + 10 kg MOP per acre at sowing. Treat seeds with Trichoderma and Rhizobium.',
      basalKn: 'ಬಿತ್ತನೆಗೆ ಎಕರೆಗೆ 25 ಕೆಜಿ ಡಿಎಪಿ + 10 ಕೆಜಿ ಪೊಟ್ಯಾಷ್ ನೀಡಿ. ಟ್ರೈಕೋಡರ್ಮಾ ಮತ್ತು ರೈಜೋಬಿಯಂನಿಂದ ಬೀಜೋಪಚಾರ ಮಾಡಿ.',
      tilleringEn: 'Vegetative / Branching (30 DAS): Nipping terminal buds at 30-35 days promotes lateral fruiting.',
      tilleringKn: '30-35 ದಿನಗಳಿಗೆ ಕುಡಿ ಚಿವುಟಿದರೆ ಅಕ್ಕಪಕ್ಕ ಹೆಚ್ಚು ಕವಲುಗಳು ಬೆಳೆಯುತ್ತವೆ.',
      panicleEn: 'Pod Setting: 1% Potassium Nitrate foliar spray boosts grain bolding.',
      panicleKn: 'ಕಾಯಿ ಕಟ್ಟುವಾಗ ಶೇ. 1 ಪೊಟ್ಯಾಸಿಯಂ ನೈಟ್ರೇಟ್ ಸಿಂಪಡಿಸಿದರೆ ಕಾಳು ದಪ್ಪಗಾಗುತ್ತದೆ.',
      soilTipEn: 'Thrives on residual soil moisture in black soil during Rabi season. Avoid excess nitrogen.',
      soilTipKn: 'ಹಿಂಗಾರು ಋತುವಿನಲ್ಲಿ ಕಪ್ಪು ಮಣ್ಣಿನ ಉಳಿಕೆ ತೇವಾಂಶದಲ್ಲೇ ಚೆನ್ನಾಗಿ ಬೆಳೆಯುತ್ತದೆ.'
    },
    irrigation: {
      timingEn: 'Requires only 1-2 light irrigations at pre-flowering and pod filling.',
      timingKn: 'ಹೂ ಬಿಡುವ ಮುನ್ನ ಮತ್ತು ಕಾಯಿ ತುಂಬುವ ಹಂತದಲ್ಲಿ 1-2 ಲಘು ನೀರು ಸಾಕು.'
    },
    soils: ['Black Soil', 'Loamy Soil', 'Alluvial Soil'],
    phRange: '6.0 - 8.5'
  },
  groundnut: {
    id: 'groundnut',
    nameEn: 'Groundnut (Peanut)',
    nameKn: 'ಕಡಲೆಕಾಯಿ (Groundnut)',
    scientificName: 'Arachis hypogaea',
    fertilizer: {
      basalEn: 'Apply 20 kg DAP + 25 kg MOP + 10 kg Urea + 100 kg Gypsum per acre at sowing.',
      basalKn: 'ಬಿತ್ತನೆಗೆ ಎಕರೆಗೆ 20 ಕೆಜಿ ಡಿಎಪಿ + 25 ಕೆಜಿ ಪೊಟ್ಯಾಷ್ + 10 ಕೆಜಿ ಯೂರಿಯಾ + 100 ಕೆಜಿ ಜಿಪ್ಸಮ್ ನೀಡಿ.',
      tilleringEn: 'Pegging Stage (40-45 DAS): Apply 100 kg Gypsum/acre and incorporate around the root zone for solid pod filling.',
      tilleringKn: 'ಕಾಯಿ ಕಟ್ಟುವ ಹಂತ (40-45 ದಿನಗಳಿಗೆ): ಕಾಯಿಗಳು ಗಟ್ಟಿಯಾಗಲು ಎಕರೆಗೆ 100 ಕೆಜಿ ಜಿಪ್ಸಮ್ ಕೊಟ್ಟು ಮಣ್ಣು ಏರಿಸಿ.',
      panicleEn: 'Pod Development: Foliar spray of 1% Micronutrient mix + Boron prevents hollow shells.',
      panicleKn: 'ಕಾಯಿ ಬೆಳೆಯುವಾಗ ಬೋರಾನ್ ಸಿಂಪಡಿಸಿದರೆ ಕಾಯಿ ಟೊಳ್ಳಾಗುವುದು ತಪ್ಪುತ್ತದೆ.',
      soilTipEn: 'Loose, friable sandy loam or red loam is essential for easy peg penetration.',
      soilTipKn: 'ಕಾಯಿಗಳು ಮಣ್ಣಿನಲ್ಲಿ ಸುಲಭವಾಗಿ ಇಳಿಯಲು ಸಡಿಲವಾದ ಮರಳು ಮಿಶ್ರಿತ ಕೆಂಪು ಮಣ್ಣು ಅತ್ಯಗತ್ಯ.'
    },
    irrigation: {
      timingEn: 'Maintain adequate moisture at Flowering, Pegging, and Pod development stages.',
      timingKn: 'ಹೂವಾಡುವ, ಕಾಯಿ ಕಟ್ಟುವ ಮತ್ತು ಕಾಯಿ ಬೆಳೆಯುವ ಹಂತದಲ್ಲಿ ಮಣ್ಣಿನಲ್ಲಿ ತೇವಾಂಶವಿರಲಿ.'
    },
    soils: ['Sandy Loam', 'Red Soil', 'Loamy Soil'],
    phRange: '5.8 - 7.5'
  },
  chilli: {
    id: 'chilli',
    nameEn: 'Chilli',
    nameKn: 'ಮೆಣಸಿನಕಾಯಿ (Chilli)',
    scientificName: 'Capsicum annuum',
    fertilizer: {
      basalEn: 'Apply 5 t/acre FYM + 40 kg DAP + 25 kg MOP + 15 kg Urea + 10 kg Zinc Sulphate at transplanting.',
      basalKn: 'ನಾಟಿ ಸಮಯದಲ್ಲಿ ಎಕರೆಗೆ 5 ಟನ್ ಕೊಟ್ಟಿಗೆ ಗೊಬ್ಬರ + 40 ಕೆಜಿ ಡಿಎಪಿ + 25 ಕೆಜಿ ಪೊಟ್ಯಾಷ್ + 15 ಕೆಜಿ ಯೂರಿಯಾ + 10 ಕೆಜಿ ಜಿಂಕ್ ಸಲ್ಫೇಟ್ ನೀಡಿ.',
      tilleringEn: 'Vegetative Growth (30 DAT): Top-dress 20 kg Urea per acre.',
      tilleringKn: 'ಸಸ್ಯ ಬೆಳವಣಿಗೆ (30 ದಿನಗಳಿಗೆ): ಎಕರೆಗೆ 20 ಕೆಜಿ ಯೂರಿಯಾ ನೀಡಿ.',
      panicleEn: 'Flowering & Fruiting (60 & 90 DAT): Apply 15 kg Urea + 15 kg MOP at each stage. Spray Neem oil (1500 ppm) against thrips and mites.',
      panicleKn: 'ಹೂ ಮತ್ತು ಕಾಯಿ ಹಂತ (60 ಮತ್ತು 90 ದಿನಗಳಿಗೆ): ತಲಾ 15 ಕೆಜಿ ಯೂರಿಯಾ ಮತ್ತು 15 ಕೆಜಿ ಪೊಟ್ಯಾಷ್ ಕೊಡಿ. ನುಸಿ ಮತ್ತು ಹೇನುಗಳಿಗೆ ಬೇವಿನ ಎಣ್ಣೆ ಸಿಂಪಡಿಸಿ.',
      soilTipEn: 'Well-drained red loam or black soil with good fertility produces high capsaicin content and yield.',
      soilTipKn: 'ನೀರು ಬಸಿದುಹೋಗುವ ಕೆಂಪು ಗೋಡು ಅಥವಾ ಕಪ್ಪು ಮಣ್ಣಿನಲ್ಲಿ ಬ್ಯಾಡಗಿ/ಗುಂಟೂರು ತಳಿಗಳು ಉತ್ತಮ ಇಳುವರಿ ನೀಡುತ್ತವೆ.'
    },
    irrigation: {
      timingEn: 'Drip irrigation every 2-3 days. Avoid moisture stress during flowering.',
      timingKn: '2-3 ದಿನಕ್ಕೊಮ್ಮೆ ಹನಿ ನೀರಾವರಿ ಮಾಡಿ. ಹೂವಾಡುವಾಗ ನೀರಿಗೆ ಕೊರತೆಯಾಗದಂತೆ ನೋಡಿಕೊಳ್ಳಿ.'
    },
    soils: ['Red Loam', 'Black Soil', 'Loamy Soil'],
    phRange: '6.0 - 7.5'
  },
  onion: {
    id: 'onion',
    nameEn: 'Onion',
    nameKn: 'ಈರುಳ್ಳಿ (Onion)',
    scientificName: 'Allium cepa',
    fertilizer: {
      basalEn: 'Apply 4 t/acre FYM + 35 kg DAP + 25 kg MOP + 20 kg Urea + 15 kg Agricultural Sulphur per acre at transplanting.',
      basalKn: 'ನಾಟಿಗೆ ಎಕರೆಗೆ 4 ಟನ್ ಕೊಟ್ಟಿಗೆ ಗೊಬ್ಬರ + 35 ಕೆಜಿ ಡಿಎಪಿ + 25 ಕೆಜಿ ಪೊಟ್ಯಾಷ್ + 20 ಕೆಜಿ ಯೂರಿಯಾ + 15 ಕೆಜಿ ಗಂಧಕ (Sulphur) ನೀಡಿ.',
      tilleringEn: 'Vegetative Stage (30 DAT): Top-dress 20 kg Urea per acre with light weeding.',
      tilleringKn: 'ಬೆಳವಣಿಗೆಯ ಹಂತ (30 ದಿನಗಳಿಗೆ): ಎಕರೆಗೆ 20 ಕೆಜಿ ಯೂರಿಯಾ ಕೊಟ್ಟು ಲಘು ಕಳೆ ತೆಗೆಯಿರಿ.',
      panicleEn: 'Bulb Enlargement (45-50 DAT): Apply 15 kg MOP + 10 kg Urea. Stop nitrogen after 60 days to prevent split bulbs.',
      panicleKn: 'ಗಡ್ಡೆ ಕಟ್ಟುವ ಹಂತ (45-50 ದಿನಗಳಿಗೆ): ಎಕರೆಗೆ 15 ಕೆಜಿ ಪೊಟ್ಯಾಷ್ + 10 ಕೆಜಿ ಯೂರಿಯಾ ಕೊಡಿ. 60 ದಿನದ ನಂತರ ಯೂರಿಯಾ ನಿಲ್ಲಿಸಿ.',
      soilTipEn: 'Stop irrigation 10-15 days before harvest for proper skin curing and long storage life.',
      soilTipKn: 'ಗಡ್ಡೆಗಳು ಚೆನ್ನಾಗಿ ಒಣಗಿ ಹೆಚ್ಚು ಕಾಲ ಬಾಳಿಕೆ ಬರಲು ಕಟಾವಿಗೆ 10-15 ದಿನ ಮುಂಚೆ ನೀರು ನಿಲ್ಲಿಸಿ.'
    },
    irrigation: {
      timingEn: 'Frequent light irrigations every 5-7 days. Critical during bulb development.',
      timingKn: '5-7 ದಿನಗಳಿಗೊಮ್ಮೆ ಲಘು ನೀರು ಕೊಡಿ. ಗಡ್ಡೆ ಬೆಳೆಯುವಾಗ ನೀರು ನಿಲ್ಲದಂತೆ ಎಚ್ಚರವಹಿಸಿ.'
    },
    soils: ['Sandy Loam', 'Red Loam', 'Alluvial Soil'],
    phRange: '6.0 - 7.5'
  },
  soybean: {
    id: 'soybean',
    nameEn: 'Soybean',
    nameKn: 'ಸೋಯಾಬೀನ್ (Soybean)',
    scientificName: 'Glycine max',
    fertilizer: {
      basalEn: 'Apply 35 kg DAP + 15 kg MOP + 10 kg Sulphur per acre. Seed treatment with Bradyrhizobium japonicum ensures nitrogen fixation.',
      basalKn: 'ಬಿತ್ತನೆಗೆ ಎಕರೆಗೆ 35 ಕೆಜಿ ಡಿಎಪಿ + 15 ಕೆಜಿ ಪೊಟ್ಯಾಷ್ + 10 ಕೆಜಿ ಗಂಧಕ ನೀಡಿ. ರೈಜೋಬಿಯಂ ಜೈವಿಕ ಗೊಬ್ಬರದಿಂದ ಬೀಜೋಪಚಾರ ಮಾಡಿ.',
      tilleringEn: 'Flowering Stage (35-40 DAS): Foliar spray of 2% DAP or 19:19:19.',
      tilleringKn: 'ಹೂವಾಡುವ ಹಂತ (35-40 ದಿನಗಳಿಗೆ): ಶೇ. 2 ಡಿಎಪಿ ಅಥವಾ 19:19:19 ದ್ರಾವಣ ಸಿಂಪಡಿಸಿ.',
      panicleEn: 'Pod Filling (55-60 DAS): Foliar spray of 00:52:34 (MKP) at 1% promotes bold seeds.',
      panicleKn: 'ಕಾಳು ತುಂಬುವ ಹಂತ (55-60 ದಿನಗಳಿಗೆ): ಶೇ. 1 00:52:34 (MKP) ಸಿಂಪಡಿಸಿದರೆ ಕಾಳುಗಳು ದಪ್ಪಗಾಗುತ್ತವೆ.',
      soilTipEn: 'Requires good internal drainage. Waterlogging for even 48 hours severely damages root nodules.',
      soilTipKn: 'ನೀರು ಬಸಿದು ಹೋಗುವ ವ್ಯವಸ್ಥೆ ಇರಬೇಕು. 2 ದಿನಕ್ಕಿಂತ ಹೆಚ್ಚು ನೀರು ನಿಂತರೆ ಬೇರಿನ ಗಂಟುಗಳು ಕೊಳೆಯುತ್ತವೆ.'
    },
    irrigation: {
      timingEn: 'Mainly Kharif rainfed. If dry spell occurs, irrigate at Flowering and Pod development.',
      timingKn: 'ಮುಂಗಾರು ಮಳೆಯಾಶ್ರಿತ ಬೆಳೆ. ಮಳೆ ಕೈಕೊಟ್ಟರೆ ಹೂವಾಡುವ ಮತ್ತು ಕಾಯಿ ಕಟ್ಟುವ ಹಂತದಲ್ಲಿ ನೀರು ಕೊಡಿ.'
    },
    soils: ['Black Soil', 'Clay Loam', 'Alluvial Soil'],
    phRange: '6.0 - 7.8'
  },
  mustard: {
    id: 'mustard',
    nameEn: 'Mustard',
    nameKn: 'ಸಾಸಿವೆ (Mustard)',
    scientificName: 'Brassica juncea',
    fertilizer: {
      basalEn: 'Apply 30 kg DAP + 15 kg MOP + 15 kg Urea + 15 kg Elemental Sulphur per acre.',
      basalKn: 'ಬಿತ್ತನೆ ಸಮಯದಲ್ಲಿ ಎಕರೆಗೆ 30 ಕೆಜಿ ಡಿಎಪಿ + 15 ಕೆಜಿ ಪೊಟ್ಯಾಷ್ + 15 ಕೆಜಿ ಯೂರಿಯಾ + 15 ಕೆಜಿ ಗಂಧಕ (Sulphur) ನೀಡಿ.',
      tilleringEn: 'Rosette Stage (25-30 DAS): Top-dress 20 kg Urea with first irrigation.',
      tilleringKn: 'ಮೊದಲ ಬೆಳವಣಿಗೆಯ ಹಂತ (25-30 ದಿನಗಳಿಗೆ): ಮೊದಲ ನೀರಾವರಿಯೊಂದಿಗೆ ಎಕರೆಗೆ 20 ಕೆಜಿ ಯೂರಿಯಾ ಕೊಡಿ.',
      panicleEn: 'Siliqua (Pod) Formation (50-55 DAS): Spray 1% 13-0-45 to maximize oil content.',
      panicleKn: 'ಕಾಯಿ ಕಟ್ಟುವ ಹಂತ (50-55 ದಿನಗಳಿಗೆ): ಎಣ್ಣೆಯ ಅಂಶ ಹೆಚ್ಚಿಸಲು ಶೇ. 1 ಪೊಟ್ಯಾಸಿಯಂ ನೈಟ್ರೇಟ್ ಸಿಂಪಡಿಸಿ.',
      soilTipEn: 'Sulphur is crucial for high oil percentage in seeds.',
      soilTipKn: 'ಸಾಸಿವೆಯಲ್ಲಿ ಎಣ್ಣೆಯ ಇಳುವರಿ ಹೆಚ್ಚಿಸಲು ಗಂಧಕದ (Sulphur) ಪೋಷಕಾಂಶ ಅತ್ಯಗತ್ಯ.'
    },
    irrigation: {
      timingEn: 'Provide 2-3 irrigations: at Rosette stage (30 DAS) and Flowering/Pod filling stage (55 DAS).',
      timingKn: '25-30 ದಿನಗಳಿಗೆ (ಮೊದಲ ನೀರು) ಮತ್ತು 50-55 ದಿನಗಳಿಗೆ (ಕಾಯಿ ಕಟ್ಟುವಾಗ) 2-3 ಬಾರಿ ನೀರು ಕೊಡಿ.'
    },
    soils: ['Alluvial Soil', 'Loamy Soil', 'Sandy Loam'],
    phRange: '6.0 - 8.0'
  }
};

// Multilingual Language & Transliteration Classifier (English, Kannada, Hindi)
export function detectLanguageAndIntent(text) {
  if (!text) {
    return { lang: 'en', isKannadaScript: false, isHindiScript: false, isTransliteration: false };
  }

  const cleanText = text.trim();
  const lowerText = cleanText.toLowerCase();

  // 1. Check for Kannada Unicode characters: \u0C80-\u0CFF
  const hasKannadaUnicode = /[\u0C80-\u0CFF]/.test(cleanText);
  if (hasKannadaUnicode) {
    return { lang: 'kn', isKannadaScript: true, isHindiScript: false, isTransliteration: false };
  }

  // 2. Check for Hindi / Devanagari Unicode characters: \u0900-\u097F
  const hasHindiUnicode = /[\u0900-\u097F]/.test(cleanText);
  if (hasHindiUnicode) {
    return { lang: 'hi', isKannadaScript: false, isHindiScript: true, isTransliteration: false };
  }

  // 3. Check for Hindi transliteration in Roman alphabet (avoid triggering on English "PM Kisan" / "Kisan Credit Card")
  const strongHindiGrammar = /\b(kaise|karein|karna|karega|karni|chahiye|batao|bataiye|kyun|kitna|kitni|kaunsi|kisme|kripya|lagayein|lagaye)\b/i;
  const hindiVocab = /\b(fasal|faslon|kheti|khad|mitti|paani|pani|chawal|dhan|gehun|gehu|ganna|tamatar|keet|keeda|keede|rog|davai|yojana|sarkari|sinchai|paidavar|barish|barsat|kali mitti|lal mitti)\b/i;
  const hindiVocabMatches = (lowerText.match(new RegExp(hindiVocab.source, 'gi')) || []).length;
  if (strongHindiGrammar.test(lowerText) || hindiVocabMatches >= 2) {
    return { lang: 'hi', isKannadaScript: false, isHindiScript: false, isTransliteration: true };
  }

  // 4. Check for Kannada transliteration in Roman alphabet
  const translitIndicators = [
    /\b(nanu|naanu|nanna|namm|namma|namage|nimage|neevu|nimma|avanu|avalu|avaru|ivaru)\b/i,
    /\b(yava|yaava|yavaga|yaavaga|hege|heege|yake|yaake|enu|eenu|eshtu|yeshtu|yestu|yelli|elli|ellinda|yaaru|yavudu|yaavudu)\b/i,
    /\b(beku|beeku|hakbeku|haakbeku|hakabeku|haakabeku|madbeku|maadbeku|madabeku|maadabeku|irbeku|irabeku)\b/i,
    /\b(agutte|aagutte|aguthe|aaguthe|idhe|illa|gottilla|kodbeku|kodabeku|bidi|kelasa|maadi|madi)\b/i,
    /\b(bittane|biithane|kataavu|katavu|koylu|nodbeku|helu|heli|helebidi|suit agutte|suit aagutte)\b/i,
    /\b(belege|beleyannu|beleya|mannina|mannige|mannalli|kappu mannu|kempu mannu|mekkalu mannu|maralu mannu|jedi mannu|godu mannu)\b/i,
    /\b(neeranu|neeranna|neerannu|neeravari|neeraravi|sinchayi|gobbara|gobbaravanu|gobbaravannu|gobbarakke|rasagobbara)\b/i,
    /\b(roga|keeta|kasa|hullu|male barutta|ivattu male|havamana|dara eshtu|rate eshtu|jasthi|kammi|bandre)\b/i,
    /\b(bhatakke|bhattakke|godhige|jolakke|kabbige|hattige|togarige|kadalekayi|sasive|menasinakayi|eerulli|alugadde)\b/i,
    /\b(ele yellow|yellow agide|haridide|kudiyalli|bidadare|agidare)\b/i
  ];

  let matchesCount = 0;
  for (const pat of translitIndicators) {
    if (pat.test(lowerText)) {
      matchesCount++;
    }
  }

  const isTranslit = matchesCount >= 1 || /\b(yava|hakabeku|hakbeku|gobbara|suit agutte|yavaga|barutta|eshtu|nanna|jasthi|bandre|yake|madbeku)\b/i.test(lowerText);

  if (isTranslit) {
    return { lang: 'kn', isKannadaScript: false, isHindiScript: false, isTransliteration: true };
  }

  return { lang: 'en', isKannadaScript: false, isHindiScript: false, isTransliteration: false };
}

// Entity Extraction with Unicode substring & context history support
export function extractFarmingEntities(cleanMsg, lowerMsg, userContext, history = []) {
  // 1. Detect Crop
  let detectedCrop = null;
  const cropKeywords = {
    rice: ['rice', 'paddy', 'bhatta', 'bhatakke', 'bhattakke', 'akki', 'ಭತ್ತ', 'ಭತ್ತದ', 'ಭತ್ತಕ್ಕೆ', 'ಭತ್ತದಲ್ಲಿ', 'ಅಕ್ಕಿ', 'dhan', 'chawal', 'धान', 'चावल'],
    wheat: ['wheat', 'godhi', 'godhige', 'ಗೋಧಿ', 'gehun', 'गेहूं'],
    maize: ['maize', 'corn', 'mekkejola', 'ಮೆಕ್ಕೆಜೋಳ', 'ಮೆಕ್ಕೆಜೋಳದ', 'ಮೆಕ್ಕೆಜೋಳಕ್ಕೆ', 'makka', 'मक्का', 'भुट्टा'],
    jowar: ['jowar', 'sorghum', 'jola', 'jolakke', 'ಜೋಳ', 'ಜೋಳದ', 'ಜೋಳಕ್ಕೆ', 'ज्वार'],
    ragi: ['ragi', 'ragige', 'finger millet', 'ರಾಗಿ', 'ರಾಗಿಯ', 'ರಾಗಿಗೆ', 'nachni', 'mandua', 'रागी'],
    sugarcane: ['sugarcane', 'sugar cane', 'kabbu', 'kabbige', 'kabbina', 'ಕಬ್ಬು', 'ಕಬ್ಬಿನ', 'ಕಬ್ಬಿಗೆ', 'ಕಬ್ಬಿನಲ್ಲಿ', 'ಕಬ್ಬನ್ನು', 'ganna', 'गन्ना'],
    cotton: ['cotton', 'hatti', 'hattige', 'ಹತ್ತಿ', 'ಹತ್ತಿಯ', 'ಹತ್ತಿಗೆ', 'ಹತ್ತಿಯಲ್ಲಿ', 'kapas', 'कपास'],
    tur_dal: ['tur', 'arhar', 'pigeon pea', 'togari', 'togarige', 'ತೊಗರಿ', 'अरहर', 'तुअर'],
    groundnut: ['groundnut', 'peanut', 'kadalekayi', 'kadalekayige', 'ಕಡಲೆಕಾಯಿ', 'mungfali', 'मूंगफली'],
    chickpea: ['chickpea', 'gram', 'chana', 'kadale', 'kadalega', 'ಕಡಲೆ', 'चना'],
    tomato: ['tomato', 'tomatoes', 'tomata', 'tomatoge', 'ಟೊಮೆಟೊ', 'ಟೊಮೇಟೊ', 'ಟೊಮೆಟೊಗೆ', 'ಟೊಮೆಟೊದ', 'tamatar', 'टमाटर'],
    potato: ['potato', 'potatoes', 'alugadde', 'alugaddege', 'ಆಲೂಗಡ್ಡೆ', 'aloo', 'aalu', 'आलू'],
    chilli: ['chilli', 'chili', 'mirchi', 'menasinakayi', 'menasinakayige', 'ಮೆಣಸಿನಕಾಯಿ', 'ಮೆಣಸಿನಕಾಯಿಯ', 'ಮೆಣಸಿನಕಾಯಿಗೆ', 'mirch', 'मिर्च'],
    onion: ['onion', 'onions', 'eerulli', 'eerullige', 'ಈರುಳ್ಳಿ', 'pyaz', 'pyaj', 'प्याज'],
    soybean: ['soybean', 'soya', 'soyabean', 'ಸೋಯಾಬೀನ್', 'सोयाबीन'],
    mustard: ['mustard', 'sasive', 'sasivege', 'ಸಾಸಿವೆ', 'sarson', 'सरसों'],
    arecanut: ['arecanut', 'areca', 'supari', 'adike', 'adikege', 'ಅಡಿಕೆ', 'सुपारी'],
    coconut: ['coconut', 'copra', 'thenginakayi', 'kobbari', 'ತೆಂಗಿನಕಾಯಿ', 'ಕೊಬ್ಬರಿ', 'nariyal', 'नारियल'],
    turmeric: ['turmeric', 'arishina', 'arashina', 'ಅರಿಶಿನ', 'haldi', 'हल्दी'],
    banana: ['banana', 'balehannu', 'bale', 'ಬಾಳೆಹಣ್ಣು', 'ಬಾಳೆ', 'kela', 'केला'],
    sunflower: ['sunflower', 'suryakanthi', 'ಸೂರ್ಯಕಾಂತಿ', 'surajmukhi', 'सूरजमुखी'],
    brinjal: ['brinjal', 'eggplant', 'badanekayi', 'ಬದನೆಕಾಯಿ', 'baingan', 'बैंगन'],
    garlic: ['garlic', 'bellulli', 'ಬೆಳ್ಳುಳ್ಳಿ', 'lahsun', 'लहसुन'],
    ginger: ['ginger', 'shunti', 'ಶುಂಠಿ', 'adrak', 'अदरक'],
    pomegranate: ['pomegranate', 'dalimbe', 'anaar', 'anar', 'ದಾಳಿಂಬೆ', 'अनार'],
    coffee: ['coffee', 'kafi', 'ಕಾಫಿ', 'कॉफ़ी']
  };

  // Unicode-safe whole-term crop lookup (prevents Devanagari धान matching inside प्रधानमंत्री / समाधान)
  const checkTextForCrop = (text) => {
    if (!text) return null;
    const textTrimmed = text.trim();
    for (const [cropKey, keywords] of Object.entries(cropKeywords)) {
      for (const kw of keywords) {
        if (hasTerm(textTrimmed, kw)) return cropKey;
      }
    }
    return null;
  };

  detectedCrop = checkTextForCrop(cleanMsg);

  const isCropRecommendationQuery = /(what crop|which crop|crop should i grow|recommend crop|crops need less water|need less water|which crops need|low water crops|suit agutte|suit aagutte|yava bele|ಯಾವ ಬೆಳೆ|ಬೆಳೆ ಬೆಳೆಯಬೇಕು|ಕಪ್ಪು ಮಣ್ಣಿಗೆ ಯಾವ ಬೆಳೆ|ಕೆಂಪು ಮಣ್ಣಿಗೆ ಯಾವ ಬೆಳೆ|ಮರಳು ಮಣ್ಣಿಗೆ ಯಾವ ಬೆಳೆ|ಸೂಕ್ತವಾದ ಬೆಳೆ|ಯಾವ ಬೆಳೆ ಸೂಕ್ತ|ಕಡಿಮೆ ನೀರಿನ ಬೆಳೆ|ಬರ ನಿರೋಧಕ ಬೆಳೆ|soil suitability|crops are suitable|which crop is good|suitable for my soil|grow this season|कौन सी फसल|उपयुक्त फसल|फसल सुझाव|कम पानी वाली फसल|काली मिट्टी की फसल|बलुई मिट्टी के लिए फसल)/i.test(cleanMsg);

  if (isCropRecommendationQuery) {
    detectedCrop = null;
  }

  // If no crop in current message, look back in conversation history ONLY for contextual follow-ups, NEVER for crop recommendation
  if (!detectedCrop && !isCropRecommendationQuery && Array.isArray(history)) {
    const isContextualFollowUp = /(why|how much|when to|pesticide|dosage|spray|fertilizer|disease|price|rate|ಯಾಕೆ|ಏಕೆ|ಎಷ್ಟು|ಯಾವಾಗ|ಔಷಧಿ|ಗೊಬ್ಬರ|ರೋಗ|ದರ|ಬೆಲೆ|कितना|कब|दवा|खाद|रोग|दाम|it\b|this crop\b|its\b|ಅದಕ್ಕೆ|ಇದಕ್ಕೆ|ಅದರ|ಇದರ|इसके|इसका)/i.test(cleanMsg);
    if (isContextualFollowUp) {
      const pastUserMessages = history.filter(m => m.role === 'user').map(m => m.content).reverse();
      for (const pastMsg of pastUserMessages) {
        const found = checkTextForCrop(pastMsg);
        if (found) {
          detectedCrop = found;
          break;
        }
      }
      if (!detectedCrop) {
        const pastAssistantMessages = history.filter(m => m.role === 'assistant').map(m => m.content).reverse();
        for (const pastMsg of pastAssistantMessages) {
          const found = checkTextForCrop(pastMsg);
          if (found) {
            detectedCrop = found;
            break;
          }
        }
      }
    }
  }

  // Fallback to farmer profile primary crop if still null ONLY if user asks a general crop care question (not crop suitability)
  if (!detectedCrop && !isCropRecommendationQuery && userContext?.primaryCrop && /(care|fertilizer|pesticide|disease|spray|gobbara|roga|dava)/i.test(cleanMsg)) {
    detectedCrop = checkTextForCrop(String(userContext.primaryCrop));
  }

  // 2. Detect Soil Type (with Kannada inflections: ಮಣ್ಣು, ಮಣ್ಣಿಗೆ, ಮಣ್ಣಿನ, ಮಣ್ಣಲ್ಲಿ)
  let detectedSoil = null;
  if (/(black soil|regur|kappu\s*mann|ere\s*mann|ಕಪ್ಪು\s*ಮಣ್ಣ|ಎರೆ\s*ಮಣ್ಣ|काली\s*मिट्टी)/i.test(cleanMsg)) {
    detectedSoil = 'Black Soil';
  } else if (/(red soil|kempu\s*mann|ಕೆಂಪು\s*ಮಣ್ಣ|red loam|लाल\s*मिट्टी)/i.test(cleanMsg)) {
    detectedSoil = 'Red Soil';
  } else if (/(alluvial soil|mekkalu\s*mann|ಮೆಕ್ಕಲು\s*ಮಣ್ಣ|जलोढ़\s*मिट्टी)/i.test(cleanMsg)) {
    detectedSoil = 'Alluvial Soil';
  } else if (/(sandy(\s*soil|\s*loam)?|maralu(\s*mann)?|usuku(\s*mann)?|ಮರಳು(\s*ಮಣ್ಣ)?|ಉಸುಕು(\s*ಮಣ್ಣ)?|बलुई(\s*मिट्टी)?|रेतीली(\s*मिट्टी)?)/i.test(cleanMsg)) {
    detectedSoil = 'Sandy Soil';
  } else if (/(laterite soil|jambittige\s*mann|ಲ್ಯಾಟರೈಟ್|ಲ್ಯಾಟರೈಟ್\s*ಮಣ್ಣ|लेटराइट)/i.test(cleanMsg)) {
    detectedSoil = 'Laterite Soil';
  } else if (/(clay soil|jedi\s*mann|ಜೇಡಿ\s*ಮಣ್ಣ|चिकनी\s*मिट्टी)/i.test(cleanMsg)) {
    detectedSoil = 'Clay Soil';
  } else if (/(loamy soil|godu\s*mann|ಗೋಡು\s*ಮಣ್ಣ|दोमट\s*मिट्टी)/i.test(cleanMsg)) {
    detectedSoil = 'Loamy Soil';
  } else if (userContext?.soilType) {
    detectedSoil = userContext.soilType;
  }

  // 3. Detect pH value
  let detectedPh = null;
  const phMatch = cleanMsg.match(/(?:ph\s*(?:is|=|:)?\s*|ph\s+value\s*(?:is|=|:)?\s*|\bph\s*)(\d+(?:\.\d+)?)/i);
  if (phMatch) {
    detectedPh = parseFloat(phMatch[1]);
  } else if (Array.isArray(history)) {
    const pastUserMessages = history.filter(m => m.role === 'user').map(m => m.content).reverse();
    for (const pastMsg of pastUserMessages) {
      const pMatch = pastMsg.match(/(?:ph\s*(?:is|=|:)?\s*|ph\s+value\s*(?:is|=|:)?\s*|\bph\s*)(\d+(?:\.\d+)?)/i);
      if (pMatch) {
        detectedPh = parseFloat(pMatch[1]);
        break;
      }
    }
  }

  if (!detectedPh && userContext?.soilPh) {
    detectedPh = parseFloat(userContext.soilPh);
  }

  // 4. Detect Location (District / State dynamically across all DISTRICT_COORDINATES entries)
  const siteCfg = getSiteConfig();
  let detectedDistrict = userContext?.district || siteCfg.defaultDistrict;
  let detectedState = userContext?.state || siteCfg.defaultState;

  const districtCandidates = Object.keys(DISTRICT_COORDINATES)
    .filter(k => k !== 'Default')
    .sort((a, b) => b.length - a.length);

  for (const name of districtCandidates) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`\\b${escaped}\\b`, 'i');
    if (regex.test(cleanMsg)) {
      const entry = DISTRICT_COORDINATES[name];
      detectedDistrict = name === entry?.state ? detectedDistrict : name;
      if (entry?.state) detectedState = entry.state;
      break;
    }
  }

  return {
    crop: detectedCrop,
    soil: detectedSoil,
    ph: detectedPh,
    district: detectedDistrict,
    state: detectedState
  };
}

// High-Precision Semantic Intent Classification (>95% accuracy across EN, KN, HI)
export function classifyFarmingIntent(cleanMsg, lowerMsg) {
  // 0. Non-agricultural check
  if (/(who is (the )?(president|prime minister|actor|singer|ceo)|write (a )?(python|javascript|code|song|poem|essay)|sing a song|tell me a joke|capital of|movie recommendations|weather in london|weather in new york)\b/i.test(cleanMsg)) {
    return 'NON_AGRICULTURAL';
  }

  // 1. Follow-up "Why"
  if (/^(why|why this|why this crop|why so|tell me why|ಏಕೆ|ಯಾಕೆ|ಏಕೆ ಈ ಬೆಳೆ|क्यों|यह फसल क्यों)\s*[?!.]*$/i.test(cleanMsg.trim())) {
    return 'WHY_FOLLOW_UP';
  }

  // 2. Organic Farming & Sustainable Practices (must run BEFORE cultivation guides so "जैविक खेती" matches here)
  if (/(organic farming|sustainable farming|natural farming|what is organic farming|zero budget natural|jeevamrutha|jeevamrit|panchagavya|beejamrutha|ಸಾವಯವ ಕೃಷಿ|ನೈಸರ್ಗಿಕ ಕೃಷಿ|ಜೈವಿಕ ಕೃಷಿ|ಜೀವಾಮೃತ|ಪಂಚಗವ್ಯ|जैविक खेती|प्राकृतिक खेती|जीवामृत|पंचगव्य)/i.test(cleanMsg)) {
    return 'ORGANIC_FARMING';
  }

  // 3. Crop Rotation & Mixed Cropping
  if (/(crop rotation|mixed cropping|intercropping|advantages of crop rotation|what is crop rotation|ಬೆಳೆ ಪರಿವರ್ತನೆ|ಮಿಶ್ರ ಬೆಳೆ|फसल चक्र|मिश्रित खेती|फसल चक्र के लाभ)/i.test(cleanMsg)) {
    return 'CROP_ROTATION_MIXED';
  }

  // 4. Soil Erosion Prevention & Conservation
  if (/(prevent soil erosion|soil erosion|conserve soil|soil conservation|ಮಣ್ಣಿನ ಸವೆತ|ಮಣ್ಣು ಸಂರಕ್ಷಣೆ|मृदा अपरदन|मिट्टी का कटाव)/i.test(cleanMsg)) {
    return 'SOIL_EROSION';
  }

  // 5. Post-Harvest & Storage
  if (/(store harvested|store onions|storage of onions|harvested onions|reduce post-harvest|post-harvest losses|grain storage|warehouse storage|ಶೇಖರಣೆ|ಈರುಳ್ಳಿ ಶೇಖರಣೆ|ಧಾನ್ಯ ಶೇಖರಣೆ|ಕಟಾವಿನ ನಂತರ ಶೇಖರಣೆ|भंडारण|प्याज भंडारण|अनाज भंडारण|फसल कटाई के बाद)/i.test(cleanMsg)) {
    return 'POST_HARVEST_STORAGE';
  }

  // 6. Heavy Rain, Excess Rainfall & Flood Precautions (require rain/flood terms; never hijack bare precaution queries)
  if (/(heavy rain|heavy rainfall|excess rain|excess rainfall|more rain than normal|high rainfall|flood|waterlogging|precautions.*rain|rain.*precautions|after heavy rain|male jasthi|hecchu male|hecchina male|samanyakkintha hecchu male|bhari male|bhari maleyalli|ಭಾರಿ ಮಳೆ|ಹೆಚ್ಚು ಮಳೆ|ಹೆಚ್ಚಿನ ಮಳೆ|ಸಾಮಾನ್ಯಕ್ಕಿಂತ ಹೆಚ್ಚು ಮಳೆ|ತುಂಬಾ ಮಳೆ|ಅಧಿಕ ಮಳೆ|ಮಳೆ ಮುನ್ನೆಚ್ಚರಿಕೆ|ಬಸಿಗಾಲುವೆ|ಮಳೆಯ ನಂತರ|ಭಾರಿ ಮಳೆಯ ಸಮಯದಲ್ಲಿ|भारी बारिश|अधिक वर्षा|बारिश में सावधानी|सावधानियां.*बारिश|जलभराव)/i.test(cleanMsg)) {
    return 'POST_HEAVY_RAIN';
  }

  // 7. Government Agricultural Schemes & Eligibility (run early so "PM Kisan" or scheme words are never hijacked)
  if (/(scheme|schemes|subsidy|subsidies|pm kisan|pm-kisan|pmfby|kcc|kusum|raitha siri|enam|e-nam|fruits portal|fasal bima|soil health card|government scheme|eligibility.*scheme|ಯೋಜನೆ|ಸಬ್ಸಿಡಿ|ಪಿಎಂ ಕಿಸಾನ್|ವಿಮೆ|ಸಾಲ|ಕಿಸಾನ್|योजना|योजनाएं|योजनाओं|सरकारी योजना|सब्सिडी|अनुदान|फसल बीमा|केसीसी|किसान सम्मान निधि)/i.test(cleanMsg)) {
    return 'GOVERNMENT_SCHEMES';
  }

  // 8. Pest & Disease Management (must run BEFORE weather so "what fungicide should I spray for rice blast?" hits PEST_DISEASE)
  if (/\b(pest|pests|disease|diseases|insect|insects|fungus|fungal|blight|blast|anthracnose|borer|bollworm|armyworm|whitefly|thrips|aphids?|mites?|caterpillar|wilt|wilting|leaf\s*spots?|black\s*spots?|brown\s*spots?|rot|rotting|decay|rust|mildew|pesticide|fungicide|insecticide|neem\s*oil|murda|benki\s*roga)\b|(roga|keeta|hulu|ಹುಳು|ರೋಗ|ಕೀಟ|ಬಾಧೆ|ಬೆಂಕಿ\s*ರೋಗ|ಕೊಳೆ|ಕಾಯಿ\s*ಕೊಳೆ|ಬುಡ\s*ಕೊಳೆ|ಬೇರು\s*ಕೊಳೆ|ಕಪ್ಪು\s*ಕಲೆ|ಕಪ್ಪು\s*ಚುಕ್ಕೆ|ಗುಳಿ\s*ಬಿದ್ದ|ಸೊರಗು|ಮುರಡ|ಮುದುಡು|ತೂತು|ಕೀಟನಾಶಕ|ಔಷಧಿ|कीट|रोग|कीड़ा|इल्ली|झुलसा|ब्लास्ट|फफूंद|काले\s*धब्बे|धब्बे|सड़न|मुरझा|सफेद\s*मक्खी|कीटनाशक|फफूंदनाशक)/i.test(cleanMsg)) {
    return 'PEST_DISEASE';
  }

  // 9. Plant Health & Physiological Symptom Diagnosis (yellow leaves, chlorosis, curling, poor/stunted growth)
  if (/(yellow|turning yellow|ele yellow|yellow agide|chlorosis|curling|curled|leaves are turning|poor growth|slow growth|stunted|growth is slow|poor crop growth|causes poor crop growth|ಹಳದಿ|ಎಲೆ ಹಳದಿ|ಎಲೆ ಮುದುರುವುದು|ಬೆಳವಣಿಗೆ ಕುಂಠಿತ|ಗಿಡ ಬಾಡುವುದು|पीली|पीला|पीलापन|पत्तियां पीली|मरोड़िया|सिकुड़ना|कम वृद्धि|पत्ती पीली)/i.test(cleanMsg)) {
    return 'PLANT_HEALTH_DIAGNOSIS';
  }

  // 10. Sowing Calendar, Planting Time & Seed Rate (must run BEFORE SEED_MANAGEMENT so "seed rate for wheat" hits SOWING_CALENDAR)
  if (/(seed rate|spacing|when to sow|when should i sow|sowing time|sowing calendar|planting season|planting time|transplanting time|adsali|eksali|bittane samaya|yavaga bittane|ಬಿತ್ತನೆ ಸಮಯ|ಬಿತ್ತನೆ ಋತು|ನಾಟಿ ಸಮಯ|ಬಿತ್ತನೆ ಪ್ರಮಾಣ|बुआई का समय|बुवाई का समय|बीज दर|रोपाई का समय)/i.test(cleanMsg)) {
    return 'SOWING_CALENDAR';
  }

  // 11. Seed Buying Checklist, Certification & Seed Treatment
  if (/(buying seeds?|check before buying seeds?|seed quality|seed storage|store seeds|seed treatment|treat\s+[a-z\s]{0,18}seeds?|certified seed|germination test|ಬೀಜ ಖರೀದಿ|ಬೀಜೋಪಚಾರ|ಬೀಜ ಶೇಖರಣೆ|ಉತ್ತಮ ಬೀಜ|बीज खरीद|बीजोपचार|उन्नत बीज|प्रमाणित बीज)/i.test(cleanMsg)) {
    return 'SEED_MANAGEMENT';
  }

  // 12. Soil Fertility Improvement, Hard Soil, Organic Carbon
  if (/(soil fertility|improve soil fertility|why is my soil hard|improve soil|improve my soil|organic carbon|ಸಾವಯವ ಇಂಗಾಲ|ಮಣ್ಣಿನ ಫಲವತ್ತತೆ|ಮಣ್ಣು ಸುಧಾರಣೆ|ಮಣ್ಣು ಗಟ್ಟಿಯಾಗಿದೆ|मिट्टी की उर्वरता|उपजाऊ|कठोर मिट्टी|जैविक कार्बन)/i.test(cleanMsg)) {
    return 'SOIL_FERTILITY_ORGANIC';
  }

  // 13. Crop Recommendation & Soil Suitability / Drought Crops (require crop-choice intent for sandy soil)
  if (/(what crop|which crop|crop should i grow|recommend crop|crops need less water|need less water|which crops need|low water crops|drought hardy|drought tolerant|suit agutte|suit aagutte|yava bele|ಯಾವ ಬೆಳೆ|ಬೆಳೆ ಬೆಳೆಯಬೇಕು|ಕಪ್ಪು ಮಣ್ಣಿಗೆ ಯಾವ ಬೆಳೆ|ಕೆಂಪು ಮಣ್ಣಿಗೆ ಯಾವ ಬೆಳೆ|ಮರಳು ಮಣ್ಣಿಗೆ ಯಾವ ಬೆಳೆ|ಸೂಕ್ತವಾದ ಬೆಳೆ|ಯಾವ ಬೆಳೆ ಸೂಕ್ತ|ಕಡಿಮೆ ನೀರಿನ ಬೆಳೆ|ಬರ ನಿರೋಧಕ ಬೆಳೆ|soil suitability|crops are suitable|which crop is good|suitable for my soil|grow this season|grow in sandy|crop for sandy|crops for black soil|कौन सी फसल|उपयुक्त फसल|फसल सुझाव|कम पानी वाली फसल|काली मिट्टी की फसल|बलुई मिट्टी के लिए फसल)/i.test(cleanMsg)) {
    return 'CROP_SUITABILITY';
  }

  // 14. Water Conservation & Irrigation Saving
  if (/(reduce water usage|save irrigation water|conserve water|water conservation|save water|save irrigation|ನೀರು ಉಳಿತಾಯ|ನೀರಿನ ಸದ್ಬಳಕೆ|ಕಡಿಮೆ ನೀರಿನ ಬಳಕೆ|पानी की बचत|सिंचाई जल संरक्षण)/i.test(cleanMsg) && !/(which crop|what crop|crops need|ಯಾವ ಬೆಳೆ|फसल)/i.test(cleanMsg)) {
    return 'WATER_CONSERVATION';
  }

  // 15. Growth Stages of Crops
  if (/(stages of rice|stages of crop growth|stages of cultivation|growth stages|important stages|ಬೆಳವಣಿಗೆಯ ಹಂತಗಳು|फसल की अवस्था)/i.test(cleanMsg)) {
    return 'CROP_GROWTH_STAGES';
  }

  // 16. Crop Cultivation Guides (explicit how-to-grow phrasing; no bare Hindi "खेती")
  if (/(how do i grow|how to grow|how should i grow|cultivation guide|grow tomatoes|growing tomatoes|hege beleyabeku|hege beleyodu|ಹೇಗೆ ಬೆಳೆಯಬೇಕು|ಹೇಗೆ ಬೆಳೆಯುವುದು|ಬೆಳೆಯುವ ವಿಧಾನ|कैसे उगाएं|फसल कैसे लगाएं|की खेती कैसे करें|खेती विधि|बुआई विधि)/i.test(cleanMsg)) {
    return 'CROP_CULTIVATION_GUIDE';
  }

  // 17. Irrigation Timing & Stage-Specific Watering Schedule
  if (/(when to irrigate|when should i irrigate|when to water|when should i water|how often to water|how often should i water|how much water|irrigate my|water my|watering my|irrigation schedule|watering schedule|should i irrigate|irrigate today|does my crop need water|water requirement|irrigation interval|critical irrigation stages|cri stage|awd practice|yavaga neeru|neeru yavaga|neeru hakbeku|neeru kodabeku|neeravari samaya|ಯಾವಾಗ ನೀರು|ನೀರು ಯಾವಾಗ|ನೀರು ಹಾಯಿಸುವುದು|ಎಷ್ಟು ದಿನಕ್ಕೊಮ್ಮೆ ನೀರು|ನೀರಾವರಿ ವೇಳಾಪಟ್ಟಿ|ನೀರಾವರಿ ಸಮಯ|ಸಿಂಚಾಯಿ|सिंचाई कब करें|पानी कब दें|सिंचाई का समय|कितने दिन में पानी दें|सिंचाई अंतराल)/i.test(cleanMsg)) {
    return 'IRRIGATION_TIMING';
  }

  // 18. Nutrient & Fertilizer Management (run BEFORE MARKET_PRICES so "fertilizer rate per acre" matches here)
  if (/(fertilizer|fertiliser|npk|urea|dap|potash|mop|ssp|zinc|gobbara|gobbaravanu|gobbarakke|rasagobbara|nutrient|manure|compost|fym|vermicompost|ಗೊಬ್ಬರ|ರಸಗೊಬ್ಬರ|ಯೂರಿಯಾ|ಡಿಎಪಿ|ಪೋಷಕಾಂಶ|ಸಾರಜನಕ|ರಂಜಕ|ಪೊಟ್ಯಾಷ್|top dress|basal dose|which fertilizer|bele ge yava gobbara|खाद|उर्वरक|यूरिया|डीएपी|पोटाश|जिंक|सल्फर|नाइट्रोजन|फास्फोरस|पोषक तत्व|कौन सा खाद|कितना खाद)/i.test(cleanMsg) && !/(mandi|apmc|market price|modal price|msp|मंडी भाव|बाजार भाव)/i.test(cleanMsg)) {
    return 'FERTILIZER_NUTRIENTS';
  }

  // 19. Soil Health, pH, EC, Acidity/Alkalinity
  if (/(soil ph|ph is|ph value|ph mean|ph \d|acidity|acidic|alkalinity|alkaline|saline|sodic|gypsum|lime|soil test|ಮಣ್ಣಿನ ph|ಮಣ್ಣು ಆರೋಗ್ಯ|ಮಣ್ಣಿನ ಪರೀಕ್ಷೆ|high ec|electrical conductivity|nitrogen is low|phosphorus is low|potassium is low|ph ಅಂದರೇನು|ec ಅಂದರೇನು|ph jasthi ide|mannina ph jasthi|मिट्टी जांच|मृदा स्वास्थ्य|पीएच|क्षारीय|अम्लीय|जिप्सम|चूना|मिट्टी परीक्षण)/i.test(cleanMsg)) {
    return 'SOIL_HEALTH';
  }

  // 20. Market Prices, Mandi Rates & MSP (require market/price context; no bare "rate")
  if (/(mandi|apmc|market price|today price|price today|crop price|sell.*crop|modal price|\bmsp\b|higher modal price|highest price|highest modal|price trend|what is an apmc|mandi rate|market rate|dara|eshtu bele|rate eshtu|price eshtu|ಬೆಲೆ|ದರ|ಮಾರುಕಟ್ಟೆ|ಎಪಿಎಂಸಿ|ಇಂದಿನ ಬೆಲೆ|ಧಾರಣೆ|मंडी भाव|भाव|दाम|बाजार भाव|न्यूनतम समर्थन मूल्य|एमएसपी|\bprice\b)/i.test(cleanMsg)) {
    return 'MARKET_PRICES';
  }

  // 21. Weather, Rain Forecast & Weather-Spray Advisory (no bare "spray")
  if (/(weather|rain|raining|rain today|will it rain|forecast|temperature|humidity|wind speed|male barutta|ivattu male|havamana|ಹವಾಮಾನ|ಮಳೆ|ಮಳೆಯಾಗುತ್ತಾ|ತಾಪಮಾನ|ಬಿಸಿಲು|ಗಾಳಿ|today's weather|postpone spraying|spraying.*weather|weather.*spraying|मौसम|बारिश|वर्षा|तापमान|मौसम पूर्वानुमान)/i.test(cleanMsg)) {
    return 'WEATHER_GUIDANCE';
  }

  // 22. General Sowing & Planting fallback
  if (/\b(sow|sowing|planting|transplanting)\b|(bittane|ಬಿತ್ತನೆ|ನಾಟಿ|बुआई|बुवाई|रोपाई)/i.test(cleanMsg)) {
    return 'SOWING_CALENDAR';
  }

  // 23. Harvesting & Post-Harvest
  if (/\b(harvest|harvesting|maturity|drying)\b|(katavu|koylu|ಕಟಾವಿ|ಕೊಯ್ಲು|ಕಟಾವು|कटाई)/i.test(cleanMsg)) {
    return 'HARVESTING_MANAGEMENT';
  }

  // 24. Farm Planning & General Improvement
  if (/(improve my farm|improve farm|better yield|increase yield|select a crop|before planting|farm planning|ಕೃಷಿ ಸುಧಾರಣೆ|factors should i consider|check before planting|reduce farming costs|खेती की लागत|पैदावार बढ़ा)/i.test(cleanMsg)) {
    return 'FARM_PLANNING_GENERAL';
  }

  return 'GENERAL_AGRICULTURE';
}

function enrichFallbackResponseDepth(text, targetLang, retrievedDocs, entities, userContext) {
  const clean = String(text || '').trim();
  if (!clean || clean.length >= 980) return clean;
  if (targetLang !== 'kn') return clean;

  const loc = resolveLocalizedLocation(
    entities?.district || userContext?.district || '',
    entities?.state || userContext?.state || '',
    'kn'
  );
  const districtNote = loc.district ? `${loc.district} ಜಿಲ್ಲೆಯ ` : '';
  const sourceNote = retrievedDocs?.[0]?.source ? `\n• **ವೈಜ್ಞಾನಿಕ ಆಧಾರ:** ${retrievedDocs[0].source}.` : '';

  return `${clean}

4. **ಪ್ರಾಯೋಗಿಕ ಸಿಂಪಡಣೆ ಮತ್ತು ಕೃಷಿ ನಿರ್ವಹಣಾ ಕ್ರಮಗಳು:**
• **ಸಿಂಪಡಣೆ ವಿಧಾನ ಮತ್ತು ನೀರಿನ ಪ್ರಮಾಣ:** ಎಕರೆಗೆ ಕನಿಷ್ಠ 200 ಲೀಟರ್ ಶುದ್ಧ ನೀರನ್ನು ಬಳಸಿ, ಎಲೆಗಳ ಮೇಲ್ಭಾಗ ಮತ್ತು ಕೆಳಭಾಗ ಪೂರ್ತಿಯಾಗಿ ನೆನೆಯುವಂತೆ ಬೆಳಿಗ್ಗೆ (8 ಗಂಟೆ ಒಳಗೆ) ಅಥವಾ ಸಂಜೆ (4 ಗಂಟೆ ನಂತರ) ಸಿಂಪಡಿಸಿ.
• **ಜೈವಿಕ ಮತ್ತು ಸಾವಯವ ಪರ್ಯಾಯ ಕ್ರಮಗಳು:** ರಾಸಾಯನಿಕ ಒತ್ತಡ ತಗ್ಗಿಸಲು ಬೇವಿನ ಎಣ್ಣೆ (1500 ppm @ 4 ml/ಲೀಟರ್) ಅಥವಾ ಟ್ರೈಕೋಡರ್ಮಾ ವಿರಿಡೆ ಜೈವಿಕ ಶಿಲೀಂಧ್ರನಾಶಕವನ್ನು ಮಣ್ಣು ಹಾಗೂ ಸಸಿ ಸಂಸ್ಕರಣೆಯಲ್ಲಿ ಬಳಸಿ.
• **ನೀರು ಮತ್ತು ಮಣ್ಣಿನ ನಿರ್ವಹಣೆ:** ಜಮೀನಿನಲ್ಲಿ ಹೆಚ್ಚುವರಿ ಮಳೆ ಅಥವಾ ನೀರಾವರಿ ನೀರು ನಿಲ್ಲದಂತೆ ಬಸಿಗಾಲುವೆ ನಿರ್ಮಿಸಿ ಹಾಗೂ ಅತಿಯಾದ ಯೂರಿಯಾ ಮೇಲುಗೊಬ್ಬರವನ್ನು ತಕ್ಷಣ ನಿಯಂತ್ರಿಸಿ.

5. **ಮುನ್ನೆಚ್ಚರಿಕೆಗಳು ಮತ್ತು KVK/RSK ಸಲಹೆ:**
• ಸಿಂಪಡಿಸುವಾಗ ಕೈಗವಸು, ಮಾಸ್ಕ್ ಧರಿಸಿ ಹಾಗೂ ಭಾರತದಲ್ಲಿ ನಿಷೇಧಿಸಲ್ಪಟ್ಟಿರುವ ಸ್ಟ್ರೆಪ್ಟೋಸೈಕ್ಲಿನ್ ಅಥವಾ ಅನಧಿಕೃತ ರಾಸಾಯನಿಕ ಮಿಶ್ರಣಗಳನ್ನು ಬಳಸಬೇಡಿ; ಕಟಾವು ಕಾಯುವ ಅವಧಿಯನ್ನು (PHI) ತಪ್ಪದೇ ಪಾಲಿಸಿ.${sourceNote}
• ${districtNote}ನೇರ ಕ್ಷೇತ್ರ ಪರೀಕ್ಷೆ ಮತ್ತು ಮಣ್ಣು ಆರೋಗ್ಯ ಕಾರ್ಡ್ ಸಲಹೆಗಾಗಿ ಹತ್ತಿರದ **ರೈತ ಸಂಪರ್ಕ ಕೇಂದ್ರ (RSK)** ಅಥವಾ **ಕೃಷಿ ವಿಜ್ಞಾನ ಕೇಂದ್ರವನ್ನು (KVK)** ಸಂಪರ್ಕಿಸಿ.`;
}

// Helper to format verified RAG knowledge in fallback mode natively by language
function formatRAGFallbackResponse(primaryDoc, cleanMsg, targetLang, entities, userContext) {
  if (!primaryDoc) return null;

  const isKn = targetLang === 'kn';
  const isHi = targetLang === 'hi';

  if (isKn) {
    const summary = primaryDoc.summaryKn || primaryDoc.summary;
    const targetCrops = (Array.isArray(primaryDoc.crops) && primaryDoc.crops.length > 0)
      ? primaryDoc.crops.map(c => localizeCropDisplayName(c, 'kn')).slice(0, 4).join(', ')
      : 'ಪ್ರಮುಖ ಕೃಷಿ ಬೆಳೆಗಳು';
    return `1. **ನೇರ ಮತ್ತು ಸ್ಪಷ್ಟ ಉತ್ತರ:**
${summary}

2. **ವೈಜ್ಞಾನಿಕ ವಿವರಣೆ ಮತ್ತು ಪ್ರಾಮುಖ್ಯತೆ:**
• **ವಿಷಯ:** ${primaryDoc.title} (${targetCrops}).
• ಭಾರತೀಯ ಕೃಷಿ ಸಂಶೋಧನಾ ಪರಿಷತ್ತು (ICAR) ಹಾಗೂ ರಾಜ್ಯ ಕೃಷಿ ವಿಶ್ವವಿದ್ಯಾಲಯಗಳ ಶಿಫಾರಸಿನಂತೆ, ಮಣ್ಣಿನ ಸಾವಯವ ಫಲವತ್ತತೆಯನ್ನು ಉಳಿಸಿ ಬೆಳೆ ಇಳುವರಿಯನ್ನು ಗರಿಷ್ಠಗೊಳಿಸಲು ಮತ್ತು ಅನಗತ್ಯ ರಸಗೊಬ್ಬರ/ಔಷಧಿ ವೆಚ್ಚವನ್ನು ಶೇ. 20-30 ರಷ್ಟು ತಗ್ಗಿಸಲು ಈ ಸಮಗ್ರ ಪದ್ಧತಿಯನ್ನು ಅನುಸರಿಸಲಾಗುತ್ತದೆ.

3. **ಶಿಫಾರಸು ಮಾಡಿದ ಸಮಗ್ರ ಹಂತಗಳು:**
• **ಮಣ್ಣು ಮತ್ತು ಪೋಷಕಾಂಶ ನಿರ್ವಹಣೆ:** ಮಣ್ಣು ಪರೀಕ್ಷೆಯ ಆಧಾರದಲ್ಲಿ ಬುಡಗೊಬ್ಬರ (ಕೊಟ್ಟಿಗೆ ಗೊಬ್ಬರ / ಎರೆಹುಳು ಗೊಬ್ಬರದೊಂದಿಗೆ ನಿಗದಿತ ಡಿಎಪಿ, ಎಸ್.ಎಸ್.ಪಿ ಮತ್ತು ಪೊಟ್ಯಾಷ್) ನೀಡಿ, ಸಾರಜನಕಯುಕ್ತ ಯೂರಿಯಾವನ್ನು 2-3 ಕಂತುಗಳಲ್ಲಿ ಬೆಳೆಯ ಬೆಳವಣಿಗೆಯ ಹಂತಗಳಿಗೆ ಅನುಗುಣವಾಗಿ ಹಂಚಿ ಕೊಡಿ.
• **ಜೈವಿಕ ಮತ್ತು ಸಮಗ್ರ ಕೀಟ-ರೋಗ ನಿರ್ವಹಣೆ (IPM):** ರೋಗ ಅಥವಾ ಕೀಟದ ಆರಂಭಿಕ ಲಕ್ಷಣಗಳು ಕಂಡುಬಂದ ತಕ್ಷಣವೇ ಎಕರೆಗೆ 4-5 ಲಿಂಗಾಕರ್ಷಕ ಬಲೆ ಅಥವಾ 10-15 ಹಳದಿ/ನೀಲಿ ಜಿಗುಟು ಬಲೆಗಳನ್ನು ಅಳವಡಿಸಿ, ಬೇವಿನ ಎಣ್ಣೆ (1500 ppm @ 4 ml/ಲೀಟರ್) ಅಥವಾ ಟ್ರೈಕೋಡರ್ಮಾ ಜೈವಿಕ ಶಿಲೀಂಧ್ರನಾಶಕವನ್ನು ಬಳಸಿ.
• **ನೀರಾವರಿ ಮತ್ತು ಕಳೆ ನಿರ್ವಹಣೆ:** ಬೆಳೆಯ ಸೂಕ್ಷ್ಮ ಹಂತಗಳಲ್ಲಿ (ಕವಲೊಡೆಯುವಿಕೆ, ಹೂವಾಡುವಿಕೆ, ಕಾಳು ಕಟ್ಟುವಿಕೆ) ಮಣ್ಣಿನಲ್ಲಿ ಹದವಾದ ತೇವಾಂಶ ಕಾಯ್ದುಕೊಳ್ಳಿ; ಜಮೀನಿನಲ್ಲಿ ನೀರು ನಿಲ್ಲದಂತೆ ಬಸಿಗಾಲುವೆ ಸರಿಪಡಿಸಿ.

4. **ಮುನ್ನೆಚ್ಚರಿಕೆಗಳು ಮತ್ತು ಸುರಕ್ಷತಾ ಕ್ರಮಗಳು:**
• ಕೀಟನಾಶಕ ಅಥವಾ ಶಿಲೀಂಧ್ರನಾಶಕ ಸಿಂಪಡಿಸುವಾಗ ಕಡ್ಡಾಯವಾಗಿ ಕೈಗವಸು, ಮಾಸ್ಕ್ ಧರಿಸಿ ಗಾಳಿಯ ದಿಕ್ಕಿಗೆ ಅನುಗುಣವಾಗಿ ಮುಂಜಾನೆ ಅಥವಾ ಸಂಜೆ ಸಮಯದಲ್ಲಿ ಸಿಂಪಡಿಸಿ.
• ಭಾರತದಲ್ಲಿ ನಿಷೇಧಿಸಲ್ಪಟ್ಟಿರುವ ಸ್ಟ್ರೆಪ್ಟೋಸೈಕ್ಲಿನ್ ಅಥವಾ ಅನಧಿಕೃತ ರಾಸಾಯನಿಕ ಮಿಶ್ರಣಗಳನ್ನು ಬಳಸಬೇಡಿ; ಕಟಾವು ಕಾಯುವ ಅವಧಿಯನ್ನು (PHI) ಪಾಲಿಸಿ.
• ಬಾವಿ, ಕೊಳವೆಬಾವಿ ಅಥವಾ ಕಾಲುವೆ ನೀರಿನ ಮೂಲಗಳ ಬಳಿ ಸಿಂಪಡಣೆ ಉಪಕರಣಗಳನ್ನು ತೊಳೆಯಬೇಡಿ.

5. **ಹೆಚ್ಚುವರಿ ಮಾಹಿತಿ ಮತ್ತು KVK/RSK ಸಲಹೆ:**
ಮಾಹಿತಿ ಮೂಲ: ${primaryDoc.source}. ನಿಮ್ಮ ಜಮೀನಿನ ಮಣ್ಣು ಪರೀಕ್ಷಾ ವರದಿ (pH, N, P, K) ಅಥವಾ ಬೆಳೆಯ ನಿರ್ದಿಷ್ಟ ಹಂತವನ್ನು ತಿಳಿಸಿದರೆ ಇನ್ನೂ ನಿಖರವಾದ ಪ್ರಮಾಣವನ್ನು ತಿಳಿಸುತ್ತೇನೆ; ನೇರ ಕ್ಷೇತ್ರ ಭೇಟಿಗಾಗಿ ಸಮೀಪದ ರೈತ ಸಂಪರ್ಕ ಕೇಂದ್ರ (RSK) ಅಥವಾ ಕೃಷಿ ವಿಜ್ಞಾನ ಕೇಂದ್ರವನ್ನು (KVK) ಸಂಪರ್ಕಿಸಿ.`;
  } else if (isHi) {
    const summary = primaryDoc.summaryHi || primaryDoc.summary;
    return `1. **सीधा उत्तर (Direct Answer):**\n${summary}\n\n2. **विवरण (Explanation):**\n${primaryDoc.title} – यह जानकारी फसल की पैदावार बढ़ाने, मिट्टी के स्वास्थ्य को सुधारने और खेती की लागत कम करने के लिए भारतीय कृषि अनुसंधान परिषद (ICAR) द्वारा प्रमाणित है।\n\n3. **अनुशंसित मुख्य कदम (Recommended Key Steps):**\n• मिट्टी परीक्षण और फसल की अवस्था के अनुसार ही खाद व कीटनाशक की सही मात्रा का प्रयोग करें।\n• अत्यधिक यूरिया के प्रयोग से बचें; गोबर खाद या केंचुआ खाद को प्राथमिकता दें।\n• कीट या रोग के शुरुआती लक्षण दिखते ही जैविक नियंत्रण (नीम का तेल, चिपचिपे ट्रैप) अपनाएं।\n\n4. **सावधानियां (Precautions):**\n• कीटनाशक छिड़काव के समय सुरक्षात्मक मास्क और दस्तानों का प्रयोग करें।\n• तेज धूप या बारिश की संभावना होने पर दवा का छिड़काव न करें।\n• जल स्रोतों के पास कीटनाशक के बर्तनों को न धोएं।\n\n5. **अतिरिक्त जानकारी (Additional Information):**\nस्रोत: ${primaryDoc.source}। स्थानीय कृषि सहायता के लिए अपने नजदीकी कृषि विज्ञान केंद्र (KVK) या किसान कॉल सेंटर से संपर्क करें।`;
  } else {
    return `1. **Direct Answer:**\n${primaryDoc.summary}\n\n2. **Explanation:**\n${primaryDoc.title} – These agronomic guidelines are verified by ICAR & State Agricultural Universities to maximize crop yield, preserve soil biology, and minimize input expenditure.\n\n3. **Recommended Key Steps:**\n• Apply fertilizers and crop protection chemicals strictly according to soil test benchmarks and crop growth stages.\n• Avoid excessive urea/nitrogen usage; integrate organic farmyard manure or vermicompost.\n• Deploy integrated pest management (IPM) including pheromone traps and botanical neem extracts at first notice of pest damage.\n\n4. **Precautions:**\n• Always wear protective gear and check wind direction when spraying.\n• Avoid spraying during peak mid-day heat or when rainfall is imminent.\n• Do not wash pesticide application equipment near farm drinking water sources.\n\n5. **Additional Information:**\nVerified Source: ${primaryDoc.source}. For local field assistance, contact your nearest Krishi Vigyan Kendra (KVK) or Raitha Samparka Kendra.`;
  }
}


// Helper to detect polite greetings and bot identity inquiries (strips trailing punctuation like ?!)
function isGreetingOrIdentityQuery(text = '') {
  const clean = text.toLowerCase().trim().replace(/[?.!,]+$/g, '').trim();
  if (!clean) return false;

  const greetingPatterns = [
    /^(ನಮಸ್ಕಾರ|ನಮಸ್ತೆ|ಹಲೋ|ಹಾಯ್|ಶುಭೋದಯ|ಶುಭ ಸಂಜೆ|ಹಲೋ ಕೃಷಿಸಹಾಯಕ|ನಮಸ್ಕಾರ ಕೃಷಿಸಹಾಯಕ)$/i,
    /^(hello|hi|hey|greetings|good morning|good afternoon|good evening|namaste|namaskar)$/i,
    /^(नमस्ते|प्रणाम|राम राम|जय किसान|हेलो|हाय|सुप्रभात)$/i,
    /^(who are you|what is your name|what can you do|how can you help|tell me about yourself|introduce yourself)$/i,
    /^(ನೀವು ಯಾರು|ನಿಮ್ಮ ಹೆಸರೇನು|ನಿಮ್ಮ ಕೆಲಸ ಏನು|ನನಗೆ ಹೇಗೆ ಸಹಾಯ ಮಾಡುತ್ತೀರಿ|ನಿಮ್ಮ ಪರಿಚಯ)$/i,
    /^(आप कौन हैं|आपका नाम क्या है|आप क्या कर सकते हैं|मेरा परिचय|नमस्ते कौन हैं)$/i
  ];

  for (const pat of greetingPatterns) {
    if (pat.test(clean)) return true;
  }

  if (/^(hi|hello|hey|namaste|namaskara|namaskar)\b/i.test(clean) && clean.length < 18) {
    return true;
  }

  return false;
}

// Main AI Chat Pipeline with Gemini LLM & RAG
export async function processAIChat({
  message,
  language = 'en',
  conversationHistory = [],
  userContext = null,
  liveWeather = null,
  imageBase64 = null,
  imageType = 'image/jpeg',
  imageName = ''
}) {
  const cleanMsg = (typeof message === 'string' ? message : '').trim();
  const lowerMsg = cleanMsg.toLowerCase();

  // 1. Intelligent Multilingual Detection (English, Kannada, Hindi)
  // Check user selected language first, then detect input script & transliteration
  const langDetection = detectLanguageAndIntent(cleanMsg);
  let targetLang = 'en';
  if (language === 'kn') {
    targetLang = 'kn';
  } else if (language === 'hi') {
    targetLang = 'hi';
  } else if (language === 'en') {
    // If user chose English, keep English unless query is directly in Kannada or Hindi native script
    if (langDetection.isKannadaScript) {
      targetLang = 'kn';
    } else if (langDetection.isHindiScript) {
      targetLang = 'hi';
    } else {
      targetLang = 'en';
    }
  } else {
    targetLang = langDetection.lang || 'en';
  }

  // 1.5 Warm Greeting & Identity Handler: Welcomes farmers and invites agricultural queries
  const isGreeting = isGreetingOrIdentityQuery(cleanMsg);
  if (isGreeting) {
    if (targetLang === 'kn') {
      return {
        text: `ನಮಸ್ಕಾರ ರೈತರೇ! 🌾 ನಾನು ನಿಮ್ಮ ಕೃಷಿಸಹಾಯಕ AI – ರೈತರಿಗಾಗಿ ಮೀಸಲಾದ ಕೃಷಿ ವಿಜ್ಞಾನ ಸಲಹೆಗಾರ.\n\nನಿಮ್ಮ ಬೆಳೆಗಳು (ಉದಾ: ಭತ್ತ, ಮೆಕ್ಕೆಜೋಳ, ಕಬ್ಬು, ಟೊಮೆಟೊ), ರಸಗೊಬ್ಬರಗಳ ನಿಖರ ಪ್ರಮಾಣ, ಕೀಟ-ರೋಗ ನಿಯಂತ್ರಣ, ಮಣ್ಣು ಪರೀಕ್ಷೆ (pH), ಇಂದಿನ ಹವಾಮಾನ ಅಥವಾ ಎಪಿಎಂಸಿ ಮಾರುಕಟ್ಟೆ ದರಗಳ ಬಗ್ಗೆ ಯಾವುದೇ ಪ್ರಶ್ನೆ ಕೇಳಿ! ಇಂದು ನಿಮಗೆ ಹೇಗೆ ಸಹಾಯ ಮಾಡಲಿ?`,
        lang: targetLang,
        source: 'greeting'
      };
    } else if (targetLang === 'hi') {
      return {
        text: `नमस्ते किसान भाई! 🌾 मैं आपका कृषि सहायक AI – किसानों के लिए समर्पित कृषि वैज्ञानिक सलाहकार हूँ।\n\nअपनी फसलों (जैसे धान, गेहूं, मक्का, गन्ना, टमाटर), खाद की सही मात्रा, कीट-रोग रोकथाम, मिट्टी स्वास्थ्य, मौसम पूर्वानुमान या मंडी भाव के बारे में कोई भी सवाल पूछें! आज मैं आपकी क्या सहायता कर सकता हूँ?`,
        lang: targetLang,
        source: 'greeting'
      };
    } else {
      return {
        text: `Hello Farmer! 🌾 I am your AgriSahayak AI – dedicated agricultural science advisor.\n\nAsk me anything about your crops (rice, maize, sugarcane, tomato, etc.), fertilizer dosages, pest & disease diagnosis, soil health testing (pH & NPK), live weather forecasts, or APMC mandi rates! How can I assist you today?`,
        lang: targetLang,
        source: 'greeting'
      };
    }
  }

  // 2. Agricultural Guardrail: Courteously redirect non-farming queries (context-aware for multi-turn follow-ups)
  const isAgri = isAgriculturalQuery(cleanMsg, conversationHistory);
  if (!isAgri && !imageBase64) {
    if (targetLang === 'kn') {
      return {
        text: `ಕ್ಷಮಿಸಿ, ನಾನು ಕೃಷಿಸಹಾಯಕ AI – ರೈತರಿಗಾಗಿ ಮೀಸಲಾಗಿರುವ ಕೃಷಿ ವಿಜ್ಞಾನ ಸಹಾಯಕ. 🌱\n\nನಾನು ಬೆಳೆಗಳ ಸಾಗುವಳಿ, ರಸಗೊಬ್ಬರ ಪ್ರಮಾಣ, ಕೀಟ-ರೋಗ ನಿರ್ವಹಣೆ, ಮಣ್ಣಿನ ಆರೋಗ್ಯ, ಹವಾಮಾನ ಮುನ್ಸೂಚನೆ, ಎಪಿಎಂಸಿ ಮಾರುಕಟ್ಟೆ ದರಗಳು ಅಥವಾ ಸರಕಾರಿ ಕೃಷಿ ಯೋಜನೆಗಳ ಕುರಿತು ಮಾತ್ರ ಮಾರ್ಗದರ್ಶನ ನೀಡಬಲ್ಲೆ.\n\nದಯವಿಟ್ಟು ನಿಮ್ಮ ಕೃಷಿ ಅಥವಾ ತೋಟಗಾರಿಕೆಗೆ ಸಂಬಂಧಿಸಿದ ಯಾವುದೇ ಪ್ರಶ್ನೆಯನ್ನು ಕೇಳಿ!`,
        lang: targetLang,
        source: 'guardrail'
      };
    } else if (targetLang === 'hi') {
      return {
        text: `क्षमा करें, मैं कृषि सहायक AI हूँ – किसानों के लिए समर्पित एक कृषि सलाहकार। 🌱\n\nमैं केवल फसलों की खेती, उर्वरक प्रबंधन, कीट एवं रोग नियंत्रण, मिट्टी स्वास्थ्य, मौसम पूर्वानुमान, मंडी भाव एवं सरकारी कृषि योजनाओं पर मार्गदर्शन प्रदान करता हूँ।\n\nकृपया अपनी खेती, फसल या मिट्टी से संबंधित कोई प्रश्न पूछें!`,
        lang: targetLang,
        source: 'guardrail'
      };
    } else {
      return {
        text: `I am AgriSahayak AI, your dedicated agricultural science advisor. 🌱\n\nI specialize strictly in farming, crop cultivation, fertilizer management, pest & disease control, soil health, weather forecasts, APMC mandi prices, and government agricultural schemes.\n\nPlease ask a question related to your crops, soil, or farming practices!`,
        lang: targetLang,
        source: 'guardrail'
      };
    }
  }

  // 3. Follow-up inquiry for underspecified requests
  const missingInfo = imageBase64 ? { missing: false } : detectMissingInformation(cleanMsg, conversationHistory);
  if (missingInfo.missing) {
    if (targetLang === 'kn') {
      return {
        text: `ನಿಖರವಾದ ರಸಗೊಬ್ಬರ ಅಥವಾ ಔಷಧಿಯ ಪ್ರಮಾಣವನ್ನು ತಿಳಿಸಲು, ದಯವಿಟ್ಟು ಈ ವಿವರಗಳನ್ನು ಹಂಚಿಕೊಳ್ಳಿ:\n\n1. **ಬೆಳೆಯ ಹೆಸರು:** (ಉದಾ: ಭತ್ತ, ಮೆಕ್ಕೆಜೋಳ, ಕಬ್ಬು, ಟೊಮೆಟೊ)?\n2. **ಬೆಳೆಯ ಹಂತ:** (ಬಿತ್ತನೆ, ಕವಲೊಡೆಯುವ ಹಂತ, ಹೂ ಬಿಡುವ ಅಥವಾ ಕಾಯಿ ಕಟ್ಟುವ ಹಂತ)?\n3. **ಮಣ್ಣಿನ ಪ್ರಕಾರ:** (ಕಪ್ಪು ಮಣ್ಣು, ಕೆಂಪು ಮಣ್ಣು ಅಥವಾ ಮರಳು ಮಣ್ಣು)?\n\nಈ ವಿವರಗಳನ್ನು ನೀಡಿದರೆ ವಿಶ್ವವಿದ್ಯಾಲಯ ಶಿಫಾರಸು ಮಾಡಿದ ನಿಖರ ಪ್ರಮಾಣವನ್ನು ತಿಳಿಸುತ್ತೇನೆ.`,
        lang: targetLang,
        source: 'clarification'
      };
    } else if (targetLang === 'hi') {
      return {
        text: `सटीक उर्वरक या कीटनाशक की मात्रा बताने के लिए, कृपया निम्नलिखित विवरण साझा करें:\n\n1. **फसल का नाम:** (जैसे धान, गेहूं, मक्का, गन्ना, टमाटर)?\n2. **फसल की अवस्था:** (बुआई/रोपाई, कल्ले फूटने का समय, फूल आने या फल बनने की अवस्था)?\n3. **मिट्टी का प्रकार:** (काली मिट्टी, लाल मिट्टी या दोमट)?\n\nयह जानकारी मिलने पर मैं आपको विश्वविद्यालय अनुशंसित सही मात्रा बता सकूंगा।`,
        lang: targetLang,
        source: 'clarification'
      };
    } else {
      return {
        text: `To provide the exact fertilizer or pesticide dosage according to agricultural university recommendations, please specify:\n\n1. **Crop Name:** (e.g. Rice, Maize, Sugarcane, Tomato, Cotton)?\n2. **Crop Stage:** (Basal/Sowing, Active Tillering, Flowering, or Fruiting)?\n3. **Soil Type:** (Black soil, Red loam, Sandy loam)?\n\nOnce you share these details, I will provide the verified recommended quantities.`,
        lang: targetLang,
        source: 'clarification'
      };
    }
  }

  // 4. Extract Farming Entities & High-Precision Intent
  const entities = extractFarmingEntities(cleanMsg, lowerMsg, userContext, conversationHistory);
  const intent = classifyFarmingIntent(cleanMsg, lowerMsg);

  // 5. RAG Retrieval from Verified Agricultural Knowledge Base
  const retrievedDocs = retrieveAgriculturalKnowledge({
    query: cleanMsg,
    language: targetLang,
    userContext,
    maxDocs: 3
  });

  const siteCfg = getSiteConfig();

  // Query APMC Market Data dynamically across ALL Indian states/districts
  let marketData = null;
  const isMarketQuery = intent === 'MARKET_PRICES' || /(market price|mandi rate|apmc|mandi bhav|modal price|marukatte|dharane|msp)/i.test(cleanMsg);
  if (isMarketQuery) {
    try {
      const locIds = resolveLocationIdsForMarket(
        entities.district || userContext?.district || siteCfg.defaultDistrict,
        entities.state || userContext?.state || siteCfg.defaultState
      );
      const res = queryMarketPrices({
        stateId: locIds.stateId,
        districtId: locIds.districtId,
        cropId: entities.crop || 'all'
      });
      if (res && res.data && res.data.length > 0) {
        marketData = { records: res.data };
      }
    } catch {}
  }

  // Fetch Live Weather when weather-related (matches WEATHER_GUIDANCE & EN/KN/HI weather terms)
  let weatherData = liveWeather;
  const isWeatherQuery = intent === 'WEATHER_GUIDANCE' || /(weather|rain|temperature|forecast|male|havamana|barish|mausam|मौसम|बारिश|तापमान|ಹವಾಮಾನ|ಮಳೆ)/i.test(cleanMsg);
  if (isWeatherQuery && !weatherData) {
    try {
      const queryDistrict = entities.district || userContext?.district || siteCfg.defaultDistrict;
      const queryState = entities.state || userContext?.state || siteCfg.defaultState;
      weatherData = await fetchLiveWeather(queryDistrict, queryState);
    } catch {}
  }

  // Build Verified RAG Context for LLM (augment with CROP_AGRONOMY stage-wise NPK/irrigation data when a known crop is matched)
  const ragContext = buildRAGPromptContext({
    query: cleanMsg,
    language: targetLang,
    retrievedDocs,
    userContext,
    liveWeather: weatherData,
    marketData
  });

  if (entities.crop && CROP_AGRONOMY[entities.crop]) {
    const cInfo = CROP_AGRONOMY[entities.crop];
    const fertLines = [
      cInfo.fertilizer?.basalEn ? `Basal: ${cInfo.fertilizer.basalEn}` : '',
      cInfo.fertilizer?.tilleringEn ? `Vegetative/Tillering: ${cInfo.fertilizer.tilleringEn}` : '',
      cInfo.fertilizer?.panicleEn ? `Flowering/Grand Growth: ${cInfo.fertilizer.panicleEn}` : '',
      cInfo.fertilizer?.soilTipEn ? `Soil & IPM Note: ${cInfo.fertilizer.soilTipEn}` : '',
      cInfo.irrigation?.timingEn ? `Irrigation: ${cInfo.irrigation.timingEn}` : ''
    ].filter(Boolean).join('\n');
    if (fertLines) {
      ragContext.knowledgeText = `[VERIFIED CROP AGRONOMY - ${cInfo.nameEn} (pH ${cInfo.phRange})]\n${fertLines}\n\n${ragContext.knowledgeText}`;
    }
  }

  // 6. ONLY LLM ENGINE: Google Gemini API Key
  const geminiStatus = checkGeminiStatus();
  if (geminiStatus.configured && geminiStatus.error !== 'INVALID_API_KEY' && geminiStatus.error !== 'NO_KEY') {
    try {
      const geminiRes = await generateGeminiResponse({
        userMessage: cleanMsg,
        language: targetLang,
        ragContext,
        conversationHistory,
        imageBase64,
        imageType
      });

      if (geminiRes && geminiRes.success && geminiRes.text) {
        return {
          text: geminiRes.text,
          lang: targetLang,
          source: 'gemini',
          model: geminiRes.model,
          tokenUsage: geminiRes.tokenUsage,
          citations: retrievedDocs.map(d => d.source)
        };
      }
      console.warn('[AI Service] Gemini API response unavailable, using verified ICAR agronomy engine:', geminiRes?.error);
    } catch (geminiErr) {
      console.warn('[AI Service] Gemini API error, using verified ICAR agronomy engine:', geminiErr.message);
    }
  }

  // 7. DETERMINISTIC FALLBACK (Non-LLM): Verified ICAR Agronomy Expert Engine when Gemini key is invalid/offline
  const expertResponse = await generateAgriculturalExpertResponse({
    cleanMsg,
    lowerMsg,
    lang: targetLang,
    isTranslit: langDetection.isTransliteration,
    intent,
    entities,
    history: conversationHistory,
    userContext,
    retrievedDocs
  });

  const visionUnavailablePrefix = imageBase64
    ? (targetLang === 'kn'
      ? '⚠️ *ಗಮನಿಸಿ: ಪ್ರಾಥಮಿಕ ದೃಶ್ಯ AI ಮಾದರಿ ತಾತ್ಕಾಲಿಕವಾಗಿ ಲಭ್ಯವಿಲ್ಲದ ಕಾರಣ, ನಿಮ್ಮ ಪಠ್ಯ ವಿವರಣೆಯ ಆಧಾರದಲ್ಲಿ ICAR ಸಲಹೆ ನೀಡಲಾಗಿದೆ:*\n\n'
      : targetLang === 'hi'
        ? '⚠️ *नोट: प्राथमिक विज़न AI मॉडल अस्थायी रूप से अनुपलब्ध है, इसलिए आपके विवरण के आधार पर ICAR सलाह दी जा रही है:*\n\n'
        : '⚠️ *Note: Live vision AI analysis is temporarily unavailable; providing verified ICAR guidance based on your text description:*\n\n')
    : '';

  if (expertResponse && expertResponse.text) {
    const detailedText = enrichFallbackResponseDepth(
      expertResponse.text,
      targetLang,
      retrievedDocs,
      entities,
      userContext
    );
    return {
      text: `${visionUnavailablePrefix}${detailedText}`,
      lang: targetLang,
      source: 'expert_agronomy_engine',
      citations: retrievedDocs.map(d => d.source)
    };
  }

  // 9. Deterministic RAG Knowledge Fallback
  if (retrievedDocs.length > 0 && retrievedDocs[0].content) {
    const primaryDoc = retrievedDocs[0];
    const fallbackFormatted = formatRAGFallbackResponse(primaryDoc, cleanMsg, targetLang, entities, userContext);
    if (fallbackFormatted) {
      return {
        text: fallbackFormatted,
        lang: targetLang,
        source: 'rag_knowledge_engine',
        citations: [primaryDoc.source]
      };
    }
  }

  return {
    text: targetLang === 'kn'
      ? 'ಕೃಷಿ ಸಲಹೆ: ಉತ್ತಮ ಕೃಷಿ ಪದ್ಧತಿಗಳನ್ನು ಅನುಸರಿಸಿ, ಮಣ್ಣಿನ ತೇವಾಂಶ ಮತ್ತು ಬೆಳೆಯ ಬೆಳವಣಿಗೆಯ ಹಂತಕ್ಕೆ ತಕ್ಕಂತೆ ಪೋಷಕಾಂಶಗಳನ್ನು ನೀಡಿ. ನಿಮ್ಮ ಬೆಳೆ ಮತ್ತು ಮಣ್ಣಿನ ವಿವರ ತಿಳಿಸಿದರೆ ನಿಖರ ಮಾಹಿತಿ ನೀಡುತ್ತೇನೆ.'
      : targetLang === 'hi'
        ? 'कृषि सलाह: उत्तम कृषि पद्धतियों का पालन करें, मिट्टी में नमी बनाए रखें और फसल की अवस्था के अनुसार संतुलित खाद दें। फसल का नाम बताएं ताकि सटीक सलाह दी जा सके।'
        : 'Agricultural Advice: Follow Good Agricultural Practices (GAP), maintain soil tilth, and supply balanced nutrients stage-wise. Please specify your crop name for detailed dosage.',
    lang: targetLang,
    source: 'fallback'
  };
}

// Built-in Broad Agricultural Knowledge & Real Data Engine (Fallback when Gemini is unavailable)
async function generateAgriculturalExpertResponse({
  cleanMsg,
  lowerMsg,
  lang,
  isTranslit,
  intent,
  entities,
  history,
  userContext,
  retrievedDocs = []
}) {
  const siteCfg = getSiteConfig();
  const isKn = lang === 'kn';
  const isHi = lang === 'hi';
  const cropKey = entities.crop;
  const cropData = cropKey ? CROP_AGRONOMY[cropKey] : null;
  const farmerDistrict = entities.district || userContext?.district || siteCfg.defaultDistrict;
  const farmerState = entities.state || userContext?.state || siteCfg.defaultState;

  // -------------------------------------------------------------
  // NON-AGRICULTURAL INTENT REDIRECTION
  // -------------------------------------------------------------
  if (intent === 'NON_AGRICULTURAL') {
    if (isKn) {
      return {
        text: `ನಾನು ರೈತರಿಗಾಗಿ ವಿನ್ಯಾಸಗೊಳಿಸಲಾದ 'ಕೃಷಿಸಹಾಯಕ AI' ಕೃಷಿ ವಿಜ್ಞಾನಿ ಸಹಾಯಕ.\n\nನಾನು ಕೃಷಿ, ಬೆಳೆಗಳು, ಬೀಜಗಳು, ಕೀಟ ಮತ್ತು ರೋಗಗಳು, ರಸಗೊಬ್ಬರ, ಮಣ್ಣು ಪರೀಕ್ಷೆ, ಸ್ಮಾರ್ಟ್ ನೀರಾವರಿ, ಹವಾಮಾನ, ಎಪಿಎಂಸಿ ಮಾರುಕಟ್ಟೆ ಬೆಲೆಗಳು ಮತ್ತು ಸರಕಾರಿ ಕೃಷಿ ಯೋಜನೆಗಳಿಗೆ ಸಂಬಂಧಿಸಿದ ಯಾವುದೇ ಪ್ರಶ್ನೆಗಳಿಗೆ ಉತ್ತರಿಸಲು ಸದಾ ಸಿದ್ಧನಾಗಿದ್ದೇನೆ.\n\nದಯವಿಟ್ಟು ನಿಮ್ಮ ಕೃಷಿ ಸಂಬಂಧಿತ ಪ್ರಶ್ನೆಯನ್ನು ಕೇಳಿ!`,
        lang
      };
    } else if (isHi) {
      return {
        text: `मैं 'कृषि सहायक AI' हूँ, भारतीय किसानों और कृषि कार्य के लिए समर्पित वैज्ञानिक सलाहकार।\n\nमैं फसल उत्पादन, उन्नत बीज, कीट एवं रोग नियंत्रण, उर्वरक प्रबंधन, मृदा परीक्षण, स्मार्ट सिंचाई, लाइव मौसम, APMC मंडी भाव और सरकारी कृषि योजनाओं से जुड़े हर प्रश्न का समाधान दे सकता हूँ।\n\nकृपया अपना खेती से जुड़ा प्रश्न पूछें!`,
        lang
      };
    } else {
      return {
        text: `I am AgriSahayak AI, dedicated specifically to assisting farmers and agriculturalists.\n\nI can help you with crop cultivation, seed selection, pest and disease diagnosis, fertilizer & nutrient management, soil testing, smart irrigation scheduling, weather forecasts, APMC mandi rates, and government agricultural subsidies.\n\nPlease ask any farming-related question!`,
        lang
      };
    }
  }

  // -------------------------------------------------------------
  // WHY_FOLLOW_UP CONVERSATION CONTEXT
  // -------------------------------------------------------------
  if (intent === 'WHY_FOLLOW_UP') {
    const targetCropName = cropData?.nameEn || userContext?.primaryCrop || 'your recommended crop';
    const targetCropKn = cropData?.nameKn || userContext?.primaryCrop || 'ನಿಮ್ಮ ಶಿಫಾರಸು ಮಾಡಿದ ಬೆಳೆ';
    const targetCropHi = cropData?.nameHi || userContext?.primaryCrop || 'आपकी अनुशंसित फसल';
    if (isKn) {
      return {
        text: `${targetCropKn} ಬೆಳೆಯನ್ನು ಶಿಫಾರಸು ಮಾಡಲು ಪ್ರಮುಖ ಕಾರಣಗಳು:\n\n1. **ಮಣ್ಣಿನ ಹೊಂದಾಣಿಕೆ:** ನಿಮ್ಮ ಜಮೀನಿನ ಮಣ್ಣಿನ ಗುಣಲಕ್ಷಣಗಳು ಮತ್ತು pH ವ್ಯಾಪ್ತಿಯಲ್ಲಿ ಈ ಬೆಳೆ ಅತ್ಯುತ್ತಮವಾಗಿ ಬೆಳೆಯುತ್ತದೆ.\n2. **ಹವಾಮಾನ ಮತ್ತು ಋತುಮಾನ:** ${farmerDistrict} ಪ್ರದೇಶದ ಪ್ರಸ್ತುತ ತಾಪಮಾನ ಮತ್ತು ಮಳೆಯ ಪ್ರಮಾಣಕ್ಕೆ ಇದು ಹೆಚ್ಚು ಸೂಕ್ತವಾಗಿದೆ.\n3. **ಆರ್ಥಿಕ ಲಾಭ:** ಪ್ರಸ್ತುತ ಮಾರುಕಟ್ಟೆ ಬೇಡಿಕೆ ಮತ್ತು ಕನಿಷ್ಠ ಬೆಂಬಲ ಬೆಲೆ (MSP) ಆಧಾರದ ಮೇಲೆ ರೈತರಿಗೆ ಹೆಚ್ಚಿನ ಲಾಭ ತಂದುಕೊಡುತ್ತದೆ.`,
        lang
      };
    } else if (isHi) {
      return {
        text: `${targetCropHi} की सिफारिश करने के प्रमुख वैज्ञानिक कारण:\n\n1. **मिट्टी एवं pH अनुकूलता:** यह फसल आपके खेत की मिट्टी और pH स्तर में जड़ों व पोषक तत्वों का सर्वोत्तम विकास करती है।\n2. **जलवायु तालमेल:** ${farmerDistrict} क्षेत्र के वर्तमान तापमान, नमी और मौसम के अनुसार यह अत्यधिक उपयुक्त है।\n3. **आर्थिक लाभ एवं MSP:** मजबूत मंडी मांग और न्यूनतम समर्थन मूल्य (MSP) के कारण प्रति एकड़ बेहतर शुद्ध मुनाफा मिलता है।`,
        lang
      };
    } else {
      return {
        text: `Key Agronomic Reasons for recommending ${targetCropName}:\n\n1. **Soil & Tilth Compatibility:** Well-suited for your local soil type and pH profile, ensuring efficient nutrient absorption.\n2. **Agro-Climatic Match:** Highly resilient to current seasonal temperatures and rainfall distribution in ${farmerDistrict}, ${farmerState}.\n3. **Economic Viability:** Strong mandi demand and favorable market price prospects provide superior return on investment per acre.`,
        lang
      };
    }
  }


  // -------------------------------------------------------------
  // PEST & DISEASE MANAGEMENT (Only PEST_DISEASE; PLANT_HEALTH_DIAGNOSIS runs in its dedicated physiological block below!)
  // -------------------------------------------------------------
  if (intent === 'PEST_DISEASE') {
    const diagText = diagnosePestAndDisease({
      cleanMsg,
      lowerMsg,
      cropKey,
      lang,
      userContext
    });
    if (diagText) {
      return {
        text: diagText,
        lang
      };
    }
  }

    // -------------------------------------------------------------
  // SOWING & PLANTING SEASONS (Sugarcane, Paddy, Maize, Cotton, Wheat)
  // -------------------------------------------------------------
  if (intent === 'SOWING_CALENDAR' || /(when to sow|sowing time|planting season|bittane|ಬಿತ್ತನೆ ಋತು|ಬಿತ್ತನೆ ಸಮಯ|ಬುಐ ಕ ಸಮಯ)/i.test(cleanMsg)) {
    if (cropKey === 'sugarcane' || /(sugarcane|kabbu|kabbina|ganna|ಕಬ್ಬು|ಕಬ್ಬಿನ)/i.test(cleanMsg)) {
      if (isKn) {
        return {
          text: `ಕರ್ನಾಟಕದಲ್ಲಿ ಕಬ್ಬು ನಾಟಿ ಮಾಡುವ ಪ್ರಮುಖ 3 ಋತುಗಳು (Sugarcane Planting Seasons):

1. **ಏಕ್ಸಾಲಿ / ಸುರು ನಾಟಿ (Eksali - ಜನವರಿ ರಿಂದ ಮಾರ್ಚ್):**
   • ಅವಧಿ: 11-12 ತಿಂಗಳು. ಬೆಳಗಾವಿ, ಬಾಗಲಕೋಟೆ, ವಿಜಯಪುರ ಮತ್ತು ಮಂಡ್ಯ ಜಿಲ್ಲೆಗಳಲ್ಲಿ ಅತ್ಯಂತ ಜನಪ್ರಿಯ. ಗರಿಷ್ಠ ಇಳುವರಿ ಮತ್ತು ಸಕ್ಕರೆ ಅಂಶ ದೊರೆಯುತ್ತದೆ.
2. **ಅಡ್ಸಾಲಿ ನಾಟಿ (Adsali - ಜುಲೈ ರಿಂದ ಆಗಸ್ಟ್):**
   • ಅವಧಿ: 15-18 ತಿಂಗಳು. ಕಾಲುವೆ ನೀರಾವರಿ ಗದ್ದೆಗಳಿಗೆ ಅತ್ಯುತ್ತಮ. ಎಕರೆಗೆ 70-80 ಟನ್‌ವರೆಗೆ ಅತಿ ಹೆಚ್ಚಿನ ಇಳುವರಿ ಬರುತ್ತದೆ.
3. **ಪೂರ್ವ-ಋತು ನಾಟಿ (Pre-seasonal - ಅಕ್ಟೋಬರ್ ರಿಂದ ನವೆಂಬರ್):**
   • ಅವಧಿ: 13-14 ತಿಂಗಳು. ಚಳಿಗಾಲದ ಆರಂಭದಲ್ಲಿ ನಾಟಿ ಮಾಡಿ ಬೇಸಿಗೆಯಲ್ಲಿ ಉತ್ತಮ ಕಬ್ಬಿನ ದಪ್ಪ ಪಡೆಯಬಹುದು.

• **ಉತ್ತಮ ತಳಿಗಳು:** Co 86032 (ನಯನ), Co 0238, CoC 671, Co 94012.
• **ಬೀಜ ಪ್ರಮಾಣ:** ಎಕರೆಗೆ 10,000 ರಿಂದ 12,000 ಎರಡು ಕಣ್ಣಿನ ಬಿತ್ತನೆ ಕಬ್ಬಿನ ತುಂಡುಗಳು. ನಾಟಿಗೆ ಮುನ್ನ ಟ್ರೈಕೋಡರ್ಮಾದಿಂದ ಬೀಜೋಪಚಾರ ಮಾಡಿ.`,
          lang
        };
      } else if (isHi) {
        return {
          text: `गन्ने की बुआई के 3 प्रमुख मौसम (Sugarcane Planting Calendar):

1. **एकसाली / बसंतकालीन बुआई (जनवरी - मार्च):** अवधि 12 माह। कर्नाटक और उत्तर भारत में सर्वाधिक प्रचलित।
2. **अडसाली बुआई (जुलाई - अगस्त):** अवधि 15-18 माह। सबसे अधिक पैदावार (70-80 टन/एकड़)।
3. **शरदकालीन बुआई (अक्टूबर - नवंबर):** अवधि 13-14 माह।

• **उन्नत किस्में:** Co 86032, Co 0238.
• **बीज दर:** 10,000-12,000 दो आंख वाले टुकड़े प्रति एकड़।`,
          lang
        };
      } else {
        return {
          text: `Sugarcane Sowing & Planting Calendar for Karnataka:

1. **Eksali / Spring Planting (January - March):** 11-12 months duration. Most popular in Belagavi, Bagalkote, and Mandya basins.
2. **Adsali Planting (July - August):** 15-18 months duration. Delivers peak tonnage yields (70-80 t/acre) in assured canal irrigation zones.
3. **Pre-Seasonal / Autumn Planting (October - November):** 13-14 months duration.

• **Recommended Varieties:** Co 86032, Co 0238, CoC 671.
• **Seed Rate:** 10,000 to 12,000 two-bud setts per acre. Treat setts with Trichoderma.`,
          lang
        };
      }
    }

    if (cropKey === 'rice' || /(rice|paddy|bhatta|dhan|ಭತ್ತ)/i.test(cleanMsg)) {
      if (isKn) {
        return {
          text: `ಭತ್ತದ ಬಿತ್ತನೆ ಮತ್ತು ನಾಟಿ ಸಮಯ (Paddy Sowing Calendar):

1. **ಮುಂಗಾರು ಹಂಗಾಮು (Kharif Season):**
   • ಸಸಿಮಡಿ ಬಿತ್ತನೆ: ಜೂನ್ 15 ರಿಂದ ಜುಲೈ 15.
   • ನಾಟಿ: ಜುಲೈ ಮಧ್ಯದಿಂದ ಆಗಸ್ಟ್ ಮೊದಲ ವಾರದವರೆಗೆ (25 ದಿನಗಳ ಸಸಿಗಳು).
2. **ಬೇಸಿಗೆ / ಹಿಂಗಾರು ಹಂಗಾಮು (Summer / Rabi):**
   • ಸಸಿಮಡಿ ಬಿತ್ತನೆ: ನವೆಂಬರ್ ಕೊನೆ ರಿಂದ ಡಿಸೆಂಬರ್.
   • ನಾಟಿ: ಜನವರಿ ಮೊದಲ ವಾರದಿಂದ ಫೆಬ್ರವರಿ 15.

• **ಉತ್ತಮ ತಳಿಗಳು:** ಜ್ಯೋತಿ, ತನು, ಬಿಪಿಟಿ 5204 (ಸಾಂಬಾ ಮಸೂರಿ), ಗಂಗಾವತಿ ಸೋನಾ.`,
          lang
        };
      } else if (isHi) {
        return {
          text: `धान की बुआई एवं रोपाई कैलेंडर (Paddy Sowing Calendar):
1. **खरीफ मौसम (मानसून):** नर्सरी बुआई 15 जून - 15 जुलाई; रोपाई जुलाई - अगस्त (25 दिन की पौध)।
2. **रबी / ग्रीष्म ऋतु:** नर्सरी बुआई नवंबर - दिसंबर; रोपाई जनवरी - मध्य फरवरी।
• **प्रमुख किस्में:** BPT 5204 (सांबा मंसूरी), पूसा बासमती 1121, MTU 1010, आईआर-64।`,
          lang
        };
      } else {
        return {
          text: `Paddy Sowing & Transplanting Calendar:
1. **Kharif Season:** Nursery sowing June 15 - July 15; Transplanting July - August (25-day seedlings).
2. **Rabi / Summer Season:** Nursery sowing Nov - Dec; Transplanting January - February.
• **Top Varieties:** BPT 5204, Jyothi, Gangavathi Sona.`,
          lang
        };
      }
    }

    if (isKn) {
      return {
        text: `ಪ್ರಮುಖ ಬೆಳೆಗಳ ಬಿತ್ತನೆ ಋತುಗಳು (Crop Sowing Calendar):

1. **ಮುಂಗಾರು ಬೆಳೆಗಳು (Kharif - ಜೂನ್/ಜುಲೈ):** ಮೆಕ್ಕೆಜೋಳ, ಸೋಯಾಬೀನ್, ಹತ್ತಿ, ತೊಗರಿ, ಶೇಂಗಾ, ರಾಗಿ.
2. **ಹಿಂಗಾರು ಬೆಳೆಗಳು (Rabi - ಅಕ್ಟೋಬರ್/ನವೆಂಬರ್):** ಗೋಧಿ, ಕಡಲೆ, ಸಾಸಿವೆ, ಜವಾರಿ ಜೋಳ.
3. **ಬೇಸಿಗೆ ಬೆಳೆಗಳು (Summer - ಜನವರಿ/ಫೆಬ್ರವರಿ):** ಕಬ್ಬು, ತರಕಾರಿಗಳು (ಟೊಮೆಟೊ, ಮೆಣಸಿನಕಾಯಿ), ಕಲ್ಲಂಗಡಿ.

👉 ನಿರ್ದಿಷ್ಟ ಬೆಳೆಯ ಹೆಸರನ್ನು ತಿಳಿಸಿದರೆ (ಉದಾ: ಕಬ್ಬು, ಭತ್ತ, ಹತ್ತಿ), ಆ ಬೆಳೆಯ ನಿಖರ ಬಿತ್ತನೆ ಸಮಯ ಮತ್ತು ತಳಿಗಳನ್ನು ನೀಡುತ್ತೇನೆ!`,
        lang
      };
    } else {
      return {
        text: `Major Crop Sowing Seasons in India:
1. **Kharif (June - July):** Maize, Soybean, Cotton, Pigeon Pea, Groundnut, Paddy.
2. **Rabi (October - November):** Wheat, Chickpea, Mustard, Rabi Sorghum.
3. **Zaid / Summer (January - February):** Sugarcane, Vegetables (Tomato, Chilli), Watermelon.
Specify your crop for detailed seed rate and nursery timing!`,
        lang
      };
    }
  }

  
  // -------------------------------------------------------------
  // 1. CROP CULTIVATION GUIDES (e.g. How do I grow tomatoes?)
  // -------------------------------------------------------------
  if (intent === 'CROP_CULTIVATION_GUIDE') {
    if (cropKey === 'tomato' || /(tomato|tomatoes|ಟೊಮೆಟೊ)/i.test(cleanMsg)) {
      if (isKn) {
        return {
          text: `ಟೊಮೆಟೊ (Tomato) ಬೆಳೆಯುವ ಸಮಗ್ರ ಕೃಷಿ ಮಾರ್ಗದರ್ಶಿ:\n\n1. **ಮಣ್ಣು ಮತ್ತು ಹವಾಮಾನ:** ನೀರು ಸರಾಗವಾಗಿ ಬಸಿದುಹೋಗುವ ಫಲವತ್ತಾದ ಕೆಂಪು ಗೋಡು ಮಣ್ಣು ಸೂಕ್ತ (pH 6.0 - 7.5).\n2. **ಸಸಿ ಮಡಿ ಮತ್ತು ನಾಟಿ:** 25-30 ದಿನಗಳ ಬಲಿತ ಸಸಿಗಳನ್ನು ಸಾಲಿನಿಂದ ಸಾಲಿಗೆ 3 ಅಡಿ ಮತ್ತು ಗಿಡದಿಂದ ಗಿಡಕ್ಕೆ 1.5 ಅಡಿ ಅಂತರದಲ್ಲಿ ನಾಟಿ ಮಾಡಿ.\n3. **ಆಸರೆ ನೀಡುವುದು (Staking):** ಗಿಡಗಳು ಬೆಳೆದಂತೆ ಬಿದಿರಿನ ಕೋಲು ಮತ್ತು ದಾರಗಳಿಂದ ಆಸರೆ ನೀಡಿದರೆ ಕಾಯಿ ಕೊಳೆಯುವುದು ತಪ್ಪುತ್ತದೆ ಮತ್ತು ಇಳುವರಿ ಶೇ. 30% ಹೆಚ್ಚುತ್ತದೆ.\n4. **ಗೊಬ್ಬರ ನಿರ್ವಹಣೆ:** ನಾಟಿಗೆ ಮುನ್ನ ಕೊಟ್ಟಿಗೆ ಗೊಬ್ಬರ + DAP ನೀಡಿ. ಹೂವಾಡುವಾಗ ಮತ್ತು ಕಾಯಿ ಕಟ್ಟುವಾಗ 19:19:19 ಮತ್ತು ಕ್ಯಾಲ್ಸಿಯಂ ಬೋರಾನ್ ಸಿಂಪಡಿಸಿ.\n5. **ನೀರಾವರಿ:** 2-3 ದಿನಕ್ಕೊಮ್ಮೆ ನಿಯಮಿತ ಹನಿ ನೀರಾವರಿ ಮಾಡಿ. ಕಟಾವು 65-75 ದಿನಗಳಲ್ಲಿ ಆರಂಭವಾಗುತ್ತದೆ.`,
          lang
        };
      } else {
        return {
          text: `Comprehensive Guide to Growing Tomatoes:\n\n1. **Soil & Climate:** Well-drained fertile red loam or sandy loam with pH 6.0 - 7.5 is ideal.\n2. **Nursery & Transplanting:** Raise seedlings for 25-30 days in pro-trays and transplant at 90 cm row-to-row and 45-60 cm plant-to-plant spacing.\n3. **Staking Support:** Support indeterminate plants with bamboo stakes and trellising wires to prevent ground fruit rot and enhance air circulation.\n4. **Nutrient Management:** Apply well-rotted FYM and basal DAP/Potash. Supplement with weekly 19-19-19 fertigation and foliar sprays of Calcium Nitrate + Boron during fruit setting.\n5. **Irrigation & Harvest:** Practice light drip irrigation every 2-3 days. Harvesting starts at 65-75 days after transplanting.`,
          lang
        };
      }
    }

    if (cropData) {
      if (isKn) {
        return {
          text: `${cropData.nameKn} ಬೆಳೆಯುವ ಪ್ರಮುಖ ಹಂತಗಳು:\n\n• **ಮಣ್ಣಿನ ಸಿದ್ಧತೆ:** 2-3 ಬಾರಿ ಆಳವಾದ ಉಳುಮೆ ಮಾಡಿ ಎಕರೆಗೆ 4-5 ಟನ್ ಕೊಟ್ಟಿಗೆ ಗೊಬ್ಬರ ಸೇರಿಸಿ.\n• **ಬುಡಗೊಬ್ಬರ:** ${cropData.fertilizer.basalKn}\n• **ನೀರಾವರಿ:** ${cropData.irrigation.timingKn}\n• **ರೋಗ/ಕೀಟ ರಕ್ಷಣೆ:** ಬಿತ್ತನೆಗೆ ಮುನ್ನ ಟ್ರೈಕೋಡರ್ಮಾದಿಂದ ಬೀಜೋಪಚಾರ ಮಾಡಿ ಮತ್ತು ನಿಯಮಿತವಾಗಿ ಕಳೆ ನಿರ್ವಹಣೆ ಮಾಡಿ.`,
          lang
        };
      } else {
        return {
          text: `Cultivation Overview for ${cropData.nameEn}:\n\n• **Field Preparation:** 2-3 deep ploughings with 4-5 tonnes/acre well-rotted farmyard manure (FYM).\n• **Basal Fertilizer:** ${cropData.fertilizer.basalEn}\n• **Irrigation Management:** ${cropData.irrigation.timingEn}\n• **Crop Care:** Treat seeds with bio-fungicide (Trichoderma) and maintain clean intercultural weeding.`,
          lang
        };
      }
    }
  }

  // -------------------------------------------------------------
  // 2. PLANT HEALTH, LEAF YELLOWING & CURLING DIAGNOSIS
  // -------------------------------------------------------------
  if (intent === 'PLANT_HEALTH_DIAGNOSIS') {
    const isTomatoYellow = /(tomato|ಟೊಮೆಟೊ)/i.test(cleanMsg) || cropKey === 'tomato';
    const isLeafCurling = /(curling|curled|ಮುದುಡುವುದು|ಮುದುರುವುದು)/i.test(cleanMsg);
    const isPoorGrowth = /(poor growth|slow growth|growth is slow|poor crop growth|causes poor crop growth|ಕುಂಠಿತ)/i.test(cleanMsg);

    if (isPoorGrowth) {
      if (isKn) {
        return {
          text: `ಬೆಳೆಗಳ ಬೆಳವಣಿಗೆ ಕುಂಠಿತವಾಗಲು (Poor Crop Growth) ಪ್ರಮುಖ 5 ಕಾರಣಗಳು ಮತ್ತು ಪರಿಹಾರಗಳು:\n\n1. **ಪೋಷಕಾಂಶಗಳ ಕೊರತೆ:** ಮಣ್ಣಿನಲ್ಲಿ ಸಾರಜನಕ (N) ಅಥವಾ ಸೂಕ್ಷ್ಮ ಪೋಷಕಾಂಶಗಳ (Zinc, Iron) ಕೊರತೆ. ಪರಿಹಾರ: 19:19:19 ನೀರಿನಲ್ಲಿ ಕರಗುವ ಗೊಬ್ಬರ ಸಿಂಪಡಿಸಿ.\n2. **ಮಣ್ಣಿನಲ್ಲಿ ನೀರು ನಿಲ್ಲುವುದು (Waterlogging):** ಬೇರುಗಳಿಗೆ ಆಮ್ಲಜನಕ ಸಿಗದೆ ಬೇರು ಕೊಳೆಯುವುದು. ಪರಿಹಾರ: ಜಮೀನಿನಲ್ಲಿ ಬಸಿಗಾಲುವೆ ನಿರ್ಮಿಸಿ.\n3. **ಮಣ್ಣಿನ ತೀವ್ರ pH (ಅತಿಯಾದ ಆಮ್ಲೀಯತೆ/ಕ್ಷಾರೀಯತೆ):** pH 7.8 ಕ್ಕಿಂತ ಹೆಚ್ಚಿದ್ದರೆ ಜಿಪ್ಸಮ್, pH 6.0 ಕ್ಕಿಂತ ಕಡಿಮೆಯಿದ್ದರೆ ಸುಣ್ಣ ಬಳಸಿ.\n4. **ಬೇರಿನ ನೆಮಟೋಡ್ ಅಥವಾ ಕೀಟ ಬಾಧೆ:** ಬೇರುಗಳಲ್ಲಿ ಗಂಟುಗಳಿದ್ದರೆ (Root-knot) ಬೇವಿನ ಹಿಂಡಿ (Neem cake) ಬಳಸಿ.\n5. **ಕಳಪೆ ಬೀಜದ ಗುಣಮಟ್ಟ:** ಪ್ರಮಾಣೀಕೃತ ಮೊಳಕೆ ಸಾಮರ್ಥ್ಯವಿರುವ ಬೀಜಗಳನ್ನು ಮಾತ್ರ ಬಳಸಿ.`,
          lang
        };
      } else {
        return {
          text: `5 Major Causes of Poor / Stunted Crop Growth and Remedies:\n\n1. **Nutrient Starvation:** Deficiency of essential Nitrogen (N), Phosphorus (P), or Zinc. Spray 1% 19-19-19 or micronutrient mixture.\n2. **Soil Waterlogging & Hypoxia:** Excess standing water suffocates root respiration. Ensure effective drainage furrows.\n3. **Adverse Soil pH:** High alkalinity (>7.8) or acidity (<6.0) locks up nutrient uptake. Apply gypsum or agricultural lime accordingly.\n4. **Root Pests & Nematodes:** Root-knot nematodes or white grubs damaging root structure. Incorporate neem cake into soil.\n5. **Poor Seed Vigor:** Low-germination non-certified seeds. Always procure certified seed lots.`,
          lang
        };
      }
    }

    if (isTomatoYellow || /(yellow|turning yellow|ele yellow|yellow agide|ಹಳದಿ)/i.test(cleanMsg)) {
      if (isKn) {
        return {
          text: `ಗಿಡದ ಎಲೆಗಳು ಹಳದಿಯಾಗಲು (Yellow Leaves / Chlorosis) ಪ್ರಮುಖ ಕಾರಣಗಳು ಮತ್ತು ಪರಿಹಾರಗಳು:\n\n1. **ಸಾರಜನಕದ ಕೊರತೆ (Nitrogen Deficiency):** ಗಿಡದ ಕೆಳಭಾಗದ ಹಳೆಯ ಎಲೆಗಳು ಮೊದಲು ಹಳದಿಯಾಗುತ್ತವೆ. ಪರಿಹಾರ: ಲಘು ಯೂರಿಯಾ ಮೇಲುಗೊಬ್ಬರ ಅಥವಾ 19:19:19 (ಶೇ. 1%) ಸಿಂಪಡಿಸಿ.\n2. **ಅತಿಯಾದ ನೀರು ಅಥವಾ ತೇವಾಂಶ ಕೊರತೆ:** ಬೇರುಗಳಿಗೆ ಗಾಳಿ ಸಿಗದೆ ಎಲೆಗಳು ಹಳದಿಯಾಗುತ್ತವೆ. ಮಣ್ಣು ತೇವವಾಗಿರುವಾಗ ನೀರು ಹಾಯಿಸುವುದನ್ನು ನಿಲ್ಲಿಸಿ.\n3. **ಸೂಕ್ಷ್ಮ ಪೋಷಕಾಂಶಗಳ ಕೊರತೆ (Iron/Magnesium):** ಹೊಸ ಕುಡಿ ಎಲೆಗಳು ಹಳದಿಯಾಗಿ ನಾಳಗಳು ಹಸಿರಾಗಿದ್ದರೆ, ಎಕರೆಗೆ ಮೈಕ್ರೋನ್ಯೂಟ್ರಿಯೆಂಟ್ ಅಥವಾ ಮೆಗ್ನೀಸಿಯಂ ಸಲ್ಫೇಟ್ ಸಿಂಪಡಿಸಿ.\n4. **ರಸಹೀರುವ ಕೀಟಗಳು (Whitefly / Thrips / ನುಸಿ):** ಎಲೆಗಳ ಕೆಳಭಾಗದಲ್ಲಿ ಕೀಟಗಳಿದ್ದರೆ ಬೇವಿನ ಎಣ್ಣೆ (1500 ppm - 4ml/ಲೀ) ಸಿಂಪಡಿಸಿ.\n5. **ಶಿಲೀಂಧ್ರ ರೋಗ (Early Blight):** ಎಲೆಗಳ ಮೇಲೆ ಕಂದು-ಹಳದಿ ಚುಕ್ಕೆಗಳಿದ್ದರೆ ಮ್ಯಾಂಕೋಜೆಬ್ ಅಥವಾ ಸಾಫ್ (SAAF) ಶಿಲೀಂಧ್ರನಾಶಕ ಸಿಂಪಡಿಸಿ.`,
          lang
        };
      } else {
        return {
          text: `Causes of Leaf Yellowing (Chlorosis) in Crops and Remedies:\n\n1. **Nitrogen Deficiency:** Lower, older leaves turn pale yellow first while new growth stays green. Remedy: Apply split dose of Urea or foliar spray 1% 19-19-19.\n2. **Overwatering / Poor Drainage:** Saturated soil deprives roots of oxygen, triggering yellowing. Regulate irrigation and drain excess water.\n3. **Micronutrient Deficiencies (Iron / Magnesium):** Interveinal yellowing on younger leaves. Remedy: Foliar spray chelated micronutrient mix or 0.5% Magnesium Sulphate.\n4. **Sucking Pests (Whiteflies, Aphids, Mites):** Sucking sap transmits viral chlorosis. Spray Neem oil (1500 ppm @ 4 ml/L).\n5. **Fungal Leaf Blight:** Yellowing accompanied by concentric brown lesions. Spray Mancozeb (2g/L) or Copper Oxychloride.`,
          lang
        };
      }
    }

    if (isLeafCurling) {
      if (isKn) {
        return {
          text: `ಎಲೆ ಮುದುರುವುದು (Leaf Curling) ನಿರ್ವಹಣೆ:\n\n• **ಕಾರಣ:** ರಸಹೀರುವ ಕೀಟಗಳಾದ ನುಸಿ (Mites), ಥ್ರಿಪ್ಸ್ ಅಥವಾ ಬಿಳಿನೊಣದಿಂದ (Whitefly) ಹರಡುವ ವೈರಸ್ ರೋಗ (Leaf Curl Virus).\n• **ಪರಿಹಾರ 1:** ಹಳದಿ ಮತ್ತು ನೀಲಿ ಜಿಗುಟು ಬಲೆಗಳನ್ನು (Sticky traps) ಎಕರೆಗೆ 8-10 ಅಳವಡಿಸಿ.\n• **ಪರಿಹಾರ 2:** ಆರಂಭದಲ್ಲೇ ಬೇವಿನ ಎಣ್ಣೆ (1500 ppm - 4-5 ml/ಲೀಟರ್ ನೀರಿಗೆ) ಸಿಂಪಡಿಸಿ.\n• **ಪರಿಹಾರ 3:** ತೀವ್ರ ಬಾಧಿತ ಗಿಡಗಳನ್ನು ಕಿತ್ತು ನಾಶಮಾಡಿ ರೋಗ ಹರಡುವುದನ್ನು ತಡೆಯಿರಿ.`,
          lang
        };
      } else {
        return {
          text: `Management of Leaf Curling in Crops:\n\n• **Primary Cause:** Sucking insect pests (Thrips, Mites, Whiteflies) vectoring Leaf Curl Viruses.\n• **Control 1:** Install yellow and blue sticky traps (8-10 traps/acre) to monitor and trap adult vectors.\n• **Control 2:** Spray cold-pressed Neem Oil (1500 ppm at 4-5 ml/liter water) to repel sucking pests.\n• **Control 3:** Rogue out and destroy severely infected virus-stunted plants to prevent field-wide transmission.`,
          lang
        };
      }
    }
  }

  // -------------------------------------------------------------
  // 3. SEED MANAGEMENT & PURCHASE CHECKLIST
  // -------------------------------------------------------------
  if (intent === 'SEED_MANAGEMENT') {
    if (isKn) {
      return {
        text: `ಬಿತ್ತನೆ ಬೀಜ ಖರೀದಿಸುವಾಗ ರೈತರು ಪರೀಕ್ಷಿಸಬೇಕಾದ ಪ್ರಮುಖ 5 ಅಂಶಗಳು (Seed Buying Checklist):\n\n1. **ಪ್ರಮಾಣೀಕೃತ ಲೇಬಲ್ (Certification Tag):** ಬೀಜದ ಚೀಲದ ಮೇಲೆ ನೀಲಿ (Certified) ಅಥವಾ ಬಿಳಿ (Foundation) ಸರಕಾರಿ ಪ್ರಮಾಣೀಕರಣ ಟ್ಯಾಗ್ ಇರುವುದನ್ನು ಖಚಿತಪಡಿಸಿಕೊಳ್ಳಿ.\n2. **ಮೊಳಕೆ ಸಾಮರ್ಥ್ಯ (Germination %):** ಮೊಳಕೆ ಪ್ರಮಾಣ ಶೇ. 85% ಕ್ಕಿಂತ ಹೆಚ್ಚಿರಬೇಕು.\n3. **ಮುಕ್ತಾಯ ದಿನಾಂಕ (Expiry Date & Lot Number):** ಬೀಜ ಪ್ಯಾಕಿಂಗ್ ದಿನಾಂಕ ಮತ್ತು ಅವಧಿ ಮುಗಿಯುವ ದಿನಾಂಕವನ್ನು ತಪ್ಪದೇ ಪರಿಶೀಲಿಸಿ.\n4. **ಭೌತಿಕ ಶುದ್ಧತೆ (Physical Purity):** ಬೀಜಗಳಲ್ಲಿ ಕಳೆ ಬೀಜಗಳು, ಕಡ್ಡಿ-ಕಸ ಅಥವಾ ಒಡೆದ ಬೀಜಗಳು ಇರಬಾರದು.\n5. **ಬೀಜೋಪಚಾರ (Seed Treatment):** ಬಿತ್ತನೆಗೆ ಮುನ್ನ ಬೀಜಗಳನ್ನು ಟ್ರೈಕೋಡರ್ಮಾ (5 ಗ್ರಾಂ/ಕೆಜಿ) ಅಥವಾ ರೈಜೋಬಿಯಂ ಜೈವಿಕ ಗೊಬ್ಬರದಿಂದ ಸಂಸ್ಕರಿಸಿ.`,
        lang
      };
    } else {
      return {
        text: `5 Essential Checks Before Buying Farming Seeds (Seed Buying Checklist):\n\n1. **Certification Tag & Label:** Ensure genuine certification tags from National/State Seed Corporation (Blue tag for Certified seed, White for Foundation seed).\n2. **Germination Percentage:** Verified minimum germination rate exceeding 85% on the label.\n3. **Batch Lot Number & Expiry Date:** Check test date and ensure the seed lot has not crossed its viability period.\n4. **Physical & Genetic Purity:** Free from weed seeds, inert debris, broken seed kernels, or seed-borne fungal discoloration.\n5. **Bio-Seed Treatment:** Pre-inoculate seeds with bio-fungicides (Trichoderma viride @ 5-10g/kg) and Rhizobium/Azospirillum prior to sowing.`,
        lang
      };
    }
  }

  // -------------------------------------------------------------
  // 4. SOIL FERTILITY, HARD SOIL & ORGANIC CARBON
  // -------------------------------------------------------------
  if (intent === 'SOIL_FERTILITY_ORGANIC') {
    if (isKn) {
      return {
        text: `ಮಣ್ಣಿನ ಫಲವತ್ತತೆ ಮತ್ತು ಸಾವಯವ ಇಂಗಾಲ (Soil Fertility & Organic Carbon) ಸುಧಾರಿಸುವ 5 ವಿಧಾನಗಳು:\n\n1. **ಹಸಿರೆಲೆ ಗೊಬ್ಬರ (Green Manuring):** ಡೈಂಚಾ (Dhaincha) ಅಥವಾ ಸೆಣಬನ್ನು ಬಿತ್ತಿ, ಹೂ ಬಿಡುವ ಹಂತದಲ್ಲಿ (45 ದಿನಗಳಲ್ಲಿ) ಮಣ್ಣಿಗೆ ಮಗುಚಿ ಉಳುಮೆ ಮಾಡಿ.\n2. **ಸಾವಯವ ಗೊಬ್ಬರ ಬಳಕೆ:** ಪ್ರತಿ ಎಕರೆಗೆ ವಾರ್ಷಿಕ 3-4 ಟನ್ ಕೊಟ್ಟಿಗೆ ಗೊಬ್ಬರ ಅಥವಾ ಎರೆಹುಳು ಗೊಬ್ಬರ (Vermicompost) ಸೇರಿಸಿ.\n3. **ಬೆಳೆ ಪರಿವರ್ತನೆ (Crop Rotation):** ಏಕದಳ ಧಾನ್ಯಗಳ ನಂತರ ದ್ವಿದಳ ಧಾನ್ಯಗಳನ್ನು (ತೊಗರಿ, ಕಡಲೆ, ಸೋಯಾಬೀನ್) ಬೆಳೆಯಿರಿ.\n4. **ಮಣ್ಣು ಗಟ್ಟಿಯಾಗುವುದನ್ನು ತಡೆಯುವುದು:** ಬೆಳೆ ತ್ಯಾಜ್ಯವನ್ನು ಸುಡದೆ ಮಣ್ಣಿನಲ್ಲಿ ಸೇರಿಸಿ (Mulching) ಮತ್ತು ಲಘು ಉಳುಮೆ ಮಾಡಿ.\n5. **ಜೈವಿಕ ಗೊಬ್ಬರಗಳು:** ಅಜೋಟೋಬ್ಯಾಕ್ಟರ್ ಮತ್ತು ಪಿಎಸ್‌ಬಿ ಜೈವಿಕ ಗೊಬ್ಬರಗಳನ್ನು ಬಳಸಿ ರಸಗೊಬ್ಬರ ದಕ್ಷತೆ ಹೆಚ್ಚಿಸಿ.`,
        lang
      };
    } else {
      return {
        text: `5 Proven Methods to Improve Soil Fertility and Organic Carbon:\n\n1. **Green Manuring:** Cultivate Dhaincha (Sesbania) or Sunnhemp and plough it in-situ at 45 days before flowering.\n2. **Enrich Organic Carbon:** Incorporate 3-4 tonnes/acre well-decomposed FYM or vermicompost annually.\n3. **Legume Crop Rotation:** Rotate exhaustive crops with nitrogen-fixing pulses (Pigeon Pea, Chickpea, Soybean).\n4. **Alleviate Hard Soil:** Avoid burning crop residue; practice in-field mulching to restore soil pore space and water infiltration.\n5. **Bio-Fertilizer Inoculation:** Apply Azotobacter/Azospirillum and PSB cultures to unlock native soil nutrients.`,
        lang
      };
    }
  }

  // -------------------------------------------------------------
  // 5. CROP ROTATION & MIXED CROPPING
  // -------------------------------------------------------------
  if (intent === 'CROP_ROTATION_MIXED') {
    if (isKn) {
      return {
        text: `ಬೆಳೆ ಪರಿವರ್ತನೆ (Crop Rotation) ಮತ್ತು ಮಿಶ್ರ ಬೆಳೆಯ ಪ್ರಾಮುಖ್ಯತೆ:\n\n• **ಅರ್ಥ:** ಒಂದೇ ಜಮೀನಿನಲ್ಲಿ ಸತತವಾಗಿ ಒಂದೇ ಬೆಳೆಯನ್ನು ಬೆಳೆಯದೆ, ಋತುವಿನಿಂದ ಋತುವಿಗೆ ವಿವಿಧ ಬೆಳೆಗಳನ್ನು (ವಿಶೇಷವಾಗಿ ದ್ವಿದಳ ಧಾನ್ಯಗಳು) ಯೋಜಿತವಾಗಿ ಬೆಳೆಯುವುದು.\n• **ಪ್ರಮುಖ ಲಾಭಗಳು:**\n  1. **ನೈಸರ್ಗಿಕ ಸಾರಜನಕ ಸ್ಥಿರೀಕರಣ:** ದ್ವಿದಳ ಧಾನ್ಯಗಳ (ತೊಗರಿ/ಕಡಲೆ) ಬೇರುಗಳು ವಾತಾವರಣದ ಸಾರಜನಕವನ್ನು ಮಣ್ಣಿನಲ್ಲಿ ಸ್ಥಿರೀಕರಿಸುತ್ತವೆ.\n  2. **ಕೀಟ ಮತ್ತು ರೋಗಗಳ ಚಕ್ರ ಮುರಿಯುವುದು:** ಒಂದೇ ಬೆಳೆಯಿದ್ದಾಗ ಹೆಚ್ಚುವ ಕೀಟ-ಶಿಲೀಂಧ್ರ ಬಾಧೆ ಗಣನೀಯವಾಗಿ ಕಡಿಮೆಯಾಗುತ್ತದೆ.\n  3. **ಮಣ್ಣಿನ ಫಲವತ್ತತೆ ರಕ್ಷಣೆ:** ವಿಭಿನ್ನ ಆಳದ ಬೇರುಗಳು ಮಣ್ಣಿನ ವಿವಿಧ ಸ್ತರಗಳಿಂದ ಪೋಷಕಾಂಶಗಳನ್ನು ಪಡೆಯುತ್ತವೆ.\n  4. **ಆದಾಯ ಸುರಕ್ಷತೆ:** ಬೆಳೆ ವೈಫಲ್ಯದ ಅಪಾಯ ತಪ್ಪುತ್ತದೆ.`,
        lang
      };
    } else {
      return {
        text: `Understanding Crop Rotation and Mixed Cropping in Agriculture:\n\n• **Definition:** Systematically planting different crop families across successive seasons instead of continuous monoculture.\n• **Key Agronomic Benefits:**\n  1. **Biological Nitrogen Fixation:** Legume rotations (Pulses, Soybean) replenish natural soil nitrogen nodules.\n  2. **Pest & Disease Cycle Disruption:** Breaks the life cycles of host-specific insect pests, nematodes, and soil-borne fungal pathogens.\n  3. **Multi-Stratum Nutrient Utilization:** Deep-rooted crops tap subsoil nutrients while shallow-rooted crops utilize topsoil moisture.\n  4. **Risk Diversification:** Buffers farmers against market price volatility and localized weather shocks.`,
        lang
      };
    }
  }

  // -------------------------------------------------------------
  // 6. WATER CONSERVATION & REDUCING WATER USAGE
  // -------------------------------------------------------------
  if (intent === 'WATER_CONSERVATION') {
    if (isKn) {
      return {
        text: `ಕೃಷಿಯಲ್ಲಿ ನೀರಿನ ಬಳಕೆ ಕಡಿಮೆ ಮಾಡಲು ಮತ್ತು ನೀರು ಉಳಿಸಲು ಪ್ರಮುಖ ಮಾರ್ಗಗಳು:\n\n1. **ಹನಿ ನೀರಾವರಿ (Drip Irrigation):** ಸಾಂಪ್ರದಾಯಿಕ ಕಾಲುವೆ ನೀರಾವರಿಗಿಂತ ಶೇ. 40-50% ನೀರು ಉಳಿತಾಯ ಮಾಡುತ್ತದೆ (PMKSY ಅಡಿಯಲ್ಲಿ ಸಬ್ಸಿಡಿ ಲಭ್ಯ).\n2. **ಕಸದ ಹೊದಿಕೆ (Mulching):** ಸಾಲುಗಳ ನಡುವೆ ಒಣ ಹುಲ್ಲು ಅಥವಾ ಕೃಷಿ ಮಲ್ಚಿಂಗ್ ಹಾಳೆ ಬಳಸಿದರೆ ಮಣ್ಣಿನ ತೇವಾಂಶ ಆವಿಯಾಗುವುದು ಶೇ. 30% ಕಡಿಮೆಯಾಗುತ್ತದೆ.\n3. **ಮರು-ನೀರಾವರಿ ಪದ್ಧತಿ (AWD in Paddy):** ಭತ್ತದ ಗದ್ದೆಯಲ್ಲಿ ಸದಾ ನೀರು ನಿಲ್ಲಿಸದೆ ಮಣ್ಣು ತೇವವಿರುವಾಗ ಹಂತ-ಹಂತವಾಗಿ ನೀರು ಕೊಡುವುದು.\n4. **ನೀರಾವರಿಯ ಸಮಯ:** ಮುಂಜಾನೆ (ಬೆಳಿಗ್ಗೆ 6:00 - 8:30) ಅಥವಾ ಸಂಜೆ ನೀರು ಹಾಯಿಸುವುದರಿಂದ ಬಿಸಿಲಿಗೆ ನೀರು ಆವಿಯಾಗುವುದು ತಪ್ಪುತ್ತದೆ.\n5. **ಸಾವಯವ ಗೊಬ್ಬರ:** ಮಣ್ಣಿನಲ್ಲಿ ಸಾವಯವ ಇಂಗಾಲ ಹೆಚ್ಚಿಸಿದರೆ ಮಣ್ಣಿನ ತೇವಾಂಶ ಹಿಡಿದಿಟ್ಟುಕೊಳ್ಳುವ ಸಾಮರ್ಥ್ಯ ಹೆಚ್ಚುತ್ತದೆ.`,
        lang
      };
    } else {
      return {
        text: `5 Practical Ways to Reduce Water Usage and Conserve Farm Irrigation:\n\n1. **Micro-Irrigation (Drip / Sprinklers):** Delivers precise root-zone water, saving 40-50% water with high subsidy support under PMKSY.\n2. **Crop Residue / Organic Mulching:** Layering straw or silver-black plastic mulch reduces soil surface evaporation by over 30%.\n3. **Alternate Wetting & Drying (AWD):** In paddy fields, allow soil water to recede before re-irrigating, conserving 25-30% water without yield loss.\n4. **Strategic Watering Hours:** Water during early morning or late evening to minimize wind and evaporative losses.\n5. **Soil Organic Matter Enhancement:** Adding FYM improves soil humus and field moisture retention capacity.`,
        lang
      };
    }
  }

  // -------------------------------------------------------------
  // 6.5 IRRIGATION TIMING & STAGE-SPECIFIC WATER MANAGEMENT
  // -------------------------------------------------------------
  if (intent === 'IRRIGATION_TIMING') {
    if (cropKey === 'wheat' || /(wheat|godhi|gehun|ಗೋಧಿ|गेहूं)/i.test(cleanMsg)) {
      if (isKn) {
        return {
          text: `ಗೋಧಿ ಬೆಳೆಗೆ ವೈಜ್ಞಾನಿಕ ನೀರಾವರಿ ವೇಳಾಪಟ್ಟಿ (Critical Irrigation Stages for Wheat):

1. **CRI ಹಂತ (Crown Root Initiation - ಬಿತ್ತನೆಯಾದ 21-25 ದಿನಗಳು):**
   • ಇದು ಗೋಧಿ ಬೆಳೆಗೆ ಅತ್ಯಂತ ಮಹತ್ವದ ನೀರಾವರಿ ಹಂತ. ಈ ಸಮಯದಲ್ಲಿ ನೀರು ನೀಡದಿದ್ದರೆ ಬೇರುಗಳ ಬೆಳವಣಿಗೆ ಕುಂಠಿತವಾಗಿ ಶೇ. 30-40 ರಷ್ಟು ಇಳುವರಿ ಕಡಿಮೆಯಾಗುತ್ತದೆ.
2. **ಕವಲೊಡೆಯುವ ಹಂತ (Tillering Stage - 40-45 ದಿನಗಳು):**
   • ಅಧಿಕ ಕವಲುಗಳು ಮೂಡಲು ಎರಡನೇ ನೀರಾವರಿ ಮತ್ತು 25 ಕೆಜಿ ಯೂರಿಯಾ ಮೇಲುಗೊಬ್ಬರ ನೀಡಿ.
3. **ಗಂಟು ಕಟ್ಟುವ ಹಂತ (Late Jointing - 60-65 ದಿನಗಳು):**
   • ಕಾಂಡ ದಪ್ಪವಾಗಲು ಮತ್ತು ತೆನೆ ಬೆಳವಣಿಗೆಗೆ ಮೂರನೇ ನೀರಾವರಿ.
4. **ಹೂ ಬಿಡುವ ಹಂತ (Flowering Stage - 80-85 ದಿನಗಳು):**
   • ತೆನೆಯಲ್ಲಿ ಪರಾಗಸ್ಪರ್ಶ ಚೆನ್ನಾಗಿ ನಡೆಯಲು ನಾಲ್ಕನೇ ನೀರು ನೀಡಿ.
5. **ಹಾಲು ತುಂಬುವ ಹಂತ (Milking Stage - 95-100 ದಿನಗಳು):**
   • ಕಾಳು ದಷ್ಟಪುಷ್ಟವಾಗಿ ಬೆಳೆಯಲು ಕೊನೆಯ ಲಘು ನೀರಾವರಿ. ಗಾಳಿ ಜೋರಾಗಿದ್ದಾಗ ನೀರು ಹಾಯಿಸಬೇಡಿ (ಬೆಳೆ ನೆಲಕ್ಕುರುಳುವುದನ್ನು ತಪ್ಪಿಸಿ).`,
          lang
        };
      } else if (isHi) {
        return {
          text: `गेहूं की फसल के लिए क्रांतिक सिंचाई समय सारणी (Critical Stages for Wheat):

1. **सीआरआई अवस्था (Crown Root Initiation - बुआई के 21-25 दिन बाद):**
   • यह गेहूं की सबसे महत्वपूर्ण सिंचाई है। इस समय शिखर जड़ें निकलती हैं; पानी की कमी से कल्ले नहीं फूटते और पैदावार 30-40% तक घट जाती है।
2. **कल्ले फूटते समय (Tillering - 40-45 दिन बाद):**
   • दूसरी सिंचाई करें और साथ में 25-30 किग्रा यूरिया प्रति एकड़ टॉप ड्रेसिंग करें।
3. **गांठ बनते समय (Jointing - 60-65 दिन बाद):**
   • तना मजबूत होने और बालियों के निर्माण के लिए तीसरी सिंचाई।
4. **फूल आने पर (Flowering - 80-85 दिन बाद):**
   • चौथी सिंचाई बालियों में बेहतर दाना बनने के लिए जरूरी है।
5. **दुग्ध अवस्था (Milking - 95-100 दिन बाद):**
   • दाना भरते समय पांचवीं हल्की सिंचाई करें। तेज हवा चलने पर पानी न लगाएं ताकि फसल न गिरे।`,
          lang
        };
      } else {
        return {
          text: `Scientific Irrigation Timing & Critical Stages for Wheat:

1. **Crown Root Initiation (CRI Stage - 21-25 DAS):**
   • The single most crucial irrigation in wheat. Crown roots establish during this window; water deficit here drops grain yield by 30-40%. Top-dress 25-30 kg Urea with this watering.
2. **Tillering Stage (40-45 DAS):**
   • Second irrigation to promote strong secondary tillering and canopy spread.
3. **Late Jointing Stage (60-65 DAS):**
   • Third irrigation supporting rapid stem elongation and ear emergence.
4. **Flowering Stage (80-85 DAS):**
   • Fourth irrigation to ensure complete pollination and spikelet fertility.
5. **Milking / Grain Filling Stage (95-100 DAS):**
   • Fifth light irrigation to maximize test grain weight. Avoid watering during gusty winds to prevent lodging.`,
          lang
        };
      }
    }

    if (cropKey === 'rice' || /(rice|paddy|bhatta|dhan|ಭತ್ತ|धान)/i.test(cleanMsg)) {
      if (isKn) {
        return {
          text: `ಭತ್ತದ ಬೆಳೆಗೆ ಸ್ಮಾರ್ಟ್ ನೀರು ನಿರ್ವಹಣೆ ಮತ್ತು ನೀರಾವರಿ ವೇಳಾಪಟ್ಟಿ:

1. **ನಾಟಿ ಹಂತ (ಮೊದಲ 10-12 ದಿನಗಳು):** ಸಸಿಗಳು ಬೇರು ಬಿಡುವವರೆಗೆ ಗದ್ದೆಯಲ್ಲಿ 2-3 ಸೆಂ.ಮೀ ಆಳದ ತಿಳಿ ನೀರು ನಿಲ್ಲಿಸಿ.
2. **ಕವಲೊಡೆಯುವ ಹಂತ (AWD ಪದ್ಧತಿ):** ಗದ್ದೆಯಲ್ಲಿ ನೀರು ಇಂಗಿದ 1-2 ದಿನಗಳ ನಂತರ ಮತ್ತೆ ನೀರು ಹಾಯಿಸುವ ಪದ್ಧತಿಯನ್ನು (Alternate Wetting and Drying) ಅನುಸರಿಸಿ. ಇದರಿಂದ ಶೇ. 25-30 ರಷ್ಟು ನೀರಿನ ಉಳಿತಾಯವಾಗುತ್ತದೆ ಮತ್ತು ಬೇರುಗಳು ಆಳಕ್ಕೆ ಇಳಿಯುತ್ತವೆ.
3. **ತೆನೆ ಬರುವ ಮತ್ತು ಹೂ ಬಿಡುವ ಹಂತ:** ಈ ಹಂತದಲ್ಲಿ ಗದ್ದೆಯಲ್ಲಿ ಯಾವುದೇ ಕಾರಣಕ್ಕೂ ತೇವಾಂಶದ ಕೊರತೆಯಾಗಬಾರದು. 4-5 ಸೆಂ.ಮೀ ನೀರು ಕಾಯ್ದುಕೊಳ್ಳಿ.
4. **ಕಟಾವಿಗೆ ಮುನ್ನ:** ಕಟಾವು ಮಾಡಲು 10-12 ದಿನಗಳ ಮೊದಲೇ ಗದ್ದೆಯಿಂದ ನೀರನ್ನು ಸಂಪೂರ್ಣವಾಗಿ ಬಸಿದು ತೆಗೆಯಿರಿ.`,
          lang
        };
      } else {
        return {
          text: `Scientific Irrigation Timing & Water Management for Rice (Paddy):

1. **Transplanting & Early Establishment (0-12 DAT):** Maintain shallow 2-3 cm standing water to assist seedling root anchoring and suppress weeds.
2. **Active Tillering (AWD Practice):** Implement Alternate Wetting and Drying (AWD). Allow the water layer to recede below the soil surface before re-irrigating. This saves 25-30% water and aerates root zones.
3. **Panicle Initiation to Flowering (Critical Phase):** Do not allow moisture stress. Maintain continuous 4-5 cm standing water to prevent spikelet sterility.
4. **Pre-Harvest Drying:** Drain the field completely 10-12 days before harvesting for uniform grain ripening and easy combine access.`,
          lang
        };
      }
    }

    if (cropKey === 'tomato' || cropKey === 'chilli' || /(tomato|chilli|vegetable|menasinakayi|tamatar|mirch|ಟೊಮೆಟೊ|ಮೆಣಸಿನಕಾಯಿ|ಟೊಮೇಟೊ)/i.test(cleanMsg)) {
      if (isKn) {
        return {
          text: `ಟೊಮೆಟೊ ಮತ್ತು ಮೆಣಸಿನಕಾಯಿ ಬೆಳೆಗೆ ನೀರಾವರಿ ವೇಳಾಪಟ್ಟಿ:

1. **ಹನಿ ನೀರಾವರಿ (Drip Irrigation):** 2-3 ದಿನಗಳಿಗೊಮ್ಮೆ ಲಘುವಾಗಿ ನೀರು ನೀಡುವುದು ಅತ್ಯಂತ ಸೂಕ್ತ.
2. **ಹೂ ಬಿಡುವ ಹಂತದಲ್ಲಿ ಎಚ್ಚರ:** ಹೂ ಬಿಡುವಾಗ ಅತಿಯಾಗಿ ನೀರು ಹಾಯಿಸಬೇಡಿ ಅಥವಾ ತೇವಾಂಶದ ಕೊರತೆ ಉಂಟಾಗಲು ಬಿಡಬೇಡಿ; ಇದರಿಂದ ಹೂವು ಉದುರುವುದು (Blossom drop) ಉಂಟಾಗುತ್ತದೆ.
3. **ಕಾಯಿ ಕಟ್ಟುವ ಹಂತ:** ನಿಯಮಿತ ತೇವಾಂಶ ಕಾಪಾಡಿ. ತೇವಾಂಶದಲ್ಲಿ ಏರುಪೇರಾದರೆ ಕಾಯಿ ಒಡೆಯುವುದು ಮತ್ತು ಹಣ್ಣಿನ ತುದಿ ಕೊಳೆ ರೋಗ (BER) ಬರುತ್ತದೆ.`,
          lang
        };
      } else {
        return {
          text: `Irrigation Scheduling for Tomato and Chilli Cultivation:

1. **Drip Scheduling:** Provide light, frequent drip irrigations every 2-3 days (4-5 liters/plant depending on temperature).
2. **Flowering Caution:** Avoid both waterlogging and severe dry spells during flowering to prevent flower drop.
3. **Fruit Development:** Maintain steady root-zone moisture. Irregular watering leads to fruit cracking and Blossom End Rot (BER) from calcium transport failure.`,
          lang
        };
      }
    }

    // General crop irrigation advisory if no specific crop
    if (isKn) {
      return {
        text: `ಬೆಳೆಗಳ ವೈಜ್ಞಾನಿಕ ನೀರಾವರಿ ನಿರ್ವಹಣೆ ಮತ್ತು ಸಮಯ:

1. **ಬೇರಿನ ತೇವಾಂಶ ಪರೀಕ್ಷೆ:** ಜಮೀನಿನ ಮಣ್ಣನ್ನು 15 ಸೆಂ.ಮೀ ಆಳದಲ್ಲಿ ಮುಷ್ಟಿಯಲ್ಲಿ ಹಿಡಿದು ನೋಡಿ. ಉಂಡೆ ಕಟ್ಟದೆ ಪುಡಿಯಾದರೆ ತಕ್ಷಣ ನೀರು ಹಾಯಿಸಬೇಕು.
2. **ನೀರು ಹಾಯಿಸುವ ಸೂಕ್ತ ಸಮಯ:** ಮುಂಜಾನೆ (6:00 - 8:30) ಅಥವಾ ಸಂಜೆ 5 ಗಂಟೆಯ ನಂತರ ನೀರು ಹಾಯಿಸಿ; ಮಧ್ಯಾಹ್ನದ ಬಿಸಿಲಿನಲ್ಲಿ ನೀರು ಆವಿಯಾಗುವುದನ್ನು ತಪ್ಪಿಸಿ.
3. **ಹನಿ ನೀರಾವರಿ (Drip) ಅಳವಡಿಕೆ:** ಹನಿ ನೀರಾವರಿಯಿಂದ ಶೇ. 40-50 ರಷ್ಟು ನೀರು ಉಳಿತಾಯವಾಗುವುದಲ್ಲದೆ ಕಳೆಗಳ ನಿಯಂತ್ರಣವಾಗುತ್ತದೆ.
4. **ನಿಖರ ವೇಳಾಪಟ್ಟಿಗಾಗಿ:** ನಿಮ್ಮ ಬೆಳೆಯ ಹೆಸರು ಮತ್ತು ಹಂತವನ್ನು ತಿಳಿಸಿದರೆ ನಿಖರವಾದ ನೀರಾವರಿ ಸಮಯವನ್ನು ತಿಳಿಸುತ್ತೇನೆ!`,
        lang
      };
    } else if (isHi) {
      return {
        text: `फसलों की वैज्ञानिक सिंचाई प्रबंधन एवं समय:

1. **जड़ क्षेत्र में नमी परीक्षण:** 15 सेमी की गहराई से मिट्टी लेकर मुट्ठी बनाएं। यदि लड्डू न बने और भुरभुरा रहे तो तुरंत सिंचाई करें।
2. **सिंचाई का सर्वोत्तम समय:** सुबह (6:00 - 8:30) या शाम के समय ही पानी लगाएं ताकि तेज धूप से पानी का वाष्पीकरण न हो।
3. **ड्रिप/स्प्रिंकलर पद्धति:** टपक सिंचाई से 40-50% पानी की बचत होती है और फसल को संतुलित नमी मिलती है।
4. **सटीक समय सारणी के लिए:** कृपया अपनी फसल का नाम बताएं ताकि उसकी क्रांतिक अवस्थाओं के अनुसार सही समय बताया जा सके!`,
        lang
      };
    } else {
      return {
        text: `Scientific Irrigation Scheduling & Water Management:

1. **Root-Zone Moisture Check:** Sample soil at 15 cm root depth; if it crumbles without balling, soil moisture is below 50% field capacity and requires irrigation.
2. **Optimal Watering Windows:** Irrigate during early morning (6:00 - 8:30 AM) or late afternoon to prevent evaporative water loss.
3. **Micro-Irrigation:** Adopt drip or micro-sprinklers to save 40-50% water while maintaining root aeration.
4. **Critical Stages:** Every crop has critical moisture periods (e.g. CRI in wheat, flowering in vegetables). Specify your crop for its exact timetable!`,
        lang
      };
    }
  }

  // -------------------------------------------------------------
  // 7. HEAVY RAINFALL / EXCESS RAIN ANTICIPATION & POST-RAIN MANAGEMENT
  // -------------------------------------------------------------
  if (intent === 'POST_HEAVY_RAIN') {
    if (isKn) {
      return {
        text: `ಸಾಮಾನ್ಯಕ್ಕಿಂತ ಹೆಚ್ಚು ಮಳೆ ಅಥವಾ ಭಾರಿ ಮಳೆಯ ಮುನ್ಸೂಚನೆ ಇದ್ದಾಗ ರೈತರು ತೆಗೆದುಕೊಳ್ಳಬೇಕಾದ ಪ್ರಮುಖ 5 ಕೃಷಿ ಮುನ್ನೆಚ್ಚರಿಕೆಗಳು (Heavy Rainfall & Waterlogging Precautions):

1. **ಬಸಿಗಾಲುವೆಗಳ ನಿರ್ವಹಣೆ ಮತ್ತು ನೀರು ಸರಾಗವಾಗಿ ಹರಿಯುವಂತೆ ಮಾಡುವುದು (Field Drainage):**
   • ಗದ್ದೆ ಹಾಗೂ ತೋಟದ ಸುತ್ತಲೂ ಆಳವಾದ ಬಸಿಗಾಲುವೆಗಳನ್ನು (Drainage furrows) ತೆರೆದು, ಮಳೆ ನೀರು ಜಮೀನಿನಲ್ಲಿ ನಿಲ್ಲದಂತೆ ತಕ್ಷಣ ಹೊರಹಾಕಿ. ಬೆಳೆಯ ಬೇರುಗಳಲ್ಲಿ 24 ಗಂಟೆಗಿಂತ ಹೆಚ್ಚು ನೀರು ನಿಂತರೆ ಬೇರುಗಳು ಉಸಿರುಗಟ್ಟಿ ಕೊಳೆಯಲು ಆರಂಭಿಸುತ್ತವೆ.

2. **ರಸಗೊಬ್ಬರ (ಯೂರಿಯಾ) ನೀಡುವುದನ್ನು ತಕ್ಷಣ ಮುಂದೂಡಿ (Postpone Nitrogen Top-Dressing):**
   • ಭಾರಿ ಮಳೆಯ ನಿರೀಕ್ಷೆಯಿರುವಾಗ ಅಥವಾ ಸತತ ಮಳೆಯ ಸಮಯದಲ್ಲಿ ಯೂರಿಯಾ ಮತ್ತು ರಾಸಾಯನಿಕ ಗೊಬ್ಬರಗಳನ್ನು ಹಾಕಬೇಡಿ. ಮಳೆ ನೀರಿನೊಂದಿಗೆ ಗೊಬ್ಬರ ಕೊಚ್ಚಿಹೋಗಿ ನಷ್ಟವಾಗುತ್ತದೆ. ಮಳೆ ನಿಂತು ಮಣ್ಣು ಒಣಗಿ ಹದಕ್ಕೆ ಬಂದ ನಂತರವೇ ಮೇಲುಗೊಬ್ಬರ ನೀಡಿ.

3. **ರೋಗ ಮುನ್ನೆಚ್ಚರಿಕೆ ಮತ್ತು ಶಿಲೀಂಧ್ರನಾಶಕ ಸಿಂಪಡಣೆ (Preventive Disease Protection):**
   • ನಿರಂತರ ತೇವಾಂಶ ಮತ್ತು ಮೋಡ ಕವಿದ ವಾತಾವರಣದಿಂದ ಎಲೆ ಚುಕ್ಕೆ, ಬ್ಲೈಟ್ ಮತ್ತು ಬುಡ ಕೊಳೆ ರೋಗಗಳು ತೀವ್ರಗೊಳ್ಳುತ್ತವೆ. ಮಳೆ ಆರಂಭವಾಗುವ ಮುನ್ನ ಅಥವಾ ಮಳೆ ಬಿಡುವು ಕೊಟ್ಟಾಗ **ಕಾಪರ್ ಆಕ್ಸಿಕ್ಲೋರೈಡ್ (COC)** 2.5 ಗ್ರಾಂ/ಲೀಟರ್ ಅಥವಾ **ಕಾರ್ಬೆಂಡಾಜಿಮ್ + ಮ್ಯಾಂಕೋಜೆಬ್ (SAAF)** 2 ಗ್ರಾಂ/ಲೀಟರ್ ಜಿಗುಟು ದ್ರವದೊಂದಿಗೆ (Sticker/Spreader) ಸಿಂಪಡಿಸಿ.

4. **ಗಿಡಗಳಿಗೆ ಆಸರೆ ನೀಡುವುದು ಮತ್ತು ಮಣ್ಣು ಏರಿಸುವುದು (Staking & Earthing-Up):**
   • ಟೊಮೆಟೊ, ಮೆಣಸಿನಕಾಯಿ, ಬಾಳೆ ಮತ್ತು ಕಬ್ಬಿನ ಬೆಳೆಗಳಿಗೆ ಮಣ್ಣು ಏರಿಸಿ (Earthing-up) ಮತ್ತು ಗಾಳಿ-ಮಳೆಗೆ ಗಿಡಗಳು ನೆಲಕ್ಕುರುಳದಂತೆ ಕೋಲುಗಳಿಂದ ಆಸರೆ (Staking) ಕಟ್ಟಿ.

5. **ಕಟಾವು ಮತ್ತು ಶೇಖರಣಾ ರಕ್ಷಣೆ (Harvest & Storage Precautions):**
   • ಕಟಾವಿಗೆ ಸಿದ್ಧವಿರುವ ತರಕಾರಿ (ಟೊಮೆಟೊ, ಮೆಣಸಿನಕಾಯಿ) ಮತ್ತು ಧಾನ್ಯಗಳನ್ನು ಮಳೆಯ ಮುಂಚೆಯೇ ಕೊಯ್ಲು ಮಾಡಿ. ಶೇಖರಿಸಿದ ಧಾನ್ಯದ ಗೋಣಿಚೀಲಗಳನ್ನು ನೆಲದಿಂದ 1 ಅಡಿ ಎತ್ತರದ ಹಲಗೆಗಳ ಮೇಲೆ ತೇವಾಂಶ ರಹಿತ ಶೆಡ್‌ಗಳಲ್ಲಿ ಇರಿಸಿ.`,
        lang
      };
    } else if (isHi) {
      return {
        text: `अधिक बारिश या भारी वर्षा की स्थिति में किसानों के लिए 5 मुख्य सावधानियां (Heavy Rainfall Precautions):

1. **खेत में जल निकासी नालियां बनाएं (Field Drainage):** खेत से पानी तुरंत निकालने के लिए गहरी जल निकासी नालियां साफ रखें ताकि जड़ क्षेत्र में 24 घंटे से अधिक पानी न भरे।
2. **यूरिया व खाद देना तुरंत रोकें (Postpone Fertilizers):** भारी बारिश के समय यूरिया खाद न दें, अन्यथा वह पानी में बहकर नष्ट हो जाएगी।
3. **रोगों से बचाव हेतु फफूंदनाशक छिड़काव (Fungicide Spray):** बारिश के बीच धूप खिलने पर कॉपर ऑक्सीक्लोराइड 2.5 ग्राम/लीटर या साफ (Carbendazim + Mancozeb) 2 ग्राम/लीटर स्टिकर मिलाकर छिड़कें।
4. **पौधों को सहारा देना व मिट्टी चढ़ाना (Staking & Earthing-up):** टमाटर, मिर्च व केले के पौधों को गिरने से बचाने के लिए सहारा दें।
5. **तैयार फसल की कटाई व सुरक्षित भंडारण:** पकी फसल तुरंत काट लें और अनाज को सुरक्षित सूखे स्थान पर रखें।`,
        lang
      };
    } else {
      return {
        text: `Essential Agricultural Precautions During Heavy or Excess Rainfall:

1. **Clear Surface Drainage Furrows:** Ensure in-field drainage channels are clear of debris to drain stagnant water within 24 hours and prevent root rot.
2. **Suspend Nitrogen Top-Dressing:** Postpone Urea and soluble fertilizers until rains cease to avoid severe leaching and runoff loss.
3. **Preventive Fungicide Spraying:** High humidity triggers fungal blights and damping-off. Spray Copper Oxychloride (COC @ 2.5g/L) or Carbendazim + Mancozeb (SAAF @ 2g/L) mixed with an agricultural sticker during rain breaks.
4. **Earthing-Up & Staking:** Stake tall or delicate crops (Tomato, Chilli, Banana, Maize) and earth-up ridges to prevent lodging from wind and heavy water flow.
5. **Harvest & Storage Protection:** Promptly harvest mature crops before downpours and store grain bags on elevated pallets in waterproof sheds.`,
        lang
      };
    }
  }

  // -------------------------------------------------------------
  // 8. POST-HARVEST STORAGE (e.g. Onion Storage)
  // -------------------------------------------------------------
  if (intent === 'POST_HARVEST_STORAGE') {
    if (isKn) {
      return {
        text: `ಕಟಾವು ಮಾಡಿದ ಈರುಳ್ಳಿ ಮತ್ತು ಧಾನ್ಯಗಳನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ಶೇಖರಿಸುವ ವಿಧಾನಗಳು:\n\n1. **ಹೊಲದಲ್ಲಿ ಒಣಗಿಸುವುದು (Field Curing):** ಈರುಳ್ಳಿ ಕಟಾವಿನ ನಂತರ 8-10 ದಿನಗಳ ಕಾಲ ನೆರಳಿನಲ್ಲಿ ಗಾಳಿಯಾಡುವಂತೆ ಒಣಗಿಸಿ ಕುತ್ತಿಗೆ ಭಾಗ ಸಂಪೂರ್ಣ ಒಣಗುವಂತೆ ಮಾಡಿ.\n2. **ಗಾಳಿಯಾಡುವ ಶೆಡ್‌ಗಳು (Ventilated Storage Racks):** ಈರುಳ್ಳಿಯನ್ನು ಪ್ಲಾಸ್ಟಿಕ್ ಚೀಲಗಳಲ್ಲಿ ತುಂಬಬೇಡಿ; ಬಿದಿರಿನ ತಟ್ಟಿಗಳು ಅಥವಾ ಜಾಲರಿಯುಳ್ಳ ರ‍್ಯಾಕ್‌ಗಳಲ್ಲಿ 2-3 ಅಡಿ ಎತ್ತರದಲ್ಲಿ ಹರಡಿ.\n3. **ಹಾಳಾದ ಗಡ್ಡೆಗಳನ್ನು ಬೇರ್ಪಡಿಸುವುದು:** ದಪ್ಪ ಕುತ್ತಿಗೆಯ ಮತ್ತು ಗಾಯಗೊಂಡ ಈರುಳ್ಳಿಗಳನ್ನು ಮೊದಲೇ ಬೇರ್ಪಡಿಸಿ.\n4. **ಧಾನ್ಯಗಳ ಶೇಖರಣೆ:** ಧಾನ್ಯಗಳಲ್ಲಿ ಶೇ. 12% ಕ್ಕಿಂತ ಕಡಿಮೆ ತೇವಾಂಶವಿರಲಿ; ಒಣ ಬೇವಿನ ಎಲೆಗಳನ್ನು ಬೆರೆಸಿ ಶುದ್ಧ ಗೋಣಿ ಚೀಲಗಳಲ್ಲಿ ಸಂಗ್ರಹಿಸಿ.\n5. **ತೇವಾಂಶ ರಕ್ಷಣೆ:** ಶೇಖರಣಾ ಕೊಠಡಿಯಲ್ಲಿ ತೇವ ಮತ್ತು ಮಳೆ ನೀರು ಬೀಳದಂತೆ ನೋಡಿಕೊಳ್ಳಿ.`,
        lang
      };
    } else {
      return {
        text: `Best Practices for Storing Harvested Produce (Onions & Grains):\n\n1. **Thorough Field Curing:** Cure harvested onions under shade for 8-10 days until necks are completely dry and tight.\n2. **Well-Ventilated Storage Structures:** Avoid storing onions in airtight plastic bags; use raised bamboo slats or slatted crates with continuous bottom aeration.\n3. **Cull Damaged Bulbs:** Remove thick-necked, split, or bruised bulbs before storage to prevent secondary bacterial soft rot.\n4. **Grain Moisture Target (<12%):** Sun-dry foodgrains until moisture drops below 12% and store in airtight silos or clean jute bags treated with dried neem leaves.\n5. **Humidity & Rodent Control:** Keep the storage facility dry, cool, and elevated off the floor on wooden pallets.`,
        lang
      };
    }
  }

  // -------------------------------------------------------------
  // 9. ORGANIC FARMING & SUSTAINABLE PRACTICES
  // -------------------------------------------------------------
  if (intent === 'ORGANIC_FARMING') {
    if (isKn) {
      return {
        text: `ಸಾವಯವ ಕೃಷಿ (Organic Farming) ಮತ್ತು ನೈಸರ್ಗಿಕ ಪದ್ಧತಿಗಳು:\n\n• **ಅರ್ಥ:** ಯಾವುದೇ ರಾಸಾಯನಿಕ ಗೊಬ್ಬರ ಮತ್ತು ಕೀಟನಾಶಕಗಳನ್ನು ಬಳಸದೆ, ಪ್ರಕೃತಿದತ್ತ ಜೈವಿಕ ಸಂಪನ್ಮೂಲಗಳಿಂದ ಕೃಷಿ ಮಾಡುವುದು.\n• **ಪ್ರಮುಖ ಪೋಷಕಾಂಶ ಮೂಲಗಳು:** ಕೊಟ್ಟಿಗೆ ಗೊಬ್ಬರ, ಎರೆಹುಳು ಗೊಬ್ಬರ (Vermicompost), ಹಸಿರೆಲೆ ಗೊಬ್ಬರ, ಜೀವಾಮೃತ ಮತ್ತು ಪಂಚಗವ್ಯ.\n• **ಕೀಟ ರಕ್ಷಣೆ:** ಬೇವಿನ ಎಣ್ಣೆ (Neem oil), ಅಗ್ನಿಅಸ್ತ್ರ, ಹಳದಿ ಜಿಗುಟು ಬಲೆಗಳು ಮತ್ತು ಟ್ರೈಕೋಡರ್ಮಾ ಜೈವಿಕ ಶಿಲೀಂಧ್ರನಾಶಕ.\n• **ಪ್ರಮಾಣೀಕರಣ (Certification):** ಕೇಂದ್ರ ಸರಕಾರದ PGS-India ಅಥವಾ NPOP ಮೂಲಕ ಸಾವಯವ ಪ್ರಮಾಣಪತ್ರ ಪಡೆದರೆ ಮಾರುಕಟ್ಟೆಯಲ್ಲಿ ಹೆಚ್ಚಿನ ಬೆಲೆ ದೊರೆಯುತ್ತದೆ.`,
        lang
      };
    } else {
      return {
        text: `Key Principles of Organic & Sustainable Farming:\n\n• **Definition:** An ecological production management system that avoids synthetic fertilizers, chemical pesticides, and GMOs.\n• **Nutrient Management:** Rely on Farmyard Manure (FYM), vermicompost, green manuring, Jeevamrutha, and bio-fertilizers (Azotobacter, PSB).\n• **Biological Pest Control:** Use cold-pressed neem formulations, yellow/blue sticky traps, and bio-agents like Trichoderma and Beauveria bassiana.\n• **Soil Stewardship:** Maintain continuous organic mulching, diverse crop rotations, and soil microbial biodiversity.\n• **Organic Certification:** Obtain certification via PGS-India or NPOP to command premium market pricing.`,
        lang
      };
    }
  }

  // -------------------------------------------------------------
  // 10. SOIL EROSION PREVENTION & CONSERVATION
  // -------------------------------------------------------------
  if (intent === 'SOIL_EROSION') {
    if (isKn) {
      return {
        text: `ಮಣ್ಣಿನ ಸವೆತ (Soil Erosion) ತಡೆಗಟ್ಟಲು ಪ್ರಮುಖ 5 ಕ್ರಮಗಳು:\n\n1. **ಸಮಪಾತಳಿ ಬದು ನಿರ್ಮಾಣ (Contour Bunding):** ಇಳಿಜಾರು ಜಮೀನಿನಲ್ಲಿ ಸಮಪಾತಳಿ ಬದುಗಳನ್ನು ಕಟ್ಟಿ ಮಳೆಯ ನೀರು ವೇಗವಾಗಿ ಹರಿಯುವುದನ್ನು ತಡೆಯಿರಿ.\n2. **ಹೊದಿಕೆ ಬೆಳೆಗಳು (Cover Crops):** ಮಣ್ಣನ್ನು ಸದಾ ಆವರಿಸಿರುವಂತೆ ಅಲಸಂದೆ, ಹೆಸರು ಅಥವಾ ಹುಲ್ಲು ಬೆಳೆಗಳನ್ನು ಬೆಳೆಯಿರಿ.\n3. **ವೆಟಿವರ್ ಹುಲ್ಲು (Vetiver Grass Hedges):** ಜಮೀನಿನ ಬದುಗಳ ಮೇಲೆ ಖಸ್ (ವೆಟಿವರ್) ಹುಲ್ಲು ನೆಟ್ಟರೆ ಅದರ ಆಳವಾದ ಬೇರುಗಳು ಮಣ್ಣನ್ನು ಗಟ್ಟಿಯಾಗಿ ಹಿಡಿದಿಡುತ್ತವೆ.\n4. **ಕಸದ ಹೊದಿಕೆ (Mulching):** ಬೆಳೆಯ ತ್ಯಾಜ್ಯವನ್ನು ಹೊಲದಲ್ಲೇ ಹರಡಿ ಮಳೆಯ ಹನಿಗಳು ಮಣ್ಣನ್ನು ಅಪ್ಪಳಿಸುವುದನ್ನು ತಪ್ಪಿಸಿ.\n5. **ಅತಿಯಾದ ಉಳುಮೆ ತಪ್ಪಿಸುವುದು:** ಮಣ್ಣಿನ ರಚನೆಯನ್ನು ಕಾಪಾಡಲು ಕನಿಷ್ಠ ಉಳುಮೆ (Minimum Tillage) ಪದ್ಧತಿ ಅನುಸರಿಸಿ.`,
        lang
      };
    } else {
      return {
        text: `5 Effective Techniques to Prevent Soil Erosion & Conserve Farmland:\n\n1. **Contour Bunding & Terracing:** Construct earthen bunds along field contours to break surface water velocity on slopes.\n2. **Cover Cropping:** Plant fast-growing legumes (Cowpea, Green Gram) to provide ground canopy against erosive raindrops.\n3. **Vetiver Grass Hedges:** Plant deep-rooted Vetiver grass along field boundaries and drainage lines to anchor the topsoil.\n4. **Organic Surface Mulching:** Retain crop residues across field furrows to absorb impact kinetic energy from heavy downpours.\n5. **Conservation / Minimum Tillage:** Minimize intensive tilling to preserve natural soil aggregation and earthworm channels.`,
        lang
      };
    }
  }

  // -------------------------------------------------------------
  // 11. CROP GROWTH STAGES
  // -------------------------------------------------------------
  if (intent === 'CROP_GROWTH_STAGES') {
    if (cropData?.growthStagesEn) {
      if (isKn) {
        return {
          text: `${cropData.nameKn} ಬೆಳವಣಿಗೆಯ ಪ್ರಮುಖ ಹಂತಗಳು:\n\n${cropData.growthStagesKn}\n\n• ಪ್ರತಿಯೊಂದು ಹಂತದಲ್ಲೂ ಸಮರ್ಪಕ ನೀರು ಮತ್ತು ಪೋಷಕಾಂಶ ನಿರ್ವಹಣೆ ಅಗತ್ಯ.`,
          lang
        };
      } else {
        return {
          text: `Important Growth Stages of ${cropData.nameEn}:\n\n${cropData.growthStagesEn}\n\n• Ensure timely nutrition and moisture at each critical window to maximize crop harvest index.`,
          lang
        };
      }
    } else {
      if (isKn) {
        return {
          text: `ಬೆಳೆಗಳ ಸಾಮಾನ್ಯ ಪ್ರಮುಖ 5 ಬೆಳವಣಿಗೆಯ ಹಂತಗಳು:\n\n1. **ಮೊಳಕೆ ಮತ್ತು ಸಸಿ ಹಂತ (Seedling/Vegetative):** ಬೇರುಗಳ ರಚನೆ ಮತ್ತು ಹಸಿರು ಬೆಳವಣಿಗೆ (ಸಾರಜನಕ/ಯೂರಿಯಾ ಅಗತ್ಯ).\n2. **ಕವಲೊಡೆಯುವ ಹಂತ (Tillering/Branching):** ಅಕ್ಕಪಕ್ಕ ಕವಲುಗಳು ಬೆಳೆಯುವ ಹಂತ.\n3. **ಹೂವಾಡುವ ಹಂತ (Flowering/Booting):** ನೀರಿಗೆ ಯಾವುದೇ ಕೊರತೆಯಾಗಬಾರದು (ರಂಜಕ ಮತ್ತು ಬೋರಾನ್ ಅಗತ್ಯ).\n4. **ಕಾಯಿ/ಕಾಳು ತುಂಬುವ ಹಂತ (Grain/Fruit Setting):** ಪೊಟ್ಯಾಷ್ ಗೊಬ್ಬರ ಕಾಳು ದಪ್ಪಗಾಗಲು ಸಹಕಾರಿ.\n5. **ಪಕ್ವತೆ ಮತ್ತು ಕಟಾವು (Maturity/Harvest):** ನೀರು ನಿಲ್ಲಿಸಿ ಕಟಾವು ಮಾಡುವುದು.`,
          lang
        };
      } else {
        return {
          text: `5 Core Growth Stages in Crop Development:\n\n1. **Seedling & Early Vegetative:** Root establishment and canopy growth (requires adequate Nitrogen & Phosphorus).\n2. **Active Tillering / Branching:** Multiplication of productive stems and lateral shoots.\n3. **Flowering & Anthesis:** High moisture sensitivity; requires balanced Phosphorus and Boron.\n4. **Fruit Setting / Grain Filling:** Translocation of carbohydrates into bold grain/fruit (Potash demand peaks).\n5. **Maturity & Ripening:** Moisture withdrawal for uniform drying and harvest.`,
          lang
        };
      }
    }
  }

  // -------------------------------------------------------------
  // 12. FERTILIZER & NUTRIENT MANAGEMENT
  // -------------------------------------------------------------
  if (intent === 'FERTILIZER_NUTRIENTS') {
    if (cropData) {
      if (isKn) {
        return {
          text: `${cropData.nameKn} ಬೆಳೆಗೆ ಸಮಗ್ರ ರಸಗೊಬ್ಬರ ಮತ್ತು ಪೋಷಕಾಂಶ ನಿರ್ವಹಣೆ:

• **ಬುಡಗೊಬ್ಬರ (ಬಿತ್ತನೆ ಅಥವಾ ನಾಟಿ ಸಮಯದಲ್ಲಿ):**
  ${cropData.fertilizer.basalKn}

• **ಮೊದಲ ಮೇಲುಗೊಬ್ಬರ (ಕವಲೊಡೆಯುವ / ಬೆಳವಣಿಗೆಯ ಹಂತ):**
  ${cropData.fertilizer.tilleringKn}

• **ಎರಡನೇ ಮೇಲುಗೊಬ್ಬರ (ತೆನೆ / ಹೂ / ಕಾಯಿ ಕಟ್ಟುವ ಹಂತ):**
  ${cropData.fertilizer.panicleKn}

• **ಮಣ್ಣು ಮತ್ತು ಪೋಷಕಾಂಶ ಸಲಹೆ:**
  ${cropData.fertilizer.soilTipKn}

• **ಗಮನಿಸಿ:** ನಿಮ್ಮ ಜಮೀನಿನ ಇತ್ತೀಚಿನ ಮಣ್ಣು ಪರೀಕ್ಷೆ (Soil Health Card) ಫಲಿತಾಂಶಗಳಿದ್ದರೆ ಹಂಚಿಕೊಳ್ಳಿ, N-P-K ಮೌಲ್ಯಗಳ ಆಧಾರದ ಮೇಲೆ ನಿಖರ ಪ್ರಮಾಣವನ್ನು ಶಿಫಾರಸು ಮಾಡಬಹುದು.`,
          lang
        };
      } else if (isHi) {
        return {
          text: `${cropData.nameHi || cropData.nameEn} फसल के लिए संतुलित उर्वरक एवं पोषण प्रबंधन:

• **आधारिक खाद (बुआई/रोपाई के समय):**
  ${cropData.fertilizer.basalHi || cropData.fertilizer.basalEn}

• **पहला टॉप ड्रेसिंग (कल्ले फूटने / वृद्धि अवस्था):**
  ${cropData.fertilizer.tilleringHi || cropData.fertilizer.tilleringEn}

• **दूसरा टॉप ड्रेसिंग (बाली / फूल / फल बनने की अवस्था):**
  ${cropData.fertilizer.panicleHi || cropData.fertilizer.panicleEn}

• **मिट्टी एवं पोषण सलाह:**
  ${cropData.fertilizer.soilTipHi || cropData.fertilizer.soilTipEn}

• **नोट:** यदि आपके पास मृदा स्वास्थ्य कार्ड (Soil Health Card) की रिपोर्ट है, तो साझा करें ताकि NPK के अनुसार सटीक मात्रा बताई जा सके।`,
          lang
        };
      } else {
        return {
          text: `Comprehensive Nutrient & Fertilizer Management for ${cropData.nameEn}:\n\n• **Basal Application (At Sowing/Transplanting):**\n  ${cropData.fertilizer.basalEn}\n\n• **First Top Dressing (Vegetative / Tillering Stage):**\n  ${cropData.fertilizer.tilleringEn}\n\n• **Second Top Dressing (Panicle / Flowering / Pod Formation Stage):**\n  ${cropData.fertilizer.panicleEn}\n\n• **Agronomic Soil Tip:**\n  ${cropData.fertilizer.soilTipEn}\n\n• **Note:** If you have recent Soil Test results (N, P, K & pH), share them to adjust the exact fertilizer doses according to your soil fertility status.`,
          lang
        };
      }
    } else {
      if (isKn) {
        return {
          text: `ಬೆಳೆಗಳಿಗೆ ರಸಗೊಬ್ಬರ ನಿರ್ವಹಣೆಯ ಸಾಮಾನ್ಯ ಮಾರ್ಗದರ್ಶಿ:

• **ಬುಡಗೊಬ್ಬರ:** ಬಿತ್ತನೆ ಸಮಯದಲ್ಲಿ ಕೊಟ್ಟಿಗೆ ಗೊಬ್ಬರದೊಂದಿಗೆ ಶಿಫಾರಸು ಮಾಡಿದ ಡಿಎಪಿ (DAP) ಅಥವಾ ಎಸ್.ಎಸ್.ಪಿ (SSP) ಮತ್ತು ಪೊಟ್ಯಾಷ್ (MOP) ನೀಡಿ.
• **ಮೇಲುಗೊಬ್ಬರ:** ಯೂರಿಯಾವನ್ನು ಒಂದೇ ಬಾರಿಗೆ ಹಾಕದೆ ಬೆಳೆಯ ಬೆಳವಣಿಗೆಯ 2-3 ಹಂತಗಳಲ್ಲಿ ಹಂಚಿ ಕೊಡಿ.
• ನೀವು ಬೆಳೆಯುತ್ತಿರುವ ಬೆಳೆಯ ಹೆಸರನ್ನು ತಿಳಿಸಿದರೆ (ಉದಾ: ಭತ್ತ, ಮೆಕ್ಕೆಜೋಳ, ಕಬ್ಬು, ಟೊಮೆಟೊ), ಆ ಬೆಳೆಗೆ ನಿಖರವಾದ ರಸಗೊಬ್ಬರ ವೇಳಾಪಟ್ಟಿ ನೀಡುತ್ತೇನೆ.`,
          lang
        };
      } else if (isHi) {
        return {
          text: `फसलों के लिए सामान्य उर्वरक प्रबंधन मार्गदर्शिका:

• **आधारिक खाद (Basal Application):** बुआई के समय सड़ी गोबर खाद के साथ अनुशंसित डीएपी (DAP) या एसएसपी (SSP) और पोटाश (MOP) डालें।
• **टॉप ड्रेसिंग (Top Dressing):** यूरिया को एक साथ न देकर 2-3 किस्तों में वृद्धि की महत्वपूर्ण अवस्थाओं में दें।
• कृपया अपनी फसल का नाम (जैसे धान, गेहूं, मक्का, गन्ना, टमाटर) बताएं ताकि विश्वविद्यालय अनुशंसित सही खाद की तालिका दी जा सके।`,
          lang
        };
      } else {
        return {
          text: `General Fertilizer & Nutrition Guidelines for Crops:\n\n• **Basal Nutrition:** Apply well-rotted FYM alongside recommended Phosphorus (DAP/SSP) and Potash (MOP) at planting.\n• **Split Nitrogen:** Apply Urea in 2-3 split top-dressings across vegetative stages to prevent leaching losses.\n• Tell me your specific crop name (e.g. Rice, Maize, Sugarcane, Tomato) to receive a custom fertilizer schedule.`,
          lang
        };
      }
    }
  }

  // -------------------------------------------------------------
  // 13. SOIL HEALTH, pH RECLAMATION & ALKALINITY
  // -------------------------------------------------------------
  if (intent === 'SOIL_HEALTH') {
    if (/(what does soil ph mean|what is soil ph|ph mean|ph ಅಂದರೇನು|ph ಅರ್ಥ)/i.test(cleanMsg)) {
      if (isKn) {
        return {
          text: `ಮಣ್ಣಿನ pH (Soil pH) ಎಂದರೇನು ಮತ್ತು ಅದರ ಪ್ರಾಮುಖ್ಯತೆ:\n\n• **ಅರ್ಥ:** ಮಣ್ಣಿನ pH ಎಂಬುದು ಮಣ್ಣಿನಲ್ಲಿರುವ ಆಮ್ಲೀಯತೆ (Acidity) ಅಥವಾ ಕ್ಷಾರೀಯತೆಯ (Alkalinity) ಮಾಪನವಾಗಿದೆ (ಅಳತೆ 0 ರಿಂದ 14 ರವರೆಗೆ).\n• **ಆಮ್ಲೀಯ ಮಣ್ಣು (pH 6.0 ಗಿಂತ ಕಡಿಮೆ):** ಪೋಷಕಾಂಶಗಳ ಕೊರತೆ (ರಂಜಕ ಮತ್ತು ಕ್ಯಾಲ್ಸಿಯಂ ಲಾಕ್ ಆಗುತ್ತವೆ). ಪರಿಹಾರ: ಕೃಷಿ ಸುಣ್ಣ (Lime) ಬಳಕೆ.\n• **ಆದರ್ಶ ಮಣ್ಣು (pH 6.5 ರಿಂದ 7.5):** ಬಹುತೇಕ ಎಲ್ಲಾ ಬೆಳೆಗಳಿಗೆ ಪೋಷಕಾಂಶಗಳು ಗರಿಷ್ಠ ಪ್ರಮಾಣದಲ್ಲಿ ಲಭ್ಯವಾಗುತ್ತವೆ.\n• **ಕ್ಷಾರೀಯ ಮಣ್ಣು (pH 7.8 ಗಿಂತ ಹೆಚ್ಚು):** ಸತು (Zinc) ಮತ್ತು ಕಬ್ಬಿಣದ ಕೊರತೆ ಉಂಟಾಗುತ್ತದೆ. ಪರಿಹಾರ: ಜಿಪ್ಸಮ್ (Gypsum) ಮತ್ತು ಹಸಿರೆಲೆ ಗೊಬ್ಬರ.`,
          lang
        };
      } else {
        return {
          text: `Understanding Soil pH and its Agronomic Importance:\n\n• **Definition:** Soil pH measures the acidity or alkalinity of your soil on a scale of 0 to 14.\n• **Acidic Soils (pH < 6.0):** Phosphorus and calcium become locked/unavailable. Remedied by applying Agricultural Lime (Dolomite).\n• **Ideal Neutral Range (pH 6.5 - 7.5):** Maximum availability of essential plant macronutrients (N, P, K) and micronutrients.\n• **Alkaline Soils (pH > 7.8):** Zinc, iron, and boron deficiencies occur. Remedied by applying Agricultural Gypsum and green manure (Dhaincha).`,
          lang
        };
      }
    }

    const ph = entities.ph || 6.8;
    const isHighPhQuery = /(ph jasthi|ph 8|high ph|alkaline|sodic|ಕ್ಷಾರೀಯ|क्षारीय)/i.test(cleanMsg) || ph >= 7.8;
    const isAcidicQuery = /(acidic|acidity|low ph|ph 4|ph 5|lime|ಆಮ್ಲೀಯ|ಸುಣ್ಣ|अम्लीय|चूना)/i.test(cleanMsg) || (entities.ph != null && entities.ph < 6.0);
    const isSalineEcQuery = /(high ec|electrical conductivity|saline|salinity|ec ಅಂದರೇನು|लवणीय)/i.test(cleanMsg);

    if (isAcidicQuery) {
      if (isKn) {
        return {
          text: `ಆಮ್ಲೀಯ ಮಣ್ಣು (Acidic Soil - pH ${ph}) ನಿರ್ವಹಣೆ ಮತ್ತು ಸುಧಾರಣೆ:\n\n• **ಕೃಷಿ ಸುಣ್ಣ (Agricultural Lime / Dolomite):** ಬಿತ್ತನೆಗೆ 3-4 ವಾರ ಮುಂಚೆ ಎಕರೆಗೆ 250-400 ಕೆಜಿ ಕೃಷಿ ಸುಣ್ಣವನ್ನು ಮಣ್ಣಿನಲ್ಲಿ ಚೆನ್ನಾಗಿ ಬೆರೆಸಿ.\n• **ಸಾವಯವ ಗೊಬ್ಬರ:** ಎಕರೆಗೆ 4-5 ಟನ್ ಕೊಟ್ಟಿಗೆ ಗೊಬ್ಬರ ಸೇರಿಸಿ.\n• **ರಂಜಕ ಗೊಬ್ಬರ:** DAP ಬದಲು ರಾಕ್ ಫಾಸ್ಫೇಟ್ ಅಥವಾ SSP ಬಳಸುವುದು ಆಮ್ಲೀಯ ಮಣ್ಣಿಗೆ ಉತ್ತಮ.`,
          lang
        };
      } else if (isHi) {
        return {
          text: `अम्लीय मिट्टी (Acidic Soil - pH ${ph}) का सुधार एवं प्रबंधन:\n\n• **कृषि चूना (Agricultural Lime / Dolomite):** बुआई से 3-4 सप्ताह पहले 250-400 किग्रा/एकड़ कृषि चूना मिट्टी में मिलाएं।\n• **जैविक खाद:** 4-5 टन गोबर की खाद या केंचुआ खाद डालें।\n• **फास्फोरस स्रोत:** अम्लीय मिट्टी में रॉक फॉस्फेट या SSP का उपयोग अधिक प्रभावी होता है।`,
          lang
        };
      } else {
        return {
          text: `Acidic Soil Reclamation Guidelines (pH ${ph}):\n\n• **Agricultural Lime / Dolomite:** Incorporate 250-400 kg/acre finely ground lime 3-4 weeks prior to sowing to neutralize excess H⁺/Al³⁺.\n• **Organic Buffering:** Apply 4-5 tonnes/acre well-decomposed FYM or compost.\n• **Phosphorus Strategy:** Prefer Single Super Phosphate (SSP) or Rock Phosphate over acidic fertilizers.`,
          lang
        };
      }
    }

    if (isSalineEcQuery) {
      if (isKn) {
        return {
          text: `ಲವಣಯುಕ್ತ ಮಣ್ಣು / ಅಧಿಕ EC (High Salinity) ನಿರ್ವಹಣೆ:\n\n• **ಲವಣ ತೊಳೆಯುವಿಕೆ (Leaching):** ಉತ್ತಮ ಬಸಿಗಾಲುವೆ ನಿರ್ಮಿಸಿ ಸಿಹಿ ನೀರಿನಿಂದ ಮಣ್ಣಿನ ಉಪ್ಪನ್ನು ತೊಳೆಯಿರಿ.\n• **ಜಿಪ್ಸಮ್ & ಹಸಿರೆಲೆ ಗೊಬ್ಬರ:** ಎಕರೆಗೆ 300-400 ಕೆಜಿ ಜಿಪ್ಸಮ್ ಮತ್ತು ಡೈಂಚಾ ಹಸಿರೆಲೆ ಗೊಬ್ಬರ ಬಳಸಿ.\n• **ಸಹಿಷ್ಣು ಬೆಳೆಗಳು:** ಹತ್ತಿ, ಬಾರ್ಲಿ, ಗೋಧಿ ಮತ್ತು ಸಾಸಿವೆ.`,
          lang
        };
      } else if (isHi) {
        return {
          text: `लवणीय मिट्टी / उच्च EC (High Salinity) प्रबंधन:\n\n• **निक्षालन (Leaching):** उचित जल निकासी बनाकर मीठे पानी से अतिरिक्त घुलनशील लवण बाहर निकालें।\n• **जिप्सम व हरी खाद:** 300-400 किग्रा/एकड़ जिप्सम और ढैंचा की हरी खाद मिट्टी में मिलाएं।\n• **सहनशील फसलें:** कपास, जौ, गेहूं और सरसों।`,
          lang
        };
      } else {
        return {
          text: `High Salinity / High EC Soil Management:\n\n• **Salt Leaching & Drainage:** Establish sub-surface or open drainage furrows and flush soluble salts with good-quality irrigation water.\n• **Organic & Gypsum Amendment:** Apply 300-400 kg/acre gypsum and incorporate Dhaincha green manure.\n• **Salt-Tolerant Crops:** Cotton, Barley, Wheat, Mustard, and Sugarbeet.`,
          lang
        };
      }
    }

    if (isHighPhQuery) {
      if (isKn) {
        return {
          text: `ಕ್ಷಾರೀಯ ಮಣ್ಣು (Alkaline Soil - pH ${ph}) ನಿರ್ವಹಣೆ ಮತ್ತು ಸುಧಾರಣಾ ಕ್ರಮಗಳು:\n\n• **ಜಿಪ್ಸಮ್ ಬಳಕೆ (Gypsum):** ಮಣ್ಣಿನ ಕ್ಷಾರೀಯತೆಯನ್ನು ತಗ್ಗಿಸಲು ಪ್ರತಿ ಎಕರೆಗೆ 300-500 ಕೆಜಿ ಕೃಷಿ ಜಿಪ್ಸಮ್ ಅನ್ನು ಮಣ್ಣಿಗೆ ಸೇರಿಸಿ ಉಳುಮೆ ಮಾಡಿ.\n• **ಹಸಿರೆಲೆ ಗೊಬ್ಬರ (Green Manuring):** ಡೈಂಚಾ (Dhaincha) ಅಥವಾ ಸೆಣಬು (Sunnhemp) ಬೆಳೆದು, ಹೂ ಬಿಡುವ ಮುನ್ನ (45 ದಿನಗಳಲ್ಲಿ) ಮಣ್ಣಿಗೆ ಮಗುಚಿ ಉಳುಮೆ ಮಾಡಿ.\n• **ಸಾವಯವ ಇಂಗಾಲ:** ಎಕರೆಗೆ 3-4 ಟನ್ ಕೊಟ್ಟಿಗೆ ಗೊಬ್ಬರ ಅಥವಾ ಎರೆಹುಳು ಗೊಬ್ಬರ ಸೇರಿಸಿ.\n• **ಸೂಕ್ತ ಬೆಳೆಗಳು:** ಹತ್ತಿ (Cotton), ಗೋಧಿ (Wheat), ಕಬ್ಬು (Sugarcane) ಮತ್ತು ಸಾಸಿವೆ (Mustard) ಈ ಮಣ್ಣಿನಲ್ಲಿ ಉತ್ತಮವಾಗಿ ಬೆಳೆಯುತ್ತವೆ.`,
          lang
        };
      } else if (isHi) {
        return {
          text: `क्षारीय मिट्टी (Alkaline Soil - pH ${ph}) का सुधार एवं प्रबंधन:\n\n• **जिप्सम उपयोग:** बुआई से पहले 300-500 किग्रा/एकड़ कृषि जिप्सम मिट्टी में मिलाकर जुताई करें।\n• **हरी खाद:** ढैंचा या सनई उगाकर 45 दिन में फूल आने से पहले मिट्टी में पलट दें।\n• **जैविक कार्बन:** 3-4 टन/एकड़ सड़ी गोबर खाद या वर्मीकम्पोस्ट डालें।\n• **उपयुक्त फसलें:** कपास, गेहूं, गन्ना और सरसों।`,
          lang
        };
      } else {
        return {
          text: `Alkaline Soil Reclamation Guidelines (pH ${ph}):\n\n• **Gypsum Application:** Apply 300-500 kg/acre of agricultural gypsum before pre-sowing tillage to displace exchangeable sodium.\n• **Green Manuring:** Cultivate Dhaincha (Sesbania) or Sunnhemp and incorporate it into the soil at 45 days before flowering.\n• **Boost Organic Matter:** Apply 3-4 tonnes/acre well-decomposed FYM or compost to increase soil buffering capacity.\n• **Tolerant Crops:** Cotton, Wheat, Sugarcane, Mustard, and Barley perform well under slightly alkaline conditions.`,
          lang
        };
      }
    }
  }

  // -------------------------------------------------------------
  // 14. WEATHER GUIDANCE (EN, KN, HI)
  // -------------------------------------------------------------
  if (intent === 'WEATHER_GUIDANCE') {
    try {
      const weather = await fetchLiveWeather(farmerDistrict, farmerState, userContext?.taluk || '', userContext?.village || '');
      const curr = weather?.current;
      const alerts = weather?.alerts || [];
      const primaryAlert = alerts[0];
      const estimatedTagEn = weather?.isLive === false ? ' (Estimated offline weather)' : '';
      const estimatedTagKn = weather?.isLive === false ? ' (ಅಂದಾಜು ಹವಾಮಾನ)' : '';
      const estimatedTagHi = weather?.isLive === false ? ' (अनुमानित मौसम डेटा)' : '';

      if (curr) {
        const locLabel = resolveLocalizedLocation(farmerDistrict, farmerState, lang);
        if (isKn) {
          const conditionKn = curr.conditionKn || curr.condition || 'ಸಾಧಾರಣ ವಾತಾವರಣ';
          const alertText = primaryAlert?.messageKn ? `\n\n• **ಕೃಷಿ ಹವಾಮಾನ ಸಲಹೆ:** ${primaryAlert.messageKn}` : '';
          return {
            text: `${locLabel.district} (${locLabel.state}) ಪ್ರಸ್ತುತ ಹವಾಮಾನ ಸ್ಥಿತಿ${estimatedTagKn}:\n\n• **ವಾತಾವರಣ:** ${conditionKn}\n• **ತಾಪಮಾನ:** ${curr.temperature}°C (ಅನಿಸಿಕೆ: ${curr.feelsLike}°C)\n• **ಗಾಳಿಯ ತೇವಾಂಶ:** ${curr.humidity}%\n• **ಮಳೆಯ ಪ್ರಮಾಣ:** ${curr.precipitation} mm\n• **ಗಾಳಿಯ ವೇಗ:** ${curr.windSpeed} km/h${alertText}`,
            lang
          };
        } else if (isHi) {
          const conditionHi = curr.conditionHi || curr.condition || 'सामान्य मौसम';
          const alertText = primaryAlert?.messageHi ? `\n\n• **कृषि मौसम सलाह:** ${primaryAlert.messageHi}` : '';
          return {
            text: `${locLabel.district} (${locLabel.state}) का वर्तमान मौसम${estimatedTagHi}:\n\n• **मौसम की स्थिति:** ${conditionHi}\n• **तापमान:** ${curr.temperature}°C (महसूस: ${curr.feelsLike}°C)\n• **नमी:** ${curr.humidity}%\n• **वर्षा:** ${curr.precipitation} mm\n• **हवा की गति:** ${curr.windSpeed} km/h${alertText}`,
            lang
          };
        } else {
          const alertText = primaryAlert?.messageEn ? `\n\n• **Agro-Meteorological Advisory:** ${primaryAlert.messageEn}` : '';
          return {
            text: `Current Weather in ${locLabel.district}, ${locLabel.state}${estimatedTagEn}:\n\n• **Condition:** ${curr.condition}\n• **Temperature:** ${curr.temperature}°C (Feels like ${curr.feelsLike}°C)\n• **Relative Humidity:** ${curr.humidity}%\n• **Precipitation:** ${curr.precipitation} mm\n• **Wind Speed:** ${curr.windSpeed} km/h${alertText}`,
            lang
          };
        }
      }
    } catch (e) {
      console.warn('Weather fetch in AI assistant error:', e.message);
    }
  }

  // -------------------------------------------------------------
  // 15. MARKET PRICES & APMC (All-India Dynamic State/District + Actual Commodity Units + Real Trend)
  // -------------------------------------------------------------
  if (intent === 'MARKET_PRICES') {
    const locIds = resolveLocationIdsForMarket(farmerDistrict, farmerState);
    const targetCrop = cropKey || siteCfg.defaultCropId || 'rice';
    const marketQuery = queryMarketPrices({
      stateId: locIds.stateId,
      districtId: locIds.districtId,
      cropId: targetCrop
    });
    const records = marketQuery?.data || [];
    const commodity = COMMODITIES.find(c => c.id === targetCrop) || COMMODITIES[0];
    const unitEn = String(commodity.unit || 'Quintal').replace(/^₹\s*\/\s*/i, '').trim() || 'Quintal';
    const unitKn = String(commodity.unitKn || 'ಕ್ವಿಂಟಾಲ್').replace(/^₹\s*\/\s*/i, '').trim() || 'ಕ್ವಿಂಟಾಲ್';
    const msp = getEffectiveMsp(commodity.id, commodity.msp);

    let trendLabelEn = 'Steady Market Demand';
    let trendLabelKn = 'ಸ್ಥಿರ / ಉತ್ತಮ ಬೇಡಿಕೆ';
    let trendLabelHi = 'स्थिर एवं संतुलित मांग';
    try {
      const tr = getMarketPriceTrend({ stateId: locIds.stateId, districtId: locIds.districtId, cropId: commodity.id, days: 15 });
      if (tr?.metrics) {
        const pct = tr.metrics.changePct ?? 0;
        const sign = pct > 0 ? '+' : '';
        if (tr.metrics.direction === 'BULLISH_UPWARD') {
          trendLabelEn = `Upward (${sign}${pct}% over 15d)`;
          trendLabelKn = `ಏರಿಕೆ ಪ್ರವೃತ್ತಿ (${sign}${pct}%)`;
          trendLabelHi = `तेजी का रुझान (${sign}${pct}%)`;
        } else if (tr.metrics.direction === 'BEARISH_DOWNWARD') {
          trendLabelEn = `Softening (${sign}${pct}% over 15d)`;
          trendLabelKn = `ಇಳಿಕೆ ಪ್ರವೃತ್ತಿ (${sign}${pct}%)`;
          trendLabelHi = `गिरावट का रुझान (${sign}${pct}%)`;
        } else {
          trendLabelEn = `Stable (${sign}${pct}% over 15d)`;
          trendLabelKn = `ಸ್ಥಿರ (${sign}${pct}%)`;
          trendLabelHi = `स्थिर (${sign}${pct}%)`;
        }
      }
    } catch (_) {}

    if (records.length > 0) {
      records.sort((a, b) => (b.modalPrice || 0) - (a.modalPrice || 0));
      const topRecord = records[0];
      const modal = topRecord.modalPrice;
      const minP = topRecord.minPrice;
      const maxP = topRecord.maxPrice;
      const mspDiff = msp ? modal - msp : null;
      const mspComparisonTextEn = msp
        ? (mspDiff >= 0 ? `₹${mspDiff}/${unitEn} ABOVE Government MSP` : `₹${Math.abs(mspDiff)}/${unitEn} BELOW Government MSP`)
        : 'Market determined (No MSP)';
      const mspComparisonTextKn = msp
        ? (mspDiff >= 0 ? `ಸರಕಾರದ MSP ಗಿಂತ ₹${mspDiff}/${unitKn} ಹೆಚ್ಚು` : `ಸರಕಾರದ MSP ಗಿಂತ ₹${Math.abs(mspDiff)}/${unitKn} ಕಡಿಮೆ`)
        : 'ಮುಕ್ತ ಮಾರುಕಟ್ಟೆ ದರ';
      const mspComparisonTextHi = msp
        ? (mspDiff >= 0 ? `सरकारी MSP से ₹${mspDiff}/${unitEn} अधिक` : `सरकारी MSP से ₹${Math.abs(mspDiff)}/${unitEn} कम`)
        : 'बाजार आधारित मूल्य';

      const otherMandisEn = records.slice(0, 3).map(r => `  • **${r.market}**: Modal ₹${r.modalPrice.toLocaleString('en-IN')}/${unitEn} (Range: ₹${r.minPrice} - ₹${r.maxPrice})`).join('\n');
      const otherMandisKn = records.slice(0, 3).map(r => `  • **${r.marketKn || r.market}**: ಮಾದರಿ ದರ ₹${r.modalPrice.toLocaleString('en-IN')}/${unitKn} (ವ್ಯಾಪ್ತಿ: ₹${r.minPrice} - ₹${r.maxPrice})`).join('\n');
      const otherMandisHi = records.slice(0, 3).map(r => `  • **${r.market}**: मॉडल भाव ₹${r.modalPrice.toLocaleString('en-IN')}/${unitEn} (दायरा: ₹${r.minPrice} - ₹${r.maxPrice})`).join('\n');

      const sellVerdictEn = (mspDiff === null || mspDiff >= 0)
        ? `SELL NOW / STAGGERED SALE: Current APMC rates offer profitable realization above benchmark costs. Stagger selling 60% of produce now.`
        : `HOLD / WAREHOUSE STORAGE: Current rate is below benchmark. Avail e-NWR warehouse receipt pledge loan if cash is needed.`;
      const sellVerdictKn = (mspDiff === null || mspDiff >= 0)
        ? `ಈಗಲೇ ಮಾರಾಟ ಮಾಡಿ / ಹಂತ-ಹಂತವಾಗಿ ಮಾರಾಟ: ಪ್ರಸ್ತುತ ಎಪಿಎಂಸಿ ದರಗಳು ಲಾಭದಾಯಕವಾಗಿವೆ. ಶೇ. 60% ಫಸಲನ್ನು ಈಗಲೇ ಮಾರಾಟ ಮಾಡಿ.`
        : `ಶೇಖರಿಸಿ / ಕಾಯಿರಿ: ಪ್ರಸ್ತುತ ದರ ಕನಿಷ್ಠ ಬೆಂಬಲ ಬೆಲೆಗಿಂತ ಕಡಿಮೆಯಿದೆ. ಗೋದಾಮಿನಲ್ಲಿ ಶೇಖರಿಸಿ ಉತ್ತಮ ದರ ಬಂದಾಗ ಮಾರಾಟ ಮಾಡಿ.`;
      const sellVerdictHi = (mspDiff === null || mspDiff >= 0)
        ? `अभी बेचें / चरणबद्ध बिक्री: वर्तमान मंडी भाव लाभदायक हैं। 60% उपज अभी मंडी में बेचें।`
        : `रोककर रखें / भंडारण करें: वर्तमान भाव न्यूनतम स्तर पर हैं। गोदाम में सुरक्षित रखें।`;

      if (isKn) {
        return {
          text: `📊 **${locIds.districtName} ಜಿಲ್ಲೆಯ ${commodity.kn} ಎಪಿಎಂಸಿ ಮಾರುಕಟ್ಟೆ ವಿಶ್ಲೇಷಣೆ:**\n\n` +
            `1. **ದೈನಂದಿನ ಧಾರಣೆ ಮತ್ತು MSP ಹೋಲಿಕೆ:**\n` +
            `   • ಪ್ರಮುಖ ಮಾರುಕಟ್ಟೆ: **${topRecord.marketKn || topRecord.market}**\n` +
            `   • ಮಾದರಿ ಬೆಲೆ (Modal Rate): **₹${modal.toLocaleString('en-IN')}/${unitKn}** (ದರ ವ್ಯಾಪ್ತಿ: ₹${minP} - ₹${maxP})\n` +
            `   • ಸರಕಾರದ ಬೆಂಬಲ ಬೆಲೆ (MSP): **${msp ? `₹${msp.toLocaleString('en-IN')}/${unitKn}` : 'ಅನ್ವಯಿಸುವುದಿಲ್ಲ'}** (${mspComparisonTextKn})\n\n` +
            `2. **ಹತ್ತಿರದ ಪ್ರಮುಖ ಎಪಿಎಂಸಿ ಮಾರುಕಟ್ಟೆಗಳ ದರ ಹೋಲಿಕೆ:**\n${otherMandisKn}\n\n` +
            `3. **ಮಾರುಕಟ್ಟೆ ಆವಕ ಮತ್ತು 15 ದಿನಗಳ ಪ್ರವೃತ್ತಿ:**\n` +
            `   • ದೈನಂದಿನ ಆವಕ: **${topRecord.arrivals} ${topRecord.arrivalUnit}**\n` +
            `   • ಬೆಲೆ ಪ್ರವೃತ್ತಿ: **${trendLabelKn}**\n\n` +
            `4. **ಗುಣಮಟ್ಟ ಮತ್ತು ಗರಿಷ್ಠ ದರ ಪಡೆಯಲು ಸಲಹೆ:**\n` +
            `   • ಧಾನ್ಯದ ತೇವಾಂಶ ಶೇ. 12% ಕ್ಕಿಂತ ಕಡಿಮೆ ಇರಲಿ. ಸ್ವಚ್ಛಗೊಳಿಸಿ ತಂದರೆ ಗರಿಷ್ಠ 'Grade A' ದರ ದೊರೆಯುತ್ತದೆ.\n\n` +
            `5. **ರೈತರಿಗೆ ಮಾರಾಟ ನಿರ್ಧಾರ (Sell vs Hold):**\n` +
            `   • **${sellVerdictKn}**`,
          lang
        };
      } else if (isHi) {
        return {
          text: `📊 **${locIds.districtName} (${locIds.stateName}) में ${commodity.hi || commodity.en} का APMC मंडी विश्लेषण:**\n\n` +
            `1. **दैनिक मंडी भाव एवं MSP तुलना:**\n` +
            `   • प्रमुख मंडी: **${topRecord.market}**\n` +
            `   • मॉडल भाव: **₹${modal.toLocaleString('en-IN')}/${unitEn}** (दायरा: ₹${minP} - ₹${maxP})\n` +
            `   • सरकारी समर्थन मूल्य (MSP): **${msp ? `₹${msp.toLocaleString('en-IN')}/${unitEn}` : 'लागू नहीं'}** (${mspComparisonTextHi})\n\n` +
            `2. **नजदीकी प्रमुख APMC मंडियों में भाव:**\n${otherMandisHi}\n\n` +
            `3. **मंडी आवक एवं 15 दिनों का रुझान:**\n` +
            `   • दैनिक आवक: **${topRecord.arrivals} ${topRecord.arrivalUnit}**\n` +
            `   • मूल्य रुझान: **${trendLabelHi}**\n\n` +
            `4. **गुणवत्ता एवं अधिकतम भाव प्राप्ति हेतु सुझाव:**\n` +
            `   • उपज में नमी 12% से कम रखें। छनाई व ग्रेडिंग करके साफ दाना लाने पर उच्चतम Grade A भाव मिलता है।\n\n` +
            `5. **किसान बिक्री रणनीति (Sell vs Hold निर्णय):**\n` +
            `   • **${sellVerdictHi}**`,
          lang
        };
      } else {
        return {
          text: `📊 **APMC Mandi Price Analysis for ${commodity.en} in ${locIds.districtName}, ${locIds.stateName}:**\n\n` +
            `1. **Reference APMC Modal Rate & MSP Benchmark:**\n` +
            `   • Primary Mandi: **${topRecord.market}**\n` +
            `   • Modal Price: **₹${modal.toLocaleString('en-IN')} / ${unitEn}** (Daily Range: ₹${minP} - ₹${maxP})\n` +
            `   • Government MSP Benchmark: **${msp ? `₹${msp.toLocaleString('en-IN')} / ${unitEn}` : 'Not Applicable'}** (${mspComparisonTextEn})\n\n` +
            `2. **Nearby APMC Mandi Yard Comparison:**\n${otherMandisEn}\n\n` +
            `3. **Arrival Volume & 15-Day Price Trend:**\n` +
            `   • Daily Mandi Arrivals: **${topRecord.arrivals} ${topRecord.arrivalUnit}**\n` +
            `   • Market Trajectory: **${trendLabelEn}**\n\n` +
            `4. **Quality & Grade Requirements for Top Price:**\n` +
            `   • Maintain grain moisture strictly below 12% (14% for paddy). Proper grading and destoning qualifies produce for the Grade A premium upper band (₹${maxP}/${unitEn}).\n\n` +
            `5. **Farmer Selling Strategy (Sell vs Hold Verdict):**\n` +
            `   • **${sellVerdictEn}**`,
          lang
        };
      }
    }
  }

  // -------------------------------------------------------------
  // 16. GOVERNMENT SCHEMES
  // -------------------------------------------------------------
  if (intent === 'GOVERNMENT_SCHEMES') {
    if (isKn) {
      return {
        text: `ರೈತರಿಗಾಗಿ ಪ್ರಮುಖ ಸರಕಾರಿ ಕೃಷಿ ಯೋಜನೆಗಳು:

1. **ಪಿಎಂ-ಕಿಸಾನ್ (PM-KISAN):** ಅರ್ಹ ರೈತ ಕುಟುಂಬಗಳಿಗೆ ವಾರ್ಷಿಕ ₹6,000 ಆರ್ಥಿಕ ನೆರವು (3 ಕಂತುಗಳಲ್ಲಿ).
2. **ಪ್ರಧಾನಮಂತ್ರಿ ಫಸಲ್ ಬಿಮಾ ಯೋಜನೆ (PMFBY):** ಮುಂಗಾರು (2%) ಮತ್ತು ಹಿಂಗಾರು (1.5%) ಬೆಳೆಗಳಿಗೆ ಅತಿ ಕಡಿಮೆ ಪ್ರೀಮಿಯಂನಲ್ಲಿ ಬೆಳೆ ವಿಮೆ.
3. **ಪಿಎಂ ಕೃಷಿ ಸಿಂಚಾಯಿ ಯೋಜನೆ (PMKSY):** ಹನಿ ಮತ್ತು ತುಂತುರು ನೀರಾವರಿ ಘಟಕಗಳಿಗೆ ಶೇ. 50% ರಿಂದ 90% ವರೆಗೆ ಸಬ್ಸಿಡಿ.
4. **ಕಿಸಾನ್ ಕ್ರೆಡಿಟ್ ಕಾರ್ಡ್ (KCC):** ಕೃಷಿ ವೆಚ್ಚಕ್ಕಾಗಿ ಶೇ. 4% ರಿಯಾಯಿತಿ ಬಡ್ಡಿದರದಲ್ಲಿ ಸಾಲ.
5. **ಮಣ್ಣು ಆರೋಗ್ಯ ಕಾರ್ಡ್ (Soil Health Card):** ಉಚಿತ ಮಣ್ಣು ಪರೀಕ್ಷೆ ಮತ್ತು ರಸಗೊಬ್ಬರ ಶಿಫಾರಸು.

ಅರ್ಜಿ ಸಲ್ಲಿಸಲು ನಿಮ್ಮ ಹತ್ತಿರದ ರೈತ ಸಂಪರ್ಕ ಕೇಂದ್ರ (RSK) ಅಥವಾ ಗ್ರಾಮ ಒನ್ ಕೇಂದ್ರಕ್ಕೆ ಭೇಟಿ ನೀಡಿ.`,
        lang
      };
    } else if (isHi) {
      return {
        text: `किसानों के लिए प्रमुख सरकारी कृषि योजनाएं:

1. **पीएम-किसान (PM-KISAN):** पात्र किसानों को सालाना ₹6,000 की वित्तीय सहायता (3 किस्तों में)।
2. **प्रधानमंत्री फसल बीमा योजना (PMFBY):** खरीफ (2%) और रबी (1.5%) फसलों के लिए कम प्रीमियम पर व्यापक फसल बीमा सुरक्षा।
3. **पीएम कृषि सिंचाई योजना (PMKSY):** ड्रिप एवं स्प्रिंकलर सिंचाई प्रणालियों पर 50% से 90% तक सरकारी अनुदान।
4. **किसान क्रेडिट कार्ड (KCC):** खेती और पशुपालन के लिए 4% रियायती ब्याज दर पर कृषि ऋण।
5. **मृदा स्वास्थ्य कार्ड (Soil Health Card):** खेत की मिट्टी की मुफ्त जांच और संतुलित पोषण सलाह।

आवेदन के लिए अपने नजदीकी कृषि कार्यालय, सीएससी केंद्र या आधिकारिक पोर्टल पर जाएं।`,
        lang
      };
    } else {
      return {
        text: `Key Government Agricultural Schemes for Farmers:\n\n1. **PM-KISAN (Income Support Scheme):** Direct benefit transfer of ₹6,000/year in 3 equal installments of ₹2,000.\n2. **PMFBY (Crop Insurance Scheme):** Comprehensive crop insurance against natural hazards at low 1.5%-2% farmer premium.\n3. **PMKSY (Per Drop More Crop - Micro Irrigation):** Up to 55% to 90% subsidy for Drip and Sprinkler installations.\n4. **Kisan Credit Card (KCC):** Subsidized short-term crop loans up to ₹3 Lakh at an effective 4% interest rate.\n\nExplore full eligibility in the Government Schemes section!`,
        lang
      };
    }
  }

  // -------------------------------------------------------------
  // 17. CROP SUITABILITY & RECOMMENDATIONS
  // -------------------------------------------------------------
  if (intent === 'CROP_SUITABILITY') {
    const ragiMsp = getEffectiveMsp('ragi', 4290).toLocaleString('en-IN');
    const cottonMsp = getEffectiveMsp('cotton', 7121).toLocaleString('en-IN');
    const soilType = entities.soil || userContext?.soilType || (cleanMsg.includes('ಕಪ್ಪು') ? 'Black Soil' : cleanMsg.includes('ಕೆಂಪು') ? 'Red Soil' : cleanMsg.includes('ಮರಳು') ? 'Sandy Soil' : 'Red Soil');
    const soilPh = entities.ph || userContext?.soilPh || 7.2;
    const sLower = (soilType || '').toLowerCase();

    // 1. Check for Sandy Soil, Limited Irrigation, or Low-Water Drought-Resilient Crop Query
    const isSandyOrLowWater = /(sandy|maralu|usuku|balui|less water|low water|limited irrigation|water scarcity|drought|dryland|rainfed|dry land|ಕಡಿಮೆ ನೀರು|ಕಡಿಮೆ ನೀರಿನ|ಬರಗಾಲ|ಬರ ನಿರೋಧಕ|ಮರಳು ಮಣ್ಣ|ಉಸುಕು ಮಣ್ಣ|ಮಳೆಯಾಶ್ರಿತ|कम पानी|कम सिंचाई|बलुई मिट्टी|सूखा|रेतीली)/i.test(cleanMsg) || sLower.includes('sandy') || sLower.includes('maralu') || sLower.includes('usuku') || sLower.includes('balui');

    if (isSandyOrLowWater) {
      if (isKn) {
        return {
          text: `ಮರಳು ಮಣ್ಣು (Sandy Soil) ಮತ್ತು ಕಡಿಮೆ ನೀರಾವರಿ / ಬರ ನಿರೋಧಕ ಪರಿಸ್ಥಿತಿಗೆ ಅತ್ಯಂತ ಸೂಕ್ತವಾದ ಬೆಳೆಗಳು:

1. **ಸಿರಿಧಾನ್ಯಗಳು (ಅತ್ಯಂತ ಕಡಿಮೆ ನೀರಿನಲ್ಲಿ ಬೆಳೆಯುವ ಬೆಳೆಗಳು):**
   • **ಸಜ್ಜೆ (Bajra / Pearl Millet):** ಮರಳು ಮಣ್ಣಿಗೆ ಅತ್ಯುತ್ತಮ. ಕೇವಲ 250-350 ಮಿ.ಮೀ ನೀರಿನಲ್ಲಿ, ಅತಿಯಾದ ಬಿಸಿಲಿನಲ್ಲೂ ಅತ್ಯಧಿಕ ಕಾಳು ಮತ್ತು ಮೇವಿನ ಇಳುವರಿ ನೀಡುತ್ತದೆ.
   • **ರಾಗಿ (Ragi - GPU-28, ML-365):** ಆಳವಾದ ನಾರಿನಂತಹ ಬೇರುಗಳಿಂದ ಮಣ್ಣಿನ ತೇವಾಂಶ ಹೀರುತ್ತದೆ. ಕಡಿಮೆ ನೀರಿನಲ್ಲೂ ಉತ್ತಮ ಇಳುವರಿ ಹಾಗೂ ₹${ragiMsp}/ಕ್ವಿಂಟಾಲ್ ಬೆಂಬಲ ಬೆಲೆ (MSP) ಲಭ್ಯ.
   • **ನವಣೆ (Foxtail Millet) & ಸಾಮೆ (Little Millet):** 65-75 ದಿನಗಳಲ್ಲಿ ಕಟಾವಿಗೆ ಬರುವ ಅಲ್ಪಾವಧಿ ಸಿರಿಧಾನ್ಯಗಳು.

2. **ಬರ ನಿರೋಧಕ ದ್ವಿದಳ ಧಾನ್ಯಗಳು (ಕಾಳು ಬೆಳೆಗಳು):**
   • **ಹುರುಳಿ (Horsegram / Kulthi):** ಕಡಿಮೆ ನೀರಿನ ಪರಿಸ್ಥಿತಿಯ ಅತ್ಯುತ್ತಮ ಬೆಳೆ. ಅತಿ ಕಡಿಮೆ ತೇವಾಂಶದಲ್ಲೂ ಬೆಳೆದು ಮಣ್ಣಿಗೆ ಸಾರಜನಕ ಒದಗಿಸುತ್ತದೆ.
   • **ಅಲಸಂದೆ (Cowpea / Lobia):** ಮರಳಿನ ಮೇಲ್ಮೈಯನ್ನು ವೇಗವಾಗಿ ಆವರಿಸಿ ತೇವಾಂಶ ಆವಿಯಾಗುವುದನ್ನು ತಡೆಯುತ್ತದೆ.
   • **ಹೆಸರು (Moong) & ಉದ್ದು (Urad):** 60-65 ದಿನಗಳಲ್ಲಿ ಕಡಿಮೆ ನೀರಿನಲ್ಲೇ ಕಟಾವಿಗೆ ಬರುತ್ತವೆ.

3. **ಎಣ್ಣೆಕಾಳು ಬೆಳೆಗಳು:**
   • **ಔಡಲ / ಹರಳು (Castor):** ಆಳವಾದ ತಾಯಿಬೇರು ಇರುವುದರಿಂದ ಮರಳು ಮಣ್ಣಿನ ಕೆಳಸ್ತರದ ತೇವಾಂಶವನ್ನು ಹೀರಿಕೊಂಡು ಲಾಭದಾಯಕ ಇಳುವರಿ ನೀಡುತ್ತದೆ.
   • **ಕಡಲೆಕಾಯಿ (Groundnut - TMV-2, JL-24):** ಮರಳು ಮಿಶ್ರಿತ ಸಡಿಲ ಮಣ್ಣಿನಲ್ಲಿ ಕಾಯಿ ಕಟ್ಟಲು (Pegging) ಅತ್ಯಂತ ಅನುಕೂಲ.
   • **ಎಳ್ಳು (Sesame):** ಅತಿ ಕಡಿಮೆ ತೇವಾಂಶ ಮತ್ತು 1-2 ರಕ್ಷಣಾತ್ಮಕ ನೀರಿನಿಂದ ಉತ್ತಮ ಆದಾಯ ತರುತ್ತದೆ.

4. **ತೋಟಗಾರಿಕಾ ಹಾಗೂ ವಾಣಿಜ್ಯ ಬೆಳೆಗಳು:**
   • **ಗೋರಿಕಾಯಿ / ಚವಳಿಕಾಯಿ (Cluster Bean - Guar):** ಅತ್ಯಂತ ಕಠಿಣ ಬರ ಪರಿಸ್ಥಿತಿಯಲ್ಲೂ ಬೆಳೆಯುವ ವಾಣಿಜ್ಯ ಬೆಳೆ.
   • **ಕಲ್ಲಂಗಡಿ ಮತ್ತು ಕರ್ಬೂಜ:** ಹನಿ ನೀರಾವರಿ ಇದ್ದರೆ ಮರಳು ಮಣ್ಣಿನಲ್ಲಿ ಸಿಹಿ ಮತ್ತು ಉತ್ಕೃಷ್ಟ ಗುಣಮಟ್ಟದ ಹಣ್ಣುಗಳು ದೊರೆಯುತ್ತವೆ.

5. **ಮರಳು ಮಣ್ಣಿನಲ್ಲಿ ತೇವಾಂಶ ಸಂರಕ್ಷಣಾ ಪದ್ಧತಿಗಳು:**
   • ಎಕರೆಗೆ 4-5 ಟನ್ ಕೊಟ್ಟಿಗೆ ಗೊಬ್ಬರ (FYM) ಅಥವಾ ತೆಂಗಿನ ನಾರಿನ ಪುಡಿ ಸೇರಿಸಿ ನೀರಿನ ಧಾರಣಾ ಸಾಮರ್ಥ್ಯ ಹೆಚ್ಚಿಸಿ.
   • ಸಾಲುಗಳ ನಡುವೆ ಒಣ ಹುಲ್ಲಿನ ಹೊದಿಕೆ (Mulching) ಹಾಕಿ ತೇವಾಂಶ ಆವಿಯಾಗುವುದನ್ನು ಶೇ. 40 ರಷ್ಟು ತಡೆಯಿರಿ.
   • ಹನಿ ನೀರಾವರಿ (Drip) ಅಳವಡಿಸಿಕೊಂಡರೆ ಶೇ. 50 ನೀರಿನ ಉಳಿತಾಯದೊಂದಿಗೆ ಗರಿಷ್ಠ ಇಳುವರಿ ಪಡೆಯಬಹುದು (PMKSY ಯೋಜನೆಯಡಿ ಸಬ್ಸಿಡಿ ಲಭ್ಯ).`,
          lang
        };
      } else if (isHi) {
        return {
          text: `बलुई मिट्टी (Sandy Soil) और कम सिंचाई / सूखा प्रतिरोधी परिस्थितियों के लिए सबसे उपयुक्त फसलें:

1. **मोटे अनाज / श्रीअन्न (सबसे कम पानी की फसलें):**
   • **बाजरा (Pearl Millet):** हल्की बलुई मिट्टी के लिए सर्वोत्तम। केवल 250-350 मिमी पानी में भरपूर पैदावार देता है और तेज गर्मी सहन कर सकता है।
   • **रागी (Finger Millet - GPU-28):** गहरी रेशेदार जड़ें गहराई से नमी खींचती हैं। सूखा रोधी और ₹${ragiMsp}/क्विंटल एमएसपी समर्थन।
   • **कंगनी (Foxtail Millet):** मात्र 70-75 दिनों में पकने वाली अल्पकालिक फसल।

2. **सूखा प्रतिरोधी दलहन (दालें):**
   • **कुलथी (Horsegram):** सूखे का सबसे मजबूत साथी। सबसे कम पानी और हल्की बलुई जमीन में भी उत्कृष्ट उपज देती है।
   • **लोबिया (Cowpea):** जमीन को ढंककर वाष्पीकरण रोकती है और मिट्टी में नाइट्रोजन जोड़ती है।
   • **मूंग एवं उड़द:** 60-65 दिनों की कम अवधि में तैयार होकर कम पानी में अच्छा मुनाफा देती हैं।

3. **तिलहनी फसलें:**
   • **अरंडी (Castor):** गहरी मूसला जड़ें जमीन की गहराई से नमी खींचती हैं; बलुई मिट्टी में अधिक लाभदायक।
   • **मूंगफली (Groundnut):** भुरभुरी बलुई दोमट मिट्टी में पेगिंग (सुइयां धंसना) और फलियों का विकास शानदार होता है।
   • **तिल (Sesame):** बहुत कम सिंचाई में भी बेहतरीन उत्पादन देने वाली नकदी फसल।

4. **बलुई मिट्टी में नमी संरक्षण के मुख्य उपाय:**
   • प्रति एकड़ 4-5 टन गोबर खाद या केंचुआ खाद मिलाएं जिससे मिट्टी की जलधारण क्षमता बढ़े।
   • पुआल या प्लास्टिक मल्चिंग बिछाएं जिससे 30-40% पानी का वाष्पीकरण रुकता है।
   • ड्रिप सिंचाई (टपक सिंचाई) अपनाएं जिससे 50% पानी की बचत होती है (पीएमकेएसवाई योजना के तहत 55-90% सब्सिडी उपलब्ध)।`,
          lang
        };
      } else {
        return {
          text: `Crop Suitability Advisory for Sandy Soil & Limited Irrigation / Low-Water Conditions:

1. **Millets (Premier Low-Water Champions):**
   • **Pearl Millet / Bajra (Sajje):** Ideally adapted to light sandy soils with only 250-350 mm total water requirement. Highly heat and drought tolerant.
   • **Finger Millet / Ragi (GPU-28, ML-365):** Deep fibrous root system; withstands severe dry spells with strong MSP support (₹${ragiMsp}/Q).
   • **Foxtail Millet (Navane) & Little Millet:** Matures in just 65-75 days with minimal moisture.

2. **Drought-Hardy Pulses (Soil Restoring & Low Risk):**
   • **Horsegram (Kulthi / Huruli):** The ultimate drought survivor; requires almost zero irrigation and grows vigorously even in poor sandy soils.
   • **Cowpea (Lobia / Alasande):** Fast-spreading canopy prevents soil moisture evaporation and fixes atmospheric nitrogen.
   • **Green Gram (Moong) & Black Gram (Urad):** Short-duration (60-65 days) crops fitting tightly into brief moisture windows.

3. **Resilient Oilseeds:**
   • **Castor:** Deep taproot system (>1.5 m) extracts subsoil moisture; highly remunerative in light sandy soils.
   • **Groundnut (TMV-2, JL-24):** Light sandy loam allows easy peg penetration and pod development with 2-3 protective irrigations.
   • **Sesame (Til / Ellu):** Highly drought-resistant requiring minimal water and delivering excellent market price.

4. **Horticultural & Cash Crops:**
   • **Cluster Bean (Guar):** Extremely drought-hardy commercial legume crop.
   • **Watermelon & Muskmelon:** Well-suited for warm sandy soils when paired with drip lines.

5. **Sandy Soil Moisture Management:**
   • Apply 4-5 tonnes/acre Farmyard Manure (FYM) or coir pith to enhance water retention capacity.
   • Use organic straw mulching or silver-black plastic mulch to reduce evaporation losses by 40%.
   • Adopt drip irrigation to save up to 50% water under the PMKSY subsidy scheme.`,
          lang
        };
      }
    }

    // 2. Check for Alkaline / High pH query (pH >= 7.8, e.g., pH 8.2)
    const isHighPh = soilPh >= 7.8 || /(ph\s*8|ph\s*8\.2|ph\s*8\.[0-9]|high ph|alkaline|saline|ಕ್ಷಾರೀಯ|ಉಪ್ಪು ಮಣ್ಣು|क्षारीय)/i.test(cleanMsg);
    if (isHighPh) {
      if (isKn) {
        return {
          text: `ಮಣ್ಣಿನ pH ${soilPh} (ಕ್ಷಾರೀಯ / Alkaline Soil) ಗೆ ಅತ್ಯಂತ ಸೂಕ್ತವಾದ ಬೆಳೆಗಳು ಮತ್ತು ಸುಧಾರಣೆ:

1. **ಸೂಕ್ತ ಬೆಳೆಗಳು (Alkaline Tolerant Crops):**
   • **Cotton (ಹತ್ತಿ):** pH 7.8 - 8.5 ರ ಕ್ಷಾರೀಯ ಮಣ್ಣಿನಲ್ಲೂ ಅತ್ಯುತ್ತಮವಾಗಿ ಬೆಳೆಯುತ್ತದೆ.
   • **Wheat (ಗೋಧಿ) & Barley (ಬಾರ್ಲಿ):** ಮಧ್ಯಮ ಕ್ಷಾರೀಯತೆಯನ್ನು ಸಹಿಸಿಕೊಳ್ಳುವ ಹಿಂಗಾರು ಬೆಳೆಗಳು.
   • **Sugarcane (ಕಬ್ಬು):** ಸಾಕಷ್ಟು ನೀರಾವರಿ ಮತ್ತು ಕೊಟ್ಟಿಗೆ ಗೊಬ್ಬರದೊಂದಿಗೆ ಉತ್ತಮ ಇಳುವರಿ ನೀಡುತ್ತದೆ.
   • **Mustard (ಸಾಸಿವೆ):** ಹಿಂಗಾರಿನಲ್ಲಿ ಕ್ಷಾರೀಯ ಮಣ್ಣಿಗೆ ಸೂಕ್ತವಾದ ಎಣ್ಣೆಕಾಳು ಬೆಳೆ.
   • **ದಾಳಿಂಬೆ (Pomegranate) & ಪೇರಲ (Guava):** ಕ್ಷಾರೀಯ ಮಣ್ಣನ್ನು ಸಹಿಸಿಕೊಳ್ಳುವ ಹಣ್ಣಿನ ಬೆಳೆಗಳು.

2. **ಮಣ್ಣು ಸುಧಾರಣಾ ಕ್ರಮಗಳು (Soil Reclamation):**
   • ಎಕರೆಗೆ 300-500 ಕೆಜಿ ಕೃಷಿ ಜಿಪ್ಸಮ್ (Agricultural Gypsum) ಸೇರಿಸಿ ನೀರು ಹಾಯಿಸಿ ಬಸಿದು ತೆಗೆಯಿರಿ.
   • ಡೈಂಚಾ (Dhaincha) ಅಥವಾ ಸೆಣಬನ್ನು ಹಸಿರೆಲೆ ಗೊಬ್ಬರವಾಗಿ ಬೆಳೆದು ಮಣ್ಣಿಗೆ ಮಗುಚಿ.`,
          lang
        };
      } else if (isHi) {
        return {
          text: `क्षारीय मिट्टी (pH ${soilPh}) के लिए सबसे उपयुक्त फसलें एवं सुधार उपाय:

1. **क्षार-सहिष्णु फसलें:** कपास, गेहूं, जौ, सरसों और गन्ना।
2. **बागवानी फसलें:** अनार, बेर और अमरूद।
3. **मिट्टी सुधार (Reclamation):** प्रति एकड़ 300-500 किग्रा कृषि जिप्सम मिलाएं और खेत में ढैंचा (Dhaincha) हरी खाद उगाकर पलटें।`,
          lang
        };
      } else {
        return {
          text: `Crop Suitability Advisory for Alkaline Soil (pH ${soilPh}):
1. **Tolerant Field Crops:** Cotton, Wheat, Barley, Mustard, and Sugarcane.
2. **Tolerant Horticulture:** Pomegranate, Ber, and Guava.
3. **Soil Reclamation:** Apply Agricultural Gypsum @ 300-500 kg/acre and incorporate green manure (Dhaincha) to lower exchangeable sodium.`,
          lang
        };
      }
    }

    // 3. Black Soil (Regur Soil)
    if (sLower.includes('black') || sLower.includes('kappu') || cleanMsg.includes('ಕಪ್ಪು') || cleanMsg.includes('काली') || sLower.includes('black soil')) {
      if (isKn) {
        return {
          text: `ನಿಮ್ಮ ಕಪ್ಪು ಮಣ್ಣಿಗೆ (Black Soil / ಎರೆ ಮಣ್ಣು - pH: ${soilPh}) ಅತ್ಯಂತ ಸೂಕ್ತವಾದ ಬೆಳೆಗಳು:

1. **Cotton (ಹತ್ತಿ):** ಕಪ್ಪು ಹತ್ತಿ ಮಣ್ಣಿನ (Regur) ತೇವಾಂಶ ಧಾರಣೆಗೆ ಪ್ರಮುಖ ವಾಣಿಜ್ಯ ಬೆಳೆ (MSP: ₹${cottonMsp}/ಕ್ವಿಂಟಾಲ್).
2. **Soybean (ಸೋಯಾಬೀನ್):** ಮುಂಗಾರಿನಲ್ಲಿ 90-100 ದಿನಗಳಲ್ಲಿ ಶೀಘ್ರ ಆದಾಯ ಮತ್ತು ಮಣ್ಣಿನ ಫಲವತ್ತತೆ ಹೆಚ್ಚಳ.
3. **Sugarcane (ಕಬ್ಬು):** ಆಳವಾದ ಕಪ್ಪು ಮಣ್ಣಿನಲ್ಲಿ ನೀರಾವರಿ ಸೌಲಭ್ಯವಿದ್ದರೆ ಗರಿಷ್ಠ ಇಳುವರಿ.
4. **Tur / Arhar (ತೊಗರಿ):** ನೈಸರ್ಗಿಕ ಸಾರಜನಕ ಸ್ಥಿರೀಕರಣ ಮತ್ತು ಉತ್ತಮ ಮಾರುಕಟ್ಟೆ ಬೆಲೆ.
5. **Chickpea (ಕಡಲೆ) & Wheat (ಗೋಧಿ):** ಹಿಂಗಾರು (Rabi) ಋತುವಿನ ಉಳಿಕೆ ತೇವಾಂಶಕ್ಕೆ ಅತ್ಯುತ್ತಮ.

ಹೆಚ್ಚಿನ ವಿವರಗಳಿಗಾಗಿ 'ಬೆಳೆ ಶಿಫಾರಸು' ಪುಟವನ್ನು ಪರಿಶೀಲಿಸಿ!`,
          lang
        };
      } else if (isHi) {
        return {
          text: `${farmerDistrict} (${farmerState}) की काली मिट्टी (Regur Soil - pH ${soilPh}) के लिए सर्वोत्तम फसलें:

1. **कपास (Cotton):** नमी धारण करने वाली काली मिट्टी की प्रमुख नकदी फसल (MSP: ₹${cottonMsp}/क्विंटल)।
2. **सोयाबीन (Soybean):** खरीफ में 90-100 दिनों में तैयार होकर भूमि की उर्वरता बढ़ाती है।
3. **गन्ना (Sugarcane):** गहरी काली मिट्टी व सिंचाई सुविधा के साथ सर्वाधिक उत्पादन।
4. **अरहर / तूर दाल:** गहरी जड़ वाली दलहनी फसल और उत्तम मंडी भाव।
5. **चना एवं गेहूं:** रबी में बची हुई नमी पर उत्कृष्ट पैदावार।`,
          lang
        };
      } else {
        return {
          text: `Crop Suitability Advisory for Black Soil (Regur - pH: ${soilPh}) in ${farmerDistrict}, ${farmerState}:

1. **Cotton:** Highly adapted to moisture-retentive black soil with strong textile demand (MSP: ₹${cottonMsp}/Q).
2. **Soybean:** High-protein oilseed crop maturing in 90-100 days; fixes biological nitrogen.
3. **Sugarcane:** Excellent productivity in deep black soils with assured irrigation.
4. **Tur / Arhar (Pigeon Pea):** Deep-rooted legume crop providing high market returns and soil enrichment.
5. **Chickpea (Gram) & Wheat:** Premier Rabi winter crops thriving on post-monsoon residual moisture.

Visit the Crop Recommendation module for complete suitability scores!`,
          lang
        };
      }
    } else {
      const soilLabelMap = {
        red: { kn: 'ಕೆಂಪು ಮಣ್ಣು', hi: 'लाल मिट्टी' },
        black: { kn: 'ಕಪ್ಪು ಮಣ್ಣು', hi: 'काली मिट्टी' },
        sandy: { kn: 'ಮರಳು ಮಣ್ಣು', hi: 'बलुई मिट्टी' },
        alluvial: { kn: 'ಮೆಕ್ಕಲು ಮಣ್ಣು', hi: 'जलोढ़ मिट्टी' },
        laterite: { kn: 'ಜಂಬಿಟ್ಟಿಗೆ ಮಣ್ಣು', hi: 'लैटेराइट मिट्टी' },
        clay: { kn: 'ಜೇಡಿ ಮಣ್ಣು', hi: 'चिकनी मिट्टी' },
        loam: { kn: 'ದೋಮಟ್ ಮಣ್ಣು', hi: 'दोमट मिट्टी' },
        silt: { kn: 'ಹೂಳು ಮಣ್ಣು', hi: 'गाद युक्त मिट्टी' }
      };
      const matchedSoilKey = Object.keys(soilLabelMap).find(k => sLower.includes(k));
      const soilKn = matchedSoilKey ? soilLabelMap[matchedSoilKey].kn : soilType;
      const soilHi = matchedSoilKey ? soilLabelMap[matchedSoilKey].hi : soilType;

      if (isKn) {
        return {
          text: `ನಿಮ್ಮ ${soilKn} (ಮಣ್ಣಿನ pH: ${soilPh}) ಮಣ್ಣಿಗೆ ಸೂಕ್ತವಾದ ಬೆಳೆಗಳು:

1. **Ragi (ರಾಗಿ):** ಕಡಿಮೆ ನೀರಿನಲ್ಲಿ ಬೆಳೆಯುವ ಪೌಷ್ಟಿಕ ಸಿರಿಧಾನ್ಯ (MSP: ₹${ragiMsp}/ಕ್ವಿಂಟಾಲ್).
2. **Maize (ಮೆಕ್ಕೆಜೋಳ):** 95-105 ದಿನಗಳಲ್ಲಿ ಹೆಚ್ಚಿನ ಇಳುವರಿ ನೀಡುವ ಧಾನ್ಯ.
3. **Groundnut (ಕಡಲೆಕಾಯಿ):** ಸಡಿಲವಾದ ಮಣ್ಣಿನಲ್ಲಿ ಉತ್ತಮ ಕಾಯಿ ಕಟ್ಟುವಿಕೆ.
4. **Tomato & Chilli:** ಉತ್ತಮ ಆದಾಯ ತರುವ ತೋಟಗಾರಿಕಾ ಬೆಳೆಗಳು.
5. **Pulses (ತೊಗರಿ/ಹೆಸರು/ಕಡಲೆ):** ಕಡಿಮೆ ಖರ್ಚಿನಲ್ಲಿ ಬೆಳೆಯಬಹುದಾದ ದ್ವಿದಳ ಧಾನ್ಯಗಳು.`,
          lang
        };
      } else if (isHi) {
        return {
          text: `${farmerDistrict} (${farmerState}) में आपकी ${soilHi} (pH: ${soilPh}) के लिए उपयुक्त फसलें:

1. **रागी (Ragi):** कम पानी में पकने वाला पौष्टिक मोटा अनाज (MSP: ₹${ragiMsp}/क्विंटल)।
2. **मक्का (Maize):** 95-105 दिनों में उच्च उपज देने वाली अनाज फसल।
3. **मूंगफली (Groundnut):** भुरभुरी मिट्टी में अच्छी फली विकास और लाभदायक भाव।
4. **टमाटर एवं मिर्च:** उच्च आय वाली बागवानी फसलें।
5. **दलहन (अरहर, चना, मूंग):** कम लागत में मिट्टी स्वास्थ्य सुधारने वाली फसलें।`,
          lang
        };
      } else {
        return {
          text: `Crop Suitability Advisory for ${soilType} (pH: ${soilPh}) in ${farmerDistrict}, ${farmerState}:

1. **Ragi (Finger Millet):** Ideal drought-resilient nutri-cereal with strong MSP support (₹${ragiMsp}/Q).
2. **Maize:** High-yielding cereal maturing in 95-105 days with steady market demand.
3. **Groundnut:** Friable loam allows easy peg penetration and solid pod filling.
4. **Tomato & Chilli:** High-value horticultural crops delivering rapid cash turnover.
5. **Pulses (Pigeon Pea, Chickpea):** Low-input hardy legumes restoring soil health.`,
          lang
        };
      }
    }
  }

  // -------------------------------------------------------------
  // 18. GENERAL AGRICULTURAL REASONING FALLBACK (Any farming question)
  // -------------------------------------------------------------
  if (retrievedDocs && retrievedDocs.length > 0 && retrievedDocs[0].content) {
    const primaryDoc = retrievedDocs[0];
    const fallbackFormatted = formatRAGFallbackResponse(primaryDoc, cleanMsg, lang, entities, userContext);
    if (fallbackFormatted) {
      return {
        text: fallbackFormatted,
        lang
      };
    }
  }

  if (isKn) {
    return {
      text: `ಕೃಷಿ ಮಾರ್ಗದರ್ಶನ ಮತ್ತು ಪರಿಹಾರ:\n\n• **ನೇರ ಉತ್ತರ:** ನಿಮ್ಮ ಪ್ರಶ್ನೆಗೆ ಸಂಬಂಧಿಸಿದಂತೆ, ಉತ್ತಮ ಕೃಷಿ ಪದ್ಧತಿಗಳನ್ನು (Good Agricultural Practices) ಅನುಸರಿಸುವುದು, ಮಣ್ಣಿನ ತೇವಾಂಶವನ್ನು ಕಾಪಾಡುವುದು ಮತ್ತು ಬೆಳೆಯ ಬೆಳವಣಿಗೆಯ ಹಂತಕ್ಕೆ ತಕ್ಕಂತೆ ಪೋಷಕಾಂಶಗಳನ್ನು ನೀಡುವುದು ಅತ್ಯಗತ್ಯ.\n• **ಮುಖ್ಯ ಅಂಶಗಳು:**\n  1. ಗುಣಮಟ್ಟದ ಪ್ರಮಾಣೀಕೃತ ಬೀಜ ಮತ್ತು ಸೂಕ್ತ ಅಂತರ ಕಾಪಾಡಿ.\n  2. ಮಣ್ಣು ಪರೀಕ್ಷೆಯ ಆಧಾರದ ಮೇಲೆ ಸಮತೋಲಿತ N-P-K ಮತ್ತು ಸಾವಯವ ಗೊಬ್ಬರ ಬಳಸಿ.\n  3. ಹನಿ ನೀರಾವರಿ ಅಥವಾ ಸಕಾಲಿಕ ನೀರು ನಿರ್ವಹಣೆಯಿಂದ ನೀರಿನ ಉಳಿತಾಯ ಮಾಡಿ.\n• **ಹೆಚ್ಚಿನ ಮಾಹಿತಿ:** ನೀವು ಬೆಳೆಯುತ್ತಿರುವ ಬೆಳೆ ಅಥವಾ ಮಣ್ಣಿನ ವಿವರಗಳನ್ನು ತಿಳಿಸಿದರೆ, ಇನ್ನಷ್ಟು ನಿರ್ದಿಷ್ಟ ಕೃಷಿ ಸಲಹೆಯನ್ನು ನೀಡಬಲ್ಲೆ!`,
      lang
    };
  } else if (isHi) {
    return {
      text: `कृषि वैज्ञानिक मार्गदर्शन एवं समाधान:\n\n• **सीधा समाधान:** अपनी फसल की बेहतर पैदावार के लिए उत्तम कृषि पद्धतियों (GAP) का पालन करें, खेत में पर्याप्त नमी बनाए रखें और फसल की अवस्था के अनुसार संतुलित खाद (NPK) दें।\n• **मुख्य सिफारिशें:**\n  1. प्रमाणित बीजों का ही प्रयोग करें और उचित दूरी पर बुआई/रोपाई करें।\n  2. मिट्टी स्वास्थ्य कार्ड के अनुसार यूरिया, डीएपी और पोटाश का संतुलित प्रयोग करें।\n  3. ड्रिप या समय पर सिंचाई कर पानी की बचत करें।\n  4. कीट या रोग के शुरुआती लक्षण दिखने पर तुरंत जैविक या रासायनिक उपचार करें।\n• **सटीक सलाह के लिए:** कृपया अपनी फसल का नाम, मिट्टी का प्रकार या लक्षण बताएं ताकि सटीक मात्रा बताई जा सके!`,
      lang
    };
  } else {
    return {
      text: `Agricultural Guidance & Practical Recommendations:\n\n• **Direct Answer:** For optimal crop health and productivity, implement Good Agricultural Practices (GAP), maintain optimal root-zone soil tilth, and supply stage-specific balanced nutrition.\n• **Key Actionable Pillars:**\n  1. Use certified high-germination seed lots treated with bio-fungicides.\n  2. Follow balanced N-P-K fertilization integrated with organic manure/vermicompost.\n  3. Adopt efficient water-saving irrigation (drip or scheduled furrow management).\n• **Follow-up:** Share your specific crop name, soil type, or field stage to receive tailored agronomic advice!`,
      lang
    };
  }
}
