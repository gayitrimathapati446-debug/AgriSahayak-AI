import express from 'express';
import { db } from '../db.js';
import { requireAdmin } from './auth.js';
import {
  SERVER_CONFIG,
  getSiteConfig,
  updateSiteConfig,
  getCurrentYearIST,
  getTodayIST,
  getCurrentSeason,
  getDynamicMspMap
} from '../config.js';
import { COMMODITIES, MSP_RATES } from '../services/marketEngine.js';
import { SOIL_TYPES_CATALOG } from '../services/soilEngine.js';
import { SOIL_CRITICAL_THRESHOLDS } from '../services/soilCriticalAdvisor.js';

const router = express.Router();

const CROP_HINDI_MAP = {
  maize: 'मक्का',
  ragi: 'रागी (मडुआ)',
  rice: 'धान / चावल',
  wheat: 'गेहूं',
  sugarcane: 'गन्ना',
  cotton: 'कपास',
  groundnut: 'मूंगफली',
  tomato: 'टमाटर',
  onion: 'प्याज',
  potato: 'आलू',
  chilli: 'मिर्च',
  soybean: 'सोयाबीन',
  mustard: 'सरसों',
  tur_dal: 'अरहर / तूर दाल',
  chickpea: 'चना',
  sunflower: 'सूरजमुखी',
  coconut: 'नारियल',
  arecanut: 'सुपारी',
  turmeric: 'हल्दी',
  banana: 'केला',
  brinjal: 'बैंगन',
  garlic: 'लहसुन',
  ginger: 'अदरक',
  coffee: 'कॉफी',
  jowar: 'ज्वार',
  bajra: 'बाजरा'
};

const FORBIDDEN_MSP_KEYS = new Set(['__proto__', 'constructor', 'prototype', 'tostring', 'valueof']);

const SOIL_HINDI_MAP = {
  alluvial: { nameHi: 'जलोढ़ मिट्टी', descHi: 'नदी घाटियों की उपजाऊ मिट्टी, धान, गेहूं, गन्ना और मक्का के लिए उत्तम।' },
  black: { nameHi: 'काली मिट्टी (रेगुर)', descHi: 'नमी धारण करने वाली गहरी मिट्टी, कपास, गन्ना, सोयाबीन और चने के लिए उपयुक्त।' },
  red: { nameHi: 'लाल मिट्टी', descHi: 'लौह युक्त भुरभुरी मिट्टी, रागी, मूंगफली, मक्का और सब्जियों के लिए उपयुक्त।' },
  laterite: { nameHi: 'लेटराइट मिट्टी', descHi: 'अधिक वर्षा क्षेत्रों की अम्लीय मिट्टी, काजू, कॉफी, सुपारी और नारियल के लिए उपयुक्त।' },
  sandy: { nameHi: 'बलुई मिट्टी', descHi: 'अच्छी जल निकासी वाली हल्की मिट्टी, मूंगफली, आलू, तरबूज और प्याज के लिए उपयुक्त।' },
  clay: { nameHi: 'चिकनी मिट्टी', descHi: 'उच्च जल धारण क्षमता वाली भारी मिट्टी, धान, दलहन और गन्ने के लिए उपयुक्त।' },
  loamy: { nameHi: 'दोमट मिट्टी', descHi: 'रेत, गाद और चिकनी मिट्टी का संतुलित मिश्रण, लगभग सभी फसलों के लिए सर्वोत्तम।' },
  silty: { nameHi: 'गाद मिट्टी', descHi: 'अत्यंत उपजाऊ महीन कणों वाली मिट्टी, सब्जियों और अनाज के लिए उत्तम।' }
};

const SCHEME_CATEGORY_LABELS = {
  financial_support: { en: 'Financial Support', kn: 'ಆರ್ಥಿಕ ನೆರವು', hi: 'आर्थिक सहायता' },
  direct_benefit: { en: 'Direct Benefit Support', kn: 'ನೇರ ಲಾಭ ವರ್ಗಾವಣೆ (DBT)', hi: 'प्रत्यक्ष लाभ अंतरण (DBT)' },
  insurance: { en: 'Crop Insurance', kn: 'ಬೆಳೆ ವಿಮೆ', hi: 'फसल बीमा' },
  soil: { en: 'Soil Health', kn: 'ಮಣ್ಣಿನ ಆರೋಗ್ಯ', hi: 'मृदा स्वास्थ्य' },
  irrigation: { en: 'Irrigation & Water', kn: 'ನೀರಾವರಿ ಮತ್ತು ನೀರು', hi: 'सिंचाई एवं जल' },
  credit: { en: 'Kisan Credit & Loans', kn: 'ಕೃಷಿ ಸಾಲ', hi: 'किसान ऋण' },
  marketing: { en: 'Market & e-NAM', kn: 'ಮಾರುಕಟ್ಟೆ ಮತ್ತು e-NAM', hi: 'मंडी एवं e-NAM' },
  market: { en: 'Market & e-NAM', kn: 'ಮಾರುಕಟ್ಟೆ ಮತ್ತು e-NAM', hi: 'मंडी एवं e-NAM' },
  energy: { en: 'Solar & Energy', kn: 'ಸೌರಶಕ್ತಿ', hi: 'सौर ऊर्जा' },
  organic: { en: 'Organic Farming', kn: 'ಸಾವಯವ ಕೃಷಿ', hi: 'जैविक खेती' },
  state_karnataka: { en: 'State Farmer Schemes', kn: 'ರಾಜ್ಯ ರೈತ ಯೋಜನೆಗಳು', hi: 'राज्य किसान योजनाएं' },
  general: { en: 'General Welfare', kn: 'ಸಾಮಾನ್ಯ ಕಲ್ಯಾಣ', hi: 'सामान्य कल्याण' }
};

function sanitizeHttpUrl(raw) {
  const s = String(raw || '').trim();
  if (!s) return null;
  try {
    const parsed = new URL(s);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

// GET /api/config/public - Public dynamic runtime configuration for the entire app
router.get('/public', (req, res) => {
  try {
    const siteConfig = getSiteConfig();
    const admins = db.filter('users', u => u.role === 'admin');
    const currentSeason = getCurrentSeason();

    res.json({
      success: true,
      config: {
        ...siteConfig,
        currentYear: getCurrentYearIST(),
        todayIST: getTodayIST(),
        currentSeason: currentSeason.id,
        currentSeasonLabels: currentSeason,
        needsAdminSetup: admins.length === 0,
        ai: {
          primaryModel: SERVER_CONFIG.geminiModel,
          mode: 'gemini_only'
        },
        liveMarketApiEnabled: Boolean(SERVER_CONFIG.dataGovApiKey)
      }
    });
  } catch (err) {
    console.error('Public config error:', err);
    res.status(500).json({ success: false, message: 'Failed to load site configuration.' });
  }
});

// GET /api/config/reference - Dynamic dropdown catalogs, MSP rates, thresholds, categories
router.get('/reference', (req, res) => {
  try {
    const mspMap = getDynamicMspMap(MSP_RATES);
    const currentSeason = getCurrentSeason();

    const crops = COMMODITIES.map(c => ({
      id: c.id,
      en: c.en,
      kn: c.kn,
      hi: c.hi || CROP_HINDI_MAP[c.id] || c.en,
      category: c.category,
      categoryKn: c.categoryKn,
      unit: c.unit,
      unitKn: c.unitKn,
      msp: mspMap[c.id] ?? c.msp ?? null,
      varieties: c.varieties || []
    }));

    const soils = SOIL_TYPES_CATALOG.map(s => ({
      id: s.id,
      nameEn: s.nameEn,
      nameKn: s.nameKn,
      nameHi: SOIL_HINDI_MAP[s.id]?.nameHi || s.nameEn,
      descEn: s.descEn,
      descKn: s.descKn,
      descHi: SOIL_HINDI_MAP[s.id]?.descHi || s.descEn
    }));

    const seasons = [
      { id: 'Kharif', en: 'Kharif (Monsoon)', kn: 'ಖರೀಫ್ (ಮುಂಗಾರು)', hi: 'खरीफ (मानसून)' },
      { id: 'Rabi', en: 'Rabi (Winter)', kn: 'ರಬಿ (ಹಿಂಗಾರು)', hi: 'रबी (सर्दियां)' },
      { id: 'Zaid', en: 'Zaid (Summer)', kn: 'ಜೈದ್ (ಬೇಸಿಗೆ)', hi: 'जायद (गर्मी)' }
    ];

    const irrigationMethods = [
      { id: 'Drip', en: 'Drip Irrigation', kn: 'ಹನಿ ನೀರಾವರಿ', hi: 'ड्रिप सिंचाई', efficiency: 90 },
      { id: 'Sprinkler', en: 'Sprinkler Irrigation', kn: 'ತುಂತುರು ನೀರಾವರಿ', hi: 'स्प्रिंकलर सिंचाई', efficiency: 75 },
      { id: 'Furrow', en: 'Furrow Irrigation', kn: 'ಸಾಲು ನೀರಾವರಿ', hi: 'कूंड सिंचाई', efficiency: 60 },
      { id: 'Flood', en: 'Flood / Surface Irrigation', kn: 'ಕಾಲುವೆ / ಹರಿವು ನೀರಾವರಿ', hi: 'सतही / बाढ़ सिंचाई', efficiency: 50 }
    ];

    const irrigationAvailability = [
      { id: 'Irrigated', en: 'Irrigated (Borewell / Canal)', kn: 'ನೀರಾವರಿ (ಕೊಳವೆ ಬಾವಿ / ಕಾಲುವೆ)', hi: 'सिंचित (बोरवेल / नहर)' },
      { id: 'Semi-Irrigated', en: 'Semi-Irrigated / Protective', kn: 'ಅರೆ-ನೀರಾವರಿ', hi: 'अर्ध-सिंचित' },
      { id: 'Rainfed', en: 'Rainfed (Dryland)', kn: 'ಮಳೆಯಾಶ್ರಿತ (ಒಣಭೂಮಿ)', hi: 'वर्षा आधारित (असिंचित)' }
    ];

    const farmingTypes = [
      { id: 'Conventional', en: 'Conventional / Scientific', kn: 'ಸಾಂಪ್ರದಾಯಿಕ / ವೈಜ್ಞಾನಿಕ', hi: 'पारंपरिक / वैज्ञानिक' },
      { id: 'Organic', en: 'Organic / Natural Farming', kn: 'ಸಾವಯವ / ನೈಸರ್ಗಿಕ ಕೃಷಿ', hi: 'जैविक / प्राकृतिक खेती' },
      { id: 'Precision', en: 'Precision / Protected', kn: 'ನಿಖರ / ಹಸಿರುಮನೆ ಕೃಷಿ', hi: 'सटीक / संरक्षित खेती' }
    ];

    const previousCrops = [
      { id: 'Fallow', en: 'Fallow (Rested Land)', kn: 'ಬೀಳು ಭೂಮಿ', hi: 'परती भूमि' },
      { id: 'Rice', en: 'Rice (Paddy)', kn: 'ಭತ್ತ', hi: 'धान' },
      { id: 'Wheat', en: 'Wheat', kn: 'ಗೋಧಿ', hi: 'गेहूं' },
      { id: 'Maize', en: 'Maize', kn: 'ಮೆಕ್ಕೆಜೋಳ', hi: 'मक्का' },
      { id: 'Pulses', en: 'Pulses / Legumes', kn: 'ಬೇಳೆಕಾಳುಗಳು', hi: 'दलहन' },
      { id: 'Cotton', en: 'Cotton', kn: 'ಹತ್ತಿ', hi: 'कपास' },
      { id: 'Sugarcane', en: 'Sugarcane', kn: 'ಕಬ್ಬು', hi: 'गन्ना' },
      { id: 'Vegetables', en: 'Vegetables', kn: 'ತರಕಾರಿಗಳು', hi: 'सब्जियां' }
    ];

    // Dynamically assemble active scheme categories from DB + known defaults
    const activeSchemes = db.filter('governmentSchemes', s => s.isActive !== false);
    const seenCats = new Set(['All']);
    const schemeCategories = [
      { id: 'All', en: 'All Schemes', kn: 'ಎಲ್ಲಾ ಯೋಜನೆಗಳು', hi: 'सभी योजनाएं' }
    ];

    const categoryKeys = new Set([
      ...activeSchemes.map(s => s.category).filter(Boolean),
      ...Object.keys(SCHEME_CATEGORY_LABELS)
    ]);

    for (const catId of categoryKeys) {
      if (seenCats.has(catId)) continue;
      seenCats.add(catId);
      const label = SCHEME_CATEGORY_LABELS[catId] || {
        en: catId.replace(/_/g, ' ').replace(/\b\w/g, ch => ch.toUpperCase()),
        kn: catId,
        hi: catId
      };
      schemeCategories.push({ id: catId, ...label });
    }

    res.json({
      success: true,
      currentSeason: currentSeason.id,
      crops,
      soils,
      seasons,
      irrigationMethods,
      irrigationAvailability,
      farmingTypes,
      previousCrops,
      schemeCategories,
      mspRates: mspMap,
      soilThresholds: SOIL_CRITICAL_THRESHOLDS
    });
  } catch (err) {
    console.error('Reference config error:', err);
    res.status(500).json({ success: false, message: 'Failed to load agricultural reference catalogs.' });
  }
});

// PUT /api/config - Admin live update of site configuration
router.put('/', requireAdmin, (req, res) => {
  try {
    const body = req.body || {};
    const updates = { ...body };

    if (updates.officialPortalUrl !== undefined && String(updates.officialPortalUrl).trim() !== '') {
      const safeUrl = sanitizeHttpUrl(updates.officialPortalUrl);
      if (!safeUrl) {
        return res.status(400).json({
          success: false,
          message: 'Official portal URL must be a valid http:// or https:// address.'
        });
      }
      updates.officialPortalUrl = safeUrl;
    }

    const updated = updateSiteConfig(updates);
    res.json({
      success: true,
      message: 'Site configuration updated dynamically.',
      config: {
        ...getSiteConfig(),
        ...updated,
        currentYear: getCurrentYearIST(),
        todayIST: getTodayIST(),
        currentSeason: getCurrentSeason().id
      }
    });
  } catch (err) {
    console.error('Admin update config error:', err);
    res.status(500).json({ success: false, message: 'Failed to update site configuration.' });
  }
});

// PUT /api/config/msp - Admin live update of one or more crop MSP benchmarks
router.put('/msp', requireAdmin, (req, res) => {
  try {
    const body = req.body || {};
    const pairs = [];

    if (body.rates && typeof body.rates === 'object' && !Array.isArray(body.rates)) {
      for (const [k, v] of Object.entries(body.rates)) {
        pairs.push([k, v]);
      }
    } else if (typeof body.cropId === 'string') {
      pairs.push([body.cropId, body.msp]);
    }

    if (pairs.length === 0) {
      return res.status(400).json({ success: false, message: 'Provide cropId and positive numeric msp (or key-value rates map).' });
    }

    const validatedEntries = [];
    for (const [rawCropId, rawMsp] of pairs) {
      const cropId = String(rawCropId || '').trim().toLowerCase();
      const msp = Math.round(Number(rawMsp));
      if (!cropId || FORBIDDEN_MSP_KEYS.has(cropId) || !/^[a-z0-9_]{1,40}$/.test(cropId) || !Number.isFinite(msp) || msp <= 0 || msp > 500000) {
        return res.status(400).json({
          success: false,
          message: `Invalid MSP rate for "${cropId}". Must use a valid crop ID and positive number.`
        });
      }
      validatedEntries.push([cropId, msp]);
    }

    const updatedCount = [];
    db.transaction(() => {
      for (const [cropId, msp] of validatedEntries) {
        const existing = db.findOne('mspRates', r => String(r.cropId || '').toLowerCase() === cropId);
        if (existing) {
          db.update('mspRates', existing.id, { cropId, msp, updatedBy: req.user?.id || 'admin' });
        } else {
          db.insert('mspRates', { cropId, msp, updatedBy: req.user?.id || 'admin' });
        }
        updatedCount.push(cropId);
      }
    });

    res.json({
      success: true,
      message: `Updated MSP rate(s) for: ${updatedCount.join(', ')}`,
      mspRates: getDynamicMspMap(MSP_RATES)
    });
  } catch (err) {
    console.error('Admin update MSP error:', err);
    res.status(500).json({ success: false, message: 'Failed to update MSP rates.' });
  }
});

export default router;
