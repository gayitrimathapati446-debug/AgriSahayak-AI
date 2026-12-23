import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { Country, State, City } from 'country-state-city';
import { findNearestKnownLocation } from '../services/weatherService.js';

const router = express.Router();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const LOCATIONS_FILE = path.join(__dirname, '..', 'data', 'indiaLocations.json');

const COUNTRY_MULTILINGUAL = {
  IN: { kn: 'ಭಾರತ', hi: 'भारत' },
  US: { kn: 'ಯುನೈಟೆಡ್ ಸ್ಟೇಟ್ಸ್', hi: 'संयुक्त राज्य अमेरिका' },
  GB: { kn: 'ಯುನೈಟೆಡ್ ಕಿಂಗ್‌ಡಮ್', hi: 'यूनाइटेड किंगडम' },
  CA: { kn: 'ಕೆನಡಾ', hi: 'कनाडा' },
  AU: { kn: 'ಆಸ್ಟ್ರೇಲಿಯಾ', hi: 'ऑस्ट्रेलिया' },
  NP: { kn: 'ನೇಪಾಳ', hi: 'नेपाल' },
  BD: { kn: 'ಬಾಂಗ್ಲಾದೇಶ', hi: 'बांग्लादेश' },
  LK: { kn: 'ಶ್ರೀಲಂಕಾ', hi: 'श्रीलंका' },
  PK: { kn: 'ಪಾಕಿಸ್ತಾನ', hi: 'पाकिस्तान' },
  BT: { kn: 'ಭೂತಾನ್', hi: 'भूटान' },
  AE: { kn: 'ಯುನೈಟೆಡ್ ಅರಬ್ ಎಮಿರೇಟ್ಸ್', hi: 'संयुक्त अरब अमीरात' },
  SG: { kn: 'ಸಿಂಗಾಪುರ್', hi: 'सिंगापुर' },
  MY: { kn: 'ಮಲೇಷಿಯಾ', hi: 'मलेशिया' },
  JP: { kn: 'ಜಪಾನ್', hi: 'जापान' },
  CN: { kn: 'ಚೀನಾ', hi: 'चीन' },
  DE: { kn: 'ಜರ್ಮನಿ', hi: 'जर्मनी' },
  FR: { kn: 'ಫ್ರಾನ್ಸ್', hi: 'फ्रांस' },
  BR: { kn: 'ಬ್ರೆಜಿಲ್', hi: 'ब्राज़ील' },
  ZA: { kn: 'ದಕ್ಷಿಣ ಆಫ್ರಿಕಾ', hi: 'दक्षिण अफ्रीका' },
  KE: { kn: 'ಕೀನ್ಯಾ', hi: 'केन्या' },
  NG: { kn: 'ನೈಜೀರಿಯಾ', hi: 'नाइजीरिया' },
  NZ: { kn: 'ನ್ಯೂಜಿಲೆಂಡ್', hi: 'न्यूज़ीलैंड' }
};

let cachedLocations = null;
let cachedCountries = null;

export function getCachedIndiaLocations() {
  if (!cachedLocations && fs.existsSync(LOCATIONS_FILE)) {
    const raw = fs.readFileSync(LOCATIONS_FILE, 'utf-8');
    cachedLocations = JSON.parse(raw);
  }
  return cachedLocations;
}

function getAllCountriesList() {
  if (!cachedCountries) {
    const list = Country.getAllCountries().map(c => {
      const multi = COUNTRY_MULTILINGUAL[c.isoCode] || {};
      return {
        id: c.isoCode,
        isoCode: c.isoCode,
        en: c.name,
        kn: multi.kn || c.name,
        hi: multi.hi || c.name,
        flag: c.flag || '',
        phonecode: c.phonecode || '',
        label: c.name
      };
    });
    // Pin India first, then sort remaining countries alphabetically
    list.sort((a, b) => {
      if (a.isoCode === 'IN') return -1;
      if (b.isoCode === 'IN') return 1;
      return a.en.localeCompare(b.en);
    });
    cachedCountries = list;
  }
  return cachedCountries;
}

function normalizeCountryId(rawCountry) {
  const clean = queryStr(rawCountry);
  if (!clean) return 'IN';
  const upper = clean.toUpperCase();
  if (upper === 'IN' || upper === 'IND' || upper === 'INDIA') return 'IN';
  const found = getAllCountriesList().find(
    c => c.isoCode === upper || c.en.toUpperCase() === upper || c.kn === clean || c.hi === clean
  );
  return found ? found.isoCode : upper;
}

function queryStr(val) {
  return typeof val === 'string' ? val.trim() : '';
}

function findStateRecord(data, stateKey) {
  const keyUpper = stateKey.toUpperCase();
  return data?.states?.find(
    s => s.id.toUpperCase() === keyUpper || s.en.toUpperCase() === keyUpper || s.kn === stateKey
  );
}

// GET /api/locations/countries - Returns all 250 ISO-3166-1 countries (India pinned first)
router.get('/countries', (req, res) => {
  try {
    const countries = getAllCountriesList();
    res.json({
      success: true,
      count: countries.length,
      countries
    });
  } catch (err) {
    console.error('Locations countries error:', err);
    res.status(500).json({ success: false, message: 'Failed to load countries list.' });
  }
});

// GET /api/locations/states?countryId=IN - Returns all 36 Indian States/UTs or ISO states/provinces for other countries
router.get('/states', (req, res) => {
  try {
    const countryId = normalizeCountryId(req.query.countryId || req.query.country);

    if (countryId === 'IN') {
      const data = getCachedIndiaLocations();
      if (!data || !data.states) {
        return res.status(500).json({ success: false, message: 'India locations dataset not available.' });
      }

      const states = data.states.map(st => ({
        id: st.id,
        countryId: 'IN',
        en: st.en,
        kn: st.kn,
        label: `${st.en} / ${st.kn}`,
        type: st.type || 'state',
        districtsCount: st.districts ? st.districts.length : 0
      }));

      return res.json({
        success: true,
        country: data.country || { id: 'IN', en: 'India', kn: 'ಭಾರತ' },
        count: states.length,
        states
      });
    }

    const countryObj = Country.getCountryByCode(countryId);
    if (!countryObj) {
      return res.status(404).json({ success: false, message: `Country not found: ${countryId}` });
    }

    const isoStates = State.getStatesOfCountry(countryId) || [];
    const states = isoStates
      .map(st => ({
        id: st.isoCode,
        countryId,
        en: st.name,
        kn: st.name,
        hi: st.name,
        label: st.name,
        type: 'state'
      }))
      .sort((a, b) => a.en.localeCompare(b.en));

    return res.json({
      success: true,
      country: { id: countryObj.isoCode, en: countryObj.name, kn: countryObj.name },
      count: states.length,
      allowCustom: states.length === 0,
      states
    });
  } catch (err) {
    console.error('Locations states error:', err);
    res.status(500).json({ success: false, message: 'Failed to load states list.' });
  }
});

// GET /api/locations/districts?countryId=IN&stateId=KA - Returns districts for India or cities/regions for other countries
router.get('/districts', (req, res) => {
  try {
    const countryId = normalizeCountryId(req.query.countryId || req.query.country);
    const stateId = queryStr(req.query.stateId || req.query.state);
    if (!stateId) {
      return res.status(400).json({ success: false, message: 'stateId parameter is required' });
    }

    if (countryId === 'IN') {
      const data = getCachedIndiaLocations();
      const state = findStateRecord(data, stateId);

      if (!state) {
        return res.status(404).json({ success: false, message: `State not found: ${stateId}` });
      }

      const districts = (state.districts || []).map(d => ({
        id: d.id,
        countryId: 'IN',
        state_id: d.state_id || state.id,
        en: d.en,
        kn: d.kn,
        label: `${d.en} / ${d.kn}`,
        taluksCount: d.taluks ? d.taluks.length : 0
      }));

      return res.json({
        success: true,
        country: { id: 'IN', en: 'India', kn: 'ಭಾರತ' },
        state: { id: state.id, en: state.en, kn: state.kn },
        count: districts.length,
        districts
      });
    }

    const countryObj = Country.getCountryByCode(countryId);
    if (!countryObj) {
      return res.status(404).json({ success: false, message: `Country not found: ${countryId}` });
    }

    const isoStates = State.getStatesOfCountry(countryId) || [];
    const stateObj = isoStates.find(
      s => s.isoCode.toUpperCase() === stateId.toUpperCase() || s.name.toUpperCase() === stateId.toUpperCase()
    );
    const resolvedStateCode = stateObj ? stateObj.isoCode : stateId.toUpperCase();
    let cities = City.getCitiesOfState(countryId, resolvedStateCode) || [];
    if (cities.length === 0 && !stateObj) {
      cities = City.getCitiesOfCountry(countryId) || [];
    }

    const districts = cities
      .map(c => ({
        id: `${countryId}_${resolvedStateCode}_${c.name.replace(/[^a-zA-Z0-9]+/g, '_').toUpperCase()}`,
        countryId,
        state_id: resolvedStateCode,
        en: c.name,
        kn: c.name,
        hi: c.name,
        label: c.name,
        taluksCount: 0
      }))
      .sort((a, b) => a.en.localeCompare(b.en));

    return res.json({
      success: true,
      country: { id: countryObj.isoCode, en: countryObj.name, kn: countryObj.name },
      state: stateObj ? { id: stateObj.isoCode, en: stateObj.name, kn: stateObj.name } : { id: resolvedStateCode, en: stateId, kn: stateId },
      count: districts.length,
      allowCustom: true,
      districts
    });
  } catch (err) {
    console.error('Locations districts error:', err);
    res.status(500).json({ success: false, message: 'Failed to load districts list.' });
  }
});

// GET /api/locations/taluks?countryId=IN&districtId=KA_VIJAYAPURA&stateId=KA - Returns taluks scoped to state when given
router.get('/taluks', (req, res) => {
  try {
    const countryId = normalizeCountryId(req.query.countryId || req.query.country);
    const districtId = queryStr(req.query.districtId || req.query.district);
    const stateId = queryStr(req.query.stateId || req.query.state);
    if (!districtId) {
      return res.status(400).json({ success: false, message: 'districtId parameter is required' });
    }

    if (countryId !== 'IN') {
      return res.json({
        success: true,
        country: { id: countryId },
        count: 0,
        allowCustom: true,
        taluks: []
      });
    }

    const data = getCachedIndiaLocations();
    const statesToSearch = stateId
      ? [findStateRecord(data, stateId)].filter(Boolean)
      : (data?.states || []);

    let foundDistrict = null;
    let foundState = null;
    const distLower = districtId.toLowerCase();

    for (const st of statesToSearch) {
      const match = st.districts?.find(
        d => d.id === districtId || d.id.toLowerCase() === distLower || d.en.toLowerCase() === distLower || d.kn === districtId
      );
      if (match) {
        foundDistrict = match;
        foundState = st;
        break;
      }
    }

    if (!foundDistrict) {
      return res.status(404).json({ success: false, message: `District not found: ${districtId}` });
    }

    const taluks = (foundDistrict.taluks || []).map(t => ({
      id: t.id,
      district_id: t.district_id || foundDistrict.id,
      state_id: foundState.id,
      en: t.en,
      kn: t.kn,
      label: `${t.en} / ${t.kn}`,
      villagesCount: t.villages ? t.villages.length : 0
    }));

    res.json({
      success: true,
      district: { id: foundDistrict.id, en: foundDistrict.en, kn: foundDistrict.kn },
      state: { id: foundState.id, en: foundState.en, kn: foundState.kn },
      count: taluks.length,
      taluks
    });
  } catch (err) {
    console.error('Locations taluks error:', err);
    res.status(500).json({ success: false, message: 'Failed to load taluks list.' });
  }
});

// GET /api/locations/villages?countryId=IN&talukId=KA_VJ_TIKOTA&districtId=...&stateId=... - Scoped village lookup
router.get('/villages', (req, res) => {
  try {
    const countryId = normalizeCountryId(req.query.countryId || req.query.country);
    const talukId = queryStr(req.query.talukId || req.query.taluk);
    const districtId = queryStr(req.query.districtId || req.query.district);
    const stateId = queryStr(req.query.stateId || req.query.state);
    if (!talukId) {
      return res.status(400).json({ success: false, message: 'talukId parameter is required' });
    }

    if (countryId !== 'IN') {
      return res.json({
        success: true,
        country: { id: countryId },
        count: 0,
        allowCustom: true,
        villages: []
      });
    }

    const data = getCachedIndiaLocations();
    const statesToSearch = stateId
      ? [findStateRecord(data, stateId)].filter(Boolean)
      : (data?.states || []);

    let foundTaluk = null;
    let foundDistrict = null;
    let foundState = null;
    const talukLower = talukId.toLowerCase();
    const distLower = districtId.toLowerCase();

    for (const st of statesToSearch) {
      const districtsToSearch = districtId
        ? (st.districts || []).filter(d => d.id.toLowerCase() === distLower || d.en.toLowerCase() === distLower || d.kn === districtId)
        : (st.districts || []);
      for (const d of districtsToSearch) {
        const match = d.taluks?.find(
          t => t.id === talukId || t.id.toLowerCase() === talukLower || t.en.toLowerCase() === talukLower || t.kn === talukId
        );
        if (match) {
          foundTaluk = match;
          foundDistrict = d;
          foundState = st;
          break;
        }
      }
      if (foundTaluk) break;
    }

    if (!foundTaluk) {
      return res.status(404).json({ success: false, message: `Taluk not found: ${talukId}` });
    }

    const villages = (foundTaluk.villages || []).map(v => ({
      id: v.id,
      taluk_id: v.taluk_id || foundTaluk.id,
      district_id: v.district_id || foundDistrict.id,
      state_id: v.state_id || foundState.id,
      en: v.en,
      kn: v.kn,
      label: `${v.en} / ${v.kn}`
    }));

    res.json({
      success: true,
      taluk: { id: foundTaluk.id, en: foundTaluk.en, kn: foundTaluk.kn },
      district: { id: foundDistrict.id, en: foundDistrict.en, kn: foundDistrict.kn },
      state: { id: foundState.id, en: foundState.en, kn: foundState.kn },
      count: villages.length,
      villages
    });
  } catch (err) {
    console.error('Locations villages error:', err);
    res.status(500).json({ success: false, message: 'Failed to load villages list.' });
  }
});

async function reverseGeocodeIndia(lat, lon) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 2800);
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&zoom=14&addressdetails=1`;
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'AgriSahayakAI/2.2 (agricultural weather telemetry resolver)',
        'Accept-Language': 'en'
      },
      signal: controller.signal
    });
    if (!res.ok) return null;
    const json = await res.json();
    const addr = json?.address || {};
    return {
      state: addr.state || addr.region || '',
      district: addr.state_district || addr.county || addr.city || addr.town || '',
      taluk: addr.subdistrict || addr.town || addr.suburb || '',
      village: addr.village || addr.hamlet || addr.neighbourhood || addr.suburb || ''
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeoutId);
  }
}

// GET /api/locations/resolve?lat=12.97&lon=77.59 - Resolve GPS coordinates accurately to Indian state, district & sub-locality
router.get('/resolve', async (req, res) => {
  try {
    const rawLat = typeof req.query.lat === 'string' && req.query.lat.trim() ? Number(req.query.lat.trim()) : NaN;
    const rawLon = typeof req.query.lon === 'string' && req.query.lon.trim() ? Number(req.query.lon.trim()) : NaN;
    const lat = rawLat;
    const lon = rawLon;
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      return res.status(400).json({ success: false, message: 'Valid numeric lat and lon query parameters are required.' });
    }

    const data = getCachedIndiaLocations();
    const liveAddr = await reverseGeocodeIndia(lat, lon);
    const nearest = findNearestKnownLocation(lat, lon);

    let stateObj = null;
    let districtObj = null;

    if (data?.states) {
      const targetState = (liveAddr?.state || nearest.state || '').trim().toLowerCase();
      if (targetState) {
        stateObj = data.states.find(
          s => s.en.toLowerCase() === targetState || s.en.toLowerCase().includes(targetState) || targetState.includes(s.en.toLowerCase())
        );
      }

      if (stateObj) {
        const cleanDist = (liveAddr?.district || nearest.district || '')
          .replace(/\s+district$/i, '')
          .trim()
          .toLowerCase();
        if (cleanDist) {
          districtObj = (stateObj.districts || []).find(
            d => d.en.toLowerCase() === cleanDist || d.en.toLowerCase().includes(cleanDist) || cleanDist.includes(d.en.toLowerCase())
          ) || null;
        }
        if (!districtObj && liveAddr?.state) {
          // Reverse geocoder gave state, fall back to nearest district in that state if known
          districtObj = (stateObj.districts || []).find(
            d => d.en.toLowerCase() === String(nearest.district || '').toLowerCase()
          ) || stateObj.districts?.[0] || null;
        }
      }
    }

    const cleanDistrictLabel = (liveAddr?.district || '').replace(/\s+district$/i, '').trim();

    res.json({
      success: true,
      location: {
        stateId: stateObj?.id || '',
        state: stateObj?.en || liveAddr?.state || nearest.state,
        stateKn: stateObj?.kn || liveAddr?.state || nearest.state,
        districtId: districtObj?.id || '',
        district: districtObj?.en || cleanDistrictLabel || nearest.district,
        districtKn: districtObj?.kn || cleanDistrictLabel || nearest.district,
        taluk: liveAddr?.taluk || '',
        village: liveAddr?.village || '',
        latitude: lat,
        longitude: lon,
        distanceKm: liveAddr ? 0 : nearest.distanceKm,
        resolvedBy: liveAddr ? 'reverse_geocode_exact' : 'nearest_district_centroid'
      }
    });
  } catch (err) {
    console.error('Locations resolve error:', err);
    res.status(500).json({ success: false, message: 'Failed to resolve coordinates.' });
  }
});

// GET /api/locations/search?q=ben - Dynamic bilingual search across Indian states and districts
router.get('/search', (req, res) => {
  try {
    const q = queryStr(req.query.q).toLowerCase();
    if (!q || q.length < 2) {
      return res.json({ success: true, count: 0, results: [] });
    }
    const data = getCachedIndiaLocations();
    const results = [];
    for (const st of data?.states || []) {
      for (const d of st.districts || []) {
        if (
          d.en.toLowerCase().includes(q) ||
          (d.kn && d.kn.includes(q)) ||
          st.en.toLowerCase().includes(q)
        ) {
          results.push({
            stateId: st.id,
            state: st.en,
            stateKn: st.kn,
            districtId: d.id,
            district: d.en,
            districtKn: d.kn,
            label: `${d.en}, ${st.en}`
          });
          if (results.length >= 25) break;
        }
      }
      if (results.length >= 25) break;
    }
    res.json({ success: true, count: results.length, results });
  } catch (err) {
    console.error('Locations search error:', err);
    res.status(500).json({ success: false, message: 'Failed to search locations.' });
  }
});

// GET /api/locations/hierarchy - Returns summary of hierarchy
router.get('/hierarchy', (req, res) => {
  try {
    const data = getCachedIndiaLocations();
    let totalDistricts = 0;
    let totalTaluks = 0;
    let totalVillages = 0;

    for (const st of data?.states || []) {
      totalDistricts += st.districts?.length || 0;
      for (const d of st.districts || []) {
        totalTaluks += d.taluks?.length || 0;
        for (const t of d.taluks || []) {
          totalVillages += t.villages?.length || 0;
        }
      }
    }

    res.json({
      success: true,
      country: data?.country || { id: 'IN', en: 'India', kn: 'ಭಾರತ' },
      summary: {
        totalStatesAndUTs: data?.states?.length || 0,
        totalDistricts,
        totalTaluks,
        totalVillages
      }
    });
  } catch (err) {
    console.error('Locations hierarchy error:', err);
    res.status(500).json({ success: false, message: 'Failed to load hierarchy summary.' });
  }
});

export default router;
