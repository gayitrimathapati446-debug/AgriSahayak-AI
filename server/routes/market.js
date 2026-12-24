import express from 'express';
import { db } from '../db.js';
import { requireAdmin } from './auth.js';
import {
  SERVER_CONFIG,
  getSiteConfig,
  getTodayIST,
  getCurrentSeason,
  getDynamicMspMap
} from '../config.js';
import {
  queryMarketPrices,
  fetchLiveAgmarknetPrices,
  getMarketPriceTrend,
  getMarketPriceForecast,
  getMarketAwareCropRecommendations,
  getMarketsForDistrict,
  findCommodity,
  getEffectiveMsp,
  COMMODITIES,
  MSP_RATES
} from '../services/marketEngine.js';
import { generateGeminiMarketIntelligence, checkGeminiStatus } from '../services/geminiService.js';
import { getCachedIndiaLocations } from './locations.js';

const router = express.Router();

function queryStr(val, fallback = '') {
  return typeof val === 'string' && val.trim() ? val.trim() : fallback;
}

function getDefaultLocationIds() {
  const cfg = getSiteConfig();
  return {
    stateId: cfg.defaultStateId || 'KA',
    districtId: cfg.defaultDistrictId || 'KA_BENGALURU_URBAN',
    cropId: cfg.defaultCropId || 'rice'
  };
}

function resolveStateAndDistrictNames(stateId, districtId) {
  const cfg = getSiteConfig();
  const cleanStateId = String(stateId || cfg.defaultStateId || 'KA').trim();
  const cleanDistId = String(districtId || cfg.defaultDistrictId || 'KA_BENGALURU_URBAN').trim();
  const locations = getCachedIndiaLocations();

  let stateName = cleanStateId.toUpperCase() === String(cfg.defaultStateId).toUpperCase()
    ? cfg.defaultState
    : cleanStateId;
  let districtName = cleanDistId.replace(/^[A-Z]{2}_/, '').replace(/_/g, ' ');

  if (locations?.states) {
    const st = locations.states.find(
      s => s.id.toUpperCase() === cleanStateId.toUpperCase() || s.en.toLowerCase() === cleanStateId.toLowerCase()
    );
    if (st) {
      stateName = st.en;
      const dist = (st.districts || []).find(
        d => d.id.toUpperCase() === cleanDistId.toUpperCase() || d.en.toLowerCase() === cleanDistId.toLowerCase()
      );
      if (dist) districtName = dist.en;
    }
  }
  return { stateName, districtName };
}

function resolveCanonicalCommodityId(rawCropId) {
  const cfg = getSiteConfig();
  const cleaned = String(rawCropId || cfg.defaultCropId || 'rice').trim();
  if (cleaned === 'all' || cleaned === 'All') return 'all';
  const exact = COMMODITIES.find(c => c.id === cleaned.toLowerCase());
  if (exact) return exact.id;
  const map = { gram: 'chickpea', bengal_gram: 'chickpea', pulses: 'tur_dal', pigeon_pea: 'tur_dal', arhar: 'tur_dal', paddy: 'rice' };
  if (map[cleaned.toLowerCase()]) return map[cleaned.toLowerCase()];
  return findCommodity(cleaned)?.id || cleaned.toLowerCase();
}

// GET /api/market/prices - Query mandi prices (with optional live data.gov.in Agmarknet merge + live DB overrides)
router.get('/prices', async (req, res) => {
  try {
    const defaults = getDefaultLocationIds();
    const resolvedStateId = queryStr(req.query.stateId || req.query.state, defaults.stateId);
    const resolvedDistrictId = queryStr(req.query.districtId || req.query.district, defaults.districtId);
    const rawCropId = queryStr(req.query.cropId || req.query.crop, 'all');
    const resolvedCropId = rawCropId === 'all' ? 'all' : resolveCanonicalCommodityId(rawCropId);
    const resolvedMarketId = queryStr(req.query.marketId || req.query.market, 'all');
    const resolvedSearch = queryStr(req.query.search, '');

    const result = queryMarketPrices({
      stateId: resolvedStateId,
      districtId: resolvedDistrictId,
      cropId: resolvedCropId,
      marketId: resolvedMarketId,
      searchQuery: resolvedSearch
    });

    // If user configured DATA_GOV_API_KEY, pull live Agmarknet feed for this state/district/crop
    if (SERVER_CONFIG.dataGovApiKey) {
      const { stateName, districtName } = resolveStateAndDistrictNames(resolvedStateId, resolvedDistrictId);
      const commodityObj = resolvedCropId !== 'all' ? findCommodity(resolvedCropId) : null;
      let liveRows = await fetchLiveAgmarknetPrices({
        stateName,
        districtName,
        commodityName: commodityObj?.en || ''
      });
      if (resolvedMarketId && resolvedMarketId !== 'all' && resolvedMarketId !== 'All') {
        const mktLower = resolvedMarketId.toLowerCase();
        liveRows = liveRows.filter(r =>
          String(r.marketId || '').toLowerCase() === mktLower ||
          String(r.market || '').toLowerCase().includes(mktLower)
        );
      }
      if (resolvedSearch) {
        const sq = resolvedSearch.toLowerCase();
        liveRows = liveRows.filter(r =>
          String(r.crop || '').toLowerCase().includes(sq) ||
          String(r.market || '').toLowerCase().includes(sq) ||
          String(r.variety || '').toLowerCase().includes(sq)
        );
      }
      if (liveRows.length > 0) {
        result.data = [...liveRows, ...(result.data || [])];
        result.total = result.data.length;
        result.isLive = true;
        result.isDemoData = false;
        result.dataLabel = 'Live Official Agmarknet / data.gov.in Feed + Verified APMC Benchmarks';
        const modals = result.data.map(r => r.modalPrice).filter(p => Number.isFinite(p) && p > 0);
        if (result.summary && modals.length > 0) {
          const minModal = Math.min(...modals);
          const maxModal = Math.max(...modals);
          const avgModal = Math.round(modals.reduce((a, b) => a + b, 0) / modals.length);
          const bestRec = result.data.reduce((prev, curr) => (curr.modalPrice > prev.modalPrice ? curr : prev), result.data[0]);
          result.summary.totalRecords = result.data.length;
          result.summary.totalApmcs = new Set(result.data.map(r => r.marketId || r.market)).size;
          result.summary.latestModalPrice = result.data[0]?.modalPrice || avgModal;
          result.summary.minModalPrice = minModal;
          result.summary.maxModalPrice = maxModal;
          result.summary.avgModalPrice = avgModal;
          result.summary.priceSpread = maxModal - minModal;
          result.summary.bestMarket = {
            marketId: bestRec.marketId,
            marketEn: bestRec.marketEn || bestRec.market,
            marketKn: bestRec.marketKn || bestRec.market,
            modalPrice: bestRec.modalPrice,
            variety: bestRec.variety
          };
        }
      }
    }

    res.json(result);
  } catch (err) {
    console.error('Market prices fetch error:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve APMC market prices. Please retry.'
    });
  }
});

// GET /api/market/trend - Historical price trends (7, 30, 90 days)
router.get('/trend', (req, res) => {
  try {
    const defaults = getDefaultLocationIds();
    const stateId = queryStr(req.query.stateId, defaults.stateId);
    const districtId = queryStr(req.query.districtId, defaults.districtId);
    const cropId = resolveCanonicalCommodityId(queryStr(req.query.cropId, defaults.cropId));
    if (cropId === 'all') {
      return res.status(400).json({
        success: false,
        hasData: false,
        message: 'Please select a specific crop ID for price trend analysis.'
      });
    }
    const rawDays = parseInt(queryStr(req.query.days, '30'), 10);
    const days = Number.isFinite(rawDays) && rawDays >= 7 && rawDays <= 90 ? rawDays : 30;

    const trend = getMarketPriceTrend({
      stateId,
      districtId,
      cropId,
      days
    });

    res.json(trend);
  } catch (err) {
    console.error('Market price trend error:', err);
    res.status(500).json({
      success: false,
      hasData: false,
      message: 'Insufficient historical data for trend analysis.'
    });
  }
});

// GET /api/market/forecast - Statistical estimated price forecast
router.get('/forecast', (req, res) => {
  try {
    const defaults = getDefaultLocationIds();
    const stateId = queryStr(req.query.stateId, defaults.stateId);
    const districtId = queryStr(req.query.districtId, defaults.districtId);
    const rawCrop = queryStr(req.query.cropId, defaults.cropId);

    if (!rawCrop || rawCrop === 'all' || rawCrop === 'All') {
      return res.json({
        success: true,
        available: false,
        reason: 'Please select a specific crop to view estimated price forecast.'
      });
    }

    const forecast = getMarketPriceForecast({
      stateId,
      districtId,
      cropId: resolveCanonicalCommodityId(rawCrop)
    });

    res.json(forecast);
  } catch (err) {
    console.error('Market price forecast error:', err);
    res.status(500).json({
      success: false,
      available: false,
      reason: 'Price forecast unavailable for the selected location.'
    });
  }
});

// POST /api/market/recommendations - Market-aware crop recommendation engine
router.post('/recommendations', (req, res) => {
  try {
    const body = req.body || {};
    const cfg = getSiteConfig();
    const activeSeason = getCurrentSeason().id;
    const stateId = queryStr(body.stateId, cfg.defaultStateId || 'KA');
    const districtId = queryStr(body.districtId, cfg.defaultDistrictId || 'KA_BENGALURU_URBAN');
    const soilType = queryStr(body.soilType, cfg.defaultSoilType || 'Red Soil');
    const season = queryStr(body.season, activeSeason);
    const irrigationAvailability = queryStr(body.irrigationAvailability, 'Irrigated');
    const soilNutrients = body.soilNutrients && typeof body.soilNutrients === 'object' ? body.soilNutrients : null;

    const recommendations = getMarketAwareCropRecommendations({
      stateId,
      districtId,
      soilType,
      season,
      irrigationAvailability,
      userSoilNutrients: soilNutrients
    });

    res.json(recommendations);
  } catch (err) {
    console.error('Market-aware crop recommendation error:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to generate market-aware crop recommendations.'
    });
  }
});

// GET /api/market/markets - Get all APMC mandis for a district
router.get('/markets', (req, res) => {
  try {
    const defaults = getDefaultLocationIds();
    const districtId = queryStr(req.query.districtId, defaults.districtId);
    const markets = getMarketsForDistrict(districtId);

    res.json({
      success: true,
      count: markets.length,
      markets: markets.map(m => ({
        id: m.id,
        value: m.id,
        en: m.en,
        kn: m.kn,
        label: `${m.en} / ${m.kn}`
      }))
    });
  } catch (err) {
    console.error('APMC list fetch error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch APMC markets.' });
  }
});

// GET /api/market/commodities - Get canonical commodity catalog with live DB MSP values
router.get('/commodities', (req, res) => {
  try {
    const mspMap = getDynamicMspMap(MSP_RATES);
    res.json({
      success: true,
      count: COMMODITIES.length,
      commodities: COMMODITIES.map(c => ({
        id: c.id,
        en: c.en,
        kn: c.kn,
        hi: c.hi || c.en,
        category: c.category,
        categoryKn: c.categoryKn,
        unit: c.unit,
        unitKn: c.unitKn,
        msp: mspMap[c.id] ?? c.msp ?? null
      }))
    });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to fetch commodities catalog.' });
  }
});

// Admin: Add or update APMC commodity price (upserts matching market+crop record so changes immediately reflect in /prices)
router.post('/update', requireAdmin, (req, res) => {
  try {
    const body = req.body || {};
    const state = queryStr(body.state);
    const district = queryStr(body.district);
    const market = queryStr(body.market);
    const crop = queryStr(body.crop);
    const variety = queryStr(body.variety, 'Standard Quality');
    const modalPrice = Number(body.modalPrice);

    if (!state || !district || !market || !crop || !Number.isFinite(modalPrice) || modalPrice <= 0) {
      return res.status(400).json({ success: false, message: 'Missing or invalid required commodity fields (positive modalPrice required).' });
    }

    const rawMin = body.minPrice !== undefined && body.minPrice !== '' ? Number(body.minPrice) : NaN;
    const rawMax = body.maxPrice !== undefined && body.maxPrice !== '' ? Number(body.maxPrice) : NaN;
    const minPrice = Number.isFinite(rawMin) && rawMin > 0 && rawMin <= modalPrice
      ? Math.round(rawMin)
      : Math.round(modalPrice * 0.92);
    const maxPrice = Number.isFinite(rawMax) && rawMax >= modalPrice
      ? Math.round(rawMax)
      : Math.round(modalPrice * 1.08);

    const canonicalCropId = resolveCanonicalCommodityId(crop);
    const todayDate = getTodayIST();

    const existing = db.findOne('marketPrices', p =>
      String(p.district || '').toLowerCase() === district.toLowerCase() &&
      String(p.market || '').toLowerCase() === market.toLowerCase() &&
      (String(p.cropId || '').toLowerCase() === canonicalCropId || String(p.crop || '').toLowerCase() === crop.toLowerCase())
    );

    const payload = {
      state,
      district,
      market,
      crop,
      cropId: canonicalCropId,
      variety,
      minPrice,
      maxPrice,
      modalPrice: Math.round(modalPrice),
      date: todayDate,
      isLive: body.isLive !== false,
      source: 'Admin APMC Terminal (Verified Update)'
    };

    const saved = existing
      ? db.update('marketPrices', existing.id, payload)
      : db.insert('marketPrices', payload);

    res.status(existing ? 200 : 201).json({
      success: true,
      message: existing ? 'Mandi price entry updated successfully' : 'Mandi price entry saved successfully',
      data: saved
    });
  } catch (err) {
    console.error('Admin market update error:', err);
    res.status(500).json({ success: false, message: 'Failed to update market price.' });
  }
});

// POST /api/market/ai-advisor - Gemini 3.8 Flash (primary) -> Deterministic advisory fallback
router.post('/ai-advisor', async (req, res) => {
  try {
    const body = req.body || {};
    const defaults = getDefaultLocationIds();
    const stateId = queryStr(body.stateId, defaults.stateId);
    const districtId = queryStr(body.districtId, defaults.districtId);
    const canonicalCropId = resolveCanonicalCommodityId(queryStr(body.cropId, defaults.cropId));
    const cropId = canonicalCropId === 'all' ? defaults.cropId : canonicalCropId;
    const marketId = queryStr(body.marketId, 'all');
    const userQuestion = queryStr(body.userQuestion, '').slice(0, 1000);
    const language = ['en', 'kn', 'hi'].includes(body.language) ? body.language : 'en';

    const { stateName, districtName } = resolveStateAndDistrictNames(stateId, districtId);

    const queryResult = queryMarketPrices({
      stateId,
      districtId,
      cropId,
      marketId
    });

    const records = queryResult.data || [];
    const commodityInfo = COMMODITIES.find(c => c.id === cropId) || { en: cropId, kn: cropId, hi: cropId, unit: 'Quintal', baseModal: 2200 };
    const unitLabel = String(commodityInfo.unit || 'Quintal').replace(/^₹\s*\/\s*/i, '').trim() || 'Quintal';
    const unitLabelKn = String(commodityInfo.unitKn || unitLabel).replace(/^₹\s*\/\s*/i, '').trim() || unitLabel;
    const msp = getEffectiveMsp(cropId, commodityInfo.msp);

    const targetRecord = records[0] || null;
    const baseFallbackModal = commodityInfo.baseModal || 2200;
    const modalPrice = targetRecord?.modalPrice || baseFallbackModal;
    const minPrice = targetRecord?.minPrice || Math.round(baseFallbackModal * 0.9);
    const maxPrice = targetRecord?.maxPrice || Math.round(baseFallbackModal * 1.1);

    let trendDirection = 'Stable';
    let trendPercent = 0;
    try {
      const trend = getMarketPriceTrend({ stateId, districtId, cropId, days: 15 });
      if (trend && trend.metrics) {
        trendDirection = trend.metrics.direction === 'BULLISH_UPWARD'
          ? 'Upward'
          : trend.metrics.direction === 'BEARISH_DOWNWARD'
            ? 'Downward'
            : 'Stable';
        trendPercent = trend.metrics.changePct !== undefined ? trend.metrics.changePct : 0;
      }
    } catch {}

    const nearbyMandis = records.map(r => ({ market: r.market, modalPrice: r.modalPrice })).slice(0, 4);

    // 1. Primary LLM: Gemini 3.8 Flash
    const geminiStatus = checkGeminiStatus();
    let aiResult = null;

    if (geminiStatus.configured && geminiStatus.authenticated !== false) {
      aiResult = await generateGeminiMarketIntelligence({
        cropName: commodityInfo.en,
        cropId,
        district: districtName,
        state: stateName,
        modalPrice,
        minPrice,
        maxPrice,
        msp,
        unit: unitLabel,
        trendDirection,
        trendPercent,
        nearbyMandis,
        userQuestion,
        language
      });
    }

    // Only Gemini API Key LLM is used; falls back directly to deterministic APMC/MSP engine below if unavailable.

    const recommendedAction = (trendDirection === 'Upward' && (!msp || modalPrice < msp * 1.12))
      ? 'HOLD'
      : 'SELL';

    if (aiResult && aiResult.success && aiResult.text) {
      return res.json({
        success: true,
        source: aiResult.source || 'gemini',
        model: aiResult.model || SERVER_CONFIG.geminiModel,
        verdict: recommendedAction,
        analysis: aiResult.text,
        metrics: {
          modalPrice,
          minPrice,
          maxPrice,
          msp,
          unit: unitLabel,
          mspDiff: msp ? modalPrice - msp : null,
          trendDirection,
          trendPercent,
          cropName: commodityInfo.en,
          cropNameKn: commodityInfo.kn,
          cropNameHi: commodityInfo.hi || commodityInfo.en
        }
      });
    }

    // 2. Deterministic market advisory fallback if Gemini is unavailable
    const isKn = language === 'kn';
    const isHi = language === 'hi';
    const mspStatus = msp
      ? (modalPrice >= msp ? `₹${modalPrice - msp}/${unitLabel} above MSP` : `₹${msp - modalPrice}/${unitLabel} below MSP`)
      : 'Market determined';

    let fallbackText = '';
    if (isKn) {
      fallbackText = `1. **ನೇರ ಮಾರಾಟ ಸಲಹೆ (Direct Selling Advice):**\n${recommendedAction === 'SELL' ? 'ಈಗಲೇ ಮಾರಾಟ ಮಾಡುವುದು (Sell Now)' : 'ತಾತ್ಕಾಲಿಕವಾಗಿ ಕಾಯ್ದಿರಿಸುವುದು (Hold / Store)'} ಉತ್ತಮವಾಗಿದೆ. ಪ್ರಸ್ತುತ ${commodityInfo.kn || commodityInfo.en} ಬೆಲೆಯು ${districtName} ಎಪಿಎಂಸಿಯಲ್ಲಿ ಮಾದರಿ ದರ ₹${modalPrice.toLocaleString('en-IN')}/${unitLabelKn} ಆಗಿದೆ.\n\n2. **ಮಾರುಕಟ್ಟೆ ಮತ್ತು MSP ಬೆಲೆ ವಿಶ್ಲೇಷಣೆ (Price Analysis):**\nಸರಕಾರದ ಕನಿಷ್ಠ ಬೆಂಬಲ ಬೆಲೆ (MSP): ₹${msp ? msp.toLocaleString('en-IN') : 'ಲಭ್ಯವಿಲ್ಲ'}. ಮಾರುಕಟ್ಟೆ ದರವು ${msp && modalPrice >= msp ? 'ಬೆಂಬಲ ಬೆಲೆಗಿಂತ ಅಧಿಕವಾಗಿದೆ.' : 'ಸಾಮಾನ್ಯ ಮಟ್ಟದಲ್ಲಿದೆ.'}\n\n3. **ಮುಂದಿನ 15 ದಿನಗಳ ದರ ನಿರೀಕ್ಷೆ (Trend Outlook):**\nಮಾರುಕಟ್ಟೆ ಪ್ರವೃತ್ತಿ: ${trendDirection} (${trendPercent > 0 ? '+' : ''}${trendPercent}%). ಆವಕ ಹಾಗೂ ಬೇಡಿಕೆಯನ್ನು ಪ್ರತಿದಿನ ಪರಿಶೀಲಿಸಿ.\n\n4. **ಧಾನ್ಯ ಶೇಖರಣಾ ಮುನ್ನೆಚ್ಚರಿಕೆ (Storage Precautions):**\nಧಾನ್ಯದಲ್ಲಿ ತೇವಾಂಶ ಶೇ. 10-12% ಕ್ಕಿಂತ ಕಡಿಮೆ ಇರುವಂತೆ ಖಚಿತಪಡಿಸಿಕೊಳ್ಳಿ. ಒಣ ಜಾಗದಲ್ಲಿ ಗೋಣಿಚೀಲಗಳಲ್ಲಿ ಸಂಗ್ರಹಿಸಿ.\n\n5. **ಹೆಚ್ಚಿನ ಲಾಭಕ್ಕೆ ಶಿಫಾರಸು ಮಾಡಿದ ಮಾರುಕಟ್ಟೆ (Recommended Mandi):**\n${records.length > 0 ? records[0].market : districtName + ' APMC'} ಮಾರುಕಟ್ಟೆಯಲ್ಲಿ ಗರಿಷ್ಠ ದರ ₹${maxPrice.toLocaleString('en-IN')} ದಾಖಲಾಗಿದೆ.`;
    } else if (isHi) {
      fallbackText = `1. **सीधी बिक्री सलाह (Direct Selling Advice):**\n${recommendedAction === 'SELL' ? 'अभी बेचना (Sell Now)' : 'थोड़ा रोककर रखना (Hold / Store)'} उचित है। वर्तमान में ${commodityInfo.hi || commodityInfo.en} का ${districtName} APMC मॉडल भाव ₹${modalPrice.toLocaleString('en-IN')}/${unitLabel} है।\n\n2. **मंडी भाव एवं MSP तुलना (Price Analysis):**\nसरकारी न्यूनतम समर्थन मूल्य (MSP): ₹${msp ? msp.toLocaleString('en-IN') : 'लागू नहीं'}। वर्तमान मंडी भाव MSP से ${mspStatus} है।\n\n3. **15 दिनों का मूल्य रुझान (Trend Outlook):**\nबाजार रुझान: ${trendDirection} (${trendPercent > 0 ? '+' : ''}${trendPercent}%)। आगामी दिनों में आवक बढ़ने पर कीमतों पर नजर रखें।\n\n4. **भंडारण सावधानियां (Storage Precautions):**\nअनाज में नमी 12% से अधिक न हो। भंडारण से पहले धूप में अच्छी तरह सुखाएं और बोरियों को सीलन से बचाएं।\n\n5. **अधिकतम लाभ हेतु अनुशंसित मंडी (Recommended Mandi):**\n${records.length > 0 ? records[0].market : districtName + ' मुख्य मंडी'} में अधिकतम ₹${maxPrice.toLocaleString('en-IN')} तक भाव दर्ज किया गया है।`;
    } else {
      fallbackText = `1. **Direct Selling Advice:**\nRecommendation: **${recommendedAction === 'SELL' ? 'Sell Now' : 'Hold / Store (Staggered Sale)'}**. The current ${districtName} APMC modal price for ${commodityInfo.en} is ₹${modalPrice.toLocaleString('en-IN')}/${unitLabel}. ${recommendedAction === 'HOLD' ? 'With an upward price trend, selling 40-50% now and holding the balance for 10-14 days can improve realization.' : 'Current market rates are favorable; selling now secures profit without storage risk.'}\n\n2. **Price Analysis (Mandi vs MSP):**\nGovernment MSP: ₹${msp ? msp.toLocaleString('en-IN') : 'N/A'}/${unitLabel}. Current APMC modal rate is ${mspStatus}.\n\n3. **15-Day Price Trend Outlook:**\n15-day price trajectory indicates a ${trendDirection} trend (${trendPercent > 0 ? '+' : ''}${trendPercent}%). Track incoming mandi arrivals.\n\n4. **Storage & Post-Harvest Precautions:**\nEnsure moisture level is below 12% before bagging. Use clean, elevated pallets to avoid rodent and fungus damage.\n\n5. **Recommended Mandi & Next Steps:**\nHighest price of ₹${maxPrice.toLocaleString('en-IN')}/${unitLabel} reported at ${records.length > 0 ? records[0].market : districtName + ' APMC Yard'}.`;
    }

    res.json({
      success: true,
      source: 'market_engine',
      model: 'deterministic_rag',
      verdict: recommendedAction,
      analysis: fallbackText,
      metrics: {
        modalPrice,
        minPrice,
        maxPrice,
        msp,
        unit: unitLabel,
        mspDiff: msp ? modalPrice - msp : null,
        trendDirection,
        trendPercent,
        cropName: commodityInfo.en,
        cropNameKn: commodityInfo.kn,
        cropNameHi: commodityInfo.hi || commodityInfo.en
      }
    });
  } catch (err) {
    console.error('Market AI advisor error:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to generate market AI intelligence.'
    });
  }
});

export default router;
