// Standalone Server-Side Soil Critical Alert Advisor & ICAR Thresholds (EN / KN / HI)
// Decoupled from src/ so the Express backend runs standalone without frontend files.

export const SOIL_CRITICAL_THRESHOLDS = {
  ph: {
    criticalAcidic: 5.5,
    criticalAlkaline: 8.5
  },
  electricalConductivity: {
    criticalSaline: 2.0
  },
  nitrogen: {
    criticalLow: 180,
    criticalHigh: 600
  },
  phosphorus: {
    criticalLow: 10,
    criticalHigh: 75
  },
  potassium: {
    criticalLow: 100,
    criticalHigh: 400
  },
  organicCarbon: {
    criticalLow: 0.40
  },
  soilMoisture: {
    criticalLow: 15,
    criticalHigh: 85
  }
};

export function evaluateSoilCriticalAlerts(soilData = {}, language = 'en') {
  const pick = (en, kn, hi) => (language === 'kn' ? kn : language === 'hi' ? (hi || en) : en);

  if (!soilData || typeof soilData !== 'object') {
    return {
      alerts: [],
      criticalCount: 0,
      warningCount: 0,
      totalAlerts: 0,
      hasCriticalAlert: false,
      signature: 'no_data'
    };
  }

  const extractNum = (v) => {
    const raw = v && typeof v === 'object' && 'value' in v ? v.value : v;
    if (raw === null || raw === undefined || raw === '') return NaN;
    return Number(parseFloat(raw));
  };
  const phVal = extractNum(soilData.ph);
  const nVal = extractNum(soilData.nitrogen);
  const pVal = extractNum(soilData.phosphorus);
  const kVal = extractNum(soilData.potassium);
  const ocVal = extractNum(soilData.organicCarbon);
  const ecVal = extractNum(soilData.electricalConductivity);
  const moistureVal = extractNum(soilData.soilMoisture);

  const alerts = [];

  if (!isNaN(phVal)) {
    if (phVal >= SOIL_CRITICAL_THRESHOLDS.ph.criticalAlkaline) {
      alerts.push({
        id: 'ph_critically_alkaline',
        parameter: 'ph',
        parameterName: pick('Soil pH Value', 'ಮಣ್ಣಿನ pH ಮೌಲ್ಯ', 'मिट्टी का pH मान'),
        value: phVal,
        unit: '',
        severity: 'critical',
        badge: pick('Strongly Alkaline / Sodic', 'ತೀವ್ರ ಕ್ಷಾರೀಯ (ಅಧಿಕ ಅಪಾಯ)', 'अत्यधिक क्षारीय / ऊसर'),
        title: pick(
          `Critical Soil pH Alert: Strongly Alkaline / Sodic Soil (pH ${phVal})`,
          `ಮಣ್ಣಿನ ತೀವ್ರ pH ಎಚ್ಚರಿಕೆ: ಅಧಿಕ ಕ್ಷಾರೀಯ / ಲವಣಯುಕ್ತ ಮಣ್ಣು (pH ${phVal})`,
          `गंभीर मिट्टी pH अलर्ट: अत्यधिक क्षारीय / ऊसर मिट्टी (pH ${phVal})`
        ),
        whyNeedsAttention: pick(
          `At pH ${phVal}, soil reaction is strongly alkaline / sodic. Essential micronutrients (Fe, Zn, Mn, Cu) become chemically locked up, causing chlorosis and poor infiltration.`,
          `ಮಣ್ಣಿನ pH ${phVal} ಇರುವುದರಿಂದ ಮಣ್ಣು ತೀವ್ರ ಕ್ಷಾರೀಯವಾಗಿದೆ. ಕಬ್ಬಿಣ, ಸತು ಮುಂತಾದ ಸೂಕ್ಷ್ಮ ಪೋಷಕಾಂಶಗಳು ಬೇರುಗಳಿಗೆ ಸಿಗದೆ ಎಲೆಗಳು ಹಳದಿಯಾಗುತ್ತವೆ.`,
          `pH ${phVal} पर मिट्टी अत्यधिक क्षारीय है। लोहा, जिंक और मैंगनीज जड़ों को उपलब्ध नहीं हो पाते जिससे पत्तियों में पीलापन आता है।`
        ),
        correctiveAction: pick(
          'Incorporate Agricultural Gypsum @ 350 - 500 kg/acre, dig drainage furrows, plow Dhaincha green manure, and spray Zn-EDTA & FeSO4.',
          'ಪ್ರತಿ ಎಕರೆಗೆ 350 - 500 ಕೆಜಿ ಕೃಷಿ ಜಿಪ್ಸಮ್ ಬೆರೆಸಿ, ಬಸಿಗಾಲುವೆ ನಿರ್ಮಿಸಿ, ಡೈಂಚಾ ಹಸಿರೆಲೆ ಗೊಬ್ಬರ ಬಳಸಿ.',
          'प्रति एकड़ 350-500 किग्रा कृषि जिप्सम मिलाएं, जल निकासी नालियां बनाएं, ढैंचा की हरी खाद पलटें।'
        )
      });
    } else if (phVal < SOIL_CRITICAL_THRESHOLDS.ph.criticalAcidic) {
      alerts.push({
        id: 'ph_critically_acidic',
        parameter: 'ph',
        parameterName: pick('Soil pH Value', 'ಮಣ್ಣಿನ pH ಮೌಲ್ಯ', 'मिट्टी का pH मान'),
        value: phVal,
        unit: '',
        severity: 'critical',
        badge: pick('Strongly Acidic Hazard', 'ತೀವ್ರ ಆಮ್ಲೀಯ (ಆಸಿಡಿಕ್)', 'अत्यधिक अम्लीय खतरा'),
        title: pick(
          `Critical Soil pH Alert: Strongly Acidic Soil (pH ${phVal})`,
          `ಮಣ್ಣಿನ ತೀವ್ರ pH ಎಚ್ಚರಿಕೆ: ಅಧಿಕ ಆಮ್ಲೀಯ ಮಣ್ಣು (pH ${phVal})`,
          `गंभीर मिट्टी pH अलर्ट: अत्यधिक अम्लीय मिट्टी (pH ${phVal})`
        ),
        whyNeedsAttention: pick(
          `Soil pH ${phVal} is dangerously acidic; soluble Aluminum/Manganese toxicity burns root tips and fixes phosphorus.`,
          `ಮಣ್ಣಿನ pH ${phVal} ತೀರಾ ಕಡಿಮೆಯಿದ್ದು ಅಲ್ಯೂಮಿನಿಯಂ ವಿಷತ್ವದಿಂದ ಬೇರುಗಳು ಸುಡುತ್ತವೆ ಮತ್ತು ರಂಜಕ ಸಿಗುವುದಿಲ್ಲ.`,
          `मिट्टी का pH ${phVal} अत्यधिक अम्लीय है। इससे एल्यूमीनियम विषाक्तता से जड़ें झुलस जाती हैं।`
        ),
        correctiveAction: pick(
          'Apply Agricultural Lime (CaCO3) or Dolomite @ 350 - 450 kg/acre 2-3 weeks before sowing.',
          'ಬಿತ್ತನೆಗೆ 2 - 3 ವಾರಗಳ ಮೊದಲು ಎಕರೆಗೆ 350 - 450 ಕೆಜಿ ಕೃಷಿ ಸುಣ್ಣ ಅಥವಾ ಡಾಲಮೈಟ್ ಬೆರೆಸಿ.',
          'बुवाई से 2-3 सप्ताह पहले प्रति एकड़ 350-450 किग्रा कृषि चूना या डोलोमाइट मिट्टी में मिलाएं।'
        )
      });
    }
  }

  if (!isNaN(ecVal) && ecVal >= SOIL_CRITICAL_THRESHOLDS.electricalConductivity.criticalSaline) {
    alerts.push({
      id: 'ec_critical_salinity',
      parameter: 'electricalConductivity',
      parameterName: pick('Electrical Conductivity (EC / Salinity)', 'ವಿದ್ಯುತ್ ವಾಹಕತೆ (EC / ಲವಣಾಂಶ)', 'विद्युत चालकता (EC / लवणता)'),
      value: ecVal,
      unit: 'dS/m',
      severity: 'critical',
      badge: pick('High Salinity Hazard', 'ಅಧಿಕ ಲವಣಾಂಶ', 'उच्च लवणता खतरा'),
      title: pick(
        `Critical Soil Salinity Alert: High Salinity (${ecVal} dS/m)`,
        `ಮಣ್ಣಿನ ಲವಣಾಂಶ ಎಚ್ಚರಿಕೆ: ಹೆಚ್ಚಿನ ವಿದ್ಯುತ್ ವಾಹಕತೆ (${ecVal} dS/m)`,
        `गंभीर मिट्टी लवणता अलर्ट: उच्च लवणता (${ecVal} dS/m)`
      ),
      whyNeedsAttention: pick(
        `High soil salinity (${ecVal} dS/m >= 2.0 dS/m) creates osmotic stress ("physiological drought") and leaf margin scorch.`,
        `ಮಣ್ಣಿನಲ್ಲಿ ಹೆಚ್ಚಿನ ಲವಣಾಂಶವಿದ್ದು (${ecVal} dS/m >= 2.0 dS/m) ಬೇರುಗಳು ನೀರನ್ನು ಹೀರಿಕೊಳ್ಳಲು ಸಾಧ್ಯವಾಗುವುದಿಲ್ಲ.`,
        `उच्च लवणता (${ecVal} dS/m >= 2.0 dS/m) के कारण जड़ें नमी होने पर भी पानी नहीं सोख पातीं।`
      ),
      correctiveAction: pick(
        'Leach salts with fresh irrigation water into open drains; avoid high-salt-index fertilizers.',
        'ಶುದ್ಧ ನೀರಿನಿಂದ ಹೊಲ ತೊಳೆದು ಬಸಿಗಾಲುವೆ ಮೂಲಕ ಲವಣಾಂಶ ಹೊರಹಾಕಿ.',
        'ताजे पानी से खेत में लीचिंग (धुलाई) करें और जल निकासी से अतिरिक्त लवण बाहर निकालें।'
      )
    });
  }

  if (!isNaN(nVal)) {
    if (nVal < SOIL_CRITICAL_THRESHOLDS.nitrogen.criticalLow) {
      alerts.push({
        id: 'n_critical_low',
        parameter: 'nitrogen',
        parameterName: pick('Available Nitrogen (N)', 'ಲಭ್ಯವಿರುವ ಸಾರಜನಕ (N)', 'उपलब्ध नाइट्रोजन (N)'),
        value: nVal,
        unit: 'kg/ha',
        severity: 'critical',
        badge: pick('Severe Nitrogen Starvation', 'ತೀವ್ರ ಕೊರತೆ', 'गंभीर नाइट्रोजन कमी'),
        title: pick(
          `Critical Nutrient Alert: Severe Nitrogen Deficiency (${nVal} kg/ha)`,
          `ಪೋಷಕಾಂಶಗಳ ಕೊರತೆ ಎಚ್ಚರಿಕೆ: ಸಾರಜನಕದ ತೀವ್ರ ಕೊರತೆ (${nVal} kg/ha)`,
          `गंभीर पोषक तत्व अलर्ट: नाइट्रोजन की भारी कमी (${nVal} kg/ha)`
        ),
        whyNeedsAttention: pick(
          `Nitrogen (${nVal} kg/ha) is below ICAR critical floor (180 kg/ha), causing leaf chlorosis and stunted growth.`,
          `ಸಾರಜನಕವು ಕನಿಷ್ಠ ಮಿತಿಗಿಂತ (${nVal} < 180 kg/ha) ತೀರಾ ಕಡಿಮೆಯಿದ್ದು ಎಲೆಗಳು ಹಳದಿಯಾಗುತ್ತವೆ.`,
          `नाइट्रोजन (${nVal} kg/ha) ICAR न्यूनतम सीमा (< 180 kg/ha) से नीचे है, जिससे पत्तियां पीली पड़ती हैं।`
        ),
        correctiveAction: pick(
          'Apply Neem-Coated Urea in 3-4 split doses along with 2 tonnes/acre well-rotted FYM.',
          'ಬೇವಿನ ಲೇಪಿತ ಯೂರಿಯಾವನ್ನು 3 - 4 ಕಂತುಗಳಲ್ಲಿ ಮತ್ತು ಎಕರೆಗೆ 2 ಟನ್ ಕೊಟ್ಟಿಗೆ ಗೊಬ್ಬರ ನೀಡಿ.',
          'नीम कोटेड यूरिया 3-4 विभाजित खुराकों में दें तथा 2 टन/एकड़ सड़ी गोबर खाद मिलाएं।'
        )
      });
    } else if (nVal > SOIL_CRITICAL_THRESHOLDS.nitrogen.criticalHigh) {
      alerts.push({
        id: 'n_critical_high',
        parameter: 'nitrogen',
        parameterName: pick('Available Nitrogen (N)', 'ಲಭ್ಯವಿರುವ ಸಾರಜನಕ (N)', 'उपलब्ध नाइट्रोजन (N)'),
        value: nVal,
        unit: 'kg/ha',
        severity: 'warning',
        badge: pick('Excess Nitrogen Hazard', 'ಅತಿಯಾದ ಸಾರಜನಕ', 'अधिक नाइट्रोजन खतरा'),
        title: pick(
          `Critical Nutrient Alert: Excess Nitrogen Level (${nVal} kg/ha)`,
          `ಪೋಷಕಾಂಶಗಳ ಎಚ್ಚರಿಕೆ: ಅತಿಯಾದ ಸಾರಜನಕ ಮಟ್ಟ (${nVal} kg/ha)`,
          `पोषक तत्व चेतावनी: नाइट्रोजन की अधिकता (${nVal} kg/ha)`
        ),
        whyNeedsAttention: pick(
          `Excessive nitrogen (${nVal} kg/ha > 600 kg/ha) induces lodging, delayed maturity, and high pest susceptibility.`,
          `ಅತಿಯಾದ ಸಾರಜನಕದಿಂದ ಗಿಡಗಳು ನೆಲಕ್ಕುರುಳುತ್ತವೆ ಮತ್ತು ಕೀಟ-ರೋಗ ಬಾಧೆ ಹೆಚ್ಚಾಗುತ್ತದೆ.`,
          `अधिक नाइट्रोजन (${nVal} > 600 kg/ha) से फसल गिरने और कीट-रोग का खतरा बढ़ता है।`
        ),
        correctiveAction: pick(
          'Withhold urea top-dressing; apply MOP to strengthen stalks and spray 0:52:34 + Boron.',
          'ಯೂರಿಯಾ ನೀಡುವುದನ್ನು ನಿಲ್ಲಿಸಿ; ಕಾಂಡ ಗಟ್ಟಿಗೊಳ್ಳಲು MOP ನೀಡಿ ಮತ್ತು 0:52:34 ಸಿಂಪಡಿಸಿ.',
          'अतिरिक्त यूरिया रोकें और पोटाश (MOP) एवं 0:52:34 का छिड़काव करें।'
        )
      });
    }
  }

  if (!isNaN(pVal)) {
    if (pVal < SOIL_CRITICAL_THRESHOLDS.phosphorus.criticalLow) {
      alerts.push({
        id: 'p_critical_low',
        parameter: 'phosphorus',
        parameterName: pick('Available Phosphorus (P)', 'ಲಭ್ಯವಿರುವ ರಂಜಕ (P)', 'उपलब्ध फास्फोरस (P)'),
        value: pVal,
        unit: 'kg/ha',
        severity: 'critical',
        badge: pick('Severe Phosphorus Starvation', 'ತೀವ್ರ ಕೊರತೆ', 'गंभीर फास्फोरस कमी'),
        title: pick(
          `Critical Nutrient Alert: Severe Phosphorus Deficiency (${pVal} kg/ha)`,
          `ಪೋಷಕಾಂಶಗಳ ಕೊರತೆ ಎಚ್ಚರಿಕೆ: ರಂಜಕದ ತೀವ್ರ ಕೊರತೆ (${pVal} kg/ha)`,
          `गंभीर पोषक तत्व अलर्ट: फास्फोरस की भारी कमी (${pVal} kg/ha)`
        ),
        whyNeedsAttention: pick(
          `Phosphorus (${pVal} kg/ha < 10 kg/ha) severely limits root branching, ATP energy transfer, and grain filling.`,
          `ರಂಜಕದ ಕೊರತೆಯಿಂದ (${pVal} < 10 kg/ha) ಬೇರುಗಳ ಬೆಳವಣಿಗೆ ಕುಂಠಿತಗೊಂಡು ಕಾಳು ಸರಿಯಾಗಿ ತುಂಬುವುದಿಲ್ಲ.`,
          `फास्फोरस (${pVal} < 10 kg/ha) की कमी से जड़ विकास रुक जाता है।`
        ),
        correctiveAction: pick(
          'Apply SSP @ 100-120 kg/acre in the root zone with PSB bio-fertilizer.',
          'ಬಿತ್ತನೆ ವೇಳೆ ಎಕರೆಗೆ 100 - 120 ಕೆಜಿ SSP ಹಾಗೂ PSB ಜೈವಿಕ ಗೊಬ್ಬರ ನೀಡಿ.',
          'बुवाई के समय जड़ क्षेत्र में 100-120 किग्रा/एकड़ SSP एवं PSB डालें।'
        )
      });
    } else if (pVal > SOIL_CRITICAL_THRESHOLDS.phosphorus.criticalHigh) {
      alerts.push({
        id: 'p_critical_high',
        parameter: 'phosphorus',
        parameterName: pick('Available Phosphorus (P)', 'ಲಭ್ಯವಿರುವ ರಂಜಕ (P)', 'उपलब्ध फास्फोरस (P)'),
        value: pVal,
        unit: 'kg/ha',
        severity: 'warning',
        badge: pick('Excess Phosphorus Hazard', 'ಅಧಿಕ ರಂಜಕ', 'अधिक फास्फोरस खतरा'),
        title: pick(
          `Nutrient Warning: Excess Phosphorus Reserves (${pVal} kg/ha)`,
          `ಪೋಷಕಾಂಶಗಳ ಎಚ್ಚರಿಕೆ: ಅಧಿಕ ರಂಜಕದ ಸಂಗ್ರಹ (${pVal} kg/ha)`,
          `पोषक तत्व चेतावनी: फास्फोरस की अधिकता (${pVal} kg/ha)`
        ),
        whyNeedsAttention: pick(
          `Excess phosphorus (${pVal} > 75 kg/ha) precipitates Zinc and Iron into unavailable soil compounds.`,
          `ಅತಿಯಾದ ರಂಜಕವು ಸತು ಮತ್ತು ಕಬ್ಬಿಣದ ಲಭ್ಯತೆಯನ್ನು ತಡೆಯುತ್ತದೆ.`,
          `अधिक फास्फोरस (${pVal} > 75 kg/ha) जिंक और आयरन की उपलब्धता अवरुद्ध करता है।`
        ),
        correctiveAction: pick(
          'Skip phosphatic fertilizers this season and spray 0.5% Zinc Sulphate.',
          'ಈ ಹಂಗಾಮಿಗೆ DAP/SSP ನಿಲ್ಲಿಸಿ ಮತ್ತು 0.5% ಸತುವಿನ ಸಲ್ಫೇಟ್ ಸಿಂಪಡಿಸಿ.',
          'इस सीजन DAP/SSP रोकें और 0.5% जिंक सल्फेट का छिड़काव करें।'
        )
      });
    }
  }

  if (!isNaN(kVal)) {
    if (kVal < SOIL_CRITICAL_THRESHOLDS.potassium.criticalLow) {
      alerts.push({
        id: 'k_critical_low',
        parameter: 'potassium',
        parameterName: pick('Available Potassium (K)', 'ಲಭ್ಯವಿರುವ ಪೊಟ್ಯಾಷ್ (K)', 'उपलब्ध पोटाश (K)'),
        value: kVal,
        unit: 'kg/ha',
        severity: 'critical',
        badge: pick('Severe Potassium Deficiency', 'ತೀವ್ರ ಕೊರತೆ', 'गंभीर पोटाश कमी'),
        title: pick(
          `Critical Nutrient Alert: Severe Potassium Deficiency (${kVal} kg/ha)`,
          `ಪೋಷಕಾಂಶಗಳ ಕೊರತೆ ಎಚ್ಚರಿಕೆ: ಪೊಟ್ಯಾಷ್ ತೀವ್ರ ಕೊರತೆ (${kVal} kg/ha)`,
          `गंभीर पोषक तत्व अलर्ट: पोटाश की भारी कमी (${kVal} kg/ha)`
        ),
        whyNeedsAttention: pick(
          `Potassium (${kVal} kg/ha < 100 kg/ha) weakens stomatal water control, disease resistance, and grain weight.`,
          `ಪೊಟ್ಯಾಷ್ ಕೊರತೆಯಿಂದ (${kVal} < 100 kg/ha) ಬರ ಸಹಿಷ್ಣುತೆ ಮತ್ತು ರೋಗ ನಿರೋಧಕ ಶಕ್ತಿ ಕುಸಿಯುತ್ತದೆ.`,
          `पोटाश (${kVal} < 100 kg/ha) की कमी से पत्तियां झुलसती हैं और रोग प्रतिरोधकता घटती है।`
        ),
        correctiveAction: pick(
          'Apply MOP @ 40-50 kg/acre in two splits.',
          'ಪ್ರತಿ ಎಕರೆಗೆ 40 - 50 ಕೆಜಿ MOP ಅನ್ನು 2 ಕಂತುಗಳಲ್ಲಿ ನೀಡಿ.',
          'प्रति एकड़ 40-50 किग्रा MOP दो विभाजित खुराकों में दें।'
        )
      });
    } else if (kVal > SOIL_CRITICAL_THRESHOLDS.potassium.criticalHigh) {
      alerts.push({
        id: 'k_critical_high',
        parameter: 'potassium',
        parameterName: pick('Available Potassium (K)', 'ಲಭ್ಯವಿರುವ ಪೊಟ್ಯಾಷ್ (K)', 'उपलब्ध पोटाश (K)'),
        value: kVal,
        unit: 'kg/ha',
        severity: 'warning',
        badge: pick('Excess Potassium Hazard', 'ಅಧಿಕ ಪೊಟ್ಯಾಷ್', 'अधिक पोटाश खतरा'),
        title: pick(
          `Nutrient Warning: High Potassium Level (${kVal} kg/ha)`,
          `ಪೋಷಕಾಂಶಗಳ ಎಚ್ಚರಿಕೆ: ಹೆಚ್ಚಿನ ಪೊಟ್ಯಾಷ್ ಮಟ್ಟ (${kVal} kg/ha)`,
          `पोषक तत्व चेतावनी: पोटाश की अधिकता (${kVal} kg/ha)`
        ),
        whyNeedsAttention: pick(
          `High potassium (${kVal} > 400 kg/ha) antagonizes Calcium and Magnesium uptake.`,
          `ಅಧಿಕ ಪೊಟ್ಯಾಷ್ ಮಣ್ಣಿನಲ್ಲಿ ಮೆಗ್ನೀಸಿಯಮ್ ಮತ್ತು ಕ್ಯಾಲ್ಸಿಯಂ ಹೀರಿಕೊಳ್ಳುವಿಕೆಯನ್ನು ತಡೆಯುತ್ತದೆ.`,
          `अधिक पोटाश कैल्शियम और मैग्नीशियम के अवशोषण को रोकता है।`
        ),
        correctiveAction: pick(
          'Omit potassium applications this season; foliar spray Calcium/Magnesium if deficiency appears.',
          'ಪ್ರಸ್ತುತ ಬೆಳೆಗೆ ಪೊಟ್ಯಾಷ್ ನಿಲ್ಲಿಸಿ; ಅಗತ್ಯವಿದ್ದರೆ ಕ್ಯಾಲ್ಸಿಯಂ/ಮೆಗ್ನೀಸಿಯಮ್ ಸಿಂಪಡಿಸಿ.',
          'इस फसल चक्र में पोटाश रोकें और आवश्यकतानुसार कैल्शियम/मैग्नीशियम छिड़कें।'
        )
      });
    }
  }

  if (!isNaN(ocVal) && ocVal < SOIL_CRITICAL_THRESHOLDS.organicCarbon.criticalLow) {
    alerts.push({
      id: 'oc_critical_low',
      parameter: 'organicCarbon',
      parameterName: pick('Organic Carbon (OC)', 'ಸಾವಯವ ಇಂಗಾಲ (OC)', 'जैविक कार्बन (OC)'),
      value: ocVal,
      unit: '%',
      severity: 'critical',
      badge: pick('Critical Soil Depletion', 'ತೀವ್ರ ಕೊರತೆ', 'गंभीर जैविक कमी'),
      title: pick(
        `Critical Soil Health Alert: Severe Organic Carbon Depletion (${ocVal}%)`,
        `ಮಣ್ಣಿನ ಆರೋಗ್ಯ ತೀವ್ರ ಎಚ್ಚರಿಕೆ: ಸಾವಯವ ಇಂಗಾಲದ ತೀವ್ರ ಕೊರತೆ (${ocVal}%)`,
        `गंभीर मिट्टी स्वास्थ्य अलर्ट: जैविक कार्बन की भारी कमी (${ocVal}%)`
      ),
      whyNeedsAttention: pick(
        `Organic carbon (${ocVal}% < 0.40%) severely reduces microbial activity and moisture retention.`,
        `ಸಾವಯವ ಇಂಗಾಲ ಕಡಿಮೆಯಿದ್ದು (${ocVal}% < 0.40%) ನೀರು ಹಿಡಿದಿಟ್ಟುಕೊಳ್ಳುವ ಸಾಮರ್ಥ್ಯ ಕುಸಿಯುತ್ತದೆ.`,
        `जैविक कार्बन (${ocVal}% < 0.40%) कम होने से मिट्टी की जलधारण क्षमता घटती है।`
      ),
      correctiveAction: pick(
        'Incorporate 3-4 tonnes/acre well-rotted FYM or 1.5 tonnes Vermicompost + Dhaincha green manure.',
        'ಎಕರೆಗೆ 3 - 4 ಟನ್ ಕೊಟ್ಟಿಗೆ ಗೊಬ್ಬರ ಅಥವಾ 1.5 ಟನ್ ಎರೆಹುಳು ಗೊಬ್ಬರ ಸೇರಿಸಿ.',
        'प्रति एकड़ 3-4 टन सड़ी गोबर खाद या 1.5 टन वर्मीकम्पोस्ट मिलाएं।'
      )
    });
  }

  if (!isNaN(moistureVal)) {
    if (moistureVal < SOIL_CRITICAL_THRESHOLDS.soilMoisture.criticalLow) {
      alerts.push({
        id: 'moisture_critical_drought',
        parameter: 'soilMoisture',
        parameterName: pick('Soil Moisture', 'ಮಣ್ಣಿನ ತೇವಾಂಶ', 'मिट्टी की नमी'),
        value: moistureVal,
        unit: '%',
        severity: 'critical',
        badge: pick('Acute Moisture Deficit', 'ತೀವ್ರ ಬರ', 'अत्यंत सूखा'),
        title: pick(
          `Critical Moisture Alert: Severe Soil Moisture Deficit (${moistureVal}%)`,
          `ತೇವಾಂಶ ತೀವ್ರ ಎಚ್ಚರಿಕೆ: ತೀವ್ರ ಮಣ್ಣಿನ ತೇವಾಂಶ ಕೊರತೆ (${moistureVal}%)`,
          `गंभीर नमी अलर्ट: मिट्टी में भारी नमी की कमी (${moistureVal}%)`
        ),
        whyNeedsAttention: pick(
          `Soil moisture (${moistureVal}%) is approaching permanent wilting point.`,
          `ಮಣ್ಣಿನ ತೇವಾಂಶವು ${moistureVal}% ಕ್ಕೆ ಇಳಿದಿದ್ದು ಬೆಳೆ ಬಾಡುವ ಹಂತದಲ್ಲಿದೆ.`,
          `मिट्टी की नमी (${moistureVal}%) मुरझान बिंदु के करीब है।`
        ),
        correctiveAction: pick(
          'Initiate light irrigation immediately and apply organic mulching around roots.',
          'ತಕ್ಷಣವೇ ಲಘು ನೀರಾವರಿ ನೀಡಿ ಮತ್ತು ಬೆಳೆ ತ್ಯಾಜ್ಯಗಳ ಹೊದಿಕೆ (Mulching) ಹಾಕಿ.',
          'तुरंत हल्की सिंचाई करें और पलवार (मल्चिंग) अपनाएं।'
        )
      });
    } else if (moistureVal >= SOIL_CRITICAL_THRESHOLDS.soilMoisture.criticalHigh) {
      alerts.push({
        id: 'moisture_critical_waterlogged',
        parameter: 'soilMoisture',
        parameterName: pick('Soil Moisture', 'ಮಣ್ಣಿನ ತೇವಾಂಶ', 'मिट्टी की नमी'),
        value: moistureVal,
        unit: '%',
        severity: 'warning',
        badge: pick('Waterlogging Hazard', 'ಅತಿಯಾದ ನೀರು', 'जलभराव खतरा'),
        title: pick(
          `Critical Moisture Alert: Waterlogged Soil (${moistureVal}%)`,
          `ತೇವಾಂಶ ಎಚ್ಚರಿಕೆ: ಅತಿಯಾದ ನೀರಿನ ಸಂಗ್ರಹ (${moistureVal}%)`,
          `गंभीर नमी अलर्ट: खेत में जलभराव (${moistureVal}%)`
        ),
        whyNeedsAttention: pick(
          `Soil saturation (${moistureVal}%) displaces root oxygen and accelerates fungal root rot.`,
          `ಮಣ್ಣಿನಲ್ಲಿ ಅತಿಯಾದ ನೀರು ನಿಂತಿದ್ದು ಬೇರುಗಳಿಗೆ ಆಮ್ಲಜನಕದ ಕೊರತೆ ಉಂಟಾಗುತ್ತದೆ.`,
          `मिट्टी में जलभराव (${moistureVal}%) से जड़ सड़न रोग का खतरा बढ़ता है।`
        ),
        correctiveAction: pick(
          'Open drainage trenches immediately and suspend irrigation.',
          'ತಕ್ಷಣ ಬಸಿಗಾಲುವೆಗಳನ್ನು ತೆರೆದು ನೀರನ್ನು ಹೊರಹಾಕಿ ಮತ್ತು ನೀರಾವರಿ ನಿಲ್ಲಿಸಿ.',
          'जल निकासी नालियां खोलें और सिंचाई तुरंत रोक दें।'
        )
      });
    }
  }

  const criticalCount = alerts.filter(a => a.severity === 'critical').length;
  const warningCount = alerts.filter(a => a.severity === 'warning').length;
  const totalAlerts = alerts.length;
  const hasCriticalAlert = totalAlerts > 0;
  const signature = alerts.length > 0
    ? alerts.map(a => `${a.id}:${a.value}`).sort().join(';')
    : 'none';

  return {
    alerts,
    criticalCount,
    warningCount,
    totalAlerts,
    hasCriticalAlert,
    signature
  };
}
