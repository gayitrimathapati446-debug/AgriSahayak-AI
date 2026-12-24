import express from 'express';
import { fetchLiveWeather } from '../services/weatherService.js';
import { getSiteConfig } from '../config.js';

const router = express.Router();

function queryStr(val, fallback = '') {
  return typeof val === 'string' && val.trim() ? val.trim() : fallback;
}

function parseCoordParam(val) {
  if (typeof val === 'number') return val;
  if (typeof val !== 'string' || !val.trim()) return NaN;
  return Number(val.trim());
}

router.get('/current', async (req, res) => {
  try {
    const siteCfg = getSiteConfig();
    const rawLat = parseCoordParam(req.query.lat);
    const rawLon = parseCoordParam(req.query.lon);
    const hasCoords = Number.isFinite(rawLat) && Number.isFinite(rawLon) && rawLat >= -90 && rawLat <= 90 && rawLon >= -180 && rawLon <= 180;

    const district = queryStr(req.query.district, hasCoords ? '' : siteCfg.defaultDistrict);
    const state = queryStr(req.query.state, hasCoords ? '' : siteCfg.defaultState);
    const taluk = queryStr(req.query.taluk, '');
    const village = queryStr(req.query.village, '');
    const bypassCache = req.query.refresh === '1' || req.query.refresh === 'true';

    const weatherData = await fetchLiveWeather(
      district,
      state,
      taluk,
      village,
      hasCoords ? { lat: rawLat, lon: rawLon } : null,
      bypassCache
    );
    res.set({
      'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
      Pragma: 'no-cache',
      Expires: '0'
    });
    if (!weatherData?.success) {
      return res.status(503).json(weatherData);
    }
    res.json(weatherData);
  } catch (err) {
    console.error('Weather route error:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve live weather data'
    });
  }
});

export default router;
