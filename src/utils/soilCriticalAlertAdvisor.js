// Scientifically Validated Soil Critical Alert Engine for AgriSahayak AI
// Analyzes Soil pH, Nitrogen (N), Phosphorus (P), Potassium (K),
// Organic Carbon (OC), Electrical Conductivity (EC / Salinity), and Moisture.
// Strictly adheres to ICAR Soil Health Card benchmarks and agronomic soil science standards.
// Provides pure English ('en') and pure Kannada ('kn') bilingual outputs.

export const SOIL_CRITICAL_THRESHOLDS = {
  ph: {
    criticalAcidic: 5.5,     // < 5.5 is strongly acidic (Al/Mn toxicity, P fixation)
    criticalAlkaline: 8.5    // >= 8.5 is strongly alkaline / sodic (micronutrient lockup, Na dispersion)
  },
  electricalConductivity: {
    criticalSaline: 2.0      // >= 2.0 dS/m causes physiological drought and osmotic burn
  },
  nitrogen: {
    criticalLow: 180,        // < 180 kg/ha is severe chlorosis & starvation (ICAR Low < 280)
    criticalHigh: 600        // > 600 kg/ha causes vegetative rankness, lodging & pest surge (ICAR High > 560)
  },
  phosphorus: {
    criticalLow: 10,         // < 10 kg/ha causes stunted root ATP energy and poor tillering (ICAR Low < 23)
    criticalHigh: 75         // > 75 kg/ha locks up Zinc and Iron micronutrients (ICAR High > 56)
  },
  potassium: {
    criticalLow: 100,        // < 100 kg/ha causes marginal scorch & drought collapse (ICAR Low < 130)
    criticalHigh: 400        // > 400 kg/ha antagonizes Calcium and Magnesium uptake (ICAR High > 330)
  },
  organicCarbon: {
    criticalLow: 0.40        // < 0.40% is severe microbial depletion & poor moisture buffering
  },
  soilMoisture: {
    criticalLow: 15,         // < 15% is near permanent wilting point
    criticalHigh: 85         // >= 85% causes anaerobic root asphyxiation & fungal rots
  }
};

// Ready-to-use Presets for verification and quick testing
export const SAMPLE_SOIL_TEST_PRESETS = {
  alkalinePh94: {
    labelEn: '🚨 Critical High pH (9.4 Sodic)',
    labelKn: '🚨 ತೀವ್ರ ಅಧಿಕ pH (9.4 ಕ್ಷಾರೀಯ)',
    labelHi: '🚨 गंभीर उच्च pH (9.4 क्षारीय)',
    soilType: 'black',
    ph: 9.4,
    nitrogen: 250,
    phosphorus: 20,
    potassium: 220,
    organicCarbon: 0.52,
    electricalConductivity: 1.8,
    soilMoisture: 30
  },
  acidicLowNPK: {
    labelEn: '⚠️ Strongly Acidic (pH 4.8) & Low NPK',
    labelKn: '⚠️ ತೀವ್ರ ಆಮ್ಲೀಯ (pH 4.8) & ಕಡಿಮೆ NPK',
    labelHi: '⚠️ अत्यधिक अम्लीय (pH 4.8) व कम NPK',
    soilType: 'laterite',
    ph: 4.8,
    nitrogen: 140,
    phosphorus: 7,
    potassium: 80,
    organicCarbon: 0.35,
    electricalConductivity: 0.4,
    soilMoisture: 22
  },
  highSalinity: {
    labelEn: '⚡ Critical Salinity (EC 3.2 dS/m)',
    labelKn: '⚡ ತೀವ್ರ ಲವಣಾಂಶ (EC 3.2 dS/m)',
    labelHi: '⚡ गंभीर लवणता (EC 3.2 dS/m)',
    soilType: 'alluvial',
    ph: 8.2,
    nitrogen: 260,
    phosphorus: 18,
    potassium: 240,
    organicCarbon: 0.60,
    electricalConductivity: 3.2,
    soilMoisture: 28
  },
  balancedIdeal: {
    labelEn: '✅ Balanced Optimal Soil (pH 6.8)',
    labelKn: '✅ ಸಮತೋಲಿತ ಅತ್ಯುತ್ತಮ ಮಣ್ಣು (pH 6.8)',
    labelHi: '✅ संतुलित उत्तम मिट्टी (pH 6.8)',
    soilType: 'red',
    ph: 6.8,
    nitrogen: 320,
    phosphorus: 22,
    potassium: 210,
    organicCarbon: 0.68,
    electricalConductivity: 0.6,
    soilMoisture: 35
  }
};

/**
 * Evaluates soil test values against validated scientific thresholds
 * and generates actionable critical warnings and recommendations.
 * 
 * @param {object} soilData - Object containing ph, nitrogen, phosphorus, potassium, organicCarbon, electricalConductivity, soilMoisture
 * @param {string} language - 'en' | 'kn'
 * @returns {object} - Alerts array, counts, and deduplication signature
 */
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

  // 1. SOIL pH ALERTS (e.g. pH 9.4 or pH 4.8)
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
          `At pH ${phVal}, soil reaction is strongly alkaline / sodic. Essential micronutrients (Iron, Zinc, Manganese, and Copper) become chemically immobilized and unavailable to roots, causing severe chlorosis. High exchangeable sodium disperses soil colloids, destroying soil pore structure and water infiltration.`,
          `ಮಣ್ಣಿನ pH ${phVal} ಇರುವುದರಿಂದ ಮಣ್ಣು ತೀವ್ರ ಕ್ಷಾರೀಯವಾಗಿದೆ. ಕಬ್ಬಿಣ (Fe), ಸತು (Zn), ಮ್ಯಾಂಗನೀಸ್ (Mn) ಮತ್ತು ತಾಮ್ರ (Cu) ದಂತಹ ಪ್ರಮುಖ ಸೂಕ್ಷ್ಮಾಣು ಪೋಷಕಾಂಶಗಳು ರಾಸಾಯನಿಕವಾಗಿ ಕಟ್ಟಿಹಾಕಲ್ಪಟ್ಟು ಸಸ್ಯಗಳ ಬೇರುಗಳಿಗೆ ಸಿಗುವುದಿಲ್ಲ. ಇದರಿಂದ ಎಲೆಗಳು ತೀವ್ರವಾಗಿ ಹಳದಿಯಾಗುತ್ತವೆ (ಕ್ಲೋರೋಸಿಸ್) ಮತ್ತು ಮಣ್ಣಿನ ಕಣಗಳು ಚದುರಿ ನೀರು ಇಂಗುವಿಕೆ ಸ್ಥಗಿತಗೊಳ್ಳುತ್ತದೆ.`,
          `pH ${phVal} पर मिट्टी अत्यधिक क्षारीय है। लोहा (Fe), जिंक (Zn) और मैंगनीज जैसे सूक्ष्म पोषक तत्व जड़ों को उपलब्ध नहीं हो पाते, जिससे पत्तियों में पीलापन (क्लोरोसिस) और जल निकासी में रुकावट होती है।`
        ),
        correctiveAction: pick(
          `Incorporate Agricultural Gypsum (CaSO4·2H2O) @ 350 - 500 kg/acre to displace excess exchangeable sodium. Excavate deep drainage furrows for leaching salts out of the root zone. Incorporate Dhaincha (Sesbania) green manure and apply foliar sprays of Chelated Zinc (Zn-EDTA) and Ferrous Sulphate (FeSO4) to bypass root lockup.`,
          `ಪ್ರತಿ ಎಕರೆಗೆ 350 - 500 ಕೆಜಿ ಕೃಷಿ ಜಿಪ್ಸಮ್ (CaSO4·2H2O) ಬೆರೆಸಿ ಹೆಚ್ಚುವರಿ ಸೋಡಿಯಂ ಅನ್ನು ತಟಸ್ಥಗೊಳಿಸಿ. ಜಮೀನಿನಲ್ಲಿ ಆಳವಾದ ಬಸಿಗಾಲುವೆಗಳನ್ನು ನಿರ್ಮಿಸಿ ಹೆಚ್ಚುವರಿ ಲವಣಗಳನ್ನು ನೀರಿನ ಮೂಲಕ ಹೊರಹಾಕಿ. ಡೈಂಚಾ (ಸೆಣಬು) ಹಸಿರೆಲೆ ಗೊಬ್ಬರವನ್ನು ಮಣ್ಣಿನಲ್ಲಿ ಮಗುಚಿ ಹಾಕಿ ಮತ್ತು ಎಲೆಗಳ ಮೇಲೆ ಚೇಲೇಟೆಡ್ ಸತು (Zn-EDTA) ಹಾಗೂ ಅನ್ನಭೇದಿ (FeSO4) ಸಿಂಪಡಿಸಿ.`,
          `प्रति एकड़ 350-500 किग्रा कृषि जिप्सम मिलाएं, खेत में जल निकासी नालियां बनाएं, ढैंचा की हरी खाद पलटें तथा पत्तियों पर चिलेटेड जिंक (Zn-EDTA) और फेरस सल्फेट का छिड़काव करें।`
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
          `Soil pH ${phVal} is dangerously acidic. Toxic soluble Aluminum (Al³⁺) and Manganese (Mn²⁺) stunt and burn root tips, while phosphorus is tightly locked into insoluble forms. Beneficial nitrogen-fixing Rhizobium and nitrifying bacteria cannot survive.`,
          `ಮಣ್ಣಿನ pH ${phVal} ತೀರಾ ಕಡಿಮೆಯಿದೆ. ಈ ಮಟ್ಟದಲ್ಲಿ ಅಲ್ಯೂಮಿನಿಯಂ ಮತ್ತು ಮ್ಯಾಂಗನೀಸ್ ವಿಷತ್ವ ಹೆಚ್ಚಾಗಿ ಬೇರುಗಳು ಸುಡುತ್ತವೆ. ರಂಜಕವು ಮಣ್ಣಿನಲ್ಲಿ ಬಿಗಿಯಾಗಿ ಸ್ಥಿರಗೊಂಡು ಸಸ್ಯಗಳಿಗೆ ಸಿಗುವುದಿಲ್ಲ. ಉಪಯುಕ್ತ ಸಾರಜನಕ ಸ್ಥಿರೀಕರಿಸುವ ಬ್ಯಾಕ್ಟೀರಿಯಾಗಳು ನಾಶವಾಗುತ್ತವೆ.`,
          `मिट्टी का pH ${phVal} अत्यधिक अम्लीय है। इससे एल्यूमीनियम और मैंगनीज विषाक्तता से जड़ें झुलस जाती हैं और फास्फोरस की उपलब्धता रुक जाती है।`
        ),
        correctiveAction: pick(
          `Apply Agricultural Lime (CaCO3) or Dolomite @ 350 - 450 kg/acre broadcasted and incorporated 2-3 weeks prior to planting. Strictly avoid acidifying nitrogen sources such as Ammonium Sulphate.`,
          `ಬಿತ್ತನೆಗೆ 2 - 3 ವಾರಗಳ ಮೊದಲು ಪ್ರತಿ ಎಕರೆಗೆ 350 - 450 ಕೆಜಿ ಕೃಷಿ ಸುಣ್ಣ (CaCO3) ಅಥವಾ ಡಾಲಮೈಟ್ ಅನ್ನು ಮಣ್ಣಿನಲ್ಲಿ ಚೆನ್ನಾಗಿ ಬೆರೆಸಿ. ಅಮೋನಿಯಂ ಸಲ್ಫೇಟ್‌ನಂತಹ ಆಮ್ಲೀಯ ಗೊಬ್ಬರಗಳನ್ನು ಸಂಪೂರ್ಣವಾಗಿ ತ್ಯಜಿಸಿ.`,
          `बुवाई से 2-3 सप्ताह पहले प्रति एकड़ 350-450 किग्रा कृषि चूना (CaCO3) या डोलोमाइट मिट्टी में मिलाएं। अमोनियम सल्फेट जैसे अम्लीय उर्वरकों से बचें।`
        )
      });
    }
  }

  // 2. ELECTRICAL CONDUCTIVITY (EC / SALINITY) ALERTS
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
        `High soil salinity (${ecVal} dS/m > 2.0 dS/m) exerts acute osmotic pressure. Roots cannot extract water despite moist soil ("physiological drought"). Triggers leaf tip scorch, rapid plant wilting, and sharp yield losses in sensitive vegetables and pulses.`,
        `ಮಣ್ಣಿನಲ್ಲಿ ಹೆಚ್ಚಿನ ಲವಣಾಂಶವಿದ್ದು (${ecVal} dS/m > 2.0 dS/m), ಆಸ್ಮೋಟಿಕ್ ಒತ್ತಡದಿಂದಾಗಿ ಮಣ್ಣಿನಲ್ಲಿ ನೀರಿದ್ದರೂ ಬೇರುಗಳು ನೀರನ್ನು ಹೀರಿಕೊಳ್ಳಲು ಸಾಧ್ಯವಾಗುವುದಿಲ್ಲ ("ಶಾರೀರಿಕ ಬರ"). ಎಲೆಗಳ ಅಂಚುಗಳು ಕಪ್ಪಾಗಿ ಸುಡುತ್ತವೆ ಮತ್ತು ತರಕಾರಿ/ದ್ವಿದಳ ಧಾನ್ಯಗಳು ಬಾಡಿ ಒಣಗುತ್ತವೆ.`,
        `उच्च लवणता (${ecVal} dS/m >= 2.0 dS/m) के कारण जड़ें नमी होने पर भी पानी नहीं सोख पातीं और पत्तियों के किनारे झुलस जाते हैं।`
      ),
      correctiveAction: pick(
        `Flood and flush the root zone using good quality irrigation water connected to open drainage furrows. Avoid fertilizers with high salt indices (such as standard MOP) and cultivate salt-tolerant crops like barley, cotton, or beetroot.`,
        `ಉತ್ತಮ ಗುಣಮಟ್ಟದ ಶುದ್ಧ ನೀರನ್ನು ಹೊಲದಲ್ಲಿ ನಿಲ್ಲಿಸಿ ಬಸಿಗಾಲುವೆಗಳ ಮೂಲಕ ಹೆಚ್ಚುವರಿ ಉಪ್ಪಿನಂಶವನ್ನು ಹೊರಹಾಕಿ. ಕ್ಲೋರೈಡ್ ಮತ್ತು ಲವಣಯುಕ್ತ ರಾಸಾಯನಿಕ ಗೊಬ್ಬರಗಳನ್ನು ತಪ್ಪಿಸಿ.`,
        `अच्छी गुणवत्ता वाले ताजे पानी से खेत में लीचिंग (धुलाई) करें और जल निकासी नालियों से अतिरिक्त लवण बाहर निकालें।`
      )
    });
  }

  // 3. NITROGEN (N) ALERTS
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
          `Nitrogen level (${nVal} kg/ha) is critically depressed below the ICAR critical floor (180 kg/ha; optimal 280-560 kg/ha). Causes severe chlorosis (pale yellowing) of older foliage, stunted vegetative biomass, and severe yield reduction.`,
          `ಸಾರಜನಕವು ಕನಿಷ್ಠ ಮಿತಿಗಿಂತ (${nVal} kg/ha < 180 kg/ha) ತೀರಾ ಕಡಿಮೆಯಿದೆ. ಕ್ಲೋರೋಫಿಲ್ ಕೊರತೆಯಿಂದ ಕೆಳಭಾಗದ ಎಲೆಗಳು ಹಳದಿಯಾಗುತ್ತವೆ, ಸಸಿಗಳ ಬೆಳವಣಿಗೆ ಸ್ಥಗಿತಗೊಳ್ಳುತ್ತದೆ ಮತ್ತು ತೆನೆ/ಕಾಳು ಕಟ್ಟುವಿಕೆ ಕುಸಿಯುತ್ತದೆ.`,
          `नाइट्रोजन (${nVal} kg/ha) ICAR न्यूनतम सीमा (< 180 kg/ha) से काफी नीचे है, जिससे पुरानी पत्तियां पीली पड़ती हैं और उपज घटती है।`
        ),
        correctiveAction: pick(
          `Apply Neem-Coated Urea in 3-4 calibrated split doses synchronized with vegetative milestones. Supplement with 2 tonnes/acre of well-composted Farmyard Manure to rebuild the nitrogen reserve.`,
          `ಬೇವಿನ ಲೇಪಿತ ಯೂರಿಯಾವನ್ನು ಸಸ್ಯ ಬೆಳವಣಿಗೆಯ ಹಂತಗಳಲ್ಲಿ 3 - 4 ಕಂತುಗಳಲ್ಲಿ (ಬಿತ್ತನೆ, ಸಸಿ ಒಡೆಯುವ ಮತ್ತು ತೆನೆ ಬರುವ ಹಂತಗಳಲ್ಲಿ) ನೀಡಿ. ಎಕರೆಗೆ 2 ಟನ್ ಕಳಿತ ಕೊಟ್ಟಿಗೆ ಗೊಬ್ಬರ ಸೇರಿಸಿ.`,
          `नीम कोटेड यूरिया को 3-4 विभाजित खुराकों में दें तथा प्रति एकड़ 2 टन सड़ी गोबर की खाद (FYM) मिलाएं।`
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
          `Excessive nitrogen (${nVal} kg/ha > 600 kg/ha critical ceiling) triggers rampant vegetative vigor, weakens stalk cell walls causing lodging under wind/rain, delays maturity, induces flower abortion, and escalates susceptibility to fungal blast and sucking pests.`,
          `ಅತಿಯಾದ ಸಾರಜನಕದಿಂದ ಬೆಳೆಯು ಕೇವಲ ಮೃದುವಾದ ಎಲೆ-ರೆಂಬೆಗಳಾಗಿ ಬೆಳೆಯುತ್ತದೆ. ಹೂವು ಮತ್ತು ಕಾಯಿಗಳು ಉದುರುತ್ತವೆ, ಗಾಳಿ-ಮಳೆಗೆ ಗಿಡಗಳು ನೆಲಕ್ಕುರುಳುತ್ತವೆ (Lodging) ಮತ್ತು ಬೆಂಕಿ ರೋಗ (Blast) ಹಾಗೂ ರಸಹೀರುವ ಕೀಟಗಳ ಬಾಧೆ ತೀವ್ರಗೊಳ್ಳುತ್ತದೆ.`,
          `अधिक नाइट्रोजन (${nVal} kg/ha > 600 kg/ha) से फसल गिरने (लॉजिंग), फूल झड़ने और कीट-रोग प्रकोप का खतरा बढ़ता है।`
        ),
        correctiveAction: pick(
          `Withhold all synthetic urea or nitrogenous top-dressing. Apply Potassium (MOP) to thicken and strengthen cell walls, and foliar spray 0:52:34 with Boron to reorient plant energy into flowering and grain/fruit development.`,
          `ಯಾವುದೇ ಯೂರಿಯಾ ಅಥವಾ ಸಾರಜನಕ ಗೊಬ್ಬರ ನೀಡುವುದನ್ನು ತಕ್ಷಣ ನಿಲ್ಲಿಸಿ. ಕಾಂಡ ಗಟ್ಟಿಗೊಳ್ಳಲು ಅಗತ್ಯ ಪ್ರಮಾಣದ ಪೊಟ್ಯಾಷ್ (MOP) ನೀಡಿ ಮತ್ತು ಹೂವು ಕಟ್ಟಲು 0:52:34 ಹಾಗೂ ಬೋರಾನ್ ಸಿಂಪಡಿಸಿ.`,
          `अतिरिक्त यूरिया देना तुरंत रोकें। तने को मजबूत करने के लिए पोटाश (MOP) दें और 0:52:34 + बोरॉन का पर्णीय छिड़काव करें।`
        )
      });
    }
  }

  // 4. PHOSPHORUS (P) ALERTS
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
          `Phosphorus (${pVal} kg/ha) is critically below the ICAR threshold (10 kg/ha critical floor; optimal 23-56 kg/ha). Paralyzes cellular ATP energy exchange, causing severely stunted root branching, delayed flowering, purple tinting on older leaves, and hollow/shriveled grains.`,
          `ರಂಜಕದ ಕೊರತೆಯಿಂದ (${pVal} kg/ha < 10 kg/ha) ಬೇರುಗಳ ಬೆಳವಣಿಗೆ ಕುಂಠಿತಗೊಂಡು ಸಸ್ಯಗಳಿಗೆ ಶಕ್ತಿ ವರ್ಗಾವಣೆ (ATP) ಸ್ಥಗಿತಗೊಳ್ಳುತ್ತದೆ. ಎಲೆಗಳು ನೇರಳೆ-ಕಂದು ಬಣ್ಣಕ್ಕೆ ತಿರುಗುತ್ತವೆ ಮತ್ತು ಕಾಳುಗಳು ಸರಿಯಾಗಿ ತುಂಬುವುದಿಲ್ಲ.`,
          `फास्फोरस (${pVal} kg/ha < 10 kg/ha) की कमी से जड़ विकास रुक जाता है और पत्तियों पर बैंगनी रंग दिखने लगता है।`
        ),
        correctiveAction: pick(
          `Apply Single Super Phosphate (SSP) @ 100-120 kg/acre as basal band placement directly in the root zone depth. Coat seeds or drench soil with Phosphate Solubilizing Bacteria (PSB) bio-inoculant.`,
          `ಬಿತ್ತನೆ ಸಮಯದಲ್ಲಿ ಪ್ರತಿ ಎಕರೆಗೆ 100 - 120 ಕೆಜಿ ಸಿಂಗಲ್ ಸೂಪರ್ ಫಾಸ್ಫೇಟ್ (SSP) ಅನ್ನು ಬೇರಿನ ವಲಯದಲ್ಲಿ ನೀಡಿ ಮತ್ತು ರಂಜಕ ಕರಗಿಸುವ ಜೈವಿಕ ಗೊಬ್ಬರ (PSB) ಬೆರೆಸಿ.`,
          `बुवाई के समय जड़ क्षेत्र में 100-120 किग्रा/एकड़ सिंगल सुपर फॉस्फेट (SSP) और पीएसबी (PSB) जैव उर्वरक डालें।`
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
          `Excessive soil phosphorus (${pVal} kg/ha > 75 kg/ha) chemically binds Zinc and Iron into insoluble phosphate precipitates, inducing severe interveinal micronutrient chlorosis and stunted shoot tips.`,
          `ಅತಿಯಾದ ರಂಜಕವು (${pVal} kg/ha > 75 kg/ha) ಮಣ್ಣಿನಲ್ಲಿರುವ ಸತು (Zinc) ಮತ್ತು ಕಬ್ಬಿಣ (Iron) ಸೂಕ್ಷ್ಮ ಪೋಷಕಾಂಶಗಳೊಂದಿಗೆ ಬೆರೆತು ಅವನ್ನು ಕರಗದ ರೂಪಕ್ಕೆ ತಿರುಗಿಸುತ್ತದೆ, ಇದರಿಂದ ಸಸ್ಯಗಳಲ್ಲಿ ತೀವ್ರ ಸತುವಿನ ಕೊರತೆ ಉಂಟಾಗುತ್ತದೆ.`,
          `अत्यधिक फास्फोरस (${pVal} kg/ha > 75 kg/ha) मिट्टी में जिंक और आयरन की उपलब्धता को अवरुद्ध कर देता है।`
        ),
        correctiveAction: pick(
          `Withhold basal and foliar phosphatic fertilizers (DAP, SSP, 19:19:19). Apply foliar sprays of 0.5% Zinc Sulphate and 0.5% Ferrous Sulphate to supply micronutrients directly to leaves.`,
          `ಪ್ರಸ್ತುತ ಹಂಗಾಮಿಗೆ ರಂಜಕ ಗೊಬ್ಬರಗಳನ್ನು (DAP/SSP) ಸಂಪೂರ್ಣವಾಗಿ ತ್ಯಜಿಸಿ. ಸೂಕ್ಷ್ಮ ಪೋಷಕಾಂಶಗಳ ಕೊರತೆ ತಡೆಯಲು ಸತುವಿನ ಸಲ್ಫೇಟ್ (0.5%) ಸಿಂಪಡಿಸಿ.`,
          `इस फसल चक्र में DAP/SSP का प्रयोग रोकें और 0.5% जिंक सल्फेट का पर्णीय छिड़काव करें।`
        )
      });
    }
  }

  // 5. POTASSIUM (K) ALERTS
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
          `Potassium (${kVal} kg/ha) is critically deficient (< 100 kg/ha). Causes marginal leaf scorch, collapses plant stomatal water regulation, destroys drought tolerance, and leaves crops vulnerable to fungal infections and lodging.`,
          `ಪೊಟ್ಯಾಷ್ ತೀರಾ ಕಡಿಮೆಯಿದೆ (${kVal} kg/ha < 100 kg/ha). ಎಲೆಗಳ ಅಂಚುಗಳು ಬೆಂಕಿಯಲ್ಲಿ ಸುಟ್ಟಂತಾಗಿ ಒಣಗುತ್ತವೆ (Marginal Scorch), ಗಿಡಗಳ ಬರ ಸಹಿಷ್ಣುತೆ ಮತ್ತು ರೋಗ ನಿರೋಧಕ ಶಕ್ತಿ ಕುಸಿಯುತ್ತದೆ ಮತ್ತು ಕಾಳುಗಳು ತೂಕವಿಲ್ಲದೆ ಜೊಳ್ಳಾಗುತ್ತವೆ.`,
          `पोटाश (${kVal} kg/ha < 100 kg/ha) की कमी से पत्तियों के किनारे झुलस जाते हैं और सूखा व रोग सहनशीलता कम हो जाती है।`
        ),
        correctiveAction: pick(
          `Apply Muriate of Potash (MOP) @ 40-50 kg/acre in two split doses (basal and rapid vegetative growth) to restore osmotic immunity and grain/fruit bulking capacity.`,
          `ಪ್ರತಿ ಎಕರೆಗೆ 40 - 50 ಕೆಜಿ ಮ್ಯೂರಿಯೇಟ್ ಆಫ್ ಪೊಟ್ಯಾಷ್ (MOP) ಅನ್ನು 2 ಕಂತುಗಳಲ್ಲಿ (ಬಿತ್ತನೆ ಮತ್ತು ಸಸ್ಯ ಬೆಳವಣಿಗೆ ಹಂತಗಳಲ್ಲಿ) ನೀಡಿ.`,
          `प्रति एकड़ 40-50 किग्रा म्यूरेट ऑफ पोटाश (MOP) दो विभाजित खुराकों में दें।`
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
          `High exchangeable potassium antagonistic competition suppresses root uptake of Magnesium (Mg²⁺) and Calcium (Ca²⁺), triggering blossom-end rot in solanaceous crops and interveinal chlorosis.`,
          `ಅಧಿಕ ಪೊಟ್ಯಾಷ್ ಮಣ್ಣಿನಲ್ಲಿ ಮೆಗ್ನೀಸಿಯಮ್ (Mg) ಮತ್ತು ಕ್ಯಾಲ್ಸಿಯಂ (Ca) ಹೀರಿಕೊಳ್ಳುವಿಕೆಯನ್ನು ತಡೆಯುತ್ತದೆ, ಇದರಿಂದ ತರಕಾರಿಗಳಲ್ಲಿ ಹಣ್ಣಿನ ಕೊಳೆತ ರೋಗ ಮತ್ತು ಎಲೆಗಳ ನರಗಳು ಹಳದಿಯಾಗುವ ಸಮಸ್ಯೆ ಉಂಟಾಗುತ್ತದೆ.`,
          `अधिक पोटाश कैल्शियम और मैग्नीशियम के अवशोषण को रोकता है, जिससे फलों में सड़न और पत्तियों में पीलापन हो सकता है।`
        ),
        correctiveAction: pick(
          `Omit potassium fertilizers for this crop cycle. Spray foliar Calcium Nitrate or Magnesium Sulphate if interveinal chlorosis or blossom end rot appears on fruits.`,
          `ಪ್ರಸ್ತುತ ಬೆಳೆಗೆ ಪೊಟ್ಯಾಷ್ ಗೊಬ್ಬರ ನೀಡುವುದನ್ನು ನಿಲ್ಲಿಸಿ. ಎಲೆಗಳು ಸುರುಟಿದರೆ ಕ್ಯಾಲ್ಸಿಯಂ ನೈಟ್ರೇಟ್ ಅಥವಾ ಮೆಗ್ನೀಸಿಯಮ್ ಸಲ್ಫೇಟ್ ಸಿಂಪಡಿಸಿ.`,
          `इस फसल चक्र में पोटाश उर्वरक रोकें और आवश्यकतानुसार कैल्शियम नाइट्रेट या मैग्नीशियम सल्फेट का छिड़काव करें।`
        )
      });
    }
  }

  // 6. ORGANIC CARBON (OC) ALERTS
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
        `Organic carbon (${ocVal}% < 0.40%) indicates severely degraded soil biology. The soil has lost microbial biomass, water-holding capacity, and cation retention, causing rapid nutrient leaching and surface crusting.`,
        `ಸಾವಯವ ಇಂಗಾಲವು ಶೇ. ${ocVal}% ಕ್ಕಿಂತ ಕಡಿಮೆಯಿದ್ದು (< 0.40%), ಮಣ್ಣು ಬಂಜರಾಗುವ ಅಪಾಯವಿದೆ. ಮಣ್ಣಿನ ಜೈವಿಕ ಸೂಕ್ಷ್ಮಾಣುಜೀವಿಗಳು ನಶಿಸಿವೆ, ತೇವಾಂಶ ಹಿಡಿದಿಟ್ಟುಕೊಳ್ಳುವ ಸಾಮರ್ಥ್ಯ ಕುಸಿದಿದೆ ಮತ್ತು ಹಾಕಿದ ರಸಗೊಬ್ಬರಗಳು ಬೇಗನೆ ಕೊಚ್ಚಿಹೋಗುತ್ತವೆ.`,
        `जैविक कार्बन (${ocVal}% < 0.40%) कम होने से मिट्टी की जलधारण क्षमता और सूक्ष्मजीव गतिविधि गंभीर रूप से घट जाती है।`
      ),
      correctiveAction: pick(
        `Incorporate 3-4 tonnes/acre well-rotted Farmyard Manure (FYM) or 1.5 tonnes Vermicompost. Sow green manure crops (Dhaincha or Sunhemp) and plow them back into the topsoil after 45 days.`,
        `ಪ್ರತಿ ಎಕರೆಗೆ 3 - 4 ಟನ್ ಚೆನ್ನಾಗಿ ಕಳಿತ ಕೊಟ್ಟಿಗೆ ಗೊಬ್ಬರ (FYM) ಅಥವಾ 1.5 ಟನ್ ಎರೆಹುಳು ಗೊಬ್ಬರ ಸೇರಿಸಿ. ಸೆಣಬು ಅಥವಾ ಡೈಂಚಾ ಹಸಿರೆಲೆ ಗೊಬ್ಬರ ಬೆಳೆದು 45 ದಿನಗಳಲ್ಲಿ ಮಣ್ಣಿನಲ್ಲಿ ಮಗುಚಿ ಹಾಕಿ.`,
        `प्रति एकड़ 3-4 टन सड़ी गोबर खाद या 1.5 टन वर्मीकम्पोस्ट डालें तथा ढैंचा या सनई की हरी खाद उगाकर 45 दिन में खेत में पलट दें।`
      )
    });
  }

  // 7. SOIL MOISTURE ALERTS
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
          `Soil moisture (${moistureVal}%) is approaching the permanent wilting point. Crop roots are undergoing acute desiccation and cellular collapse.`,
          `ಮಣ್ಣಿನ ತೇವಾಂಶವು ${moistureVal}% ಕ್ಕೆ ಇಳಿದಿದ್ದು ಬೆಳೆಗಳು ಶಾಶ್ವತವಾಗಿ ಬಾಡುವ ಹಂತವನ್ನು ತಲುಪಿವೆ (Permanent Wilting Point). ತಕ್ಷಣ ನೀರು ಸಿಗದಿದ್ದರೆ ಬೇರುಗಳು ಒಣಗಿ ಬೆಳೆ ನಾಶವಾಗುತ್ತದೆ.`,
          `मिट्टी की नमी (${moistureVal}%) स्थायी मुरझान बिंदु के करीब है, जिससे फसल की जड़ें सूखने का खतरा है।`
        ),
        correctiveAction: pick(
          `Initiate immediate light irrigation. Mulch root zones with dry straw or crop residues to minimize evaporative loss.`,
          `ತಕ್ಷಣವೇ ಲಘು ನೀರಾವರಿ ಒದಗಿಸಿ. ತೇವಾಂಶ ಆವಿಯಾಗುವುದನ್ನು ತಡೆಯಲು ಬೆಳೆ ತ್ಯಾಜ್ಯಗಳ ಹೊದಿಕೆ (Mulching) ಹಾಕಿ.`,
          `तुरंत हल्की सिंचाई करें और वाष्पीकरण रोकने के लिए फसल अवशेषों से पलवार (मल्चिंग) करें।`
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
          `Soil is saturated (${moistureVal}%), displacing root oxygen pores. Induces anaerobic root asphyxiation, Pythium/Phytophthora root rot pathogens, and nitrogen denitrification loss.`,
          `ಮಣ್ಣಿನಲ್ಲಿ ಅತಿಯಾದ ನೀರು ನಿಂತಿದ್ದು ಬೇರುಗಳಿಗೆ ಆಮ್ಲಜನಕ ಸಿಗದೆ ಉಸಿರುಗಟ್ಟುವಿಕೆ (Root Asphyxiation) ಉಂಟಾಗುತ್ತದೆ ಮತ್ತು ಕೊಳೆ ರೋಗದ ಶಿಲೀಂಧ್ರಗಳು ತೀವ್ರಗೊಳ್ಳುತ್ತವೆ.`,
          `मिट्टी में अत्यधिक पानी (${moistureVal}%) भरने से जड़ों में ऑक्सीजन की कमी और जड़ सड़न रोग का खतरा बढ़ जाता है।`
        ),
        correctiveAction: pick(
          `Dig perimeter drainage trenches to drain standing surface water immediately. Suspend all irrigation until field capacity is restored.`,
          `ಜಮೀನಿನಲ್ಲಿ ತಕ್ಷಣ ಬಸಿಗಾಲುವೆಗಳನ್ನು ತೆರೆದು ನಿಂತ ನೀರನ್ನು ಹೊರಹಾಕಿ. ನೀರು ಬಸಿದುಹೋಗುವವರೆಗೆ ನೀರಾವರಿ ನಿಲ್ಲಿಸಿ.`,
          `खेत में जल निकासी नालियां खोलकर अतिरिक्त पानी तुरंत बाहर निकालें और सिंचाई रोक दें।`
        )
      });
    }
  }

  const criticalCount = alerts.filter(a => a.severity === 'critical').length;
  const warningCount = alerts.filter(a => a.severity === 'warning').length;
  const totalAlerts = alerts.length;
  const hasCriticalAlert = totalAlerts > 0;

  // Stable signature for sound deduplication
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
