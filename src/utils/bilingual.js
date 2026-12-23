// Centralized Multilingual Name Resolver for AgriSahayak AI (English, Kannada & Hindi)
// Checks geographic locations & exact terms BEFORE soil/crop lookup so districts like "Mandya"
// or "Ranga Reddy" are NEVER corrupted into crops/soils.

import { findSoilClassification } from '../data/centralizedSoils.js';
import { getCropById } from '../data/centralizedCrops.js';
import { findCompactState as findState, findCompactDistrict as findDistrict } from '../data/stateDistrictIndex.js';

const KANNADA_CHAR_REGEX = /[\u0C80-\u0CFF]/;
const HINDI_CHAR_REGEX = /[\u0900-\u097F]/;

export function cleanPureLanguage(str = '', language = 'en') {
  if (!str) return '';
  const s = String(str).trim();
  if (!s) return '';

  const isTargetKn = language === 'kn';
  const isTargetHi = language === 'hi';

  const splitAndPick = (parts) => {
    const knPart = parts.find(p => KANNADA_CHAR_REGEX.test(p));
    const hiPart = parts.find(p => HINDI_CHAR_REGEX.test(p));
    const enPart = parts.find(p => !KANNADA_CHAR_REGEX.test(p) && !HINDI_CHAR_REGEX.test(p));
    if (isTargetKn && knPart) return knPart;
    if (isTargetHi && hiPart) return hiPart;
    if (!isTargetKn && !isTargetHi && enPart) return enPart;
    return enPart || knPart || hiPart || s;
  };

  if (s.includes('/')) {
    const parts = s.split('/').map(p => p.trim()).filter(Boolean);
    if (parts.length >= 2 && (parts.some(p => KANNADA_CHAR_REGEX.test(p)) || parts.some(p => HINDI_CHAR_REGEX.test(p)))) {
      return splitAndPick(parts);
    }
  }

  const parenMatch = s.match(/^([^(]+?)\s*\(([^)]+)\)$/);
  if (parenMatch) {
    const outer = parenMatch[1].trim();
    const inner = parenMatch[2].trim();
    const outerHasKn = KANNADA_CHAR_REGEX.test(outer);
    const innerHasKn = KANNADA_CHAR_REGEX.test(inner);
    if (outerHasKn !== innerHasKn) {
      return isTargetKn ? (outerHasKn ? outer : inner) : (outerHasKn ? inner : outer);
    }
  }

  if (s.includes('–')) {
    const parts = s.split('–').map(p => p.trim()).filter(Boolean);
    if (parts.length >= 2 && parts.some(p => KANNADA_CHAR_REGEX.test(p) || HINDI_CHAR_REGEX.test(p))) {
      return splitAndPick(parts);
    }
  }

  if (s.includes(' - ')) {
    const parts = s.split(' - ').map(p => p.trim()).filter(Boolean);
    if (parts.length >= 2 && parts.some(p => KANNADA_CHAR_REGEX.test(p) || HINDI_CHAR_REGEX.test(p))) {
      return splitAndPick(parts);
    }
  }

  return s;
}

export function formatBilingual(en = '', kn = '', language = 'en', hi = '') {
  const cleanEn = cleanPureLanguage(en, 'en');
  const cleanKn = cleanPureLanguage(kn, 'kn');
  const cleanHi = hi ? cleanPureLanguage(hi, 'hi') : '';

  if (language === 'kn') return cleanKn || cleanEn || '';
  if (language === 'hi') return cleanHi || cleanEn || '';
  return cleanEn || cleanKn || '';
}

const COMMON_TERMS = {
  acre: { en: 'Acre', kn: 'ಎಕರೆ', hi: 'एकड़' },
  acres: { en: 'Acres', kn: 'ಎಕರೆ', hi: 'एकड़' },
  hectare: { en: 'Hectare', kn: 'ಹೆಕ್ಟೇರ್', hi: 'हेक्टेयर' },
  hectares: { en: 'Hectares', kn: 'ಹೆಕ್ಟೇರ್', hi: 'हेक्टेयर' },
  gunta: { en: 'Gunta', kn: 'ಗುಂಟೆ', hi: 'गुंटा' },
  guntas: { en: 'Guntas', kn: 'ಗುಂಟೆ', hi: 'गुंटा' },
  bigha: { en: 'Bigha', kn: 'ವಿಘಾ', hi: 'बीघा' },
  irrigated: { en: 'Irrigated', kn: 'ನೀರಾವರಿ', hi: 'सिंचित' },
  drip: { en: 'Drip', kn: 'ಹನಿ ನೀರಾವರಿ', hi: 'ड्रिप सिंचाई' },
  'drip irrigation': { en: 'Drip Irrigation', kn: 'ಹನಿ ನೀರಾವರಿ', hi: 'ड्रिप सिंचाई' },
  sprinkler: { en: 'Sprinkler', kn: 'ತುಂತುರು ನೀರಾವರಿ', hi: 'फव्वारा सिंचाई' },
  'sprinkler irrigation': { en: 'Sprinkler Irrigation', kn: 'ತುಂತುರು ನೀರಾವರಿ', hi: 'फव्वारा सिंचाई' },
  flood: { en: 'Flood', kn: 'ಹರಿ ನೀರಾವರಿ', hi: 'बहाव सिंचाई' },
  'flood irrigation': { en: 'Flood Irrigation', kn: 'ಹರಿ ನೀರಾವರಿ', hi: 'बहाव सिंचाई' },
  furrow: { en: 'Furrow', kn: 'ಸಾಲು ನೀರಾವರಿ', hi: 'नाली सिंचाई' },
  'furrow irrigation': { en: 'Furrow Irrigation', kn: 'ಸಾಲು ನೀರಾವರಿ', hi: 'नाली सिंचाई' },
  'irrigation system': { en: 'Irrigation System', kn: 'ನೀರಾವರಿ ವ್ಯವಸ್ಥೆ', hi: 'सिंचाई प्रणाली' },
  'irrigation method': { en: 'Irrigation Method', kn: 'ನೀರಾವರಿ ವಿಧಾನ', hi: 'सिंचाई विधि' },
  seasonal: { en: 'Semi-Irrigated', kn: 'ಭಾಗಶಃ ನೀರಾವರಿ', hi: 'अर्ध-सिंचित' },
  rainfed: { en: 'Rainfed', kn: 'ಮಳೆಯಾಶ್ರಿತ', hi: 'वर्षा आधारित' },
  conventional: { en: 'Conventional Farming', kn: 'ಸಾಂಪ್ರದಾಯಿಕ ಕೃಷಿ', hi: 'पारंपरिक खेती' },
  organic: { en: 'Organic Farming', kn: 'ಸಾವಯವ ಕೃಷಿ', hi: 'जैविक खेती' },
  precision: { en: 'Precision Farming', kn: 'ಸುಧಾರಿತ ನಿಖರ ಕೃಷಿ', hi: 'सटीक खेती' },
  kharif: { en: 'Kharif', kn: 'ಖರೀಫ್', hi: 'खरीफ' },
  rabi: { en: 'Rabi', kn: 'ರಬಿ', hi: 'रबी' },
  zaid: { en: 'Zaid', kn: 'ಜೈದ್', hi: 'जायद' },
  summer: { en: 'Summer', kn: 'ಬೇಸಿಗೆ', hi: 'गर्मी' },
  monsoon: { en: 'Monsoon', kn: 'ಮುಂಗಾರು', hi: 'मानसून' },
  winter: { en: 'Winter', kn: 'ಚಳಿಗಾಲ', hi: 'सर्दी' }
};

function looksLikeSoilTerm(str) {
  const s = str.toLowerCase();
  return /^(red|black|alluvial|laterite|sandy|clay|loamy|silty|regur)$/.test(s) ||
    /\b(soil|loam|clay|regur|laterite|alluvial|ಮಣ್ಣು|मिट्टी)\b/i.test(s);
}

export function getBilingualName(item, language = 'en') {
  if (!item) return '';

  const isKn = language === 'kn';
  const isHi = language === 'hi';

  if (typeof item === 'object') {
    const en = item.nameEn || item.en || item.labelEn || item.titleEn || item.name;
    const kn = item.nameKn || item.kn || item.labelKn || item.titleKn;
    const hi = item.nameHi || item.hi || item.labelHi || item.titleHi;

    if (en || kn || hi) {
      return formatBilingual(en, kn, language, hi);
    }
    if (item.label) {
      return cleanPureLanguage(item.label, language);
    }
  }

  const rawStr = String(item).trim();
  if (!rawStr) return '';
  const lower = rawStr.toLowerCase();

  // 1. Common terms exact match
  if (COMMON_TERMS[lower]) {
    const term = COMMON_TERMS[lower];
    return isKn ? term.kn : isHi ? (term.hi || term.en) : term.en;
  }

  // 2. Geographic locations FIRST (prevents Mandya -> Ragi, Kerala -> Banana, Ranga Reddy -> Red Soil)
  const state = findState(rawStr);
  if (state) {
    return isKn ? (state.kn || state.en) : isHi ? (state.hi || state.en) : (state.en || state.kn);
  }

  const district = findDistrict(rawStr);
  if (district) {
    return isKn ? (district.kn || district.en) : isHi ? (district.hi || district.en) : (district.en || district.kn);
  }

  // 3. Soil types (only if input actually looks like a soil classification, never substring-matching "Reddy")
  if (looksLikeSoilTerm(rawStr)) {
    const soil = findSoilClassification(rawStr);
    if (soil) {
      return isKn ? (soil.nameKn || soil.nameEn) : isHi ? (soil.nameHi || soil.nameEn) : (soil.nameEn || soil.nameKn);
    }
  }

  // 4. Exact crop match (allowFuzzy: false)
  const crop = getCropById(rawStr);
  if (crop) {
    return isKn ? (crop.kn || crop.en) : isHi ? (crop.hi || crop.en) : (crop.en || crop.kn);
  }

  return cleanPureLanguage(rawStr, language);
}

export function bilingualSearchMatch(item, query) {
  if (!query) return true;
  const q = String(query).trim().toLowerCase();
  if (!q) return true;

  if (typeof item === 'object' && item !== null) {
    const en = String(item.nameEn || item.en || item.labelEn || item.label || item.value || '').toLowerCase();
    const kn = String(item.nameKn || item.kn || item.labelKn || '').toLowerCase();
    const hi = String(item.nameHi || item.hi || item.labelHi || '').toLowerCase();
    const sub = String(item.subLabel || '').toLowerCase();
    const code = String(item.isoCode || item.id || '').toLowerCase();
    return en.includes(q) || kn.includes(q) || hi.includes(q) || sub.includes(q) || code === q;
  }

  return String(item).toLowerCase().includes(q);
}
