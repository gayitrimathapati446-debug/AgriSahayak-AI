import { AGRICULTURAL_KNOWLEDGE_BASE } from './agriculturalKnowledgeBase.js';

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Unicode-safe whole-term matcher across Latin, Kannada (\u0C80-\u0CFF), and Devanagari (\u0900-\u097F)
// Prevents false positives like "price" -> "rice", "moisture" -> "tur", "critical" -> "cri", "प्रधानमंत्री" -> "धान"
const MAX_REGEX_CACHE = 500;
const regexCache = new Map();
export function hasTerm(text, term) {
  if (!text || !term) return false;
  const key = term.toLowerCase();
  let re = regexCache.get(key);
  if (!re) {
    if (regexCache.size >= MAX_REGEX_CACHE) {
      const oldest = regexCache.keys().next().value;
      if (oldest !== undefined) regexCache.delete(oldest);
    }
    const escaped = escapeRegex(key);
    if (/[\u0C80-\u0CFF]/.test(key)) {
      // Prevent short Kannada words like ಕಡಲೆ (chickpea) matching compound ಕಡಲೆಕಾಯಿ (groundnut)
      const disambig = key === 'ಕಡಲೆ' ? '(?!ಕಾಯಿ)' : '';
      re = new RegExp(`(?<![\\u0C80-\\u0CFF])${escaped}${disambig}`, 'u');
    } else if (/[\u0900-\u097F]/.test(key)) {
      // Devanagari words are space-delimited; enforce start+end Devanagari boundaries so धान never matches प्रधानमंत्री
      re = new RegExp(`(?<![\\u0900-\\u097F])${escaped}(?![\\u0900-\\u097F])`, 'u');
    } else {
      re = new RegExp(`(?<![a-z0-9])${escaped}(?![a-z0-9])`, 'i');
    }
    regexCache.set(key, re);
  }
  return re.test(text);
}

function hasAnyTerm(text, terms) {
  for (const t of terms) {
    if (hasTerm(text, t)) return true;
  }
  return false;
}

// Strict Agricultural domain keywords (pre-compiled via regexCache — no ambiguous standalone terms like bare "price"/"rate"/"winter")
const AGRI_KEYWORDS = [
  // Crops & Horticulture
  'crop', 'crops', 'plant', 'plants', 'farming', 'farm', 'farmer', 'farmers', 'agriculture', 'agricultural',
  'field', 'agronomy', 'horticulture', 'sericulture', 'apiculture', 'livestock', 'dairy', 'poultry',
  'rice', 'paddy', 'wheat', 'maize', 'corn', 'ragi', 'millet', 'millets', 'sugarcane', 'cotton', 'soybean', 'soyabean',
  'tomato', 'tomatoes', 'potato', 'potatoes', 'onion', 'onions', 'chilli', 'chili', 'groundnut', 'peanut',
  'mustard', 'gram', 'chana', 'chickpea', 'tur', 'arhar', 'pulses', 'turmeric', 'ginger', 'banana', 'jowar',
  'sorghum', 'bajra', 'pomegranate', 'coconut', 'arecanut', 'coffee', 'cardamom', 'pepper', 'mango', 'grapes',
  'sunflower', 'brinjal', 'eggplant', 'garlic', 'vegetable', 'vegetables', 'orchard', 'nursery', 'seedling', 'seedlings',
  // Kannada crops/agri (include vowel stems for dative/genitive suffixes like ಕಬ್ಬು->ಕಬ್ಬಿಗೆ, ತೆಂಗು->ತೆಂಗಿನ)
  'ಬೆಳೆ', 'ಕೃಷಿ', 'ರೈತ', 'ಗದ್ದೆ', 'ತೋಟ', 'ಭತ್ತ', 'ಗೋಧಿ', 'ಮೆಕ್ಕೆಜೋಳ', 'ಮಕ್ಕೆಜೋಳ', 'ಜೋಳ', 'ರಾಗಿ', 'ಕಬ್ಬು', 'ಕಬ್ಬಿ', 'ಕಬ್ಬನ್ನು', 'ಹತ್ತಿ',
  'ಸೋಯಾಬೀನ್', 'ಟೊಮೆಟೊ', 'ಟೊಮೇಟೊ', 'ಆಲೂಗಡ್ಡೆ', 'ಈರುಳ್ಳಿ', 'ಮೆಣಸಿನಕಾಯಿ', 'ಕಡಲೆಕಾಯಿ', 'ಸಾಸಿವೆ', 'ಕಡಲೆ', 'ತೊಗರಿ',
  'ದಾಳಿಂಬೆ', 'ಅಡಿಕೆ', 'ತೆಂಗು', 'ತೆಂಗಿ', 'ತೆಂಗಿನಕಾಯಿ', 'ಬಾಳೆ', 'ಶುಂಠಿ', 'ಅರಿಶಿನ',
  // Hindi crops/agri
  'फसल', 'फसलें', 'खेती', 'किसान', 'खेत', 'कृषि', 'चावल', 'धान', 'गेहूं', 'मक्का', 'गन्ना', 'कपास', 'सोयाबीन',
  'टमाटर', 'आलू', 'प्याज', 'मिर्च', 'मूंगफली', 'सरसों', 'चना', 'अरहर', 'दाल', 'सब्जी', 'सब्जियां', 'अनार', 'अदरक', 'हल्दी', 'केला', 'नारियल', 'ज्वार', 'बाजरा',
  // Soil, Nutrients & Fertilizers
  'soil', 'soils', 'clay', 'black soil', 'red soil', 'sandy soil', 'alluvial', 'laterite', 'regur', 'loamy',
  'fertilizer', 'fertilizers', 'fertiliser', 'manure', 'fym', 'vermicompost', 'compost', 'biochar', 'urea', 'dap', 'ssp', 'mop',
  'npk', 'nitrogen', 'phosphorus', 'potash', 'potassium', 'zinc', 'sulphur', 'sulfur', 'boron', 'calcium', 'gypsum', 'lime', 'dolomite',
  'deficiency', 'chlorosis', 'yellowing', 'stunted', 'fertility', 'humus', 'organic', 'green manure', 'dhaincha', 'rhizobium', 'azolla', 'micronutrient',
  'ಮಣ್ಣು', 'ಗೊಬ್ಬರ', 'ರಸಗೊಬ್ಬರ', 'ಯೂರಿಯಾ', 'ಡಿಎಪಿ', 'ಪೊಟ್ಯಾಷ್', 'ಸಾರಜನಕ', 'ರಂಜಕ', 'ಜಿಂಕ್', 'ಸುಣ್ಣ', 'ಜಿಪ್ಸಮ್', 'ಹಳದಿ', 'ಪೋಷಕಾಂಶ', 'ಫಲವತ್ತತೆ',
  'मिट्टी', 'खाद', 'उर्वरक', 'यूरिया', 'डीएपी', 'पोटाश', 'नाइट्रोजन', 'फास्फोरस', 'जिंक', 'सल्फर', 'जिप्सम', 'चूना', 'पीलापन', 'पीली', 'पोषक तत्व', 'उर्वरता',
  // Pests, Diseases, Weeds & Protection
  'pest', 'pests', 'disease', 'diseases', 'insect', 'insects', 'borer', 'caterpillar', 'bollworm', 'armyworm', 'fungus', 'fungal',
  'blight', 'wilt', 'wilting', 'rot', 'rust', 'blast', 'mildew', 'anthracnose', 'whitefly', 'thrips', 'aphid', 'aphids', 'mite', 'mites',
  'leaf curl', 'leaf spot', 'spots', 'weed', 'weeds', 'herbicide', 'weedicide', 'pesticide', 'insecticide', 'fungicide', 'bactericide',
  'neem oil', 'biopesticide', 'trichoderma', 'pseudomonas', 'pheromone', 'sticky trap', 'ipm', 'bordeaux', 'sprayer', 'spraying', 'spray',
  'ಕೀಟ', 'ರೋಗ', 'ಹುಳು', 'ಬೆಂಕಿ ರೋಗ', 'ಕೊಳೆ', 'ಮುರಡ', 'ಬೇವಿನ ಎಣ್ಣೆ', 'ಔಷಧಿ', 'ಸಿಂಪಡಣೆ', 'ಕ್ರಿಮಿನಾಶಕ', 'ಕಳೆ', 'ಚುಕ್ಕೆ', 'ಕಲೆ',
  'कीट', 'रोग', 'कीड़ा', 'इल्ली', 'फफूंद', 'झुलसा', 'सड़न', 'ब्लास्ट', 'सफेद मक्खी', 'नीम का तेल', 'दवा', 'कीटनाशक', 'छिड़काव', 'खरपतवार', 'धब्बे',
  // Water, Irrigation, Weather & Operations
  'irrigation', 'irrigate', 'drip', 'sprinkler', 'drainage', 'weather', 'climate', 'temperature', 'humidity', 'forecast',
  'rainfall', 'rain', 'monsoon', 'heavy rain', 'waterlogging', 'drought', 'wind',
  'tractor', 'ploughing', 'tillage', 'mulch', 'mulching', 'polyhouse', 'greenhouse', 'pruning', 'grafting', 'staking',
  'kharif', 'rabi', 'zaid', 'sowing', 'sow', 'planting', 'transplanting', 'harvest', 'harvesting', 'post-harvest', 'germination',
  'yield', 'spacing', 'seed', 'seeds', 'seed rate', 'variety', 'hybrid', 'adsali', 'eksali', 'ratoon', 'tillering', 'flowering', 'panicle',
  'ನೀರಾವರಿ', 'ಹನಿ ನೀರಾವರಿ', 'ಮಳೆ', 'ಹವಾಮಾನ', 'ತಾಪಮಾನ', 'ಬರಗಾಲ', 'ಬಸಿಗಾಲುವೆ', 'ಮುಂಗಾರು', 'ಹಿಂಗಾರು', 'ಬಿತ್ತನೆ', 'ನಾಟಿ', 'ಕಟಾವು', 'ಕೊಯ್ಲು', 'ಇಳುವರಿ', 'ಬೀಜ', 'ತಳಿ',
  'सिंचाई', 'ड्रिप', 'फव्वारा', 'बारिश', 'वर्षा', 'मौसम', 'तापमान', 'सूखा', 'खरीफ', 'रबी', 'जायद', 'बुआई', 'बुवाई', 'रोपाई', 'कटाई', 'उपज', 'पैदावार', 'बीज', 'किस्म', 'भंडारण',
  // Markets & Agri Schemes
  'mandi', 'apmc', 'msp', 'agmarknet', 'pm kisan', 'pm-kisan', 'pmfby', 'pmksy', 'kcc', 'kisan credit', 'fasal bima',
  'raitha siri', 'soil health card', 'enam', 'e-nam', 'crop loan', 'crop insurance', 'scheme', 'schemes', 'subsidy', 'subsidies', 'kvk', 'rsk', 'icar',
  'ಮಾರುಕಟ್ಟೆ', 'ಎಪಿಎಂಸಿ', 'ಯೋಜನೆ', 'ಸಬ್ಸಿಡಿ', 'ವಿಮೆ', 'ಕಿಸಾನ್', 'ಧಾರಣೆ',
  'मंडी', 'एमएसपी', 'योजना', 'सब्सिडी', 'बीमा', 'किसान', 'बाजार भाव', 'मंडी भाव'
];

const NON_AGRI_BLOCKLIST = /\b(who is (the )?(president|prime minister|actor|singer|ceo)|write (a )?(python|javascript|java|c\+\+|code|song|poem|essay|story)|sing a song|tell me a joke|capital of|movie|cricket score|football|iphone|laptop|bitcoin|crypto|stock market|weather in (london|new york|paris|tokyo|dubai))\b/i;

const AGRI_PHRASES = [
  /\b(how to grow|how do i grow|how to plant|fertilizer for|pests in|spray for|treatment for|crops for|crop rotation|mixed cropping)\b/i,
  /\b(soil test|soil ph|soil health|soil erosion|improve soil|ph level|organic carbon|high ec|electrical conductivity)\b/i,
  /\b(heavy rain|water log|flood in field|rain precautions|weather forecast|weather today|today weather|today's weather|will it rain|rain today|temperature today|climate|humidity)\b/i,
  /\b(government schemes?|kisan schemes?|agri schemes?|farm subsid(y|ies)|mandi prices?|market prices?|modal prices?|higher price|crop price)\b/i,
  /\b(yellow leaves|leaf yellowing|leaves turning yellow|stunted growth|poor growth|water conservation|reduce water usage|save water|conserve water|when to water|how often to water)\b/i,
  /\b(gobbara|haakbeku|hakbeku|belege|yava bele|roga|keeta|mannu|mannina|ph jasthi|ph kammi|kappu|kempu|male barutta|male jasthi|jasthi male|male bandre|havamana|sarkari yojana|sarkari yojane|bittane|neeravari)\b/i,
  /\b(kheti|fasal|khad|mitti|keet|yojana|chawal|dhan|tamatar|gehun|sinchai|mandi bhav|barish)\b/i
];

/**
 * Validates whether the user message is relevant to agriculture.
 * Supports multi-turn contextual follow-ups ("Why?", "How much?", "Dosage?") when conversation history exists.
 */
export function isAgriculturalQuery(text = '', conversationHistory = []) {
  if (!text || typeof text !== 'string') return false;
  const clean = text.trim();
  if (!clean) return false;

  if (NON_AGRI_BLOCKLIST.test(clean)) return false;

  // Allow short contextual follow-ups when conversation history exists
  const hasHistory = Array.isArray(conversationHistory) && conversationHistory.length > 0;
  if (hasHistory && /^(why|why\?|why this|why this crop|why so|tell me why|how much|dosage|when|compare|compare them|which is better|which one|what about organic|organic alternative|tell me more|more details|explain|explain more|next step|what next|any precautions|precautions|ಏಕೆ|ಯಾಕೆ|ಎಷ್ಟು|ಯಾವಾಗ|ಹೋಲಿಸಿ|ಯಾವುದು ಉತ್ತಮ|ಸಾವಯವ ವಿಧಾನ|ಹೆಚ್ಚಿನ ವಿವರ|ಮುಂದಿನ ಹಂತ|ಮುನ್ನೆಚ್ಚರಿಕೆ|क्यों|कितना|कब|तुलना|कौन सा बेहतर|जैविक विकल्प|और बताएं|अगला कदम|सावधानियां)\s*\??$/i.test(clean)) {
    return true;
  }
  if (hasHistory && clean.length <= 100 && /\b(it|this|that|them|both|these|better|compare|difference|cost|profit|schedule|dosage|quantity|more details|explain|alternative|organic|bio|chemical|urea|dap|spray|harvest|water|side effect|precaution|ಅದಕ್ಕೆ|ಇದಕ್ಕೆ|ಅವುಗಳ|ಯಾವುದು|ಹೋಲಿಕೆ|ವೆಚ್ಚ|ಲಾಭ|ಸಾವಯವ|इसके|इसका|उनका|दोनों|तुलना|बेहतर|लागत|मुनाफा|जैविक)\b/i.test(clean)) {
    return true;
  }

  for (const kw of AGRI_KEYWORDS) {
    if (hasTerm(clean, kw)) return true;
  }

  for (const phrase of AGRI_PHRASES) {
    if (phrase.test(clean)) return true;
  }

  return false;
}

const KNOWN_CROPS_EN = [
  'rice', 'paddy', 'wheat', 'maize', 'corn', 'ragi', 'millet', 'sugarcane', 'cotton', 'soybean', 'soyabean',
  'tomato', 'tomatoes', 'potato', 'potatoes', 'onion', 'onions', 'chilli', 'chili', 'groundnut', 'peanut',
  'gram', 'chickpea', 'chana', 'tur', 'arhar', 'pigeon pea', 'mustard', 'banana', 'pomegranate', 'ginger',
  'turmeric', 'coconut', 'arecanut', 'coffee', 'cardamom', 'pepper', 'mango', 'grapes', 'jowar', 'sorghum',
  'bajra', 'brinjal', 'sunflower', 'garlic'
];
const KNOWN_CROPS_KN = ['ಭತ್ತ', 'ಗೋಧಿ', 'ಮೆಕ್ಕೆಜೋಳ', 'ಮಕ್ಕೆಜೋಳ', 'ಜೋಳ', 'ಕಬ್ಬು', 'ಕಬ್ಬಿ', 'ಕಬ್ಬನ್ನು', 'ಹತ್ತಿ', 'ಟೊಮೆಟೊ', 'ಟೊಮೇಟೊ', 'ರಾಗಿ', 'ತೊಗರಿ', 'ಕಡಲೆ', 'ಕಡಲೆಕಾಯಿ', 'ಮೆಣಸಿನಕಾಯಿ', 'ಈರುಳ್ಳಿ', 'ಆಲೂಗಡ್ಡೆ', 'ಸೋಯಾಬೀನ್', 'ಸಾಸಿವೆ', 'ದಾಳಿಂಬೆ', 'ಅಡಿಕೆ', 'ತೆಂಗು', 'ತೆಂಗಿ', 'ತೆಂಗಿನಕಾಯಿ', 'ಕಾಫಿ', 'ಮಾವು', 'ಬಾಳೆ', 'ಶುಂಠಿ', 'ಅರಿಶಿನ'];
const KNOWN_CROPS_HI = ['चावल', 'धान', 'गेहूं', 'मक्का', 'गन्ना', 'कपास', 'टमाटर', 'सोयाबीन', 'आलू', 'प्याज', 'मिर्च', 'मूंगफली', 'सरसों', 'चना', 'अरहर', 'तुअर', 'रागी', 'ज्वार', 'बाजरा', 'अनार', 'अदरक', 'हल्दी', 'केला', 'नारियल', 'आम', 'कॉफी'];

/**
 * Checks if query is underspecified (e.g. asking "how much fertilizer" without naming a crop).
 * Uses Unicode-safe boundary matching across EN, KN, and HI.
 */
export function detectMissingInformation(text = '', conversationHistory = []) {
  const clean = (text || '').trim();
  const asksFertilizerAmount = /(\b(how much fertilizer|fertilizer quantity|dosage of fertilizer|gobbara eshtu|kitna khad)\b|ಎಷ್ಟು ಗೊಬ್ಬರ|ಗೊಬ್ಬರದ ಪ್ರಮಾಣ|कितनी खाद|कितना खाद|खाद की मात्रा)/i.test(clean);
  const asksPestSpray = /(\b(which medicine to spray|spray dosage|how much spray|yava aushadhi|kaun si dawa)\b|ಯಾವ ಔಷಧಿ|ಔಷಧಿ ಪ್ರಮಾಣ|कौन सी दवा|दवा की मात्रा)/i.test(clean);

  if (!asksFertilizerAmount && !asksPestSpray) {
    return { missing: false };
  }

  const mentionsCropInText = (t) =>
    hasAnyTerm(t, KNOWN_CROPS_EN) ||
    hasAnyTerm(t, KNOWN_CROPS_KN) ||
    hasAnyTerm(t, KNOWN_CROPS_HI);

  if (mentionsCropInText(clean)) {
    return { missing: false };
  }

  // Also check recent user messages in history before asking for clarification
  if (Array.isArray(conversationHistory)) {
    for (const msg of conversationHistory.slice(-4)) {
      if (msg.role === 'user' && mentionsCropInText(String(msg.content || ''))) {
        return { missing: false };
      }
    }
  }

  return {
    missing: true,
    reason: 'MISSING_CROP_AND_STAGE'
  };
}

const MULTILINGUAL_ALIASES = [
  { terms: ['ಕಬ್ಬು', 'ಕಬ್ಬಿ', 'ಕಬ್ಬಿನ', 'ಕಬ್ಬಿಗೆ', 'ಕಬ್ಬನ್ನು', 'गन्ना', 'गन्ने', 'sugarcane', 'kabbu', 'ganna'], mapsTo: ['sugarcane'] },
  { terms: ['ಭತ್ತ', 'ಅಕ್ಕಿ', 'धान', 'चावल', 'rice', 'paddy', 'bhatta', 'dhan'], mapsTo: ['rice', 'paddy'] },
  { terms: ['ಮೆಕ್ಕೆಜೋಳ', 'मक्का', 'मक्के', 'maize', 'corn', 'mekkejola', 'makka'], mapsTo: ['maize', 'corn'] },
  { terms: ['ರಾಗಿ', 'ragi', 'finger millet', 'millets'], mapsTo: ['ragi', 'finger millet'] },
  { terms: ['ಹತ್ತಿ', 'कपास', 'cotton', 'hatti', 'kapas'], mapsTo: ['cotton'] },
  { terms: ['ಟೊಮೆಟೊ', 'ಟೊಮೇಟೊ', 'टमाटर', 'tomato', 'tomatoes', 'tamatar'], mapsTo: ['tomato'] },
  { terms: ['ಮೆಣಸಿನಕಾಯಿ', 'मिर्च', 'मिर्ची', 'chilli', 'chili', 'menasinakayi', 'mirch'], mapsTo: ['chilli'] },
  { terms: ['ಕಡಲೆಕಾಯಿ', 'ಶೇಂಗಾ', 'मूंगफली', 'groundnut', 'peanut', 'kadalekayi', 'moongphali'], mapsTo: ['groundnut', 'peanut'] },
  { terms: ['ಗೋಧಿ', 'गेहूं', 'wheat', 'godhi', 'gehun'], mapsTo: ['wheat'] },
  { terms: ['ಕಡಲೆ', 'ತೊಗರಿ', 'चना', 'अरहर', 'तुअर', 'दाल', 'pulses', 'chickpea', 'tur', 'arhar', 'bengal gram', 'kadale', 'togari'], mapsTo: ['pulses', 'chickpea', 'tur', 'tur_dal'] },
  { terms: ['ಸೋಯಾಬೀನ್', 'सोयाबीन', 'soybean', 'soya', 'soyabean'], mapsTo: ['soybean'] },
  { terms: ['ಕಪ್ಪು ಮಣ್ಣು', 'ಕಪ್ಪು ಮಣ್ಣಿ', 'ಎರೆ ಮಣ್ಣು', 'ಕಪ್ಪು', 'काली मिट्टी', 'black soil', 'regur', 'kappu mannu', 'kali mitti'], mapsTo: ['black soil', 'regur'] },
  { terms: ['ಕೆಂಪು ಮಣ್ಣು', 'ಕೆಂಪು ಮಣ್ಣಿ', 'लाल मिट्टी', 'red soil', 'laterite', 'kempu mannu', 'lal mitti'], mapsTo: ['red soil', 'laterite'] },
  { terms: ['ಮರಳು ಮಣ್ಣು', 'ಮರಳು ಮಣ್ಣಿ', 'बलुई मिट्टी', 'रेतीली मिट्टी', 'sandy soil', 'maralu mannu', 'drought', 'less water', 'low water'], mapsTo: ['sandy soil', 'drought'] },
  { terms: ['ಆಮ್ಲೀಯ', 'अम्लीय', 'acidic soil', 'acidic', 'ಸುಣ್ಣ', 'चूना', 'lime', 'dolomite'], mapsTo: ['acidic soil', 'lime', 'soil ph'] },
  { terms: ['ಕ್ಷಾರೀಯ', 'ಚೌಳು ಮಣ್ಣು', 'क्षारीय', 'alkaline soil', 'sodic soil', 'saline', 'ಜಿಪ್ಸಮ್', 'जिप्सम', 'gypsum'], mapsTo: ['alkaline soil', 'sodic soil', 'gypsum', 'soil ph'] },
  { terms: ['ಗೊಬ್ಬರ', 'ರಸಗೊಬ್ಬರ', 'ಯೂರಿಯಾ', 'ಡಿಎಪಿ', 'ಪೊಟ್ಯಾಷ್', 'खाद', 'उर्वरक', 'यूरिया', 'डीएपी', 'पोटाश', 'fertilizer', 'urea', 'dap', 'mop', 'npk', 'gobbara', 'khad'], mapsTo: ['fertilizer', 'urea', 'npk'] },
  { terms: ['ಸಾರಜನಕ', 'ಹಳದಿ ಎಲೆ', 'नाइट्रोजन', 'पीलापन', 'nitrogen', 'chlorosis', 'yellow leaves', 'deficiency'], mapsTo: ['nitrogen', 'deficiency'] },
  { terms: ['ಬೆಂಕಿ ರೋಗ', 'ಬ್ಲಾಸ್ಟ್', 'झुलसा', 'ब्लास्ट', 'blast', 'rice blast', 'benki roga', 'sheath blight', 'tricyclazole'], mapsTo: ['blast', 'rice blast', 'disease', 'rice', 'paddy'] },
  { terms: ['ಕೀಟ', 'ರೋಗ', 'ಹುಳು', 'ಕೊಳೆ ರೋಗ', 'ಮುರಡ', 'ಕೀಟನಾಶಕ', 'ಔಷಧಿ', 'कीट', 'रोग', 'इल्ली', 'फफूंद', 'सफेद मक्खी', 'कीटनाशक', 'pest', 'disease', 'spray', 'bollworm', 'borer', 'leaf curl', 'murda', 'thrips'], mapsTo: ['pest', 'disease', 'spray', 'ipm'] },
  { terms: ['ನಾಟಿ', 'ಬಿತ್ತನೆ', 'ಮುಂಗಾರು', 'ಹಿಂಗಾರು', 'रोपाई', 'बुआई', 'खरीफ', 'रबी', 'planting', 'sowing', 'season', 'adsali', 'eksali', 'transplanting'], mapsTo: ['planting season', 'season', 'planting'] },
  { terms: ['ನೀರಾವರಿ', 'ಹನಿ ನೀರಾವರಿ', 'ಭಾರಿ ಮಳೆ', 'ಬಸಿಗಾಲುವೆ', 'सिंचाई', 'ड्रिप', 'भारी बारिश', 'जलभराव', 'irrigation', 'drip', 'heavy rain', 'waterlogging', 'flood'], mapsTo: ['irrigation', 'waterlogging', 'heavy rain'] },
  { terms: ['ಯೋಜನೆ', 'ಸಬ್ಸಿಡಿ', 'ವಿಮೆ', 'ಸಾಲ', 'ಕಿಸಾನ್', 'योजना', 'सब्सिडी', 'बीमा', 'ऋण', 'किसान', 'scheme', 'government schemes', 'subsidy', 'pm kisan', 'pm-kisan', 'pmkisan', 'pmfby', 'fasal bima', 'kcc', 'pm-kusum', 'kusum', 'e-nam'], mapsTo: ['government schemes', 'karnataka', 'scheme'] },
  { terms: ['ಮಾರುಕಟ್ಟೆ', 'ಎಪಿಎಂಸಿ', 'ಮಂಡಿ', 'मंडी', 'एमएसपी', 'market', 'mandi', 'apmc', 'msp'], mapsTo: ['market', 'mandi', 'price'] }
];

/**
 * High-Precision RAG Semantic Retrieval using Unicode word boundaries (eliminates substring corruption).
 */
export function retrieveAgriculturalKnowledge({
  query = '',
  language = 'en',
  userContext = null,
  maxDocs = 3
}) {
  const cleanQuery = (query || '').trim();
  const expandedConcepts = new Set();

  for (const group of MULTILINGUAL_ALIASES) {
    if (hasAnyTerm(cleanQuery, group.terms)) {
      group.mapsTo.forEach(c => expandedConcepts.add(c.toLowerCase()));
    }
  }

  const scoredDocs = [];
  const isKannadaMode = language === 'kn' || /[\u0C80-\u0CFF]/.test(cleanQuery);

  for (const doc of AGRICULTURAL_KNOWLEDGE_BASE) {
    let score = 0;

    if (isKannadaMode && Array.isArray(doc.regions) && doc.regions.some(r => String(r).toLowerCase().includes('karnataka'))) {
      score += 2;
    }

    for (const topic of doc.topics) {
      const topicLower = topic.toLowerCase();
      if (hasTerm(cleanQuery, topicLower)) score += 10;
      if (expandedConcepts.has(topicLower)) score += 16;
    }

    for (const crop of doc.crops) {
      const cropLower = crop.toLowerCase();
      if (hasTerm(cleanQuery, cropLower)) score += 14;
      if (expandedConcepts.has(cropLower)) score += 22;
    }

    for (const soil of doc.soils) {
      const soilLower = soil.toLowerCase();
      if (hasTerm(cleanQuery, soilLower)) score += 10;
      if (expandedConcepts.has(soilLower)) score += 16;
    }

    for (const reg of doc.regions) {
      if (hasTerm(cleanQuery, reg)) score += 6;
    }

    const titleWords = doc.title.toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 3);
    for (const word of titleWords) {
      if (hasTerm(cleanQuery, word)) score += 4;
    }

    // Targeted precision boosts (strict word boundaries)
    if (hasAnyTerm(cleanQuery, ['blast', 'benki', 'ಬೆಂಕಿ', 'झुलसा', 'tricyclazole']) &&
        hasAnyTerm(cleanQuery, ['rice', 'paddy', 'bhatta', 'ಭತ್ತ', 'dhan', 'धान', 'चावल']) &&
        doc.id === 'kb_rice_blast_pest') {
      score += 75;
    }

    if (hasAnyTerm(cleanQuery, ['fertilizer', 'npk', 'urea', 'gobbara', 'khad', 'ಗೊಬ್ಬರ', 'खाद', 'उर्वरक']) &&
        hasAnyTerm(cleanQuery, ['rice', 'paddy', 'bhatta', 'ಭತ್ತ', 'dhan', 'धान', 'चावल']) &&
        doc.id === 'kb_rice_fertilizer') {
      score += 65;
    }

    if (hasAnyTerm(cleanQuery, ['pest', 'borer', 'whitefly', 'blight', 'keeta', 'roga', 'keet', 'ಕೀಟ', 'ರೋಗ', 'कीट', 'रोग']) &&
        hasAnyTerm(cleanQuery, ['tomato', 'tomatoes', 'tamatar', 'ಟೊಮೆಟೊ', 'टमाटर']) &&
        doc.id === 'kb_tomato_pest_disease') {
      score += 65;
    }

    if (hasAnyTerm(cleanQuery, ['black soil', 'kappu mannu', 'kali mitti', 'regur', 'ಕಪ್ಪು ಮಣ್ಣು', 'काली मिट्टी']) &&
        doc.id === 'kb_black_soil_crops') {
      score += 60;
    }

    if (hasAnyTerm(cleanQuery, ['sugarcane', 'kabbu', 'ganna', 'ಕಬ್ಬು', 'ಕಬ್ಬಿ', 'ಕಬ್ಬನ್ನು', 'गन्ना']) &&
        doc.id === 'kb_sugarcane_season_karnataka') {
      score += hasAnyTerm(cleanQuery, ['season', 'karnataka', 'grow', 'planting', 'sowing', 'adsali', 'eksali', 'ನಾಟಿ', 'बुआई']) ? 60 : 40;
    }

    if (hasAnyTerm(cleanQuery, ['soil fertility', 'improve soil', 'organic carbon', 'ಮಣ್ಣಿನ ಫಲವತ್ತತೆ', 'मिट्टी की उर्वरता']) &&
        doc.id === 'kb_soil_fertility_improvement') {
      score += 60;
    }

    if (hasAnyTerm(cleanQuery, ['heavy rain', 'heavy rainfall', 'flood', 'waterlogging', 'ಭಾರಿ ಮಳೆ', 'भारी बारिश', 'जलभराव']) &&
        doc.id === 'kb_heavy_rainfall_precautions') {
      score += 65;
    }

    if (hasAnyTerm(cleanQuery, ['nitrogen', 'deficiency', 'chlorosis', 'yellow leaves', 'ಸಾರಜನಕ', 'नाइट्रोजन', 'पीलापन']) &&
        doc.id === 'kb_nitrogen_deficiency_id') {
      score += 60;
    }

    if (hasAnyTerm(cleanQuery, ['government scheme', 'scheme', 'schemes', 'yojana', 'subsidy', 'pm kisan', 'pm-kisan', 'pmkisan', 'pmfby', 'fasal bima', 'kcc', 'pm-kusum', 'kusum', 'e-nam', 'ಯೋಜನೆ', 'योजना']) &&
        doc.id === 'kb_government_schemes_karnataka') {
      score += 60;
    }

    if (hasAnyTerm(cleanQuery, ['maize', 'corn', 'mekkejola', 'makka', 'ಮೆಕ್ಕೆಜೋಳ', 'मक्का']) &&
        doc.id === 'kb_maize_agronomy') {
      score += 55;
    }

    if (hasAnyTerm(cleanQuery, ['ragi', 'finger millet', 'ರಾಗಿ', 'रागी']) &&
        doc.id === 'kb_ragi_cultivation') {
      score += 55;
    }

    if (hasAnyTerm(cleanQuery, ['cotton', 'hatti', 'kapas', 'bollworm', 'ಹತ್ತಿ', 'कपास']) &&
        doc.id === 'kb_cotton_agronomy_ipm') {
      score += 55;
    }

    if (hasAnyTerm(cleanQuery, ['chilli', 'chili', 'menasinakayi', 'mirch', 'murda', 'thrips', 'ಮೆಣಸಿನಕಾಯಿ', 'मिर्च']) &&
        doc.id === 'kb_chilli_pest_nutrient') {
      score += 55;
    }

    if (hasAnyTerm(cleanQuery, ['groundnut', 'peanut', 'kadalekayi', 'moongphali', 'pegging', 'ಕಡಲೆಕಾಯಿ', 'मूंगफली']) &&
        doc.id === 'kb_groundnut_agronomy') {
      score += 55;
    }

    if (hasAnyTerm(cleanQuery, ['wheat', 'godhi', 'gehun', 'cri stage', 'crown root', 'ಗೋಧಿ', 'गेहूं']) &&
        doc.id === 'kb_wheat_cultivation') {
      score += 55;
    }

    if (hasAnyTerm(cleanQuery, ['sandy soil', 'sandy', 'maralu', 'balui', 'less water', 'low water', 'limited irrigation', 'water scarcity', 'drought', 'ಕಡಿಮೆ ನೀರು', 'कम पानी', 'बलुई मिट्टी']) &&
        doc.id === 'kb_sandy_soil_drought_crops') {
      score += 75;
    }

    if (hasAnyTerm(cleanQuery, ['when to irrigate', 'how often to water', 'irrigation schedule', 'watering schedule', 'critical irrigation', 'ಯಾವಾಗ ನೀರು', 'सिंचाई कब करें']) &&
        doc.id === 'kb_irrigation_scheduling_crops') {
      score += 70;
    }

    if (hasAnyTerm(cleanQuery, ['acidic', 'alkaline', 'sodic', 'lime', 'gypsum', 'soil ph', 'ಸುಣ್ಣ', 'ಜಿಪ್ಸಮ್', 'चूना', 'जिप्सम', 'पीएच']) &&
        doc.id === 'kb_soil_ph_amendments') {
      score += 60;
    }

    if (hasAnyTerm(cleanQuery, ['chickpea', 'chana', 'bengal gram', 'kadale', 'tur', 'arhar', 'togari', 'pulses', 'ಕಡಲೆ', 'ತೊಗರಿ', 'चना', 'अरहर']) &&
        doc.id === 'kb_pulses_chickpea_tur') {
      score += 55;
    }

    if (hasAnyTerm(cleanQuery, ['nipani', 'belagavi', 'belgaum']) ||
        userContext?.district?.toLowerCase()?.includes('belagavi') ||
        userContext?.taluk?.toLowerCase()?.includes('nipani')) {
      if (doc.id === 'kb_nipani_belagavi_regional') score += 25;
    }

    if (score > 0) {
      scoredDocs.push({ doc, score });
    }
  }

  scoredDocs.sort((a, b) => b.score - a.score);
  return scoredDocs.slice(0, maxDocs).map(item => item.doc);
}

/**
 * Builds rich, truthful RAG context without fabricated farmer/weather defaults.
 */
export function buildRAGPromptContext({
  query,
  language = 'en',
  retrievedDocs = [],
  userContext = null,
  liveWeather = null,
  marketData = null
}) {
  const isKn = language === 'kn' || /[\u0C80-\u0CFF]/.test(query);
  const isHi = language === 'hi' || /[\u0900-\u097F]/.test(query);
  const targetLangCode = isKn ? 'kn' : isHi ? 'hi' : 'en';

  const cleanVal = (v, max = 120) => String(v ?? '').replace(/[\r\n\x00-\x1F]/g, ' ').trim().slice(0, max);
  const farmerName = cleanVal(userContext?.fullName, 80) || (isKn ? 'ಗೌರವಾನ್ವಿತ ರೈತರೇ' : isHi ? 'सम्मानित किसान' : 'Respected Farmer');
  const locationParts = [cleanVal(userContext?.taluk, 60), cleanVal(userContext?.district, 60), cleanVal(userContext?.state, 60)].filter(Boolean);
  const farmerLocation = locationParts.length > 0 ? locationParts.join(', ') : 'Not specified';
  const soilType = cleanVal(userContext?.soilType, 60) || 'Not specified';
  const primaryCrop = cleanVal(userContext?.primaryCrop, 60) || 'Not specified';

  // Include full relevant RAG content + supplemental doc excerpts
  let knowledgeText = '';
  if (retrievedDocs.length > 0) {
    const topDoc = retrievedDocs[0];
    const excerpt = topDoc.content.length > 1400 ? topDoc.content.substring(0, 1400) + '...' : topDoc.content;
    knowledgeText = `[VERIFIED SOURCE: ${topDoc.source} - ${topDoc.title}]\nSummary: ${topDoc.summary}\nDetails: ${excerpt.trim()}`;
    for (let i = 1; i < Math.min(retrievedDocs.length, 3); i++) {
      const sup = retrievedDocs[i];
      const supContent = sup.content ? ` | ${sup.content.substring(0, 350).trim()}...` : '';
      knowledgeText += `\n[SUPPLEMENTAL: ${sup.title} - ${sup.summary}${supContent}]`;
    }
  } else {
    knowledgeText = 'Use verified ICAR/KVK/UAS agronomic principles and APMC data. Do not invent dosages, banned chemicals, or fake prices.';
  }

  if (marketData && Array.isArray(marketData.records) && marketData.records.length > 0) {
    const locLabel = (cleanVal(userContext?.district, 60) || marketData.records[0]?.district || 'District').toUpperCase();
    const listStr = marketData.records.slice(0, 4).map(r => {
      const cleanUnit = String(r.unit || 'Quintal').replace(/^₹\s*\/\s*/i, '').trim() || 'Quintal';
      return `- ${r.market} (${r.crop} - ${r.variety}): Modal ₹${r.modalPrice}/${cleanUnit} (Range: ₹${r.minPrice} - ₹${r.maxPrice}) [Date: ${r.date || 'Latest'}]`;
    }).join('\n');
    knowledgeText = `[APMC MANDI RATES - ${locLabel}]:\n${listStr}\n\n${knowledgeText}`;
  }

  // Properly unpack liveWeather.current.* from weatherService.fetchLiveWeather()
  let weatherText = 'Not requested or unavailable';
  if (liveWeather) {
    const curr = liveWeather.current || liveWeather;
    const loc = liveWeather.location?.formattedLocation || '';
    const temp = curr.temperature;
    const feelsLike = curr.feelsLike;
    const cond = curr.condition;
    const hum = curr.humidity;
    const wind = curr.windSpeed;
    const rain = curr.precipitation ?? curr.rainfallMm ?? liveWeather.daily?.[0]?.rainSum ?? 0;
    const maxT = liveWeather.daily?.[0]?.maxTemp;
    const minT = liveWeather.daily?.[0]?.minTemp;
    if (temp !== undefined || cond !== undefined) {
      const locPrefix = loc ? `${loc}: ` : '';
      const rangePart = maxT != null && minT != null ? `, Forecast High/Low: ${maxT}°C/${minT}°C` : '';
      const feelsPart = feelsLike != null ? ` (Feels like ${feelsLike}°C)` : '';
      const windPart = wind != null ? `, Wind: ${wind} km/h` : '';
      weatherText = `${locPrefix}Current: ${temp ?? 'N/A'}°C${feelsPart}, Condition: ${cond || 'N/A'}, Humidity: ${hum ?? 'N/A'}%${windPart}, Rainfall: ${rain}mm${rangePart}${liveWeather.isLive === false ? ' (Estimated fallback)' : ' (Live)'}`;
    }
  }

  return {
    targetLangCode,
    farmerName,
    farmerLocation,
    soilType,
    primaryCrop,
    weatherText,
    knowledgeText
  };
}
