// FAO-56 Crop Coefficient (Kc) values by growth stage
export const CROP_KC_TABLE = {
  'Rice (Paddy)': { initial: 1.05, veg: 1.20, mid: 1.35, late: 0.90, criticalStage: 'Flowering & Grain Filling', waterDemand: 'High', rootDepthM: 0.5 },
  'Wheat': { initial: 0.35, veg: 0.75, mid: 1.15, late: 0.40, criticalStage: 'Crown Root & Flowering', waterDemand: 'Medium', rootDepthM: 1.0 },
  'Maize': { initial: 0.40, veg: 0.80, mid: 1.20, late: 0.50, criticalStage: 'Tasseling & Silking', waterDemand: 'Medium', rootDepthM: 1.0 },
  'Sugarcane': { initial: 0.40, veg: 1.00, mid: 1.25, late: 0.75, criticalStage: 'Grand Growth Stage', waterDemand: 'Very High', rootDepthM: 1.2 },
  'Cotton': { initial: 0.45, veg: 0.75, mid: 1.20, late: 0.65, criticalStage: 'Square & Boll Formation', waterDemand: 'Medium', rootDepthM: 1.2 },
  'Tomato': { initial: 0.45, veg: 0.80, mid: 1.15, late: 0.80, criticalStage: 'Flowering & Fruit Setting', waterDemand: 'Medium', rootDepthM: 0.7 },
  'Potato': { initial: 0.40, veg: 0.75, mid: 1.15, late: 0.70, criticalStage: 'Tuber Initiation & Bulking', waterDemand: 'Medium', rootDepthM: 0.6 },
  'Onion': { initial: 0.50, veg: 0.75, mid: 1.05, late: 0.75, criticalStage: 'Bulb Development', waterDemand: 'Low-Medium', rootDepthM: 0.4 },
  'Ragi (Finger Millet)': { initial: 0.30, veg: 0.70, mid: 1.00, late: 0.45, criticalStage: 'Tillering & Flowering', waterDemand: 'Low (Drought Hardy)', rootDepthM: 0.8 },
  'Chilli': { initial: 0.40, veg: 0.75, mid: 1.05, late: 0.80, criticalStage: 'Flowering & Fruit Enlargement', waterDemand: 'Medium', rootDepthM: 0.6 },
  'Groundnut': { initial: 0.40, veg: 0.75, mid: 1.05, late: 0.60, criticalStage: 'Pegging & Pod Formation', waterDemand: 'Medium', rootDepthM: 0.7 },
  'Soybean': { initial: 0.40, veg: 0.75, mid: 1.15, late: 0.50, criticalStage: 'Pod Filling', waterDemand: 'Medium', rootDepthM: 0.8 },
  'Mustard': { initial: 0.35, veg: 0.70, mid: 1.10, late: 0.35, criticalStage: 'Flowering & Siliqua Formation', waterDemand: 'Low-Medium', rootDepthM: 0.9 },
  'Chickpea': { initial: 0.35, veg: 0.65, mid: 1.00, late: 0.35, criticalStage: 'Flowering & Pod Formation', waterDemand: 'Low', rootDepthM: 0.9 },
  'Pulses (Tur / Arhar)': { initial: 0.35, veg: 0.70, mid: 1.05, late: 0.45, criticalStage: 'Flowering & Pod Filling', waterDemand: 'Low-Medium', rootDepthM: 1.2 },
  'Banana': { initial: 0.50, veg: 0.85, mid: 1.20, late: 1.00, criticalStage: 'Bunch Initiation & Filling', waterDemand: 'Very High', rootDepthM: 0.6 },
  'Coconut': { initial: 0.75, veg: 0.85, mid: 0.95, late: 0.85, criticalStage: 'Nut Development', waterDemand: 'High', rootDepthM: 1.2 },
  'Arecanut': { initial: 0.70, veg: 0.85, mid: 1.00, late: 0.85, criticalStage: 'Nut Setting', waterDemand: 'High', rootDepthM: 1.0 },
  'Brinjal': { initial: 0.45, veg: 0.75, mid: 1.05, late: 0.80, criticalStage: 'Flowering & Fruit Setting', waterDemand: 'Medium', rootDepthM: 0.7 }
};

const CROP_ALIAS_MAP = {
  rice: 'Rice (Paddy)', paddy: 'Rice (Paddy)', 'rice (paddy)': 'Rice (Paddy)',
  wheat: 'Wheat', maize: 'Maize', corn: 'Maize',
  sugarcane: 'Sugarcane', cotton: 'Cotton', tomato: 'Tomato', potato: 'Potato', onion: 'Onion',
  ragi: 'Ragi (Finger Millet)', 'finger millet': 'Ragi (Finger Millet)', 'ragi (finger millet)': 'Ragi (Finger Millet)',
  chilli: 'Chilli', chili: 'Chilli', groundnut: 'Groundnut', peanut: 'Groundnut',
  soybean: 'Soybean', mustard: 'Mustard',
  gram: 'Chickpea', chickpea: 'Chickpea', 'gram / chickpea': 'Chickpea', chana: 'Chickpea',
  pulses: 'Pulses (Tur / Arhar)', tur_dal: 'Pulses (Tur / Arhar)', tur: 'Pulses (Tur / Arhar)', arhar: 'Pulses (Tur / Arhar)',
  banana: 'Banana', coconut: 'Coconut', arecanut: 'Arecanut', brinjal: 'Brinjal', 'brinjal / eggplant': 'Brinjal'
};

export const CRITICAL_STAGE_KN = {
  'Flowering & Grain Filling': 'ಹೂವಾಡುವ ಮತ್ತು ಕಾಳು ತುಂಬುವ',
  'Crown Root & Flowering': 'ಕಿರೀಟ ಬೇರು ಮತ್ತು ಹೂಬಿಡುವ',
  'Tasseling & Silking': 'ತೆನೆ ಮತ್ತು ರೇಷ್ಮೆ ಮೂಡುವ',
  'Grand Growth Stage': 'ತ್ವರಿತ ಬೆಳವಣಿಗೆಯ',
  'Square & Boll Formation': 'ಮೊಗ್ಗು ಮತ್ತು ಕಾಯಿ ಕಟ್ಟುವ',
  'Flowering & Fruit Setting': 'ಹೂವಾಡುವ ಮತ್ತು ಕಾಯಿ ಕಟ್ಟುವ',
  'Tuber Initiation & Bulking': 'ಗೆಡ್ಡೆ ಕಟ್ಟುವ ಮತ್ತು ಬೆಳೆಯುವ',
  'Bulb Development': 'ಗೆಡ್ಡೆ ವಿಕಸನದ',
  'Tillering & Flowering': 'ಪಿಳ್ಳೆ ಒಡೆಯುವ ಮತ್ತು ಹೂಬಿಡುವ',
  'Flowering & Fruit Enlargement': 'ಹೂವಾಡುವ ಮತ್ತು ಕಾಯಿ ಬೆಳೆಯುವ',
  'Pegging & Pod Formation': 'ಕಾಯಿ ಕಟ್ಟುವ ಮತ್ತು ಕಾಯಿಕೊಯ್ಲಿನ',
  'Pod Filling': 'ಕಾಳು ತುಂಬುವ',
  'Flowering & Siliqua Formation': 'ಹೂವಾಡುವ ಮತ್ತು ಕವಚ ಕಟ್ಟುವ',
  'Flowering & Pod Formation': 'ಹೂವಾಡುವ ಮತ್ತು ಕಾಯಿ ಕಟ್ಟುವ',
  'Flowering & Pod Filling': 'ಹೂವಾಡುವ ಮತ್ತು ಕಾಳು ತುಂಬುವ',
  'Bunch Initiation & Filling': 'ಗೊನೆ ಬರುವ ಮತ್ತು ತುಂಬುವ',
  'Nut Development': 'ಕಾಯಿ ಬೆಳವಣಿಗೆಯ',
  'Nut Setting': 'ಅಡಿಕೆ ಕಾಯಿ ಕಟ್ಟುವ'
};

export const CRITICAL_STAGE_HI = {
  'Flowering & Grain Filling': 'फूल आने और दाना भरने की',
  'Crown Root & Flowering': 'शीर्ष जड़ (CRI) और फूल आने की',
  'Tasseling & Silking': 'मंजर और रेशे निकलने की',
  'Grand Growth Stage': 'तीव्र बढ़वार की',
  'Square & Boll Formation': 'कली और टिंडा बनने की',
  'Flowering & Fruit Setting': 'फूल और फल बनने की',
  'Tuber Initiation & Bulking': 'कंद बनने और बढ़ने की',
  'Bulb Development': 'कंद विकास की',
  'Tillering & Flowering': 'कल्ले फूटने और फूल आने की',
  'Flowering & Fruit Enlargement': 'फूल और फल विकास की',
  'Pegging & Pod Formation': 'पेगिंग और फली बनने की',
  'Pod Filling': 'फली भरने की',
  'Flowering & Siliqua Formation': 'फूल और फली बनने की',
  'Flowering & Pod Formation': 'फूल और फली बनने की',
  'Flowering & Pod Filling': 'फूल और दाना भरने की',
  'Bunch Initiation & Filling': 'गुच्छा निकलने और भरने की',
  'Nut Development': 'फल विकास की',
  'Nut Setting': 'फल बनने की'
};

// Soil Available Water Capacity (mm per meter depth) + readily available fraction
export const SOIL_WATER_CAPACITY = {
  'Sandy / Light Soil': { capacityMm: 70, infiltrationRate: 'Fast', frequency: 'Frequent & Light', intervalFactor: 0.65 },
  'Sandy Loam': { capacityMm: 110, infiltrationRate: 'Moderate-Fast', frequency: 'Regular', intervalFactor: 0.85 },
  'Red Loam / Red Soil': { capacityMm: 130, infiltrationRate: 'Moderate', frequency: 'Moderate', intervalFactor: 1.0 },
  'Alluvial Soil': { capacityMm: 160, infiltrationRate: 'Moderate-Slow', frequency: 'Standard', intervalFactor: 1.15 },
  'Black Soil (Regur)': { capacityMm: 190, infiltrationRate: 'Slow (High Retention)', frequency: 'Deep & Less Frequent', intervalFactor: 1.35 },
  'Clay / Heavy Soil': { capacityMm: 210, infiltrationRate: 'Very Slow', frequency: 'Careful drainage needed', intervalFactor: 1.45 }
};

const SOIL_LOCALIZED_LABELS = {
  'Black Soil (Regur)': { kn: 'ಕಪ್ಪು ಮಣ್ಣು', hi: 'काली मिट्टी' },
  'Red Loam / Red Soil': { kn: 'ಕೆಂಪು ಮಣ್ಣು', hi: 'लाल मिट्टी' },
  'Alluvial Soil': { kn: 'ಮೆಕ್ಕಲು ಮಣ್ಣು', hi: 'जलोढ़ मिट्टी' },
  'Sandy Loam': { kn: 'ಮರಳು ಮಿಶ್ರಿತ ಗೋಡು ಮಣ್ಣು', hi: 'बलुई दोमट मिट्टी' },
  'Sandy / Light Soil': { kn: 'ಮರಳು ಮಣ್ಣು', hi: 'बलुई मिट्टी' },
  'Clay / Heavy Soil': { kn: 'ಜೇಡಿ ಮಣ್ಣು', hi: 'चिकनी मिट्टी' }
};

function resolveCropEntry(cropInput) {
  if (!cropInput) return { name: 'Maize', isEstimated: false, data: CROP_KC_TABLE['Maize'] };
  const raw = String(cropInput).trim();
  if (CROP_KC_TABLE[raw]) return { name: raw, isEstimated: false, data: CROP_KC_TABLE[raw] };
  const mapped = CROP_ALIAS_MAP[raw.toLowerCase()];
  if (mapped && CROP_KC_TABLE[mapped]) return { name: mapped, isEstimated: false, data: CROP_KC_TABLE[mapped] };
  const partial = Object.keys(CROP_KC_TABLE).find(k => k.toLowerCase().includes(raw.toLowerCase()));
  if (partial) return { name: partial, isEstimated: false, data: CROP_KC_TABLE[partial] };
  return { name: raw, isEstimated: true, data: CROP_KC_TABLE['Maize'] };
}

function resolveSoilEntry(soilInput) {
  if (!soilInput) return { name: 'Red Loam / Red Soil', data: SOIL_WATER_CAPACITY['Red Loam / Red Soil'] };
  const raw = String(soilInput).trim();
  if (SOIL_WATER_CAPACITY[raw]) return { name: raw, data: SOIL_WATER_CAPACITY[raw] };
  const s = raw.toLowerCase();
  if (s.includes('black') || s.includes('regur')) return { name: 'Black Soil (Regur)', data: SOIL_WATER_CAPACITY['Black Soil (Regur)'] };
  if (s.includes('sandy loam')) return { name: 'Sandy Loam', data: SOIL_WATER_CAPACITY['Sandy Loam'] };
  if (s.includes('sand')) return { name: 'Sandy / Light Soil', data: SOIL_WATER_CAPACITY['Sandy / Light Soil'] };
  if (s.includes('alluvial')) return { name: 'Alluvial Soil', data: SOIL_WATER_CAPACITY['Alluvial Soil'] };
  if (s.includes('clay')) return { name: 'Clay / Heavy Soil', data: SOIL_WATER_CAPACITY['Clay / Heavy Soil'] };
  if (s.includes('red') || s.includes('loam') || s.includes('laterite')) return { name: 'Red Loam / Red Soil', data: SOIL_WATER_CAPACITY['Red Loam / Red Soil'] };
  return { name: raw, data: SOIL_WATER_CAPACITY['Red Loam / Red Soil'] };
}

function safeNum(val, fallback, min = -Infinity, max = Infinity) {
  if (val === null || val === undefined || val === '') return fallback;
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

export function calculateIrrigationAdvisory(params = {}) {
  const {
    crop = 'Sugarcane',
    stage = 'veg',
    soilType = 'Red Loam / Red Soil',
    landSize = 1.0,
    method = 'Drip',
    currentTemp = 30,
    humidity = 65,
    rainForecast48h = 0,
    soilMoisture = null
  } = params || {};

  const resolvedCrop = resolveCropEntry(crop);
  const resolvedSoil = resolveSoilEntry(soilType);
  const cropData = resolvedCrop.data;
  const soilData = resolvedSoil.data;

  const cleanLandSize = safeNum(landSize, 1.0, 0.1, 10000);
  const cleanTemp = safeNum(currentTemp, 30, -5, 55);
  const cleanHumidity = safeNum(humidity, 65, 5, 100);
  const cleanRain = safeNum(rainForecast48h, 0, 0, 500);
  // Treat empty string "" as null (NOT 0% drought!)
  const parsedMoisture = (soilMoisture === null || soilMoisture === undefined || soilMoisture === '')
    ? null
    : safeNum(soilMoisture, null, 0, 100);

  // Continuous Reference Evapotranspiration (ETo mm/day) responsive to ambient temp & humidity
  const baseEto = Math.max(0.8, 1.2 + Math.max(0, cleanTemp) * 0.115);
  const humAdj = (65 - cleanHumidity) * 0.02;
  const eto = Math.max(0.8, Math.min(8.5, baseEto + humAdj));

  const cleanStage = ['initial', 'veg', 'mid', 'late'].includes(String(stage).toLowerCase())
    ? String(stage).toLowerCase()
    : 'veg';
  const stageKc = cropData[cleanStage] || cropData.veg || 1.0;
  const cropEtc = Number((eto * stageKc).toFixed(1));

  // Case-insensitive irrigation method efficiency & flow rate
  const methodLower = String(method || 'Drip').trim().toLowerCase();
  let normalizedMethod = 'Drip';
  let efficiency = 0.90;
  let flowRatePerHour = 18000; // 5 HP drip pressure manifold
  if (methodLower.includes('sprinkler')) {
    normalizedMethod = 'Sprinkler';
    efficiency = 0.75;
    flowRatePerHour = 22000;
  } else if (methodLower.includes('furrow')) {
    normalizedMethod = 'Furrow';
    efficiency = 0.60;
    flowRatePerHour = 28000;
  } else if (methodLower.includes('flood')) {
    normalizedMethod = 'Flood';
    efficiency = 0.50;
    flowRatePerHour = 30000;
  }

  // Factor Soil Available Water Capacity into irrigation interval (days between irrigations)
  const rawMm = soilData.capacityMm * (cropData.rootDepthM || 0.8) * 0.45; // 45% MAD readily available water
  const recommendedIntervalDays = normalizedMethod === 'Drip'
    ? Math.max(1, Math.min(3, Math.round(soilData.intervalFactor * 2)))
    : Math.max(2, Math.min(12, Math.round(rawMm / Math.max(cropEtc, 1.5))));

  const soilKn = SOIL_LOCALIZED_LABELS[resolvedSoil.name]?.kn || resolvedSoil.name;
  const soilHi = SOIL_LOCALIZED_LABELS[resolvedSoil.name]?.hi || resolvedSoil.name;

  const litresPerAcrePerDay = Math.round((cropEtc / efficiency) * 4047);
  const totalLitresPerDay = Math.round(litresPerAcrePerDay * cleanLandSize);
  const rawPumpHours = Math.max(0.5, Number((totalLitresPerDay / flowRatePerHour).toFixed(1)));
  const basePumpHours = Math.min(12, rawPumpHours); // Practical single-pump daily cap; split blocks if acreage is large

  let action = 'MAINTAIN_SCHEDULE';
  let priority = 'NORMAL';
  let urgency = 'NORMAL';
  let severity = 'GREEN';
  let effectivePumpHours = basePumpHours;
  let reasonEn = '';
  let reasonKn = '';
  let reasonHi = '';
  let recommendedActionEn = '';
  let recommendedActionKn = '';
  let recommendedActionHi = '';
  let alertTitleEn = '';
  let alertTitleKn = '';
  let alertTitleHi = '';

  const stageKn = CRITICAL_STAGE_KN[cropData.criticalStage] || cropData.criticalStage;
  const stageHi = CRITICAL_STAGE_HI[cropData.criticalStage] || cropData.criticalStage;

  if (parsedMoisture != null && parsedMoisture >= 80) {
    action = 'DELAY_IRRIGATION';
    priority = 'LOW';
    urgency = 'HIGH';
    severity = 'YELLOW';
    effectivePumpHours = 0;
    alertTitleEn = 'Soil Saturated - Delay Irrigation';
    alertTitleKn = 'ಮಣ್ಣು ತೇವಾಂಶದಿಂದ ಕೂಡಿದೆ - ನೀರಾವರಿ ಮುಂದೂಡಿ';
    alertTitleHi = 'मिट्टी संतृप्त है - सिंचाई स्थगित करें';
    reasonEn = `Soil moisture is saturated at ${parsedMoisture}%. Delay irrigation to prevent root hypoxia, nutrient leaching, and root rot.`;
    reasonKn = `ಮಣ್ಣಿನ ತೇವಾಂಶವು ${parsedMoisture}% ರಷ್ಟು ಅಧಿಕವಾಗಿದೆ. ಬೇರು ಕೊಳೆಯುವುದನ್ನು ತಪ್ಪಿಸಲು ಮತ್ತು ನೀರು ಉಳಿಸಲು ನೀರಾವರಿ ಮುಂದೂಡಿ.`;
    reasonHi = `मिट्टी की नमी ${parsedMoisture}% पर अत्यधिक है। जड़ सड़न और पोषक तत्वों के नुकसान से बचने के लिए सिंचाई स्थगित करें।`;
    recommendedActionEn = 'Keep pump OFF (0 hrs) until topsoil moisture drops below 65%.';
    recommendedActionKn = 'ಮೇಲ್ಮಣ್ಣಿನ ತೇವಾಂಶ 65% ಗಿಂತ ಕಡಿಮೆಯಾಗುವವರೆಗೆ ಪಂಪ್ ನಿಲ್ಲಿಸಿ (0 ಗಂಟೆ).';
    recommendedActionHi = 'ऊपरी मिट्टी की नमी 65% से नीचे आने तक पंप बंद रखें (0 घंटे)।';
  } else if (cleanRain >= 15) {
    action = 'DELAY_IRRIGATION';
    priority = 'LOW';
    urgency = 'HIGH';
    severity = 'YELLOW';
    effectivePumpHours = 0;
    alertTitleEn = 'Rain Forecast - Delay Irrigation';
    alertTitleKn = 'ಮಳೆಯ ಮುನ್ಸೂಚನೆ - ನೀರಾವರಿ ಮುಂದೂಡಿ';
    alertTitleHi = 'वर्षा पूर्वानुमान - सिंचाई टालें';
    reasonEn = `Rainfall of ${cleanRain}mm is expected in the next 48 hours. Postpone irrigation to save power and prevent waterlogging.`;
    reasonKn = `ಮುಂದಿನ 48 ಗಂಟೆಗಳಲ್ಲಿ ${cleanRain}mm ಮಳೆಯಾಗುವ ಸಾಧ್ಯತೆ ಇದೆ. ನೀರು ಮತ್ತು ವಿದ್ಯುತ್ ಉಳಿಸಲು ನೀರಾವರಿಯನ್ನು ಮುಂದೂಡಿ.`;
    reasonHi = `अगले 48 घंटों में ${cleanRain} मिमी वर्षा संभावित है। बिजली व पानी बचाने के लिए सिंचाई टालें।`;
    recommendedActionEn = 'Pause irrigation (0 hrs) for 48 hours and clear field drainage channels.';
    recommendedActionKn = 'ಮುಂದಿನ 48 ಗಂಟೆಗಳ ಕಾಲ ನೀರಾವರಿ ನಿಲ್ಲಿಸಿ (0 ಗಂಟೆ) ಮತ್ತು ಹೊಲದ ಬಸಿಗಾಲುವೆಗಳನ್ನು ಸರಿಪಡಿಸಿ.';
    recommendedActionHi = 'अगले 48 घंटों के लिए सिंचाई रोकें (0 घंटे) और जल निकासी नालियां साफ रखें।';
  } else if (cleanRain >= 6) {
    action = 'REDUCE_IRRIGATION';
    priority = 'MEDIUM';
    urgency = 'MEDIUM';
    severity = 'YELLOW';
    effectivePumpHours = Math.max(0.3, Number((basePumpHours * 0.5).toFixed(1)));
    alertTitleEn = 'Light Rain Forecast - Reduce Irrigation Quota';
    alertTitleKn = 'ಲಘು ಮಳೆ ಮುನ್ಸೂಚನೆ - ನೀರಾವರಿ ಪ್ರಮಾಣ ಕಡಿಮೆ ಮಾಡಿ';
    alertTitleHi = 'हल्की बारिश पूर्वानुमान - सिंचाई मात्रा आधी करें';
    reasonEn = `Light to moderate rain (${cleanRain}mm) expected. Supply only 50% of standard daily quota today.`;
    reasonKn = `ಲಘು ಮಳೆಯ (${cleanRain}mm) ನಿರೀಕ್ಷೆ ಇದೆ. ಇಂದು ಸಾಮಾನ್ಯ ಕೋಟಾದ ಕೇವಲ 50% ಮಾತ್ರ ನೀರು ಕೊಡಿ.`;
    reasonHi = `हल्की से मध्यम बारिश (${cleanRain} मिमी) की संभावना है। आज सामान्य सिंचाई का केवल 50% पानी दें।`;
    recommendedActionEn = `Provide reduced watering of ${effectivePumpHours} pump hours today.`;
    recommendedActionKn = `ಇಂದು ಕೇವಲ ${effectivePumpHours} ಗಂಟೆಗಳ ಕಾಲ ಮಾತ್ರ ಪಂಪ್ ಚಲಾಯಿಸಿ.`;
    recommendedActionHi = `आज केवल ${effectivePumpHours} घंटे पंप चलाकर सीमित सिंचाई करें।`;
  } else if (parsedMoisture != null && parsedMoisture <= 25) {
    action = 'CRITICAL_IRRIGATION_NEEDED';
    priority = 'HIGH';
    urgency = 'CRITICAL';
    severity = 'RED';
    alertTitleEn = 'Soil Moisture Depleted - Critical Irrigation Needed';
    alertTitleKn = 'ಮಣ್ಣಿನ ತೇವಾಂಶ ಕೊರತೆ - ತಕ್ಷಣ ನೀರಾವರಿ ಅಗತ್ಯವಿದೆ';
    alertTitleHi = 'मिट्टी की नमी अत्यंत कम - तत्काल सिंचाई आवश्यक';
    reasonEn = `Available soil moisture has dropped to critically dry level (${parsedMoisture}%) in ${resolvedSoil.name}. Immediate watering required.`;
    reasonKn = `${soilKn} ನಲ್ಲಿ ಮಣ್ಣಿನ ತೇವಾಂಶ ತೀವ್ರ ಕೊರತೆಯ ಮಟ್ಟಕ್ಕೆ (${parsedMoisture}%) ಇಳಿದಿದೆ. ತಕ್ಷಣ ನೀರು ಹಾಯಿಸಿ.`;
    reasonHi = `${soilHi} में नमी गंभीर रूप से घटकर ${parsedMoisture}% हो गई है। तुरंत सिंचाई आवश्यक है।`;
    recommendedActionEn = `Initiate immediate irrigation run of ${effectivePumpHours} hours (every ${recommendedIntervalDays} day(s) for ${resolvedSoil.name}).`;
    recommendedActionKn = `ಮಣ್ಣಿನ ತೇವಾಂಶ ಪುನಃಸ್ಥಾಪಿಸಲು ತಕ್ಷಣ ${effectivePumpHours} ಗಂಟೆಗಳ ಕಾಲ ನೀರು ಹಾಯಿಸಿ.`;
    recommendedActionHi = `नमी बहाल करने के लिए तुरंत ${effectivePumpHours} घंटे सिंचाई करें।`;
  } else if (cleanStage === 'mid' && (parsedMoisture == null || parsedMoisture < 55)) {
    action = 'CRITICAL_IRRIGATION_NEEDED';
    priority = 'HIGH';
    urgency = 'CRITICAL';
    severity = 'RED';
    alertTitleEn = 'Critical Crop Growth Stage - Water Stress Alert';
    alertTitleKn = 'ಬೆಳೆಯ ನಿರ್ಣಾಯಕ ಹಂತ - ತಕ್ಷಣ ನೀರಾವರಿ ಅಗತ್ಯವಿದೆ';
    alertTitleHi = 'फसल की संवेदनशील अवस्था - जल तनाव चेतावनी';
    reasonEn = `Crop is in ${cropData.criticalStage} stage${cleanTemp >= 36 ? ` under high heat (${cleanTemp}°C)` : ''}. Water stress directly lowers yield.`;
    reasonKn = `ಬೆಳೆಯು ${stageKn} ಹಂತದಲ್ಲಿದೆ. ಈ ಹಂತದಲ್ಲಿ ನೀರಿನ ಕೊರತೆಯಾದರೆ ಇಳುವರಿ ಕಡಿಮೆಯಾಗುತ್ತದೆ. ತಕ್ಷಣ ನೀರು ಹಾಯಿಸಿ.`;
    reasonHi = `फसल ${stageHi} अवस्था में है। इस समय पानी की कमी से उपज सीधे घटती है। तुरंत सिंचाई करें।`;
    recommendedActionEn = `Provide full scheduled irrigation of ${effectivePumpHours} pump hours during cool hours (interval: every ${recommendedIntervalDays} day(s)).`;
    recommendedActionKn = `ಹೂವು ಮತ್ತು ಕಾಯಿ ಕಟ್ಟುವುದನ್ನು ರಕ್ಷಿಸಲು ${effectivePumpHours} ಗಂಟೆಗಳ ಕಾಲ ಪೂರ್ಣ ನೀರಾವರಿ ಒದಗಿಸಿ.`;
    recommendedActionHi = `फूल व फल बनने की सुरक्षा हेतु ठंडे समय में ${effectivePumpHours} घंटे पूर्ण सिंचाई करें।`;
  } else if (cleanTemp >= 36) {
    action = 'IRRIGATE_COOL_HOURS';
    priority = 'HIGH';
    urgency = 'HIGH';
    severity = 'ORANGE';
    alertTitleEn = 'Heatwave Advisory - Irrigate in Cool Hours';
    alertTitleKn = 'ಹೆಚ್ಚಿನ ತಾಪಮಾನ ಎಚ್ಚರಿಕೆ - ತಂಪಾದ ವೇಳೆಯಲ್ಲಿ ನೀರು ಹಾಯಿಸಿ';
    alertTitleHi = 'लू चेतावनी - केवल ठंडे समय में सिंचाई करें';
    reasonEn = `High temperature (${cleanTemp}°C) accelerates evaporation. Irrigate strictly in early morning (5:30 AM - 8:30 AM) or evening (after 5:30 PM).`;
    reasonKn = `ಹೆಚ್ಚಿನ ತಾಪಮಾನ (${cleanTemp}°C) ಕಾರಣ ಬಾಷ್ಪೀಕರಣ ಅಧಿಕವಾಗಿರುತ್ತದೆ. ಮುಂಜಾನೆ (5:30 - 8:30 AM) ಅಥವಾ ಸಂಜೆ (5:30 PM ನಂತರ) ಮಾತ್ರ ನೀರು ಹಾಯಿಸಿ.`;
    reasonHi = `अधिक तापमान (${cleanTemp}°C) से वाष्पीकरण बढ़ता है। सुबह (5:30 - 8:30 AM) या शाम (5:30 PM के बाद) ही सिंचाई करें।`;
    recommendedActionEn = `Run pump for ${effectivePumpHours} hours during early morning (5:30 - 8:30 AM) or after 5:30 PM.`;
    recommendedActionKn = `ಬಾಷ್ಪೀಕರಣ ನಷ್ಟ ತಡೆಯಲು ಮುಂಜಾನೆ ಅಥವಾ ಸಂಜೆ ${effectivePumpHours} ಗಂಟೆಗಳ ಕಾಲ ಪಂಪ್ ಚಲಾಯಿಸಿ.`;
    recommendedActionHi = `वाष्पीकरण से बचने हेतु सुबह या शाम ${effectivePumpHours} घंटे पंप चलाएं।`;
  } else {
    action = 'MAINTAIN_SCHEDULE';
    priority = 'NORMAL';
    urgency = 'NORMAL';
    severity = 'GREEN';
    alertTitleEn = 'Scheduled Irrigation Advisory';
    alertTitleKn = 'ನಿಗದಿತ ನೀರಾವರಿ ಸಲಹೆ';
    alertTitleHi = 'नियमित सिंचाई सलाह';
    reasonEn = `Weather and soil conditions are stable. Maintain standard ${resolvedSoil.name} schedule (${soilData.frequency}, every ${recommendedIntervalDays} day(s)) with ${effectivePumpHours} hours of watering.`;
    reasonKn = `ಹವಾಮಾನ ಮತ್ತು ಮಣ್ಣಿನ ಸ್ಥಿತಿ ಸಹಜವಾಗಿದೆ. ಪ್ರತಿ ${recommendedIntervalDays} ದಿನಕ್ಕೊಮ್ಮೆ ${effectivePumpHours} ಗಂಟೆಗಳ ಕಾಲ ನೀರು ಹಾಯಿಸಿ.`;
    reasonHi = `मौसम और मिट्टी की स्थिति सामान्य है। हर ${recommendedIntervalDays} दिन में ${effectivePumpHours} घंटे नियमित सिंचाई जारी रखें।`;
    recommendedActionEn = `Operate pump for ${effectivePumpHours} hours during morning (5:30 - 8:30 AM) or evening (5:30 - 7:30 PM).`;
    recommendedActionKn = `ಮುಂಜಾನೆ ಅಥವಾ ಸಂಜೆ ಸಮಯದಲ್ಲಿ ${effectivePumpHours} ಗಂಟೆಗಳ ಕಾಲ ಪಂಪ್ ಚಲಾಯಿಸಿ.`;
    recommendedActionHi = `सुबह (5:30 - 8:30 AM) या शाम (5:30 - 7:30 PM) ${effectivePumpHours} घंटे पंप चलाएं।`;
  }

  return {
    crop: resolvedCrop.name,
    isEstimatedCrop: Boolean(resolvedCrop.isEstimated),
    multiBlockIrrigation: rawPumpHours > 12,
    stage: cleanStage,
    soilType: resolvedSoil.name,
    method: normalizedMethod,
    landSize: cleanLandSize,
    dailyWaterNeedMm: cropEtc,
    litresPerAcrePerDay,
    totalLitresPerDay,
    pumpHours: effectivePumpHours,
    recommendedIntervalDays,
    soilFrequency: soilData.frequency,
    action,
    priority,
    urgency,
    severity,
    criticalStage: cropData.criticalStage,
    soilWaterRetention: `${soilData.capacityMm} mm/m`,
    soilMoisture: parsedMoisture != null ? `${parsedMoisture}%` : null,
    weatherSnapshot: {
      temperature: cleanTemp,
      humidity: cleanHumidity,
      rainForecast48h: cleanRain
    },
    optimalTimingEn: 'Early Morning (5:30 AM - 8:30 AM) or Evening (5:30 PM - 7:30 PM)',
    optimalTimingKn: 'ಮುಂಜಾನೆ (5:30 AM - 8:30 AM) ಅಥವಾ ಸಂಜೆ (5:30 PM - 7:30 PM)',
    optimalTimingHi: 'सुबह (5:30 AM - 8:30 AM) या शाम (5:30 PM - 7:30 PM)',
    reasonEn,
    reasonKn,
    reasonHi,
    recommendedActionEn,
    recommendedActionKn,
    recommendedActionHi,
    alertTitleEn,
    alertTitleKn,
    alertTitleHi
  };
}
