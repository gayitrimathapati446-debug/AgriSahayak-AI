import fs from 'fs';
import express from 'express';
import { db, getDatabasePath } from '../db.js';
import { requireAdmin } from './auth.js';
import { SERVER_CONFIG, getSiteConfig, getDynamicMspMap } from '../config.js';
import { MSP_RATES } from '../services/marketEngine.js';
import { verifyGeminiAuth } from '../services/geminiService.js';

const router = express.Router();

function queryStr(val) {
  return typeof val === 'string' ? val.trim() : '';
}

// Admin Overview Statistics (100% live DB metrics & service health)
router.get('/stats', requireAdmin, async (req, res) => {
  try {
    const users = db.get('users');
    const farmers = users.filter(u => u.role !== 'admin');
    const schemes = db.get('governmentSchemes');
    const marketPrices = db.get('marketPrices');
    const soilTests = db.get('soilTests');
    const growthPredictions = db.get('cropGrowthPredictions');
    const aiConversations = db.get('aiConversations');

    const statesSet = new Set();
    const districtsSet = new Set();
    const cropsSet = new Set();

    const twentyFourHoursAgo = Date.now() - 24 * 60 * 60 * 1000;
    let activeFarmersToday = 0;

    farmers.forEach(f => {
      if (f.state) statesSet.add(f.state);
      if (f.district) districtsSet.add(f.district);
      if (f.primaryCrop) cropsSet.add(f.primaryCrop);
      const lastActive = new Date(f.lastLoginAt || f.updatedAt || f.createdAt || 0).getTime();
      if (Number.isFinite(lastActive) && lastActive >= twentyFourHoursAgo) {
        activeFarmersToday += 1;
      }
    });

    marketPrices.forEach(p => {
      if (p.crop) cropsSet.add(p.crop);
    });

    const activeSchemes = schemes.filter(s => s.isActive !== false).length;
    const geminiStatus = await verifyGeminiAuth().catch(() => ({ configured: false, authenticated: false, error: 'UNREACHABLE' }));

    let dbHealthy = false;
    try {
      fs.accessSync(getDatabasePath(), fs.constants.R_OK | fs.constants.W_OK);
      dbHealthy = true;
    } catch {
      dbHealthy = false;
    }

    const geminiReady = Boolean(geminiStatus.configured && geminiStatus.authenticated);
    const aiOperational = geminiReady;

    const services = [
      {
        name: 'Open-Meteo Weather & Geocoding API',
        status: SERVER_CONFIG.openMeteoBaseUrl ? 'CONFIGURED' : 'UNCONFIGURED',
        latencyMs: null
      },
      {
        name: `Gemini LLM (${SERVER_CONFIG.geminiModel})`,
        status: geminiReady ? 'OPERATIONAL' : (geminiStatus.error || 'UNAVAILABLE'),
        latencyMs: null
      },
      {
        name: 'APMC Mandi Price & MSP Engine',
        status: SERVER_CONFIG.dataGovApiKey ? 'LIVE_ENABLED' : 'BASELINE_READY',
        latencyMs: null
      },
      {
        name: 'Atomic JSON Storage Engine',
        status: dbHealthy ? 'HEALTHY' : 'DEGRADED',
        latencyMs: null
      }
    ];

    const computedHealthScore = (dbHealthy ? 60 : 20) + (aiOperational ? 30 : 10) + (SERVER_CONFIG.openMeteoBaseUrl ? 10 : 0);

    res.json({
      success: true,
      stats: {
        totalUsers: users.length,
        totalFarmers: farmers.length,
        activeFarmersToday,
        totalSchemes: schemes.length,
        activeSchemes,
        totalMarketRecords: marketPrices.length,
        totalSoilTests: soilTests.length,
        totalGrowthPredictions: growthPredictions.length,
        totalAiConsultations: aiConversations.length,
        trackedCropsCount: cropsSet.size,
        registeredDistrictsCount: districtsSet.size,
        registeredStatesCount: statesSet.size,
        systemHealthScore: computedHealthScore,
        siteConfig: getSiteConfig(),
        mspRates: getDynamicMspMap(MSP_RATES),
        services
      }
    });
  } catch (err) {
    console.error('Admin stats error:', err);
    res.status(500).json({ success: false, message: 'Failed to retrieve admin stats.' });
  }
});

// Admin: List registered farmers (excludes admin accounts by default unless ?includeAdmins=true)
router.get('/farmers', requireAdmin, (req, res) => {
  try {
    const search = queryStr(req.query.search).toLowerCase();
    const includeAdmins = queryStr(req.query.includeAdmins) === 'true';
    let users = db.get('users');

    if (!includeAdmins) {
      users = users.filter(u => u.role !== 'admin');
    }

    if (search) {
      users = users.filter(u =>
        String(u.fullName || '').toLowerCase().includes(search) ||
        String(u.mobile || '').includes(search) ||
        String(u.district || '').toLowerCase().includes(search) ||
        String(u.state || '').toLowerCase().includes(search) ||
        String(u.primaryCrop || '').toLowerCase().includes(search)
      );
    }

    const safeUsers = users.map(u => {
      const copy = { ...u };
      delete copy.passwordHash;
      return copy;
    });

    res.json({
      success: true,
      total: safeUsers.length,
      farmers: safeUsers
    });
  } catch (err) {
    console.error('Admin farmers list error:', err);
    res.status(500).json({ success: false, message: 'Failed to retrieve farmer list.' });
  }
});

// Admin: Delete farmer account and clean up owned predictions/tests/conversations
router.delete('/farmers/:id', requireAdmin, (req, res) => {
  try {
    const targetUser = db.findById('users', req.params.id);
    if (!targetUser) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    if (targetUser.role === 'admin') {
      return res.status(400).json({ success: false, message: 'Cannot delete system administrator account.' });
    }

    db.transaction(() => {
      db.remove('users', req.params.id);
      db.removeWhere('cropGrowthPredictions', r => r.userId === req.params.id);
      db.removeWhere('soilTests', r => r.userId === req.params.id);
      db.removeWhere('soilImageAssessments', r => r.userId === req.params.id);
      db.removeWhere('irrigationLogs', r => r.userId === req.params.id);
      db.removeWhere('aiConversations', r => r.userId === req.params.id);
    });

    res.json({ success: true, message: 'Farmer account deleted successfully.' });
  } catch (err) {
    console.error('Admin delete farmer error:', err);
    res.status(500).json({ success: false, message: 'Failed to delete farmer account.' });
  }
});

export default router;
