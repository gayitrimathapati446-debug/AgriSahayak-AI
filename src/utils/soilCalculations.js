// Pure Client-Side Soil Health Calculation Fallback (decoupled from backend server/)
// Used ONLY for instant initial pre-hydration state and offline fallback when /api/soil/analyze is unreachable.

import { findSoilClassification } from '../data/centralizedSoils';
import { CROPS_DATA } from '../data/centralizedCrops';
import { evaluateSoilCriticalAlerts } from './soilCriticalAlertAdvisor';

export const AGRONOMIC_CROPS = CROPS_DATA;

function parseFinite(val, fallback) {
  if (val === '' || val === null || val === undefined) return fallback;
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

export function calculateSoilHealthClient(input = {}) {
  const phVal = Math.max(0, Math.min(14, Number(parseFinite(input.ph, 6.5).toFixed(2))));
  const nVal = Math.max(0, Math.min(5000, Number(parseFinite(input.nitrogen, 280).toFixed(1))));
  const pVal = Math.max(0, Math.min(1000, Number(parseFinite(input.phosphorus, 23).toFixed(1))));
  const kVal = Math.max(0, Math.min(5000, Number(parseFinite(input.potassium, 190).toFixed(1))));
  const ocVal = Math.max(0, Math.min(15, Number(parseFinite(input.organicCarbon, 0.55).toFixed(2))));
  const ecVal = Math.max(0, Math.min(30, Number(parseFinite(input.electricalConductivity, 0.6).toFixed(2))));
  const moistureVal = Math.max(0, Math.min(100, Number(parseFinite(input.soilMoisture, 35).toFixed(1))));
  const isLabVerified = Boolean(input.isLaboratoryVerified || input.testType === 'laboratory');

  const soilObj = findSoilClassification(input.soilType) || {
    id: 'red',
    nameEn: 'Red Soil',
    nameKn: 'ಕೆಂಪು ಮಣ್ಣು',
    nameHi: 'लाल मिट्टी'
  };

  let phCategory = 'Neutral (Ideal)';
  let phCategoryKn = 'ತಟಸ್ಥ (ಅತ್ಯುತ್ತಮ)';
  let phCategoryHi = 'तटस्थ (उत्तम)';
  let phAdviceEn = 'Soil reaction is balanced (6.5 - 7.5) for broad nutrient uptake.';
  let phAdviceKn = 'ಮಣ್ಣಿನ pH ಸಮತೋಲಿತವಾಗಿದ್ದು ಪೋಷಕಾಂಶಗಳ ಹೀರಿಕೆಗೆ ಉತ್ತಮವಾಗಿದೆ.';
  let phAdviceHi = 'मिट्टी का pH संतुलित (6.5 - 7.5) है; पोषक तत्वों के अवशोषण के लिए उत्तम है।';
  let phScore = 20;

  if (phVal < 5.5) {
    phCategory = 'Strongly Acidic';
    phCategoryKn = 'ತೀವ್ರ ಆಮ್ಲೀಯ';
    phCategoryHi = 'अत्यधिक अम्लीय';
    phAdviceEn = 'Apply Agricultural Lime (CaCO3) @ 350-450 kg/acre to neutralize acidity.';
    phAdviceKn = 'ಆಮ್ಲೀಯತೆ ತಗ್ಗಿಸಲು ಎಕರೆಗೆ 350-450 ಕೆಜಿ ಕೃಷಿ ಸುಣ್ಣ ಬೆರೆಸಿ.';
    phAdviceHi = 'अम्लता कम करने के लिए प्रति एकड़ 350-450 किग्रा कृषि चूना मिलाएं।';
    phScore = 6;
  } else if (phVal < 6.5) {
    phCategory = 'Slightly Acidic';
    phCategoryKn = 'ಸ್ವಲ್ಪ ಆಮ್ಲೀಯ';
    phCategoryHi = 'हल्की अम्लीय';
    phAdviceEn = 'Mildly acidic; apply Dolomite/Lime @ 150-200 kg/acre for sensitive legumes.';
    phAdviceKn = 'ಸ್ವಲ್ಪ ಆಮ್ಲೀಯ; ದ್ವಿದಳ ಧಾನ್ಯಗಳಿಗೆ 150-200 ಕೆಜಿ/ಎಕರೆ ಸುಣ್ಣ ಬಳಸಿ.';
    phAdviceHi = 'हल्की अम्लीय; दलहन फसलों के लिए 150-200 किग्रा/एकड़ चूना मिलाएं।';
    phScore = 16;
  } else if (phVal > 8.4) {
    phCategory = 'Strongly Alkaline / Saline';
    phCategoryKn = 'ತೀವ್ರ ಕ್ಷಾರೀಯ / ಲವಣಯುಕ್ತ';
    phCategoryHi = 'अत्यधिक क्षारीय / ऊसर';
    phAdviceEn = 'Apply Agricultural Gypsum @ 350-500 kg/acre with drainage and green manuring.';
    phAdviceKn = 'ಕ್ಷಾರೀಯತೆ ನಿವಾರಣೆಗೆ ಎಕರೆಗೆ 350-500 ಕೆಜಿ ಜಿಪ್ಸಮ್ ಮತ್ತು ಹಸಿರೆಲೆ ಗೊಬ್ಬರ ಬಳಸಿ.';
    phAdviceHi = 'अधिक क्षारीयता के सुधार हेतु 350-500 किग्रा/एकड़ जिप्सम और हरी खाद मिलाएं।';
    phScore = 5;
  } else if (phVal > 7.5) {
    phCategory = 'Alkaline';
    phCategoryKn = 'ಕ್ಷಾರೀಯ';
    phCategoryHi = 'क्षारीय';
    phAdviceEn = 'Apply Agricultural Gypsum @ 250-300 kg/acre with FYM compost.';
    phAdviceKn = 'ಕ್ಷಾರೀಯತೆ ತಗ್ಗಿಸಲು ಎಕರೆಗೆ 250-300 ಕೆಜಿ ಜಿಪ್ಸಮ್ ಮತ್ತು ಸಾವಯವ ಗೊಬ್ಬರ ಬಳಸಿ.';
    phAdviceHi = 'क्षारीयता संतुलन के लिए 250-300 किग्रा/एकड़ जिप्सम व गोबर खाद मिलाएं।';
    phScore = 13;
  }

  const classify = (val, low, high) => (val < low ? 'Low' : val > high ? 'High' : 'Medium');
  const statusLabels = {
    Low: { kn: 'ಕಡಿಮೆ', hi: 'कम' },
    Medium: { kn: 'ಸಾಧಾರಣ', hi: 'मध्यम' },
    High: { kn: 'ಹೆಚ್ಚು', hi: 'अधिक' }
  };

  const nStatus = classify(nVal, 280, 560);
  const pStatus = classify(pVal, 23, 56);
  const kStatus = classify(kVal, 130, 330);
  const ocStatus = classify(ocVal, 0.5, 0.75);
  const ecStatus = ecVal >= 2.0 ? 'High (Saline Hazard)' : ecVal > 1.0 ? 'Slightly Saline' : 'Normal (Safe)';
  const ecStatusKn = ecVal >= 2.0 ? 'ಅಧಿಕ ಲವಣಾಂಶ (ಅಪಾಯ)' : ecVal > 1.0 ? 'ಸ್ವಲ್ಪ ಲವಣಾಂಶ' : 'ಸಾಮಾನ್ಯ (ಸುರಕ್ಷಿತ)';
  const ecStatusHi = ecVal >= 2.0 ? 'उच्च लवणता (खतरा)' : ecVal > 1.0 ? 'हल्की लवणता' : 'सामान्य (सुरक्षित)';

  const nScore = nStatus === 'Low' ? 7 : nStatus === 'High' ? 13 : 15;
  const pScore = pStatus === 'Low' ? 6 : pStatus === 'High' ? 12 : 15;
  const kScore = kStatus === 'Low' ? 6 : kStatus === 'High' ? 12 : 15;
  const ocScore = ocStatus === 'Low' ? 5 : 15;
  const ecScore = ecVal >= 2.0 ? 4 : ecVal > 1.0 ? 14 : 20;

  let healthIndex = Math.round(phScore + nScore + pScore + kScore + ocScore + ecScore);
  if (ecVal >= 2.0 || phVal >= 8.5 || phVal < 5.0) {
    healthIndex = Math.min(healthIndex, 54);
  }
  healthIndex = Math.max(10, Math.min(100, healthIndex));

  const overallSoilHealth = healthIndex >= 75 ? 'Optimal / Fertile Soil' : healthIndex >= 55 ? 'Moderate Soil Health' : 'Depleted / Action Required';
  const overallSoilHealthKn = healthIndex >= 75 ? 'ಉತ್ತಮ / ಫಲವತ್ತಾದ ಮಣ್ಣು' : healthIndex >= 55 ? 'ಸಾಧಾರಣ ಮಣ್ಣಿನ ಆರೋಗ್ಯ' : 'ದುರ್ಬಲ / ತಕ್ಷಣ ಸುಧಾರಣೆ ಅಗತ್ಯ';
  const overallSoilHealthHi = healthIndex >= 75 ? 'उत्तम / उपजाऊ मिट्टी' : healthIndex >= 55 ? 'मध्यम मृदा स्वास्थ्य' : 'कमजोर / सुधार आवश्यक';

  const safeSalinity = ecVal <= 2.5;
  const safePh = phVal >= 5.2 && phVal <= 8.6;
  const suitableList = CROPS_DATA.slice(0, 8).map((c, idx) => ({
    id: c.id,
    name: c.en,
    nameEn: c.en,
    nameKn: c.kn,
    nameHi: c.hi,
    category: c.category,
    matchPercentage: Math.max(52, Math.min(96, healthIndex - idx * 2)),
    isSuitable: safeSalinity && safePh && healthIndex >= 55
  })).filter(c => c.isSuitable);

  const amendmentsEn = [phAdviceEn];
  const amendmentsKn = [phAdviceKn];
  const amendmentsHi = [phAdviceHi];
  if (ocStatus === 'Low') {
    amendmentsEn.push('Add 2-3 tonnes/acre well-rotted FYM or Vermicompost.');
    amendmentsKn.push('ಎಕರೆಗೆ 2-3 ಟನ್ ಕಳಿತ ಕೊಟ್ಟಿಗೆ ಗೊಬ್ಬರ ಅಥವಾ ಎರೆಹುಳು ಗೊಬ್ಬರ ಸೇರಿಸಿ.');
    amendmentsHi.push('प्रति एकड़ 2-3 टन सड़ी गोबर खाद या वर्मीकम्पोस्ट मिलाएं।');
  }

  const alertInput = { ph: phVal, nitrogen: nVal, phosphorus: pVal, potassium: kVal, organicCarbon: ocVal, electricalConductivity: ecVal, soilMoisture: moistureVal };
  const enAlerts = evaluateSoilCriticalAlerts(alertInput, 'en');
  const knAlerts = evaluateSoilCriticalAlerts(alertInput, 'kn');
  const hiAlerts = evaluateSoilCriticalAlerts(alertInput, 'hi');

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
    nitrogen: { value: nVal, unit: 'kg/ha', status: nStatus, statusKn: statusLabels[nStatus].kn, statusHi: statusLabels[nStatus].hi },
    phosphorus: { value: pVal, unit: 'kg/ha', status: pStatus, statusKn: statusLabels[pStatus].kn, statusHi: statusLabels[pStatus].hi },
    potassium: { value: kVal, unit: 'kg/ha', status: kStatus, statusKn: statusLabels[kStatus].kn, statusHi: statusLabels[kStatus].hi },
    electricalConductivity: { value: ecVal, unit: 'dS/m', status: ecStatus, statusKn: ecStatusKn, statusHi: ecStatusHi },
    organicCarbon: { value: ocVal, unit: '%', status: ocStatus, statusKn: statusLabels[ocStatus].kn, statusHi: statusLabels[ocStatus].hi },
    soilMoisture: { value: moistureVal, unit: '%' },
    healthIndex,
    overallSoilHealth,
    overallSoilHealthKn,
    overallSoilHealthHi,
    totalEvaluatedCrops: CROPS_DATA.length,
    suitableCropsCount: suitableList.length,
    cropSuitability: suitableList,
    suitableCrops: suitableList.map(c => c.nameEn),
    evaluatedCrops: suitableList,
    amendmentsEn,
    amendmentsKn,
    amendmentsHi,
    criticalAlertsEn: enAlerts.alerts,
    criticalAlertsKn: knAlerts.alerts,
    criticalAlertsHi: hiAlerts.alerts,
    hasCriticalAlert: enAlerts.hasCriticalAlert,
    criticalAlertSignature: enAlerts.signature,
    testedAt: new Date().toISOString(),
    isLaboratoryVerified: isLabVerified,
    testType: isLabVerified ? 'laboratory' : 'estimate',
    labName: input.labName || 'ICAR Soil Health Fallback',
    farmerName: input.farmerName || 'Farmer Member',
    location: input.location || {}
  };
}
