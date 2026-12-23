import express from 'express';
import { db } from '../db.js';
import { optionalAuthenticateToken } from './auth.js';
import { calculateIrrigationAdvisory } from '../services/irrigationEngine.js';
import { fetchLiveWeather } from '../services/weatherService.js';

const router = express.Router();

router.post('/calculate', optionalAuthenticateToken, async (req, res) => {
  try {
    const payload = req.body || {};
    const isBlank = v => v === undefined || v === null || v === '';
    const missingTemp = isBlank(payload.currentTemp);
    const missingHum = isBlank(payload.humidity);
    const missingRain = isBlank(payload.rainForecast48h);

    let enrichedPayload = { ...payload };
    if (missingTemp || missingHum || missingRain) {
      try {
        const district = payload.district || req.user?.district || '';
        const state = payload.state || req.user?.state || '';
        const liveW = await fetchLiveWeather(district, state, payload.taluk || '', payload.village || '');
        if (liveW?.success && liveW.current) {
          if (missingTemp && liveW.current.temperature != null) {
            enrichedPayload.currentTemp = liveW.current.temperature;
          }
          if (missingHum && liveW.current.humidity != null) {
            enrichedPayload.humidity = liveW.current.humidity;
          }
          if (missingRain && Array.isArray(liveW.daily)) {
            const rain48 = (liveW.daily[0]?.rainSum || 0) + (liveW.daily[1]?.rainSum || 0);
            enrichedPayload.rainForecast48h = Math.round(rain48 * 10) / 10;
          }
        }
      } catch (wErr) {
        console.warn('Irrigation live weather enrichment notice:', wErr.message);
      }
    }

    const advisory = calculateIrrigationAdvisory(enrichedPayload);

    if (req.user?.id && advisory) {
      try {
        db.transaction(() => {
          db.insert('irrigationLogs', {
            userId: req.user.id,
            crop: advisory.crop,
            stage: advisory.stage,
            soilType: advisory.soilType,
            method: advisory.method,
            landSize: advisory.landSize,
            totalLitresPerDay: advisory.totalLitresPerDay,
            pumpHours: advisory.pumpHours,
            action: advisory.action,
            severity: advisory.severity
          });
          const existing = db.filter('irrigationLogs', l => l.userId === req.user.id)
            .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
          if (existing.length > 30) {
            const stale = new Set(existing.slice(30).map(r => r.id));
            db.removeWhere('irrigationLogs', l => stale.has(l.id));
          }
        });
      } catch (logErr) {
        console.warn('Irrigation log persistence warning:', logErr.message);
      }
    }

    res.json({
      success: true,
      advisory
    });
  } catch (err) {
    console.error('Irrigation calculate error:', err);
    res.status(500).json({ success: false, message: 'Failed to calculate irrigation advisory.' });
  }
});

export default router;
