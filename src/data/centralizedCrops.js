// Centralized Crops Dataset for AgriSahayak AI (English, Kannada & Hindi)

export const CROPS_DATA = [
  { id: 'rice', en: 'Rice', kn: 'ಅಕ್ಕಿ', hi: 'धान', category: 'Cereals' },
  { id: 'ragi', en: 'Ragi', kn: 'ರಾಗಿ', hi: 'रागी', category: 'Millets' },
  { id: 'maize', en: 'Maize', kn: 'ಮೆಕ್ಕೆಜೋಳ', hi: 'मक्का', category: 'Cereals' },
  { id: 'wheat', en: 'Wheat', kn: 'ಗೋಧಿ', hi: 'गेहूं', category: 'Cereals' },
  { id: 'sugarcane', en: 'Sugarcane', kn: 'ಕಬ್ಬು', hi: 'गन्ना', category: 'Cash Crop' },
  { id: 'cotton', en: 'Cotton', kn: 'ಹತ್ತಿ', hi: 'कपास', category: 'Fiber' },
  { id: 'groundnut', en: 'Groundnut', kn: 'ಕಡಲೆಕಾಯಿ', hi: 'मूंगफली', category: 'Oilseeds' },
  { id: 'pulses', en: 'Pulses', kn: 'ಬೇಳೆಕಾಳುಗಳು', hi: 'दालें (अरहर)', category: 'Legumes' },
  { id: 'turmeric', en: 'Turmeric', kn: 'ಅರಿಶಿನ', hi: 'हल्दी', category: 'Spices' },
  { id: 'tomato', en: 'Tomato', kn: 'ಟೊಮೇಟೊ', hi: 'टमाटर', category: 'Vegetables' },
  { id: 'onion', en: 'Onion', kn: 'ಈರುಳ್ಳಿ', hi: 'प्याज', category: 'Vegetables' },
  { id: 'potato', en: 'Potato', kn: 'ಆಲೂಗಡ್ಡೆ', hi: 'आलू', category: 'Vegetables' },
  { id: 'chilli', en: 'Chilli', kn: 'ಮೆಣಸಿನಕಾಯಿ', hi: 'मिर्च', category: 'Spices' },
  { id: 'soybean', en: 'Soybean', kn: 'ಸೋಯಾಬೀನ್', hi: 'सोयाबीन', category: 'Oilseeds' },
  { id: 'mustard', en: 'Mustard', kn: 'ಸಾಸಿವೆ', hi: 'सरसों', category: 'Oilseeds' },
  { id: 'gram', en: 'Chickpea', kn: 'ಕಡಲೆ', hi: 'चना', category: 'Pulses' },
  { id: 'banana', en: 'Banana', kn: 'ಬಾಳೆಹಣ್ಣು', hi: 'केला', category: 'Fruits' },
  { id: 'sunflower', en: 'Sunflower', kn: 'ಸೂರ್ಯಕಾಂತಿ', hi: 'सूरजमुखी', category: 'Oilseeds' },
  { id: 'brinjal', en: 'Brinjal', kn: 'ಬದನೆಕಾಯಿ', hi: 'बैंगन', category: 'Vegetables' },
  { id: 'garlic', en: 'Garlic', kn: 'ಬೆಳ್ಳುಳ್ಳಿ', hi: 'लहसुन', category: 'Spices' },
  { id: 'ginger', en: 'Ginger', kn: 'ಶುಂಠಿ', hi: 'अदरक', category: 'Spices' },
  { id: 'coffee', en: 'Coffee', kn: 'ಕಾಫಿ', hi: 'कॉफ़ी', category: 'Plantation' },
  { id: 'arecanut', en: 'Arecanut', kn: 'ಅಡಿಕೆ', hi: 'सुपारी', category: 'Plantation' },
  { id: 'coconut', en: 'Coconut', kn: 'ತೆಂಗಿನಕಾಯಿ', hi: 'नारियल', category: 'Plantation' }
];

// Comprehensive Aliases & Spelling Variations Mapping (EN, KN, HI)
export const CROP_ALIASES = {
  tomato: ['tomato', 'tomatoes', 'tomat', 'tometo', 'tamatar', 'tameta', 'ಟೊಮೇಟೊ', 'ಟೊಮ್ಯಾಟೊ', 'ಟೊಮೆಟೊ', 'टमाटर'],
  potato: ['potato', 'potatoes', 'potatos', 'pototo', 'aaloo', 'aalu', 'batata', 'ಆಲೂಗಡ್ಡೆ', 'ಆಲೂಗೆಡ್ಡೆ', 'ಆಲೂ', 'आलू'],
  onion: ['onion', 'onions', 'onoin', 'oninon', 'pyaz', 'pyaj', 'eerulli', 'erulli', 'ಈರುಳ್ಳಿ', 'ಉಳ್ಳಾಗಡ್ಡಿ', 'प्याज'],
  maize: ['maize', 'corn', 'sweetcorn', 'makka', 'maka', 'mize', 'ಮೆಕ್ಕೆಜೋಳ', 'ಮುಸುಕಿನ ಜೋಳ', 'ಮುಸುಕಿನಜೋಳ', 'मक्का'],
  ragi: ['ragi', 'finger millet', 'fingermillet', 'millet', 'millets', 'mandua', 'ರಾಗಿ', 'ಸಿರಿಧಾನ್ಯ', 'रागी'],
  rice: ['rice', 'paddy', 'rice (paddy)', 'dhan', 'chawal', 'akki', 'bhatta', 'ಅಕ್ಕಿ', 'ಭತ್ತ', 'धान', 'चावल'],
  wheat: ['wheat', 'gehun', 'godhi', 'godhuma', 'ಗೋಧಿ', 'ಗೋಧೂಮ', 'गेहूं'],
  cotton: ['cotton', 'kapas', 'hatti', 'ಹತ್ತಿ', 'ಹತ್ತಿ ಬೆಳೆ', 'कपास'],
  sugarcane: ['sugarcane', 'sugar cane', 'cane', 'ganna', 'kabbu', 'ಕಬ್ಬು', 'गन्ना'],
  groundnut: ['groundnut', 'groundnuts', 'peanut', 'peanuts', 'mungfali', 'moongphali', 'kadlekai', 'kadalekayi', 'ಕಡಲೆಕಾಯಿ', 'ಶೇಂಗಾ', 'ನೆಲಗಡಲೆ', 'मूंगफली'],
  chilli: ['chilli', 'chillies', 'chili', 'chilis', 'chilly', 'mirch', 'mirchi', 'menasinakayi', 'ಮೆಣಸಿನಕಾಯಿ', 'ಖಾರ', 'मिर्च'],
  soybean: ['soybean', 'soybeans', 'soya', 'soy', 'soyabean', 'ಸೋಯಾಬೀನ್', 'ಸೋಯಾ', 'सोयाबीन'],
  mustard: ['mustard', 'sarson', 'sasive', 'ಸಾಸಿವೆ', 'सरसों'],
  gram: ['gram', 'chickpea', 'chickpeas', 'chana', 'bengal gram', 'gram / chickpea', 'kadale', 'ಕಡಲೆ', 'ಕಡಲೆ ಕಾಳು', 'चना'],
  pulses: ['pulses', 'tur', 'tur_dal', 'tur dal', 'toor', 'toor dal', 'arhar', 'arhar dal', 'pigeon pea', 'pigeonpea', 'red gram', 'togari', 'ತೊಗರಿ', 'ತೊಗರಿ ಬೇಳೆ', 'ಬೇಳೆಕಾಳುಗಳು', 'अरहर', 'तुअर', 'दालें'],
  sunflower: ['sunflower', 'sunflowers', 'surajmukhi', 'suryakanthi', 'ಸೂರ್ಯಕಾಂತಿ', 'सूरजमुखी'],
  coconut: ['coconut', 'coconuts', 'copra', 'nariyal', 'thenginakayi', 'kobbari', 'ತೆಂಗಿನಕಾಯಿ', 'ಕೊಬ್ಬರಿ', 'ತೆಂಗು', 'नारियल'],
  arecanut: ['arecanut', 'areca nut', 'areca', 'supari', 'betel nut', 'betelnut', 'adike', 'ಅಡಿಕೆ', 'सुपारी'],
  turmeric: ['turmeric', 'haldi', 'arishina', 'arashina', 'ಅರಿಶಿನ', 'हल्दी'],
  banana: ['banana', 'bananas', 'kela', 'balehannu', 'bale', 'ಬಾಳೆಹಣ್ಣು', 'ಬಾಳೆ', 'ಬಾಳೆಕಾಯಿ', 'केला'],
  brinjal: ['brinjal', 'brinjals', 'eggplant', 'aubergine', 'brinjal / eggplant', 'baingan', 'badanekayi', 'ಬದನೆಕಾಯಿ', 'ಬದನೆ', 'बैंगन'],
  garlic: ['garlic', 'lahsun', 'bellulli', 'ಬೆಳ್ಳುಳ್ಳಿ', 'लहसुन'],
  ginger: ['ginger', 'adrak', 'shunti', 'ಶುಂಠಿ', 'अदरक'],
  coffee: ['coffee', 'kafi', 'ಕಾಫಿ', 'ಕಾಫಿ ಬೀಜ', 'कॉफ़ी']
};

// Preserves Latin, Kannada, AND Devanagari scripts so Hindi inputs don't collapse to ""
export function normalizeCropKey(str = '') {
  return String(str)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u0C80-\u0CFF\u0900-\u097F]/gi, '');
}

function calculateDistance(a, b) {
  if (!a) return b ? b.length : 0;
  if (!b) return a.length;
  const matrix = Array.from({ length: b.length + 1 }, () => new Array(a.length + 1).fill(0));
  for (let i = 0; i <= a.length; i++) matrix[0][i] = i;
  for (let j = 0; j <= b.length; j++) matrix[j][0] = j;
  for (let j = 1; j <= b.length; j++) {
    for (let i = 1; i <= a.length; i++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[j][i] = Math.min(
        matrix[j - 1][i] + 1,
        matrix[j][i - 1] + 1,
        matrix[j - 1][i - 1] + cost
      );
    }
  }
  return matrix[b.length][a.length];
}

// Strict crop matcher — prevents Indian states/districts (Mandya, Kerala, Bihar, Goa, Pune, Kolar) from matching crops
export function matchCrop(cropQuery, { allowFuzzy = false } = {}) {
  if (!cropQuery || typeof cropQuery !== 'string') return null;
  const raw = cropQuery.trim();
  if (!raw || raw.toLowerCase() === 'all' || raw.toLowerCase() === 'all crops') return null;

  const qLower = raw.toLowerCase();
  const qNorm = normalizeCropKey(raw);
  if (!qNorm) return null;

  // 1. Direct match on CROPS_DATA IDs, English, Kannada, or Hindi
  for (const crop of CROPS_DATA) {
    if (
      crop.id.toLowerCase() === qLower ||
      normalizeCropKey(crop.id) === qNorm ||
      crop.en.toLowerCase() === qLower ||
      normalizeCropKey(crop.en) === qNorm ||
      crop.kn === raw ||
      normalizeCropKey(crop.kn) === qNorm ||
      (crop.hi && (crop.hi === raw || normalizeCropKey(crop.hi) === qNorm))
    ) {
      return crop;
    }
  }

  // 2. Exact alias dictionary lookup
  for (const [cropId, aliases] of Object.entries(CROP_ALIASES)) {
    for (const alias of aliases) {
      if (alias.toLowerCase() === qLower || normalizeCropKey(alias) === qNorm) {
        return CROPS_DATA.find(c => c.id === cropId) || null;
      }
    }
  }

  if (!allowFuzzy) return null;

  // 3. Prefix matching (only for explicit user search queries >= 4 chars)
  if (qNorm.length >= 4) {
    for (const crop of CROPS_DATA) {
      if (crop.en.toLowerCase().startsWith(qLower) || crop.id.toLowerCase().startsWith(qLower)) {
        return crop;
      }
    }
  }

  // 4. Tight typo tolerance (Levenshtein <= 1 on canonical crop names >= 5 chars)
  if (qNorm.length >= 5) {
    let bestMatch = null;
    let minDistance = 2;
    for (const crop of CROPS_DATA) {
      const dist = Math.min(calculateDistance(qNorm, normalizeCropKey(crop.en)), calculateDistance(qNorm, normalizeCropKey(crop.id)));
      if (dist < minDistance) {
        minDistance = dist;
        bestMatch = crop;
      }
    }
    return bestMatch;
  }

  return null;
}

// Search autocomplete suggestions
export function searchCrops(query = '', limit = 6) {
  if (!query || !query.trim()) return [];
  const qNorm = normalizeCropKey(query);
  const qLower = query.trim().toLowerCase();
  if (!qNorm) return [];

  const results = [];
  const addedIds = new Set();

  for (const crop of CROPS_DATA) {
    if (
      normalizeCropKey(crop.id).startsWith(qNorm) ||
      normalizeCropKey(crop.en).startsWith(qNorm) ||
      normalizeCropKey(crop.kn).includes(qNorm) ||
      (crop.hi && normalizeCropKey(crop.hi).includes(qNorm)) ||
      crop.en.toLowerCase().includes(qLower)
    ) {
      if (!addedIds.has(crop.id)) {
        addedIds.add(crop.id);
        results.push(crop);
      }
    }
  }

  for (const [cropId, aliases] of Object.entries(CROP_ALIASES)) {
    if (addedIds.has(cropId)) continue;
    for (const alias of aliases) {
      if (normalizeCropKey(alias).includes(qNorm) || alias.toLowerCase().includes(qLower)) {
        const crop = CROPS_DATA.find(c => c.id === cropId);
        if (crop && !addedIds.has(crop.id)) {
          addedIds.add(crop.id);
          results.push(crop);
        }
      }
    }
  }

  if (results.length < limit && qNorm.length >= 5) {
    for (const crop of CROPS_DATA) {
      if (addedIds.has(crop.id)) continue;
      if (calculateDistance(qNorm, normalizeCropKey(crop.en)) <= 1) {
        addedIds.add(crop.id);
        results.push(crop);
      }
    }
  }

  return results.slice(0, limit);
}

function getEffectiveLang(lang) {
  if (lang === 'en' || lang === 'kn' || lang === 'hi') return lang;
  try {
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem('agrisahayak_lang');
      if (saved === 'kn' || saved === 'en' || saved === 'hi') return saved;
    }
  } catch (_) {}
  return 'en';
}

export function formatCropDisplay(crop, language) {
  if (!crop) return '';
  const lang = getEffectiveLang(language);
  let item = crop;
  if (typeof crop === 'string') {
    item = matchCrop(crop);
    if (!item) return crop;
  }
  if (lang === 'kn') return item.kn || item.en;
  if (lang === 'hi') return item.hi || item.en;
  return item.en || item.kn;
}

export function getCropById(cropIdOrName) {
  return matchCrop(cropIdOrName, { allowFuzzy: false });
}

export function getCropOptions(language) {
  const lang = getEffectiveLang(language);
  return CROPS_DATA.map(crop => ({
    id: crop.id,
    value: crop.id,
    en: crop.en,
    kn: crop.kn,
    hi: crop.hi,
    label: lang === 'kn' ? (crop.kn || crop.en) : lang === 'hi' ? (crop.hi || crop.en) : (crop.en || crop.kn)
  }));
}

export const CROPS_LIST = CROPS_DATA.map(c => c.en);
