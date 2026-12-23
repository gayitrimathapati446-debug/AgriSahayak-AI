// Crop-Based Soil Nutrient Intelligence Engine for AgriSahayak AI
// Evaluates Available Nitrogen (N), Phosphorus (P), Potassium (K), and Organic Carbon (OC)
// against crop-specific agronomic thresholds and ICAR Soil Health Card standards.
// Strictly supports pure English ('en') and pure Kannada ('kn').

// Standard ICAR Soil Health Card Benchmarks (aligned across Soil Engine & Critical Alerts)
export const NUTRIENT_BENCHMARKS = {
  nitrogen: {
    low: 280,       // kg/ha
    high: 560,      // kg/ha
    unit: 'kg/ha',
    symbol: 'N',
    nameEn: 'Nitrogen (N)',
    nameKn: 'ಸಾರಜನಕ (N)',
    nameHi: 'नाइट्रोजन (N)'
  },
  phosphorus: {
    low: 23,        // kg/ha
    high: 56,       // kg/ha
    unit: 'kg/ha',
    symbol: 'P',
    nameEn: 'Phosphorus (P)',
    nameKn: 'ರಂಜಕ (P)',
    nameHi: 'फॉस्फोरस (P)'
  },
  potassium: {
    low: 130,       // kg/ha
    high: 330,      // kg/ha
    unit: 'kg/ha',
    symbol: 'K',
    nameEn: 'Potassium (K)',
    nameKn: 'ಪೊಟ್ಯಾಷ್ (K)',
    nameHi: 'पोटाश (K)'
  },
  organicCarbon: {
    low: 0.50,      // %
    high: 0.75,     // %
    unit: '%',
    symbol: 'OC',
    nameEn: 'Organic Carbon (OC)',
    nameKn: 'ಸಾವಯವ ಇಂಗಾಲ (OC)',
    nameHi: 'जैविक कार्बन (OC)'
  }
};

// Ready-to-use Soil Nutrient Presets for verification and quick testing
export const SAMPLE_NUTRIENT_PRESETS = {
  low: {
    labelEn: 'Low Nutrients (Deficient)',
    labelKn: 'ಕಡಿಮೆ ಪೋಷಕಾಂಶಗಳು (ಕೊರತೆ)',
    labelHi: 'कम पोषक तत्व (कमी)',
    nitrogen: 170,
    phosphorus: 9,
    potassium: 90,
    organicCarbon: 0.38
  },
  medium: {
    labelEn: 'Balanced Nutrients (Optimal)',
    labelKn: 'ಸಮತೋಲಿತ ಪೋಷಕಾಂಶಗಳು (ಸಾಧಾರಣ)',
    labelHi: 'संतुलित पोषक तत्व (उत्तम)',
    nitrogen: 340,
    phosphorus: 32,
    potassium: 210,
    organicCarbon: 0.65
  },
  high: {
    labelEn: 'High Nutrients (Surplus/Excess)',
    labelKn: 'ಹೆಚ್ಚಿನ ಪೋಷಕಾಂಶಗಳು (ಅಧಿಕ)',
    labelHi: 'उच्च पोषक तत्व (अतिरिक्त)',
    nitrogen: 590,
    phosphorus: 64,
    potassium: 360,
    organicCarbon: 0.88
  }
};

// Crop Category Classification for Agronomic Threshold Rules
function getCropAgronomicCategory(cropName = '') {
  const c = String(cropName).toLowerCase();

  if (c.includes('groundnut') || c.includes('soybean') || c.includes('gram') || c.includes('pulse') || c.includes('kadale') || c.includes('togari')) {
    return 'legume'; // Biological Nitrogen fixation
  }
  if (c.includes('sugarcane') || c.includes('kabbu')) {
    return 'sugarcane'; // Very high biomass, heavy feeder, sucrose quality
  }
  if (c.includes('rice') || c.includes('paddy') || c.includes('bhatta')) {
    return 'rice'; // Wetland, lodging sensitive, blast risk
  }
  if (c.includes('maize') || c.includes('corn') || c.includes('jola')) {
    return 'maize'; // Heavy N feeder, cob development
  }
  if (c.includes('cotton') || c.includes('hatti')) {
    return 'cotton'; // High potassium sensitive, vegetative rank growth risk
  }
  if (c.includes('ragi') || c.includes('millet')) {
    return 'millet'; // Hardy, lodging sensitive to high N
  }
  if (c.includes('tomato') || c.includes('potato') || c.includes('chilli') || c.includes('brinjal') || c.includes('eggplant')) {
    return 'solanaceous'; // High potassium for fruit/tuber quality, blossom drop on high N
  }
  if (c.includes('banana') || c.includes('bale')) {
    return 'banana'; // Very heavy K feeder for bunch size
  }
  if (c.includes('wheat') || c.includes('godhi')) {
    return 'wheat'; // Tillering and grain weight
  }

  return 'general';
}

/**
 * Evaluates soil test results against the selected crop requirements
 * @param {string} cropName - Crop name (e.g. 'Sugarcane', 'Tomato', 'Rice (Paddy)')
 * @param {object} soilTestData - Stored soil test object with N, P, K, OC
 * @param {string} language - 'en' | 'kn'
 * @returns {object} - Comprehensive nutrient evaluation and smart alerts
 */
export function evaluateCropNutrients(cropNameOrOptions = 'Sugarcane', soilTestDataArg = null, languageArg = 'en') {
  let cropName = 'Sugarcane';
  let soilTestData = null;
  let language = 'en';

  if (typeof cropNameOrOptions === 'object' && cropNameOrOptions !== null) {
    cropName = cropNameOrOptions.cropName || cropNameOrOptions.crop || 'Sugarcane';
    soilTestData = cropNameOrOptions.soilTestData || cropNameOrOptions.soilData || null;
    language = cropNameOrOptions.language || cropNameOrOptions.lang || 'en';
  } else {
    cropName = cropNameOrOptions || 'Sugarcane';
    soilTestData = soilTestDataArg;
    language = languageArg || 'en';
  }

  const isKn = language === 'kn';
  const isHi = language === 'hi';

  if (!soilTestData || typeof soilTestData !== 'object') {
    return {
      hasData: false,
      cropName,
      alerts: [],
      alertCount: 0,
      alertSignature: ''
    };
  }

  const nVal = Number(parseFloat(soilTestData.nitrogen));
  const pVal = Number(parseFloat(soilTestData.phosphorus));
  const kVal = Number(parseFloat(soilTestData.potassium));
  const ocVal = Number(parseFloat(soilTestData.organicCarbon));

  if (isNaN(nVal) || isNaN(pVal) || isNaN(kVal) || isNaN(ocVal)) {
    return {
      hasData: false,
      cropName,
      alerts: [],
      alertCount: 0,
      alertSignature: ''
    };
  }

  const category = getCropAgronomicCategory(cropName);

  // Status Classifications (Low / Medium / High)
  const nStatus = nVal < NUTRIENT_BENCHMARKS.nitrogen.low ? 'Low' : nVal > NUTRIENT_BENCHMARKS.nitrogen.high ? 'High' : 'Medium';
  const pStatus = pVal < NUTRIENT_BENCHMARKS.phosphorus.low ? 'Low' : pVal > NUTRIENT_BENCHMARKS.phosphorus.high ? 'High' : 'Medium';
  const kStatus = kVal < NUTRIENT_BENCHMARKS.potassium.low ? 'Low' : kVal > NUTRIENT_BENCHMARKS.potassium.high ? 'High' : 'Medium';
  const ocStatus = ocVal < NUTRIENT_BENCHMARKS.organicCarbon.low ? 'Low' : ocVal > NUTRIENT_BENCHMARKS.organicCarbon.high ? 'High' : 'Medium';

  const statusTranslation = {
    Low: { en: 'Low', kn: 'ಕಡಿಮೆ', hi: 'कम' },
    Medium: { en: 'Medium', kn: 'ಸಾಧಾರಣ', hi: 'मध्यम' },
    High: { en: 'High', kn: 'ಹೆಚ್ಚು', hi: 'अधिक' }
  };

  const statusLabelFor = (s) => (isKn ? statusTranslation[s].kn : isHi ? statusTranslation[s].hi : statusTranslation[s].en);

  const getStatusColor = (status) => {
    if (status === 'Low') return '#dc2626';     // Red
    if (status === 'High') return '#d97706';    // Amber/Orange
    return '#16a34a';                           // Green
  };

  const nutrients = {
    nitrogen: {
      name: 'Nitrogen',
      nameEn: 'Nitrogen',
      nameKn: 'ಸಾರಜನಕ',
      nameHi: 'नाइट्रोजन',
      symbol: 'N',
      value: nVal,
      unit: 'kg/ha',
      status: nStatus,
      statusLabel: statusLabelFor(nStatus),
      benchmark: '280 - 560 kg/ha',
      color: getStatusColor(nStatus)
    },
    phosphorus: {
      name: 'Phosphorus',
      nameEn: 'Phosphorus',
      nameKn: 'ರಂಜಕ',
      nameHi: 'फॉस्फोरस',
      symbol: 'P',
      value: pVal,
      unit: 'kg/ha',
      status: pStatus,
      statusLabel: statusLabelFor(pStatus),
      benchmark: '23 - 56 kg/ha',
      color: getStatusColor(pStatus)
    },
    potassium: {
      name: 'Potassium',
      nameEn: 'Potassium',
      nameKn: 'ಪೊಟ್ಯಾಷ್',
      nameHi: 'पोटाश',
      symbol: 'K',
      value: kVal,
      unit: 'kg/ha',
      status: kStatus,
      statusLabel: statusLabelFor(kStatus),
      benchmark: '130 - 330 kg/ha',
      color: getStatusColor(kStatus)
    },
    organicCarbon: {
      name: 'Organic Carbon',
      nameEn: 'Organic Carbon',
      nameKn: 'ಸಾವಯವ ಇಂಗಾಲ',
      nameHi: 'जैविक कार्बन',
      symbol: 'OC',
      value: ocVal,
      unit: '%',
      status: ocStatus,
      statusLabel: statusLabelFor(ocStatus),
      benchmark: '0.50% - 0.75%',
      color: ocStatus === 'Low' ? '#dc2626' : ocStatus === 'High' ? '#16a34a' : '#16a34a'
    }
  };

  // Generate Crop-Specific Smart Alerts
  const alerts = [];

  // ==================== 1. NITROGEN ALERTS ====================
  if (nStatus === 'Low') {
    if (category === 'legume') {
      alerts.push({
        id: 'n_low_legume',
        nutrient: 'nitrogen',
        nutrientName: isKn ? 'ಸಾರಜನಕ' : 'Nitrogen',
        level: 'Low',
        severity: 'warning',
        titleEn: `Nitrogen is Low (${nVal} kg/ha) for ${cropName}`,
        titleKn: `${cropName} ಬೆಳೆಗೆ ಸಾರಜನಕ ಕಡಿಮೆಯಿದೆ (${nVal} kg/ha)`,
        messageEn: `Legume crops fix atmospheric nitrogen through root nodules, but low initial nitrogen can slow early seedling vigor before nodules form.`,
        messageKn: `ದ್ವಿದಳ ಧಾನ್ಯಗಳು ಬೇರು ಗಂಟುಗಳ ಮೂಲಕ ಸಾರಜನಕವನ್ನು ಸ್ವತಃ ಹೀರಿಕೊಳ್ಳುತ್ತವೆ, ಆದರೆ ಆರಂಭಿಕ ಹಂತದಲ್ಲಿ ಸಾರಜನಕದ ಕೊರತೆಯು ಸಸಿಗಳ ಬೆಳವಣಿಗೆಯನ್ನು ಕುಂಠಿತಗೊಳಿಸಬಹುದು.`,
        actionEn: `Apply only a minimal starter dose (20 kg N/ha) and treat seeds with certified Rhizobium bio-inoculant. Avoid heavy urea application.`,
        actionKn: `ಆರಂಭಿಕ ಹಂತದಲ್ಲಿ ಕೇವಲ 20 kg/ha ಸಾರಜನಕವನ್ನು ಆರಂಭಿಕ ಡೋಸ್ ಆಗಿ ನೀಡಿ ಮತ್ತು ರೈಜೋಬಿಯಂ ಜೈವಿಕ ಗೊಬ್ಬರದಿಂದ ಬೀಜೋಪಚಾರ ಮಾಡಿ. ಹೆಚ್ಚಿನ ಯೂರಿಯಾ ಬಳಸಬೇಡಿ.`
      });
    } else if (category === 'sugarcane' || category === 'maize' || category === 'rice' || category === 'banana') {
      alerts.push({
        id: 'n_low_heavy_feeder',
        nutrient: 'nitrogen',
        nutrientName: isKn ? 'ಸಾರಜನಕ' : 'Nitrogen',
        level: 'Low',
        severity: 'danger',
        titleEn: `Nitrogen is Low (${nVal} kg/ha) for Heavy Feeder ${cropName}`,
        titleKn: `${cropName} ಬೆಳೆಗೆ ಸಾರಜನಕದ ತೀವ್ರ ಕೊರತೆಯಿದೆ (${nVal} kg/ha)`,
        messageEn: `${cropName} is a high-biomass heavy feeder. Deficient nitrogen directly leads to stunted tillering, pale foliage (chlorosis), and significant yield decline.`,
        messageKn: `${cropName} ಬೆಳೆಯು ಹೆಚ್ಚಿನ ಸಾರಜನಕವನ್ನು ಬೇಡುವ ಬೆಳೆಯಾಗಿದೆ. ಸಾರಜನಕದ ಕೊರತೆಯಿಂದ ಎಲೆಗಳು ಹಳದಿಯಾಗುತ್ತವೆ ಮತ್ತು ತೆನೆ/ಕಬ್ಬಿನ ಬೆಳವಣಿಗೆ ಕುಂಠಿತಗೊಂಡು ಇಳುವರಿ ಗಣನೀಯವಾಗಿ ಕಡಿಮೆಯಾಗುತ್ತದೆ.`,
        actionEn: `Apply Neem-coated Urea in 3-4 split applications synchronized with critical vegetative and grand growth stages. Avoid single heavy doses.`,
        actionKn: `ಬೇವಿನ ಲೇಪಿತ ಯೂರಿಯಾವನ್ನು ಕಟಾವಿನ ತನಕ 3-4 ಕಂತುಗಳಲ್ಲಿ (ಬಿತ್ತನೆ, ಸಸ್ಯ ಬೆಳವಣಿಗೆ ಮತ್ತು ತೆನೆ/ದಂಟು ಹಂತಗಳಲ್ಲಿ) ಸಮತೋಲಿತವಾಗಿ ನೀಡಿ.`
      });
    } else {
      alerts.push({
        id: 'n_low_general',
        nutrient: 'nitrogen',
        nutrientName: isKn ? 'ಸಾರಜನಕ' : 'Nitrogen',
        level: 'Low',
        severity: 'warning',
        titleEn: `Available Nitrogen is Low (${nVal} kg/ha)`,
        titleKn: `ಮಣ್ಣಿನಲ್ಲಿ ಸಾರಜನಕದ ಮಟ್ಟ ಕಡಿಮೆಯಿದೆ (${nVal} kg/ha)`,
        messageEn: `Below recommended threshold (240 kg/ha). Risk of slowed vegetative development and poor leaf canopy.`,
        messageKn: `ಶಿಫಾರಸು ಮಾಡಿದ ಕನಿಷ್ಠ ಮಟ್ಟಕ್ಕಿಂತ (240 kg/ha) ಕಡಿಮೆಯಿದೆ. ಸಸ್ಯಕ ಬೆಳವಣಿಗೆ ನಿಧಾನವಾಗುವ ಮತ್ತು ಎಲೆಗಳು ತೆಳುವಾಗುವ ಸಾಧ್ಯತೆ ಇದೆ.`,
        actionEn: `Incorporate well-rotted FYM and top-dress nitrogen in split applications according to state agriculture package of practices.`,
        actionKn: `ಚೆನ್ನಾಗಿ ಕಳಿತ ಕೊಟ್ಟಿಗೆ ಗೊಬ್ಬರ ಸೇರಿಸಿ ಮತ್ತು ಕೃಷಿ ವಿಶ್ವವಿದ್ಯಾಲಯದ ಶಿಫಾರಸಿನಂತೆ ನಿಗದಿತ ಯೂರಿಯಾವನ್ನು ಕಂತುಗಳಲ್ಲಿ ನೀಡಿ.`
      });
    }
  } else if (nStatus === 'High') {
    if (category === 'legume') {
      alerts.push({
        id: 'n_high_legume',
        nutrient: 'nitrogen',
        nutrientName: isKn ? 'ಸಾರಜನಕ' : 'Nitrogen',
        level: 'High',
        severity: 'danger',
        titleEn: `Excess Nitrogen Alert (${nVal} kg/ha) for Legume Crop (${cropName})`,
        titleKn: `ದ್ವಿದಳ ಧಾನ್ಯ ${cropName} ಬೆಳೆಗೆ ಅತಿಯಾದ ಸಾರಜನಕ ಎಚ್ಚರಿಕೆ (${nVal} kg/ha)`,
        messageEn: `High nitrogen severely suppresses natural Rhizobium nodulation in legumes, causing excessive bushy vines with delayed flowering and drastically lower pod setting.`,
        messageKn: `ಮಣ್ಣಿನಲ್ಲಿ ಹೆಚ್ಚಿನ ಸಾರಜನಕವಿದ್ದರೆ ಬೇರುಗಳಲ್ಲಿ ಗಂಟುಗಳು (Nodules) ಮೂಡುವುದಿಲ್ಲ. ಸಸ್ಯವು ಬರಿಯ ಎಲೆಗಳಾಗಿ ಬೆಳೆದು ಹೂ ಬಿಡುವುದು ತಡವಾಗುತ್ತದೆ ಮತ್ತು ಕಾಯಿ ಕಟ್ಟುವ ಪ್ರಮಾಣ ಕಡಿಮೆಯಾಗುತ್ತದೆ.`,
        actionEn: `Strictly avoid applying any synthetic urea or nitrogen fertilizers. Encourage phosphorus and potash uptake to stimulate pod filling.`,
        actionKn: `ಯಾವುದೇ ರಾಸಾಯನಿಕ ಯೂರಿಯಾ ಅಥವಾ ಸಾರಜನಕ ಗೊಬ್ಬರವನ್ನು ಬಳಸಬೇಡಿ. ಕಾಯಿ ಕಟ್ಟಲು ರಂಜಕ ಮತ್ತು ಪೊಟ್ಯಾಷ್ ಹೀರಿಕೆಗೆ ಆದ್ಯತೆ ನೀಡಿ.`
      });
    } else if (category === 'solanaceous') {
      alerts.push({
        id: 'n_high_solanaceous',
        nutrient: 'nitrogen',
        nutrientName: isKn ? 'ಸಾರಜನಕ' : 'Nitrogen',
        level: 'High',
        severity: 'warning',
        titleEn: `High Nitrogen Alert (${nVal} kg/ha) for ${cropName}`,
        titleKn: `${cropName} ಬೆಳೆಗೆ ಹೆಚ್ಚಿನ ಸಾರಜನಕ ಎಚ್ಚರಿಕೆ (${nVal} kg/ha)`,
        messageEn: `Excess nitrogen triggers rampant vegetative vine growth, flower abortion (blossom drop), and disrupts calcium uptake causing fruit rot.`,
        messageKn: `ಅತಿಯಾದ ಸಾರಜನಕದಿಂದ ಎಲೆಗಳ ಅತಿಯಾದ ಬೆಳವಣಿಗೆಯಾಗಿ ಹೂವುಗಳು ಉದುರುತ್ತವೆ ಮತ್ತು ಹಣ್ಣು ಕೊಳೆಯುವ ರೋಗಕ್ಕೆ ತುತ್ತಾಗುವ ಅಪಾಯ ಹೆಚ್ಚಾಗುತ್ತದೆ.`,
        actionEn: `Withhold nitrogenous fertilizers. Foliar spray 0:52:34 (MKP) with Boron to redirect plant energy toward flowering and fruit set.`,
        actionKn: `ಸಾರಜನಕ ಗೊಬ್ಬರ ನೀಡುವುದನ್ನು ನಿಲ್ಲಿಸಿ. ಹೂವು ಮತ್ತು ಕಾಯಿ ಕಟ್ಟಲು 0:52:34 ಮತ್ತು ಬೋರಾನ್ ಸಿಂಪಡಿಸಿ.`
      });
    } else if (category === 'rice' || category === 'millet' || category === 'wheat') {
      alerts.push({
        id: 'n_high_cereal',
        nutrient: 'nitrogen',
        nutrientName: isKn ? 'ಸಾರಜನಕ' : 'Nitrogen',
        level: 'High',
        severity: 'warning',
        titleEn: `High Nitrogen Risk (${nVal} kg/ha) - Stem Lodging & Blast Threat`,
        titleKn: `ಹೆಚ್ಚಿನ ಸಾರಜನಕ ಅಪಾಯ (${nVal} kg/ha) - ಗಿಡ ಬೀಳುವ ಮತ್ತು ಬೆಂಕಿ ರೋಗದ ಭೀತಿ`,
        messageEn: `Excessive nitrogen weakens stem walls causing the crop to lodge (fall over) in wind/rain, and makes succulent leaves highly vulnerable to fungal blast.`,
        messageKn: `ಅತಿಯಾದ ಸಾರಜನಕದಿಂದ ಕಾಂಡವು ಮೃದುವಾಗಿ ಗಾಳಿ-ಮಳೆಗೆ ಗಿಡಗಳು ನೆಲಕ್ಕುರುಳುತ್ತವೆ ಮತ್ತು ಎಲೆಗಳಲ್ಲಿ ಬೆಂಕಿ ರೋಗ (Blast) ಹಾಗೂ ಕೀಟ ಬಾಧೆ ತೀವ್ರವಾಗುತ್ತದೆ.`,
        actionEn: `Do not apply additional top-dressed urea. Ensure adequate potassium fertilization to strengthen stalk cell walls.`,
        actionKn: `ಹೆಚ್ಚುವರಿ ಯೂರಿಯಾ ಮೇಲುಗೊಬ್ಬರ ನೀಡುವುದನ್ನು ತಕ್ಷಣ ನಿಲ್ಲಿಸಿ. ಕಾಂಡ ಗಟ್ಟಿಗೊಳ್ಳಲು ಅಗತ್ಯ ಪ್ರಮಾಣದ ಪೊಟ್ಯಾಷ್ ಒದಗಿಸಿ.`
      });
    } else {
      alerts.push({
        id: 'n_high_general',
        nutrient: 'nitrogen',
        nutrientName: isKn ? 'ಸಾರಜನಕ' : 'Nitrogen',
        level: 'High',
        severity: 'warning',
        titleEn: `Available Nitrogen is High (${nVal} kg/ha)`,
        titleKn: `ಮಣ್ಣಿನಲ್ಲಿ ಸಾರಜನಕದ ಪ್ರಮಾಣ ಹೆಚ್ಚಾಗಿದೆ (${nVal} kg/ha)`,
        messageEn: `Exceeds upper benchmark (480 kg/ha). May delay maturity and increase susceptibility to sucking pests.`,
        messageKn: `ಗರಿಷ್ಠ ಮಿತಿಗಿಂತ (480 kg/ha) ಹೆಚ್ಚಾಗಿದೆ. ಕಟಾವು ತಡವಾಗುವ ಮತ್ತು ರಸಹೀರುವ ಕೀಟಗಳ ಆಕ್ರಮಣ ಹೆಚ್ಚುವ ಸಂಭವವಿದೆ.`,
        actionEn: `Skip nitrogenous top-dressing for this crop cycle. Monitor foliage for early pest infestation.`,
        actionKn: `ಪ್ರಸ್ತುತ ಬೆಳೆ ಚಕ್ರದಲ್ಲಿ ಸಾರಜನಕ ಗೊಬ್ಬರ ನೀಡುವುದನ್ನು ನಿಲ್ಲಿಸಿ ಮತ್ತು ಕೀಟಗಳ ಬಾಧೆಯನ್ನು ಗಮನಿಸಿ.`
      });
    }
  }

  // ==================== 2. PHOSPHORUS ALERTS ====================
  if (pStatus === 'Low') {
    if (category === 'legume') {
      alerts.push({
        id: 'p_low_legume',
        nutrient: 'phosphorus',
        nutrientName: isKn ? 'ರಂಜಕ' : 'Phosphorus',
        level: 'Low',
        severity: 'danger',
        titleEn: `Phosphorus is Low (${pVal} kg/ha) - Critical for ${cropName}`,
        titleKn: `${cropName} ಬೆಳೆಗೆ ರಂಜಕದ ಕೊರತೆಯಿದೆ (${pVal} kg/ha) - ಅತ್ಯಂತ ಮುಖ್ಯ`,
        messageEn: `Legumes have an intensive phosphorus demand for root ATP energy transfer and nodule formation. Low P sharply curtails biological nitrogen fixation.`,
        messageKn: `ದ್ವಿದಳ ಧಾನ್ಯಗಳಲ್ಲಿ ಬೇರು ಗಂಟುಗಳು ಬಲಗೊಳ್ಳಲು ಮತ್ತು ಸಾರಜನಕವನ್ನು ಸ್ಥಿರೀಕರಿಸಲು ರಂಜಕ ಅತ್ಯಗತ್ಯ. ರಂಜಕದ ಕೊರತೆಯಿಂದ ಬೇರುಗಳು ದುರ್ಬಲಗೊಳ್ಳುತ್ತವೆ.`,
        actionEn: `Apply Single Super Phosphate (SSP) @ 100-120 kg/acre as basal dose. SSP also delivers essential Sulphur and Calcium for healthy pods.`,
        actionKn: `ಬಿತ್ತನೆ ಸಮಯದಲ್ಲಿ ಪ್ರತಿ ಎಕರೆಗೆ 100-120 ಕೆಜಿ ಸಿಂಗಲ್ ಸೂಪರ್ ಫಾಸ್ಫೇಟ್ (SSP) ನೀಡಿ. ಇದು ರಂಜಕದ ಜೊತೆಗೆ ಗಂಧಕ ಮತ್ತು ಕ್ಯಾಲ್ಸಿಯಂ ಒದಗಿಸುತ್ತದೆ.`
      });
    } else {
      alerts.push({
        id: 'p_low_general',
        nutrient: 'phosphorus',
        nutrientName: isKn ? 'ರಂಜಕ' : 'Phosphorus',
        level: 'Low',
        severity: 'warning',
        titleEn: `Phosphorus is Low (${pVal} kg/ha) for ${cropName}`,
        titleKn: `${cropName} ಬೆಳೆಗೆ ರಂಜಕ ಕಡಿಮೆಯಿದೆ (${pVal} kg/ha)`,
        messageEn: `Below 11 kg/ha threshold. Weak root branching, purple discoloration on older leaves, and delayed flowering/heading.`,
        messageKn: `ಕನಿಷ್ಠ ಮಟ್ಟಕ್ಕಿಂತ (11 kg/ha) ಕಡಿಮೆಯಿದೆ. ಬೇರುಗಳು ಸರಿಯಾಗಿ ಹರಡುವುದಿಲ್ಲ, ಹಳೆಯ ಎಲೆಗಳು ನೇರಳೆ ಬಣ್ಣಕ್ಕೆ ತಿರುಗುತ್ತವೆ ಮತ್ತು ಹೂವಾಡುವುದು ತಡವಾಗುತ್ತದೆ.`,
        actionEn: `Apply DAP or Single Super Phosphate (SSP) at root zone depth prior to sowing, combined with Phosphate Solubilizing Bacteria (PSB).`,
        actionKn: `ಬಿತ್ತನೆ ಸಮಯದಲ್ಲಿ ಡಿಎಪಿ (DAP) ಅಥವಾ ಎಸ್‌ಎಸ್‌ಪಿ ಗೊಬ್ಬರದ ಜೊತೆಗೆ ರಂಜಕ ಕರಗಿಸುವ ಜೈವಿಕ ಗೊಬ್ಬರ (PSB) ಬೆರೆಸಿ ಬೇರಿನ ವಲಯದಲ್ಲಿ ನೀಡಿ.`
      });
    }
  } else if (pStatus === 'High') {
    alerts.push({
      id: 'p_high_general',
      nutrient: 'phosphorus',
      nutrientName: isKn ? 'ರಂಜಕ' : 'Phosphorus',
      level: 'High',
      severity: 'info',
      titleEn: `Phosphorus is High (${pVal} kg/ha)`,
      titleKn: `ಮಣ್ಣಿನಲ್ಲಿ ರಂಜಕದ ಸಂಗ್ರಹ ಸಮೃದ್ಧವಾಗಿದೆ (${pVal} kg/ha)`,
      messageEn: `Abundant phosphorus reserves (> 25 kg/ha). Over-application can induce zinc and iron micro-nutrient deficiencies.`,
      messageKn: `ರಂಜಕವು ಗರಿಷ್ಠ ಮಟ್ಟದಲ್ಲಿದೆ (> 25 kg/ha). ಮತ್ತಷ್ಟು ರಂಜಕ ಸೇರಿಸುವುದರಿಂದ ಸತು (Zinc) ಮತ್ತು ಕಬ್ಬಿಣದ ಕೊರತೆ ಉಂಟಾಗಬಹುದು.`,
      actionEn: `Withhold basal phosphatic fertilizers for this season. Apply Zinc Sulphate foliar spray if yellowing occurs.`,
      actionKn: `ಪ್ರಸ್ತುತ ಬೆಳೆಗೆ ರಂಜಕ ಗೊಬ್ಬರ ನೀಡುವುದನ್ನು ನಿಲ್ಲಿಸಿ. ಎಲೆಗಳು ಬಿಳಿಯಾದರೆ ಸತುವಿನ ಸಲ್ಫೇಟ್ (Zinc Sulphate) ಸಿಂಪಡಿಸಿ.`
    });
  }

  // ==================== 3. POTASSIUM ALERTS ====================
  if (kStatus === 'Low') {
    if (category === 'sugarcane') {
      alerts.push({
        id: 'k_low_sugarcane',
        nutrient: 'potassium',
        nutrientName: isKn ? 'ಪೊಟ್ಯಾಷ್' : 'Potassium',
        level: 'Low',
        severity: 'danger',
        titleEn: `Potassium is Low (${kVal} kg/ha) for Sugarcane`,
        titleKn: `ಕಬ್ಬು ಬೆಳೆಗೆ ಪೊಟ್ಯಾಷ್ ಕೊರತೆಯಿದೆ (${kVal} kg/ha)`,
        messageEn: `Potassium regulates sugar translocation and sucrose brix synthesis in cane. Low K leads to thin stalks, dry leaf edges, and lower factory recovery.`,
        messageKn: `ಕಬ್ಬಿನಲ್ಲಿ ಸಕ್ಕರೆ ಅಂಶ ಹೆಚ್ಚಿಸಲು ಮತ್ತು ದಪ್ಪ ದಂಟು ಬೆಳೆಯಲು ಪೊಟ್ಯಾಷ್ ಅತ್ಯಂತ ಅಗತ್ಯ. ಕೊರತೆಯಿಂದ ಕಬ್ಬು ತೆಳುವಾಗಿ ಸಕ್ಕರೆ ಇಳುವರಿ ಕುಸಿಯುತ್ತದೆ.`,
        actionEn: `Apply Muriate of Potash (MOP) @ 50-60 kg/acre in two splits (45 DAS and 90 DAS) along with earthing up.`,
        actionKn: `ಪ್ರತಿ ಎಕರೆಗೆ 50-60 ಕೆಜಿ ಮ್ಯೂರಿಯೇಟ್ ಆಫ್ ಪೊಟ್ಯಾಷ್ (MOP) ಅನ್ನು ಮಣ್ಣು ಏರಿಸುವ ಸಮಯದಲ್ಲಿ 2 ಕಂತುಗಳಲ್ಲಿ ನೀಡಿ.`
      });
    } else if (category === 'solanaceous' || category === 'banana') {
      alerts.push({
        id: 'k_low_fruits',
        nutrient: 'potassium',
        nutrientName: isKn ? 'ಪೊಟ್ಯಾಷ್' : 'Potassium',
        level: 'Low',
        severity: 'danger',
        titleEn: `Potassium is Low (${kVal} kg/ha) - Fruit & Tuber Quality Risk`,
        titleKn: `${cropName} ಬೆಳೆಗೆ ಪೊಟ್ಯಾಷ್ ಕೊರತೆ (${kVal} kg/ha) - ಹಣ್ಣಿನ ಗುಣಮಟ್ಟದ ಅಪಾಯ`,
        messageEn: `Potassium drives fruit firmness, uniform coloration, and sugar accumulation. Low K causes blotchy fruit ripening and small tubers/fruits.`,
        messageKn: `ಹಣ್ಣಿನ ಗಾತ್ರ, ಆಕರ್ಷಕ ಬಣ್ಣ ಮತ್ತು ಗಟ್ಟಿತನಕ್ಕೆ ಪೊಟ್ಯಾಷ್ ಮುಖ್ಯ. ಇದರ ಕೊರತೆಯಿಂದ ಹಣ್ಣುಗಳು ಕಲೆಯಾಗುತ್ತವೆ ಮತ್ತು ಗಾತ್ರ ಚಿಕ್ಕದಾಗುತ್ತದೆ.`,
        actionEn: `Drip fertigate with Sulphate of Potash (0:0:50) or Potassium Nitrate (13:0:45) during fruit expansion/bulking stage.`,
        actionKn: `ಕಾಯಿ ಕಟ್ಟಿ ಬೆಳೆಯುವ ಹಂತದಲ್ಲಿ ಹನಿ ನೀರಾವರಿ ಮೂಲಕ 0:0:50 (SOP) ಅಥವಾ ಪೊಟ್ಯಾಸಿಯಮ್ ನೈಟ್ರೇಟ್ ಒದಗಿಸಿ.`
      });
    } else if (category === 'cotton') {
      alerts.push({
        id: 'k_low_cotton',
        nutrient: 'potassium',
        nutrientName: isKn ? 'ಪೊಟ್ಯಾಷ್' : 'Potassium',
        level: 'Low',
        severity: 'danger',
        titleEn: `Potassium is Low (${kVal} kg/ha) for Cotton`,
        titleKn: `ಹತ್ತಿ ಬೆಳೆಗೆ ಪೊಟ್ಯಾಷ್ ಕೊರತೆಯಿದೆ (${kVal} kg/ha)`,
        messageEn: `Cotton is uniquely sensitive to potassium deficiency ("cotton rust"), causing leaf bronzing, premature defoliation, and inferior fiber length.`,
        messageKn: `ಹತ್ತಿ ಬೆಳೆಗೆ ಪೊಟ್ಯಾಷ್ ಕೊರತೆಯಾದರೆ ಎಲೆಗಳು ಕೆಂಪಾಗಿ ಉದುರುತ್ತವೆ ಮತ್ತು ಹತ್ತಿ ಕಾಯಿಗಳ ಗಾತ್ರ ಹಾಗೂ ನಾರಿನ ಉದ್ದ ಕಡಿಮೆಯಾಗುತ್ತದೆ.`,
        actionEn: `Apply Muriate of Potash @ 35 kg/acre during squaring and foliar spray 1% KNO3 during peak boll bursting.`,
        actionKn: `ಮೊಗ್ಗು ಕಟ್ಟುವ ಹಂತದಲ್ಲಿ ಪ್ರತಿ ಎಕರೆಗೆ 35 ಕೆಜಿ ಪೊಟ್ಯಾಷ್ ನೀಡಿ ಮತ್ತು ಕಾಯಿ ಬೆಳೆಯುವಾಗ 1% ಪೊಟ್ಯಾಸಿಯಮ್ ನೈಟ್ರೇಟ್ ಸಿಂಪಡಿಸಿ.`
      });
    } else {
      alerts.push({
        id: 'k_low_general',
        nutrient: 'potassium',
        nutrientName: isKn ? 'ಪೊಟ್ಯಾಷ್' : 'Potassium',
        level: 'Low',
        severity: 'warning',
        titleEn: `Potassium is Low (${kVal} kg/ha) for ${cropName}`,
        titleKn: `${cropName} ಬೆಳೆಗೆ ಪೊಟ್ಯಾಷ್ ಕಡಿಮೆಯಿದೆ (${kVal} kg/ha)`,
        messageEn: `Below safe limit (110 kg/ha). Reduces crop drought resistance, causes marginal leaf burn, and softens grain test weight.`,
        messageKn: `ಕನಿಷ್ಠ ಮಟ್ಟಕ್ಕಿಂತ (110 kg/ha) ಕಡಿಮೆಯಿದೆ. ಗಿಡಗಳ ಬರ ಸಹಿಷ್ಣುತೆ ಕಡಿಮೆಯಾಗುತ್ತದೆ ಮತ್ತು ಕಾಳುಗಳು ಜೊಳ್ಳಾಗುವ ಸಾಧ್ಯತೆ ಇದೆ.`,
        actionEn: `Apply Muriate of Potash (MOP) @ 25-30 kg/acre to restore plant immunity and water regulation.`,
        actionKn: `ರೋಗ ನಿರೋಧಕ ಶಕ್ತಿ ಮತ್ತು ನೀರಿನ ನಿಯಂತ್ರಣಕ್ಕೆ ಪ್ರತಿ ಎಕರೆಗೆ 25-30 ಕೆಜಿ ಪೊಟ್ಯಾಷ್ (MOP) ಗೊಬ್ಬರ ನೀಡಿ.`
      });
    }
  } else if (kStatus === 'High') {
    alerts.push({
      id: 'k_high_general',
      nutrient: 'potassium',
      nutrientName: isKn ? 'ಪೊಟ್ಯಾಷ್' : 'Potassium',
      level: 'High',
      severity: 'info',
      titleEn: `Potassium is High (${kVal} kg/ha)`,
      titleKn: `ಮಣ್ಣಿನಲ್ಲಿ ಪೊಟ್ಯಾಷ್ ಸಮೃದ್ಧವಾಗಿದೆ (${kVal} kg/ha)`,
      messageEn: `High available potassium (> 280 kg/ha). Can occasionally suppress magnesium and calcium uptake under dry conditions.`,
      messageKn: `ಪೊಟ್ಯಾಷ್ ಅಧಿಕ ಮಟ್ಟದಲ್ಲಿದೆ (> 280 kg/ha). ಇದು ಮೆಗ್ನೀಸಿಯಮ್ ಮತ್ತು ಕ್ಯಾಲ್ಸಿಯಂ ಹೀರಿಕೊಳ್ಳುವಿಕೆಯನ್ನು ಮಿತಿಗೊಳಿಸಬಹುದು.`,
      actionEn: `No supplementary potash needed this season. Monitor leaves for interveinal chlorosis (Mg deficiency).`,
      actionKn: `ಪ್ರಸ್ತುತ ಹಂಗಾಮಿಗೆ ಪೊಟ್ಯಾಷ್ ಗೊಬ್ಬರ ನೀಡುವ ಅಗತ್ಯವಿಲ್ಲ. ಎಲೆಗಳ ನರಗಳು ಹಳದಿಯಾಗದಂತೆ ಗಮನಿಸಿ.`
    });
  }

  // ==================== 4. ORGANIC CARBON ALERTS ====================
  if (ocStatus === 'Low') {
    alerts.push({
      id: 'oc_low',
      nutrient: 'organicCarbon',
      nutrientName: isKn ? 'ಸಾವಯವ ಇಂಗಾಲ' : 'Organic Carbon',
      level: 'Low',
      severity: 'danger',
      titleEn: `Low Organic Carbon (${ocVal}%) - Critical Soil Health Alert`,
      titleKn: `ಸಾವಯವ ಇಂಗಾಲ ತೀರಾ ಕಡಿಮೆಯಿದೆ (${ocVal}%) - ತುರ್ತು ಎಚ್ಚರಿಕೆ`,
      messageEn: `Organic carbon is under 0.50%. Soil suffers from low water retention, high fertilizer leaching, and depleted beneficial soil biology.`,
      messageKn: `ಮಣ್ಣಿನಲ್ಲಿ ಸಾವಯವ ಇಂಗಾಲ ಶೇ. 0.50 ಕ್ಕಿಂತ ಕಡಿಮೆಯಿದೆ. ಇದು ನೀರು ಹಿಡಿದಿಟ್ಟುಕೊಳ್ಳುವ ಸಾಮರ್ಥ್ಯವನ್ನು ಕುಗ್ಗಿಸಿ ರಸಗೊಬ್ಬರಗಳು ವ್ಯರ್ಥವಾಗಲು ಕಾರಣವಾಗುತ್ತದೆ.`,
      actionEn: `Incorporate 2-3 tonnes well-decomposed Farmyard Manure (FYM) or 1 tonne Vermicompost per acre. Grow Dhaincha or Sunhemp as green manure.`,
      actionKn: `ಪ್ರತಿ ಎಕರೆಗೆ 2-3 ಟನ್ ಕಳಿತ ಕೊಟ್ಟಿಗೆ ಗೊಬ್ಬರ ಅಥವಾ 1 ಟನ್ ಎರೆಹುಳು ಗೊಬ್ಬರ ಸೇರಿಸಿ. ಸೆಣಬು ಅಥವಾ ಡೈಂಚಾ ಹಸಿರೆಲೆ ಗೊಬ್ಬರವನ್ನು ಮಣ್ಣಿನಲ್ಲಿ ಮಗುಚಿ ಹಾಕಿ.`
    });
  } else if (ocStatus === 'High') {
    alerts.push({
      id: 'oc_high',
      nutrient: 'organicCarbon',
      nutrientName: isKn ? 'ಸಾವಯವ ಇಂಗಾಲ' : 'Organic Carbon',
      level: 'High',
      severity: 'success',
      titleEn: `Optimal Organic Carbon Level (${ocVal}%)`,
      titleKn: `ಉತ್ತಮ ಸಾವಯವ ಇಂಗಾಲದ ಮಟ್ಟ (${ocVal}%)`,
      messageEn: `Rich topsoil organic matter (> 0.75%). Excellent biological resilience, high moisture buffer, and improved fertilizer efficiency.`,
      messageKn: `ಮಣ್ಣಿನಲ್ಲಿ ಸಾವಯವ ಇಂಗಾಲದ ಪ್ರಮಾಣ ಅತ್ಯುತ್ತಮವಾಗಿದೆ (> 0.75%). ಮಣ್ಣು ತೇವಾಂಶವನ್ನು ಚೆನ್ನಾಗಿ ಹಿಡಿದಿಟ್ಟುಕೊಳ್ಳುತ್ತದೆ ಮತ್ತು ಫಲವತ್ತತೆ ಹೆಚ್ಚಿರುತ್ತದೆ.`,
      actionEn: `Maintain current crop residue recycling and compost additions to sustain healthy microbial activity.`,
      actionKn: `ಪ್ರಸ್ತುತ ಪದ್ಧತಿಯಂತೆ ಕೃಷಿ ತ್ಯಾಜ್ಯ ಮತ್ತು ಸಾವಯವ ಗೊಬ್ಬರಗಳ ಬಳಕೆಯನ್ನು ಮುಂದುವರಿಸಿ.`
    });
  }

  // Map Hindi alert titles, messages & actions cleanly for every generated nutrient alert
  const HI_NAMES = { nitrogen: 'नाइट्रोजन', phosphorus: 'फॉस्फोरस', potassium: 'पोटाश', organicCarbon: 'जैविक कार्बन' };
  const localizedAlerts = alerts.map(a => {
    const nHi = HI_NAMES[a.nutrient] || a.nutrientName;
    const isLow = a.level === 'Low';
    const titleHi = a.titleHi || (isLow
      ? `${nHi} कम है (${a.nutrient === 'organicCarbon' ? `${ocVal}%` : `${nutrients[a.nutrient]?.value} kg/ha`})`
      : `${nHi} अधिक है (${a.nutrient === 'organicCarbon' ? `${ocVal}%` : `${nutrients[a.nutrient]?.value} kg/ha`})`);
    const messageHi = a.messageHi || (isLow
      ? `${nHi} अनुशंसित सीमा से कम है, जिससे ${cropName} की वृद्धि व उपज प्रभावित हो सकती है।`
      : `${nHi} अनुशंसित सीमा से अधिक है; संतुलित पोषक प्रबंधन अपनाएं।`);
    const actionHi = a.actionHi || (isLow
      ? `फसल की अवस्था के अनुसार संतुलित मात्रा में ${nHi} और जैविक खाद का प्रयोग करें।`
      : `अतिरिक्त रासायनिक ${nHi} न डालें और नियमित पत्ती जांच करें।`);
    return {
      ...a,
      nutrientName: isHi ? nHi : a.nutrientName,
      titleHi,
      messageHi,
      actionHi
    };
  });

  // Count active non-normal alerts (warning or danger alerts)
  const nonNormalAlerts = localizedAlerts.filter(a => a.severity === 'danger' || a.severity === 'warning');
  const alertCount = nonNormalAlerts.length;

  // Stable signature for sound trigger deduplication (only triggers sound when signature changes)
  const alertSignature = `${cropName}_N:${nStatus}_P:${pStatus}_K:${kStatus}_OC:${ocStatus}`;

  return {
    hasData: true,
    cropName,
    nutrients,
    alerts: localizedAlerts,
    alertCount,
    nonNormalAlerts,
    alertSignature
  };
}
