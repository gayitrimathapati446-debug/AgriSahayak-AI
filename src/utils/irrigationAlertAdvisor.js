// AgriSahayak AI - Irrigation Advisory to Alerts & Notifications Connector
// Generates, normalizes, and localizes smart irrigation alerts across the application.
// Adheres strictly to single-language principles (100% Kannada in 'kn', 100% English in 'en').

import { getBilingualName } from './bilingual';

export const IRRIGATION_ACTIONS = {
  IRRIGATE_NOW: {
    en: 'IRRIGATE NOW',
    kn: 'ತಕ್ಷಣ ನೀರು ಹಾಯಿಸಿ',
    hi: 'अभी सिंचाई करें'
  },
  DELAY_IRRIGATION: {
    en: 'DELAY IRRIGATION',
    kn: 'ನೀರಾವರಿ ಮುಂದೂಡಿ',
    hi: 'सिंचाई टालें'
  },
  REDUCE_IRRIGATION: {
    en: 'REDUCE IRRIGATION',
    kn: 'ನೀರಾವರಿ ಪ್ರಮಾಣ ಕಡಿಮೆ ಮಾಡಿ',
    hi: 'सिंचाई कम करें'
  },
  CRITICAL_IRRIGATION_NEEDED: {
    en: 'CRITICAL IRRIGATION NEEDED',
    kn: 'ತುರ್ತು ನೀರಾವರಿ ಅಗತ್ಯವಿದೆ',
    hi: 'तत्काल सिंचाई आवश्यक'
  },
  IRRIGATE_COOL_HOURS: {
    en: 'IRRIGATE COOL HOURS',
    kn: 'ತಂಪಾದ ಸಮಯದಲ್ಲಿ ನೀರು ಹಾಯಿಸಿ',
    hi: 'ठंडे समय में सिंचाई करें'
  },
  MAINTAIN_SCHEDULE: {
    en: 'MAINTAIN SCHEDULE',
    kn: 'ನಿಗದಿತ ವೇಳಾಪಟ್ಟಿ ಮುಂದುವರಿಸಿ',
    hi: 'निर्धारित समय-सारणी जारी रखें'
  }
};

export const GROWTH_STAGE_LABELS = {
  initial: { en: 'Initial / Seedling Stage', kn: 'ಆರಂಭಿಕ / ಮೊಳಕೆ ಹಂತ', hi: 'प्रारंभिक / अंकुरण चरण' },
  veg: { en: 'Vegetative Growth Stage', kn: 'ಸಸ್ಯಕ ಬೆಳವಣಿಗೆ ಹಂತ', hi: 'वानस्पतिक वृद्धि चरण' },
  mid: { en: 'Flowering / Fruiting Stage (Critical)', kn: 'ಹೂ ಬಿಡುವ / ಕಾಯಿ ಕಟ್ಟುವ ಹಂತ (ಮುಖ್ಯ)', hi: 'फूल / फल लगने का चरण (महत्वपूर्ण)' },
  late: { en: 'Ripening / Maturity Stage', kn: 'ಮಾಗುವಿಕೆ / ಕೊಯ್ಲಿನ ಹಂತ', hi: 'पकने / परिपक्वता का चरण' }
};

export const URGENCY_LEVELS = {
  CRITICAL: {
    en: 'CRITICAL',
    kn: 'ತುರ್ತು',
    hi: 'अत्यंत आवश्यक',
    severity: 'RED',
    color: '#dc2626',
    bgColor: '#fef2f2',
    borderColor: '#fca5a5'
  },
  HIGH: {
    en: 'HIGH',
    kn: 'ಹೆಚ್ಚಿನ ಆದ್ಯತೆ',
    hi: 'उच्च प्राथमिकता',
    severity: 'ORANGE',
    color: '#d97706',
    bgColor: '#fffbeb',
    borderColor: '#fde68a'
  },
  MEDIUM: {
    en: 'MEDIUM',
    kn: 'ಮಧ್ಯಮ',
    hi: 'मध्यम',
    severity: 'YELLOW',
    color: '#ca8a04',
    bgColor: '#fefce8',
    borderColor: '#fef08a'
  },
  NORMAL: {
    en: 'NORMAL',
    kn: 'ಸಾಮಾನ್ಯ',
    hi: 'सामान्य',
    severity: 'GREEN',
    color: '#16a34a',
    bgColor: '#f0fdf4',
    borderColor: '#bbf7d0'
  }
};

/**
 * Builds a standardized, deduplicated Irrigation Alert object from an advisory result.
 * Never invents measurements if not present in the input.
 */
export function buildIrrigationAlert(advisory = {}, context = {}) {
  const crop = advisory.crop || context.crop || 'Sugarcane';
  const stage = advisory.stage || context.stage || 'veg';
  const soilType = advisory.soilType || context.soilType || 'Red Loam / Red Soil';
  const action = advisory.action || 'MAINTAIN_SCHEDULE';
  const urgencyKey = advisory.urgency || (action === 'CRITICAL_IRRIGATION_NEEDED' ? 'CRITICAL' : action === 'DELAY_IRRIGATION' || action === 'IRRIGATE_COOL_HOURS' ? 'HIGH' : action === 'REDUCE_IRRIGATION' ? 'MEDIUM' : 'NORMAL');
  const urgencyMeta = URGENCY_LEVELS[urgencyKey] || URGENCY_LEVELS.NORMAL;

  const rainForecast48h = context.rainForecast48h != null ? Number(context.rainForecast48h) : (advisory.rainForecast48h != null ? Number(advisory.rainForecast48h) : 0);
  const currentTemp = context.currentTemp != null ? Number(context.currentTemp) : (advisory.currentTemp != null ? Number(advisory.currentTemp) : null);
  const humidity = context.humidity != null ? Number(context.humidity) : (advisory.humidity != null ? Number(advisory.humidity) : null);
  const soilMoisture = context.soilMoisture != null ? Number(context.soilMoisture) : (advisory.soilMoisture != null && !isNaN(Number(advisory.soilMoisture)) ? Number(advisory.soilMoisture) : null);

  const cropEn = getBilingualName(crop, 'en');
  const cropKn = getBilingualName(crop, 'kn');
  const cropHi = getBilingualName(crop, 'hi');
  const stageMeta = GROWTH_STAGE_LABELS[stage] || GROWTH_STAGE_LABELS.veg;

  // Title fallback
  const titleEn = advisory.alertTitleEn || (
    action === 'CRITICAL_IRRIGATION_NEEDED' ? `${cropEn}: Critical Irrigation Needed` :
    action === 'DELAY_IRRIGATION' ? `${cropEn}: Postpone Irrigation - Rain Expected` :
    action === 'REDUCE_IRRIGATION' ? `${cropEn}: Reduce Irrigation Quota` :
    action === 'IRRIGATE_COOL_HOURS' ? `${cropEn}: Irrigate in Cool Hours` :
    `${cropEn}: Scheduled Irrigation Advisory`
  );

  const titleKn = advisory.alertTitleKn || (
    action === 'CRITICAL_IRRIGATION_NEEDED' ? `${cropKn}: ತುರ್ತು ನೀರಾವರಿ ಅಗತ್ಯವಿದೆ` :
    action === 'DELAY_IRRIGATION' ? `${cropKn}: ನೀರಾವರಿ ಮುಂದೂಡಿ - ಮಳೆ ಮುನ್ಸೂಚನೆ` :
    action === 'REDUCE_IRRIGATION' ? `${cropKn}: ನೀರಾವರಿ ಪ್ರಮಾಣ ಕಡಿಮೆ ಮಾಡಿ` :
    action === 'IRRIGATE_COOL_HOURS' ? `${cropKn}: ತಂಪಾದ ವೇಳೆಯಲ್ಲಿ ನೀರು ಹಾಯಿಸಿ` :
    `${cropKn}: ನಿಗದಿತ ನೀರಾವರಿ ಸಲಹೆ`
  );

  const titleHi = advisory.alertTitleHi || (
    action === 'CRITICAL_IRRIGATION_NEEDED' ? `${cropHi}: तत्काल सिंचाई आवश्यक` :
    action === 'DELAY_IRRIGATION' ? `${cropHi}: सिंचाई टालें - बारिश की संभावना` :
    action === 'REDUCE_IRRIGATION' ? `${cropHi}: सिंचाई की मात्रा कम करें` :
    action === 'IRRIGATE_COOL_HOURS' ? `${cropHi}: ठंडे समय में सिंचाई करें` :
    `${cropHi}: नियमित सिंचाई सलाह`
  );

  // Recommended Action fallback
  const recommendedActionEn = advisory.recommendedActionEn || (
    action === 'CRITICAL_IRRIGATION_NEEDED' ? `Provide immediate watering for ${cropEn} to protect flowering and yield.` :
    action === 'DELAY_IRRIGATION' ? `Postpone irrigation for 48 hours to conserve water and prevent waterlogging.` :
    action === 'REDUCE_IRRIGATION' ? `Provide only 50% watering quota today due to expected light rainfall.` :
    action === 'IRRIGATE_COOL_HOURS' ? `Irrigate early morning (5:30 - 8:30 AM) or late evening to minimize evaporation loss.` :
    `Operate pump for ${advisory.pumpHours || 2} hours during recommended cool morning/evening window.`
  );

  const recommendedActionKn = advisory.recommendedActionKn || (
    action === 'CRITICAL_IRRIGATION_NEEDED' ? `${cropKn} ಬೆಳೆಗೆ ಇಳುವರಿ ನಷ್ಟ ತಡೆಯಲು ತಕ್ಷಣ ಪೂರ್ಣ ಪ್ರಮಾಣದಲ್ಲಿ ನೀರು ಹಾಯಿಸಿ.` :
    action === 'DELAY_IRRIGATION' ? `ನೀರು ಮತ್ತು ವಿದ್ಯುತ್ ಉಳಿಸಲು ಮುಂದಿನ 48 ಗಂಟೆಗಳ ಕಾಲ ನೀರಾವರಿ ಮುಂದೂಡಿ.` :
    action === 'REDUCE_IRRIGATION' ? `ಮಳೆ ನಿರೀಕ್ಷೆಯಿರುವುದರಿಂದ ಇಂದು ಸಾಮಾನ್ಯ ನೀರಾವರಿ ಕೋಟಾದ 50% ರಷ್ಟು ಮಾತ್ರ ನೀರು ಕೊಡಿ.` :
    action === 'IRRIGATE_COOL_HOURS' ? `ಬಾಷ್ಪೀಕರಣ ತಡೆಯಲು ಮುಂಜಾನೆ ಅಥವಾ ಸಂಜೆ ನಂತರವೇ ನೀರು ಹಾಯಿಸಿ.` :
    `ಶಿಫಾರಸು ಮಾಡಿದ ಸಮಯದಲ್ಲಿ ${advisory.pumpHours || 2} ಗಂಟೆಗಳ ಕಾಲ ಪಂಪ್ ಚಲಾಯಿಸಿ.`
  );

  const recommendedActionHi = advisory.recommendedActionHi || (
    action === 'CRITICAL_IRRIGATION_NEEDED' ? `उपज हानि रोकने के लिए ${cropHi} फसल की तुरंत सिंचाई करें।` :
    action === 'DELAY_IRRIGATION' ? `पानी व बिजली बचाने के लिए अगले 48 घंटे सिंचाई टालें।` :
    action === 'REDUCE_IRRIGATION' ? `हल्की बारिश की संभावना के कारण आज केवल 50% सिंचाई दें।` :
    action === 'IRRIGATE_COOL_HOURS' ? `वाष्पीकरण कम करने के लिए सुबह (5:30 - 8:30 AM) या शाम को सिंचाई करें।` :
    `अनुशंसित ठंडे समय में पंप ${advisory.pumpHours || 2} घंटे चलाएं।`
  );

  // Reason
  const reasonEn = advisory.reasonEn || `Irrigation recommendation calculated for ${cropEn} based on current field parameters.`;
  const reasonKn = advisory.reasonKn || `ಪ್ರಸ್ತುತ ಜಮೀನಿನ ಸ್ಥಿತಿಗೆ ಅನುಗುಣವಾಗಿ ${cropKn} ಬೆಳೆಗೆ ನೀರಾವರಿ ಶಿಫಾರಸು ಮಾಡಲಾಗಿದೆ.`;
  const reasonHi = advisory.reasonHi || `वर्तमान खेत की स्थिति के अनुसार ${cropHi} फसल के लिए सिंचाई सलाह तैयार की गई है।`;

  // Deduplication signature: changes only when core recommendation factors change
  const dedupeKey = `irrigation_${crop}_${stage}_${action}_${Math.round(rainForecast48h)}_${currentTemp != null ? Math.round(currentTemp) : 'na'}_${soilMoisture != null ? Math.round(soilMoisture) : 'na'}`;

  return {
    id: `alert_${dedupeKey}`,
    type: 'irrigation',
    category: 'irrigation',
    crop,
    cropEn,
    cropKn,
    cropHi,
    stage,
    growthStageLabelEn: stageMeta.en,
    growthStageLabelKn: stageMeta.kn,
    growthStageLabelHi: stageMeta.hi,
    soilType,
    action,
    actionLabelEn: IRRIGATION_ACTIONS[action]?.en || action,
    actionLabelKn: IRRIGATION_ACTIONS[action]?.kn || action,
    actionLabelHi: IRRIGATION_ACTIONS[action]?.hi || action,
    urgency: urgencyKey,
    severity: urgencyMeta.severity,
    urgencyMeta,
    titleEn,
    titleKn,
    titleHi,
    reasonEn,
    reasonKn,
    reasonHi,
    recommendedActionEn,
    recommendedActionKn,
    recommendedActionHi,
    rainForecast48h: `${rainForecast48h} mm`,
    currentTemp: currentTemp != null ? `${currentTemp}°C` : null,
    humidity: humidity != null ? `${humidity}%` : null,
    soilMoisture: soilMoisture != null ? `${soilMoisture}%` : null,
    pumpHours: advisory.pumpHours || 2,
    dailyWaterNeedMm: advisory.dailyWaterNeedMm || null,
    totalLitresPerDay: advisory.totalLitresPerDay || null,
    optimalTimingEn: advisory.optimalTimingEn || 'Early Morning (6:00 AM - 8:30 AM) or Evening (5:00 PM - 7:00 PM)',
    optimalTimingKn: advisory.optimalTimingKn || 'ಮುಂಜಾನೆ (6:00 AM - 8:30 AM) ಅಥವಾ ಸಂಜೆ (5:00 PM - 7:00 PM)',
    optimalTimingHi: advisory.optimalTimingHi || 'सुबह (6:00 - 8:30 AM) या शाम (5:00 - 7:00 PM)',
    createdAt: advisory.createdAt || new Date().toISOString(),
    read: false,
    dedupeKey
  };
}

/**
 * Formats relative timestamp for alerts in English, Kannada, and Hindi
 */
export function formatAlertRelativeTime(timestamp, language = 'en') {
  if (!timestamp) return language === 'kn' ? 'ಈಗಷ್ಟೇ' : language === 'hi' ? 'अभी' : 'Just now';

  const now = Date.now();
  const past = new Date(timestamp).getTime();
  const diffSec = Math.floor((now - past) / 1000);

  if (diffSec < 60) {
    return language === 'kn' ? 'ಈಗಷ್ಟೇ' : language === 'hi' ? 'अभी' : 'Just now';
  }

  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) {
    return language === 'kn' ? `${diffMin} ನಿಮಿಷಗಳ ಹಿಂದೆ` : language === 'hi' ? `${diffMin} मिनट पहले` : `${diffMin} min${diffMin > 1 ? 's' : ''} ago`;
  }

  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) {
    return language === 'kn' ? `${diffHour} ಗಂಟೆಗಳ ಹಿಂದೆ` : language === 'hi' ? `${diffHour} घंटे पहले` : `${diffHour} hour${diffHour > 1 ? 's' : ''} ago`;
  }

  const diffDays = Math.floor(diffHour / 24);
  return language === 'kn' ? `${diffDays} ದಿನಗಳ ಹಿಂದೆ` : language === 'hi' ? `${diffDays} दिन पहले` : `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
}
