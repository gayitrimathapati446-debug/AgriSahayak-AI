import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { db } from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
let PACKAGE_VERSION = '2.2.0';
try {
  const pkg = JSON.parse(fs.readFileSync(path.resolve(__dirname, '..', 'package.json'), 'utf8'));
  if (pkg?.version && pkg.version !== '0.0.0') {
    PACKAGE_VERSION = String(pkg.version);
  }
} catch {
  // Use default fallback version
}

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype', 'tostring', 'valueof']);

function envStr(key, fallback = '') {
  const val = process.env[key];
  return typeof val === 'string' && val.trim() ? val.trim() : fallback;
}

function envInt(key, fallback) {
  const n = Number.parseInt(process.env[key], 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

function parseTrustProxy(raw) {
  if (!raw) return false;
  if (raw === 'true') return true;
  if (/^\d+$/.test(raw)) return Number.parseInt(raw, 10);
  return raw;
}

export function getTodayIST() {
  return new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().split('T')[0];
}

export function getCurrentYearIST() {
  return Number.parseInt(getTodayIST().slice(0, 4), 10);
}

export function getCurrentSeason() {
  const istDate = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
  const monthIdx = istDate.getUTCMonth(); // 0-11
  if (monthIdx >= 5 && monthIdx <= 9) {
    return { id: 'Kharif', en: 'Kharif', kn: 'ಖರೀಫ್', hi: 'खरीफ' };
  }
  if (monthIdx >= 3 && monthIdx <= 4) {
    return { id: 'Zaid', en: 'Zaid', kn: 'ಜೈದ್ (ಬೇಸಿಗೆ)', hi: 'जायद' };
  }
  return { id: 'Rabi', en: 'Rabi', kn: 'ರಬಿ (ಹಿಂಗಾರು)', hi: 'रबी' };
}

export const SERVER_CONFIG = {
  get port() { return envInt('PORT', 5000); },
  get appVersion() { return PACKAGE_VERSION; },
  get isProd() { return envStr('NODE_ENV') === 'production'; },
  get trustProxy() { return parseTrustProxy(envStr('TRUST_PROXY', '')); },
  get setupAdminToken() { return envStr('SETUP_ADMIN_TOKEN', ''); },
  get corsOrigins() {
    return envStr('CORS_ORIGINS', '')
      .split(',')
      .map(s => s.trim().replace(/^['"]|['"]$/g, '').replace(/\/+$/, ''))
      .filter(Boolean);
  },
  get jwtExpiresIn() { return envStr('JWT_EXPIRES_IN', '7d'); },
  get jsonBodyLimit() { return envStr('JSON_BODY_LIMIT', '2mb'); },
  get imageBodyLimit() { return envStr('IMAGE_BODY_LIMIT', '12mb'); },
  get globalRateWindowMs() { return envInt('GLOBAL_RATE_WINDOW_MS', 15 * 60 * 1000); },
  get globalRateMax() { return envInt('GLOBAL_RATE_LIMIT_MAX', 600); },
  get authRateWindowMs() { return envInt('AUTH_RATE_WINDOW_MS', 15 * 60 * 1000); },
  get authRateMax() { return envInt('AUTH_RATE_LIMIT_MAX', 40); },
  get aiRateWindowMs() { return envInt('AI_RATE_WINDOW_MS', 15 * 60 * 1000); },
  get aiRateMax() { return envInt('AI_RATE_LIMIT_MAX', 120); },
  get geminiModel() { return envStr('GEMINI_MODEL', 'gemini-4-hydrogen'); },
  get openMeteoBaseUrl() { return envStr('OPEN_METEO_API_URL', 'https://api.open-meteo.com/v1/forecast'); },
  get openMeteoArchiveUrl() { return envStr('OPEN_METEO_ARCHIVE_URL', 'https://archive-api.open-meteo.com/v1/archive'); },
  get openMeteoGeocodingUrl() { return envStr('OPEN_METEO_GEOCODING_URL', 'https://geocoding-api.open-meteo.com/v1/search'); },
  get nasaPowerBaseUrl() { return envStr('NASA_POWER_API_URL', 'https://power.larc.nasa.gov/api/temporal/daily/point'); },
  get dataGovApiKey() { return envStr('DATA_GOV_API_KEY', ''); },
  get dataGovApiUrl() { return envStr('DATA_GOV_API_URL', 'https://api.data.gov.in/resource'); },
  get dataGovMarketResourceId() { return envStr('DATA_GOV_MARKET_RESOURCE_ID', '9ef84268-d588-465a-a308-a864a43d0070'); }
};

export function getDefaultSiteConfig() {
  return {
    id: 'primary_site_config',
    appName: envStr('APP_NAME', 'AgriSahayak AI'),
    appSubtitle: envStr('APP_SUBTITLE', 'Smart Farming & Weather'),
    tagline: envStr('APP_TAGLINE', 'Empowering Farmers with Smart AI, Weather Intelligence & Soil Science'),
    helplineNumber: envStr('HELPLINE_NUMBER', '1800-180-1551'),
    helplineLabel: envStr('HELPLINE_LABEL', 'Toll-Free Kisan Call Centre'),
    ministryName: envStr('MINISTRY_NAME', 'Ministry of Agriculture & Farmers Welfare, Govt of India'),
    officialPortalUrl: envStr('DEFAULT_OFFICIAL_PORTAL_URL', 'https://agricoop.nic.in'),
    defaultStateId: envStr('DEFAULT_STATE_ID', 'KA'),
    defaultState: envStr('DEFAULT_STATE', 'Karnataka'),
    defaultDistrictId: envStr('DEFAULT_DISTRICT_ID', 'KA_BENGALURU_URBAN'),
    defaultDistrict: envStr('DEFAULT_DISTRICT', 'Bengaluru Urban'),
    defaultCropId: envStr('DEFAULT_CROP_ID', 'rice'),
    defaultCrop: envStr('DEFAULT_CROP', 'Rice'),
    defaultSoilType: envStr('DEFAULT_SOIL_TYPE', 'red'),
    defaultLandSize: Number(envStr('DEFAULT_LAND_SIZE', '2.0')) || 2.0,
    supportedLanguages: [
      { code: 'en', label: 'English', nativeLabel: 'English' },
      { code: 'kn', label: 'Kannada', nativeLabel: 'ಕನ್ನಡ' },
      { code: 'hi', label: 'Hindi', nativeLabel: 'हिंदी' }
    ]
  };
}

export function getSiteConfig() {
  const defaults = getDefaultSiteConfig();
  const stored = db.findById('siteConfig', 'primary_site_config');
  if (!stored) return defaults;
  return {
    ...defaults,
    ...stored,
    supportedLanguages: Array.isArray(stored.supportedLanguages) && stored.supportedLanguages.length > 0
      ? stored.supportedLanguages
      : defaults.supportedLanguages
  };
}

export function updateSiteConfig(updates = {}) {
  const allowed = [
    'appName', 'appSubtitle', 'tagline',
    'helplineNumber', 'helplineLabel', 'ministryName', 'officialPortalUrl',
    'defaultStateId', 'defaultState', 'defaultDistrictId', 'defaultDistrict',
    'defaultCropId', 'defaultCrop', 'defaultSoilType', 'defaultLandSize'
  ];
  const clean = {};
  for (const key of allowed) {
    if (updates[key] !== undefined && updates[key] !== null) {
      if (key === 'defaultLandSize') {
        const n = Number(updates[key]);
        if (Number.isFinite(n) && n > 0 && n <= 1000) clean[key] = n;
      } else {
        const s = String(updates[key]).trim().slice(0, 300);
        if (s) clean[key] = s;
      }
    }
  }
  if (Array.isArray(updates.supportedLanguages) && updates.supportedLanguages.length > 0) {
    const validLangs = updates.supportedLanguages
      .filter(l => l && typeof l.code === 'string' && ['en', 'kn', 'hi'].includes(l.code.trim().toLowerCase()))
      .map(l => ({
        code: l.code.trim().toLowerCase(),
        label: String(l.label || l.code).trim().slice(0, 40),
        nativeLabel: String(l.nativeLabel || l.label || l.code).trim().slice(0, 40)
      }));
    if (validLangs.length > 0) {
      clean.supportedLanguages = validLangs;
    }
  }
  const existing = db.findById('siteConfig', 'primary_site_config');
  if (existing) {
    return db.update('siteConfig', 'primary_site_config', clean);
  }
  return db.insert('siteConfig', { ...getDefaultSiteConfig(), ...clean, id: 'primary_site_config' });
}

export function getDynamicMspMap(fallbackMap = {}) {
  const result = {};
  for (const [k, v] of Object.entries(fallbackMap || {})) {
    const key = String(k || '').trim().toLowerCase();
    if (key && !FORBIDDEN_KEYS.has(key) && Number.isFinite(Number(v)) && Number(v) > 0) {
      result[key] = Number(v);
    }
  }
  const stored = db.get('mspRates');
  for (const row of stored) {
    const key = String(row?.cropId || '').trim().toLowerCase();
    if (key && !FORBIDDEN_KEYS.has(key) && Number.isFinite(Number(row.msp)) && Number(row.msp) > 0) {
      result[key] = Number(row.msp);
    }
  }
  return result;
}
