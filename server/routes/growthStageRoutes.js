import express from 'express';
import {
  executeCropGrowthStagePrediction,
  getFarmerGrowthHistory
} from '../services/growthStageService.js';
import { optionalAuthenticateToken } from './auth.js';
import { db } from '../db.js';
import { getSiteConfig, getTodayIST } from '../config.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();

function getTodayISTDateString() {
  return getTodayIST();
}

function isValidIsoDateString(str) {
  if (typeof str !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
  const [y, m, d] = str.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

// Supported crops and varieties definition for client selectors
const SUPPORTED_CROPS = [
  {
    id: 'rice',
    name: 'Rice (Paddy)',
    nameKn: 'ಭತ್ತ (ನೆಲ್ಲು)',
    nameHi: 'धान (चावल)',
    tBase: 10.0,
    tCeiling: 40.0,
    isTransplanted: true,
    nurseryDays: 25,
    totalStages: 8,
    standardDays: 130,
    supportedPlantingMethods: [
      { id: 'transplanted', name: 'Transplanted Puddled Paddy', nameKn: 'ನಾಟಿ ಪದ್ಧತಿ (ಸಸಿಮಡಿ)', nameHi: 'रोपाई विधि (नर्सरी)' },
      { id: 'sri_method', name: 'SRI Method (System of Rice Intensification)', nameKn: 'ಶ್ರೀ (SRI) ಪದ್ಧತಿ', nameHi: 'श्री (SRI) विधि' },
      { id: 'direct_seed', name: 'Direct Seeded Rice (DSR)', nameKn: 'ನೇರ ಬಿತ್ತನೆ ಭತ್ತ (DSR)', nameHi: 'सीधी बुवाई (DSR)' }
    ],
    varieties: [
      { id: 'sona_masoori', name: 'Sona Masoori (BPT 5204)', durationDays: 135, type: 'Medium-Late' },
      { id: 'ir_64', name: 'IR-64', durationDays: 118, type: 'Early-Medium' },
      { id: 'jaya', name: 'Jaya', durationDays: 130, type: 'Medium' },
      { id: 'pr_126', name: 'PR-126 (Punjab)', durationDays: 120, type: 'Early' },
      { id: 'basmati_1121', name: 'Pusa Basmati 1121', durationDays: 142, type: 'Late' },
      { id: 'mtu_1010', name: 'MTU-1010', durationDays: 122, type: 'Early' },
      { id: 'local_hybrid', name: 'Local / Improved Hybrid', durationDays: 125, type: 'Standard' }
    ]
  },
  {
    id: 'wheat',
    name: 'Wheat',
    nameKn: 'ಗೋಧಿ',
    nameHi: 'गेहूं',
    tBase: 4.5,
    totalStages: 8,
    standardDays: 125,
    varieties: [
      { id: 'hd_2967', name: 'HD-2967', durationDays: 140, type: 'Medium-Late' },
      { id: 'hd_3086', name: 'HD-3086 (Pusa Gautami)', durationDays: 135, type: 'Medium' },
      { id: 'pbw_343', name: 'PBW-343', durationDays: 138, type: 'Medium' },
      { id: 'lokwan', name: 'Lokwan (Central & South India)', durationDays: 112, type: 'Short-Duration' },
      { id: 'gw_322', name: 'GW-322', durationDays: 118, type: 'Medium' },
      { id: 'sharbati_sonora', name: 'Sharbati Sonora', durationDays: 120, type: 'Standard' }
    ]
  },
  {
    id: 'tomato',
    name: 'Tomato',
    nameKn: 'ಟೊಮೆಟೊ',
    nameHi: 'टमाटर',
    tBase: 10.0,
    tCeiling: 35.0,
    isTransplanted: true,
    nurseryDays: 25,
    totalStages: 7,
    standardDays: 130,
    supportedPlantingMethods: [
      { id: 'transplanted', name: 'Nursery Seedlings Transplanted', nameKn: 'ಸಸಿ ನಾಟಿ ಪದ್ಧತಿ', nameHi: 'नर्सरी पौध रोपाई' },
      { id: 'direct_seed', name: 'Direct Seeded', nameKn: 'ನೇರ ಬಿತ್ತನೆ', nameHi: 'सीधी बुवाई' }
    ],
    varieties: [
      { id: 'abhinav', name: 'Syngenta Abhinav Hybrid', durationDays: 135, type: 'Determinate / Semi-Determinate', firstHarvestDat: '60-65 DAT' },
      { id: 'arka_rakshak', name: 'Arka Rakshak (IIHR)', durationDays: 140, type: 'Semi-Determinate', firstHarvestDat: '65-70 DAT' },
      { id: 'arka_vikas', name: 'Arka Vikas', durationDays: 120, type: 'Determinate', firstHarvestDat: '60-65 DAT' },
      { id: 'pusa_ruby', name: 'Pusa Ruby', durationDays: 115, type: 'Early', firstHarvestDat: '55-60 DAT' },
      { id: 'us_440', name: 'US-440', durationDays: 130, type: 'Hybrid', firstHarvestDat: '65-70 DAT' }
    ]
  },
  {
    id: 'sugarcane',
    name: 'Sugarcane',
    nameKn: 'ಕಬ್ಬು',
    nameHi: 'गन्ना',
    tBase: 16.0,
    tCeiling: 42.0,
    totalStages: 4,
    standardDays: 360,
    supportedPlantingMethods: [
      { id: 'sett_two_bud', name: 'Two-bud Sett Planting (Standard Furrow)', nameKn: 'ದ್ವಿ-ಕಣ್ಣಿನ ಕಬ್ಬಿನ ತುಂಡು ನಾಟಿ', nameHi: 'दो आंख वाले सेट्स की बुवाई' },
      { id: 'sett_three_bud', name: 'Three-bud Sett Planting', nameKn: 'ಮೂರು ಕಣ್ಣಿನ ಕಬ್ಬಿನ ತುಂಡು ನಾಟಿ', nameHi: 'तीन आंख वाले सेट्स की बुवाई' },
      { id: 'bud_chip_stp', name: 'Single Bud Chip / STP (Settling Transplant)', nameKn: 'ಸಿಂಗಲ್ ಬಡ್ ಚಿಪ್ / ಎಸ್.ಟಿ.ಪಿ ಪದ್ಧತಿ', nameHi: 'सिंगल बड चिप / एसटीपी विधि' },
      { id: 'ratoon_shaving', name: 'Ratoon Crop (Stubble Shaved)', nameKn: 'ಕೂಳೆ ಕಬ್ಬು (Ratoon)', nameHi: 'पेड़ी गन्ना (Ratoon)' }
    ],
    varieties: [
      { id: 'co_86032', name: 'Co 86032 (Nayana) - Karnataka Benchmark', durationDays: 360, type: 'UAS Dharwad & Bangalore Benchmark' },
      { id: 'co_0238', name: 'Co 0238 (Karan-4) - Early Subtropical', durationDays: 330, type: 'Early Sugar Belt (Subtropical origin)' },
      { id: 'com_0265', name: 'CoM 0265 (Phule 265) - Heavy Tonnage', durationDays: 365, type: 'High Tonnage & Saline Tolerant' },
      { id: 'cosnk_05103', name: 'CoSnk 05103 (Sankeshwar)', durationDays: 345, type: 'UAS Dharwad Release' },
      { id: 'co_92005', name: 'Co 92005', durationDays: 345, type: 'Standard' }
    ]
  },
  {
    id: 'maize',
    name: 'Maize (Corn)',
    nameKn: 'ಮೆಕ್ಕೆಜೋಳ',
    nameHi: 'मक्का',
    tBase: 10.0,
    totalStages: 5,
    standardDays: 110,
    varieties: [
      { id: 'dekalb_9108', name: 'DeKalb 9108 (Bayer)', durationDays: 110, type: 'Yellow Hybrid' },
      { id: 'pioneer_30v92', name: 'Pioneer 30V92', durationDays: 115, type: 'High Yielding' },
      { id: 'nk_6240', name: 'Syngenta NK-6240', durationDays: 108, type: 'Medium' },
      { id: 'ganga_11', name: 'Ganga-11', durationDays: 98, type: 'Early' },
      { id: 'african_tall', name: 'African Tall', durationDays: 115, type: 'Dual Purpose' }
    ]
  },
  {
    id: 'cotton',
    name: 'Cotton',
    nameKn: 'ಹತ್ತಿ',
    nameHi: 'कपास',
    tBase: 15.0,
    totalStages: 6,
    standardDays: 160,
    varieties: [
      { id: 'bt_dch32', name: 'Bt-Cotton DCH-32', durationDays: 165, type: 'Long Staple' },
      { id: 'rch_2_bt', name: 'RCH-2 Bt', durationDays: 155, type: 'Hybrid' },
      { id: 'bunny_bt', name: 'Bunny Bt Hybrid', durationDays: 160, type: 'Medium' },
      { id: 'suraj', name: 'Suraj (CICR)', durationDays: 145, type: 'Early' }
    ]
  },
  {
    id: 'soybean',
    name: 'Soybean',
    nameKn: 'ಸೋಯಾಬೀನ್',
    nameHi: 'सोयाबीन',
    tBase: 10.0,
    totalStages: 5,
    standardDays: 95,
    varieties: [
      { id: 'js_335', name: 'JS-335 (Yellow Bold)', durationDays: 98, type: 'Medium' },
      { id: 'js_9560', name: 'JS-9560', durationDays: 88, type: 'Early' },
      { id: 'nrc_37', name: 'NRC-37 (Ahilya 4)', durationDays: 95, type: 'Medium' },
      { id: 'dsb_21', name: 'DSb-21 (Karnataka)', durationDays: 96, type: 'Medium' }
    ]
  },
  {
    id: 'groundnut',
    name: 'Groundnut (Peanut)',
    nameKn: 'ಕಡಲೆಕಾಯಿ',
    nameHi: 'मूंगफली',
    tBase: 10.0,
    totalStages: 5,
    standardDays: 110,
    varieties: [
      { id: 'tmv_2', name: 'TMV-2 (Spanish Bunch)', durationDays: 105, type: 'Bunch' },
      { id: 'jl_24', name: 'JL-24 (Phule Pragati)', durationDays: 100, type: 'Early' },
      { id: 'kadiri_9', name: 'Kadiri-9', durationDays: 115, type: 'Semi-Spreading' },
      { id: 'gpbd_4', name: 'GPBD-4', durationDays: 110, type: 'Bunch' }
    ]
  },
  {
    id: 'tur_dal',
    name: 'Pigeon Pea (Tur / Arhar)',
    nameKn: 'ತೊಗರಿ',
    nameHi: 'अरहर / तूर',
    tBase: 10.0,
    totalStages: 5,
    standardDays: 165,
    varieties: [
      { id: 'grg_811', name: 'GRG-811 (Kalaburagi GI)', durationDays: 165, type: 'GI Certified' },
      { id: 'ts_3r', name: 'TS-3R (Maruti)', durationDays: 155, type: 'Wilt Resistant' },
      { id: 'asha', name: 'ICPL-87119 (Asha)', durationDays: 175, type: 'Long Duration' },
      { id: 'upas_120', name: 'UPAS-120', durationDays: 125, type: 'Early' }
    ]
  },
  {
    id: 'chilli',
    name: 'Chilli',
    nameKn: 'ಮೆಣಸಿನಕಾಯಿ',
    nameHi: 'मिर्च',
    tBase: 12.0,
    tCeiling: 35.0,
    isTransplanted: true,
    nurseryDays: 30,
    totalStages: 5,
    standardDays: 150,
    supportedPlantingMethods: [
      { id: 'transplanted', name: 'Nursery Seedlings Transplanted', nameKn: 'ಸಸಿ ನಾಟಿ ಪದ್ಧತಿ', nameHi: 'नर्सरी पौध रोपाई' },
      { id: 'direct_seed', name: 'Direct Seeded', nameKn: 'ನೇರ ಬಿತ್ತನೆ', nameHi: 'सीधी बुवाई' }
    ],
    varieties: [
      { id: 'byadagi_kaddi', name: 'Byadagi Kaddi (GI Deep Red)', durationDays: 160, type: 'Color Special' },
      { id: 'byadagi_dabbi', name: 'Byadagi Dabbi', durationDays: 155, type: 'Bold Pod' },
      { id: 'guntur_s4', name: 'Guntur Sannam (S4)', durationDays: 150, type: 'Commercial' },
      { id: 'sankeshwar_local', name: 'Sankeshwar Local', durationDays: 145, type: 'Local Desi' }
    ]
  },
  {
    id: 'chickpea',
    name: 'Chickpea (Bengal Gram)',
    nameKn: 'ಕಡಲೆ (ಬೆಂಗಾಲ್ ಗ್ರಾಂ)',
    nameHi: 'चना (बंगाल ग्राम)',
    tBase: 5.0,
    totalStages: 5,
    standardDays: 105,
    varieties: [
      { id: 'jg_11', name: 'JG-11 (Desi Brown)', durationDays: 100, type: 'Desi' },
      { id: 'jaki_9218', name: 'JAKI-9218', durationDays: 105, type: 'Bold Desi' },
      { id: 'kak_2', name: 'KAK-2 (Dollar Kabuli)', durationDays: 115, type: 'Kabuli' }
    ]
  }
];

// GET /api/growth/crops - List all crops and varieties
router.get('/crops', (req, res) => {
  res.json({
    success: true,
    crops: SUPPORTED_CROPS
  });
});

// GET /api/growth/model-info - Report Scikit-learn honest performance metrics
router.get('/model-info', (req, res) => {
  try {
    const metricsPath = path.join(__dirname, '..', 'ml', 'models', 'model_metrics.json');
    if (fs.existsSync(metricsPath)) {
      const data = JSON.parse(fs.readFileSync(metricsPath, 'utf-8'));
      return res.json({ success: true, available: true, metrics: data });
    }
    res.json({
      success: true,
      available: false,
      metrics: null,
      message: 'Trained ML metrics file not yet generated. Run train_growth_model.py.'
    });
  } catch (err) {
    console.error('Model info error:', err);
    res.status(500).json({ success: false, message: 'Failed to load model metrics.' });
  }
});

// POST /api/growth/predict - Real-time AI Crop Growth Stage Prediction
router.post('/predict', optionalAuthenticateToken, async (req, res) => {
  try {
    if (req.authError) {
      return res.status(401).json({ success: false, message: 'Invalid or expired authentication token.' });
    }
    const body = req.body || {};
    const siteCfg = getSiteConfig();
    const {
      cropId,
      variety,
      sowingDate,
      transplantDate,
      plantingMethod = 'direct_seed',
      state = siteCfg.defaultState,
      district = siteCfg.defaultDistrict,
      taluk = '',
      village = '',
      language = 'en',
      farmerObservation
    } = body;

    // Bind persisted history strictly to authenticated JWT user (null for anonymous callers -> no cross-guest leak)
    const resolvedUserId = req.user?.id || null;

    if (!cropId || !sowingDate) {
      return res.status(400).json({
        success: false,
        message: 'Crop and sowing date are required fields.'
      });
    }

    if (!isValidIsoDateString(sowingDate)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid sowing date format. Please use YYYY-MM-DD.'
      });
    }

    const todayIST = getTodayISTDateString();
    if (sowingDate > todayIST) {
      return res.status(400).json({
        success: false,
        message: 'Sowing date cannot be in the future. Please enter the actual date when sowing occurred.'
      });
    }

    // Prevent unreasonable ancient dates (max 3 years back in IST)
    const istAnchor = new Date(`${todayIST}T00:00:00Z`);
    istAnchor.setUTCDate(istAnchor.getUTCDate() - 1096);
    const threeYearsAgo = istAnchor.toISOString().split('T')[0];
    if (sowingDate < threeYearsAgo) {
      return res.status(400).json({
        success: false,
        message: 'Sowing date must be within the last 3 years.'
      });
    }

    let cleanTransplantDate = transplantDate || null;
    if (cleanTransplantDate) {
      if (!isValidIsoDateString(cleanTransplantDate)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid transplant date format. Please use YYYY-MM-DD.'
        });
      }
      if (cleanTransplantDate < sowingDate) {
        return res.status(400).json({
          success: false,
          message: 'Transplanting date cannot be earlier than the sowing date.'
        });
      }
    }

    const safeObs = typeof farmerObservation === 'string' && farmerObservation.trim()
      ? farmerObservation.trim().slice(0, 120)
      : null;

    const result = await executeCropGrowthStagePrediction({
      userId: resolvedUserId,
      cropId: String(cropId).trim(),
      variety: typeof variety === 'string' ? variety.trim().slice(0, 80) : '',
      sowingDate,
      transplantDate: cleanTransplantDate,
      plantingMethod: typeof plantingMethod === 'string' ? plantingMethod.trim().slice(0, 60) : 'direct_seed',
      state: typeof state === 'string' ? state.trim().slice(0, 100) : siteCfg.defaultState,
      district: typeof district === 'string' ? district.trim().slice(0, 100) : siteCfg.defaultDistrict,
      taluk: typeof taluk === 'string' ? taluk.trim().slice(0, 100) : '',
      village: typeof village === 'string' ? village.trim().slice(0, 100) : '',
      lat: Number.isFinite(Number(body.lat)) ? Number(body.lat) : null,
      lon: Number.isFinite(Number(body.lon)) ? Number(body.lon) : null,
      language: ['en', 'kn', 'hi'].includes(language) ? language : 'en',
      farmerObservation: safeObs
    });

    res.json(result);
  } catch (err) {
    const msg = String(err?.message || '');
    if (msg.includes('is not currently configured') || msg.includes('Sowing date') || msg.includes('Invalid')) {
      return res.status(400).json({ success: false, message: msg });
    }
    if (msg.includes('Failed to launch Python engine') || msg.includes('Missing Python ML dependency') || msg.includes('ENOENT')) {
      console.error('Crop growth stage Python ML runtime unavailable:', msg);
      return res.status(503).json({
        success: false,
        code: 'ML_RUNTIME_UNAVAILABLE',
        message: 'Crop growth ML engine (Python/scikit-learn) is not installed on this server runtime. Deploy with Docker or install server/ml/requirements.txt to enable predictions.'
      });
    }
    console.error('Crop growth stage prediction error:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to calculate crop growth stage prediction. Please try again.'
    });
  }
});

// GET /api/growth/history - Scoped strictly to authenticated user (or admin ?userId=...)
router.get('/history', optionalAuthenticateToken, (req, res) => {
  try {
    if (req.authError) {
      return res.status(401).json({ success: false, message: 'Invalid or expired authentication token.' });
    }
    if (!req.user?.id) {
      return res.json({ success: true, count: 0, history: [] });
    }
    let targetUserId = req.user.id;
    if (req.user.role === 'admin' && typeof req.query.userId === 'string' && req.query.userId.trim()) {
      targetUserId = req.query.userId.trim();
    }
    const history = getFarmerGrowthHistory(targetUserId);
    res.json({
      success: true,
      count: history.length,
      history
    });
  } catch (err) {
    console.error('Growth history error:', err);
    res.status(500).json({ success: false, message: 'Failed to load growth prediction history.' });
  }
});

// POST /api/growth/feedback - Authenticated owner or admin confirmation of actual growth stage
router.post('/feedback', optionalAuthenticateToken, (req, res) => {
  try {
    if (req.authError) {
      return res.status(401).json({ success: false, message: 'Invalid or expired authentication token.' });
    }
    if (!req.user?.id) {
      return res.status(401).json({ success: false, message: 'Authentication required to submit field stage feedback.' });
    }
    const body = req.body || {};
    const { predictionId, observedStageId, observedStageName, comments } = body;

    if (!predictionId || !observedStageId) {
      return res.status(400).json({ success: false, message: 'Missing predictionId or observedStageId.' });
    }

    const existing = db.findById('cropGrowthPredictions', predictionId);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Prediction record not found.' });
    }

    const isAdmin = req.user.role === 'admin';
    if (!isAdmin && existing.userId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized to update feedback for this prediction.' });
    }

    const updated = db.update('cropGrowthPredictions', predictionId, {
      farmerObservation: String(observedStageId).slice(0, 60),
      farmerConfirmedStage: {
        stageId: String(observedStageId).slice(0, 60),
        stageName: String(observedStageName || observedStageId).slice(0, 120),
        confirmedAt: new Date().toISOString(),
        comments: typeof comments === 'string' ? comments.slice(0, 500) : ''
      }
    });

    res.json({
      success: true,
      message: 'Field observation recorded successfully to calibrate future estimates.',
      record: updated
    });
  } catch (err) {
    console.error('Growth feedback error:', err);
    res.status(500).json({ success: false, message: 'Failed to record growth feedback.' });
  }
});

export default router;

