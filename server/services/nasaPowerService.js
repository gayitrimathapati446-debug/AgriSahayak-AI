import fs from 'fs';
import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';
import { SERVER_CONFIG, getTodayIST } from '../config.js';

const fsPromises = fs.promises;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CACHE_DIR = path.join(__dirname, '..', 'data', 'cache', 'nasa_power');

if (!fs.existsSync(CACHE_DIR)) {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
}

const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_CACHE_FILES = 100;

function getISTTodayStr() {
  return getTodayIST();
}

function isoToCompact(isoDateStr) {
  return String(isoDateStr || '').replace(/-/g, '');
}

async function pruneDiskCache() {
  try {
    const entries = await fsPromises.readdir(CACHE_DIR);
    const jsonFiles = entries.filter(f => f.endsWith('.json'));
    const statsList = await Promise.all(
      jsonFiles.map(async (f) => {
        const full = path.join(CACHE_DIR, f);
        try {
          const st = await fsPromises.stat(full);
          return { full, mtime: st.mtimeMs };
        } catch {
          return null;
        }
      })
    );
    const files = statsList.filter(Boolean).sort((a, b) => b.mtime - a.mtime);

    const now = Date.now();
    for (let i = 0; i < files.length; i++) {
      if (i >= MAX_CACHE_FILES || (now - files[i].mtime) > CACHE_TTL_MS * 3) {
        try { await fsPromises.unlink(files[i].full); } catch { /* ignore */ }
      }
    }
  } catch { /* ignore */ }
}

function isValidNasaNum(v) {
  return typeof v === 'number' && Number.isFinite(v) && v > -900;
}

/**
 * Fetches NASA POWER Daily Agroclimatology Data (skipping -999 / missing days instead of faking them).
 */
export async function fetchNasaPowerDaily(lat, lon, startDateStr, endDateStr) {
  const startStr = isoToCompact(startDateStr);
  const endStr = isoToCompact(endDateStr);
  if (!/^\d{8}$/.test(startStr) || !/^\d{8}$/.test(endStr) || startStr > endStr) {
    return { success: false, error: 'Invalid date range', series: [] };
  }

  const cacheKey = `nasa_${lat.toFixed(3)}_${lon.toFixed(3)}_${startStr}_${endStr}.json`;
  const cachePath = path.join(CACHE_DIR, cacheKey);

  try {
    const stats = await fsPromises.stat(cachePath);
    if ((Date.now() - stats.mtimeMs) < CACHE_TTL_MS) {
      const cached = JSON.parse(await fsPromises.readFile(cachePath, 'utf-8'));
      return { ...cached, fromCache: true };
    }
  } catch {
    // Cache miss or expired
  }

  const url = `${SERVER_CONFIG.nasaPowerBaseUrl}?parameters=T2M,T2M_MAX,T2M_MIN,PRECTOTCORR,RH2M,ALLSKY_SFC_SW_DWN&community=AG&longitude=${lon.toFixed(4)}&latitude=${lat.toFixed(4)}&start=${startStr}&end=${endStr}&format=JSON`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 9500);

  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`NASA POWER API HTTP ${res.status}`);

    const json = await res.json();
    const params = json?.properties?.parameter || {};

    const tMaxMap = params.T2M_MAX || {};
    const tMinMap = params.T2M_MIN || {};
    const tMeanMap = params.T2M || {};
    const rainMap = params.PRECTOTCORR || {};
    const rhMap = params.RH2M || {};
    const solarMap = params.ALLSKY_SFC_SW_DWN || {};

    const dailySeries = [];
    const dateKeys = Object.keys(tMeanMap).sort();

    for (const key of dateKeys) {
      const hasMean = isValidNasaNum(tMeanMap[key]);
      const hasMax = isValidNasaNum(tMaxMap[key]);
      const hasMin = isValidNasaNum(tMinMap[key]);
      // Skip days where NASA POWER has not yet published observations (all -999/undefined)
      if (!hasMean && !hasMax && !hasMin) continue;

      const dateFormatted = `${key.substring(0, 4)}-${key.substring(4, 6)}-${key.substring(6, 8)}`;
      const tMax = hasMax ? tMaxMap[key] : (hasMean ? tMeanMap[key] + 4.5 : tMinMap[key] + 8.0);
      const tMin = hasMin ? tMinMap[key] : (hasMean ? tMeanMap[key] - 4.5 : tMax - 8.0);
      const tMean = hasMean ? tMeanMap[key] : (tMax + tMin) / 2.0;
      const rain = isValidNasaNum(rainMap[key]) && rainMap[key] >= 0 ? rainMap[key] : 0.0;
      const rh = isValidNasaNum(rhMap[key]) && rhMap[key] >= 0 ? rhMap[key] : 62.0;
      const solar = isValidNasaNum(solarMap[key]) && solarMap[key] >= 0 ? solarMap[key] : 18.0;

      dailySeries.push({
        date: dateFormatted,
        maxTemp: Number(tMax.toFixed(1)),
        minTemp: Number(tMin.toFixed(1)),
        temp: Number(tMean.toFixed(1)),
        rain: Number(rain.toFixed(1)),
        humidity: Number(rh.toFixed(1)),
        solarRadiation: Number(solar.toFixed(1)),
        source: 'NASA POWER Agroclimatology'
      });
    }

    if (dailySeries.length === 0) {
      return { success: false, error: 'NASA POWER returned no valid observation days', series: [] };
    }

    const result = {
      success: true,
      source: 'NASA POWER Agroclimatology (LARC)',
      count: dailySeries.length,
      series: dailySeries
    };

    try {
      const tmpCache = `${cachePath}.${process.pid}.${crypto.randomBytes(3).toString('hex')}.tmp`;
      await fsPromises.writeFile(tmpCache, JSON.stringify(result, null, 2), 'utf-8');
      await fsPromises.rename(tmpCache, cachePath);
      void pruneDiskCache();
    } catch (e) {
      console.warn('Failed to write NASA POWER cache:', e.message);
    }

    return result;
  } catch (err) {
    console.warn(`[NASA POWER API] Fetch failed (${err.message}). Falling back to Open-Meteo archive.`);
    return { success: false, error: err.message, series: [] };
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Fetches Open-Meteo Historical Archive (omits null lag days instead of masking them with fake 30°C
 * so Step 3 forecast observation gap-fill populates real recent temperatures; preserves genuine 0°C).
 */
export async function fetchOpenMeteoArchiveDaily(lat, lon, startDate, endDate) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 7500);

  try {
    const url = `${SERVER_CONFIG.openMeteoArchiveUrl}?latitude=${lat}&longitude=${lon}&start_date=${startDate}&end_date=${endDate}&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,relative_humidity_2m_mean&timezone=auto`;
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`Open-Meteo Archive HTTP ${res.status}`);

    const data = await res.json();
    const daily = data?.daily;
    if (!daily || !Array.isArray(daily.time)) return { success: false, series: [] };

    const series = [];
    for (let idx = 0; idx < daily.time.length; idx++) {
      const tMax = daily.temperature_2m_max?.[idx];
      const tMin = daily.temperature_2m_min?.[idx];
      // Skip archive lag days where Open-Meteo returns null so Step 3 fills real observations
      if (tMax === null || tMax === undefined || tMin === null || tMin === undefined) continue;

      const rain = daily.precipitation_sum?.[idx] ?? 0.0;
      const hum = daily.relative_humidity_2m_mean?.[idx] ?? 60.0;
      series.push({
        date: daily.time[idx],
        maxTemp: Number(Number(tMax).toFixed(1)),
        minTemp: Number(Number(tMin).toFixed(1)),
        temp: Number(((Number(tMax) + Number(tMin)) / 2.0).toFixed(1)),
        rain: Number(Number(rain).toFixed(1)),
        humidity: Number(Number(hum).toFixed(1)),
        solarRadiation: 18.0,
        source: 'Open-Meteo High-Resolution Archive'
      });
    }

    return { success: series.length > 0, count: series.length, series };
  } catch (e) {
    console.warn('[Open-Meteo Archive] error:', e.message);
    return { success: false, error: e.message, series: [] };
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Blends NASA POWER with Open-Meteo Archive & Recent Forecast Observations using consistent IST dates.
 */
export async function getBlendedHistoricalWeatherSeries(lat, lon, sowingDateStr) {
  const todayStr = getISTTodayStr();
  const nasaEndDate = new Date(`${todayStr}T00:00:00Z`);
  nasaEndDate.setUTCDate(nasaEndDate.getUTCDate() - 3);
  const nasaEndStr = nasaEndDate.toISOString().split('T')[0];

  let series = [];
  let dataSource = 'NASA POWER Agroclimatology & Open-Meteo Station Observations';

  if (sowingDateStr <= nasaEndStr) {
    const nasaRes = await fetchNasaPowerDaily(lat, lon, sowingDateStr, nasaEndStr);
    if (nasaRes.success && nasaRes.series.length > 0) {
      series = nasaRes.series;
    }
  }

  if (series.length === 0 && sowingDateStr < todayStr) {
    const archiveRes = await fetchOpenMeteoArchiveDaily(lat, lon, sowingDateStr, todayStr);
    if (archiveRes.success && archiveRes.series.length > 0) {
      series = archiveRes.series;
      dataSource = 'Open-Meteo High-Resolution Historical Meteorological Archive';
    }
  }

  const dateMap = new Map();
  for (const item of series) {
    if (item.date && item.date >= sowingDateStr && item.date <= todayStr) {
      dateMap.set(item.date, item);
    }
  }

  // Step 3: Gap-fill recent days up to IST today with timeout protection and null-safe 0°C preservation
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 6500);
  try {
    const forecastUrl = `${SERVER_CONFIG.openMeteoBaseUrl}?latitude=${lat}&longitude=${lon}&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,relative_humidity_2m_mean&past_days=7&forecast_days=1&timezone=auto`;
    const fRes = await fetch(forecastUrl, { signal: controller.signal });
    if (fRes.ok) {
      const fData = await fRes.json();
      const fDaily = fData?.daily;
      if (fDaily && Array.isArray(fDaily.time)) {
        fDaily.time.forEach((tStr, idx) => {
          const tMax = fDaily.temperature_2m_max?.[idx];
          const tMin = fDaily.temperature_2m_min?.[idx];
          if (tStr >= sowingDateStr && tStr <= todayStr && !dateMap.has(tStr) && tMax != null && tMin != null) {
            const rain = fDaily.precipitation_sum?.[idx] ?? 0.0;
            const hum = fDaily.relative_humidity_2m_mean?.[idx] ?? 60.0;
            dateMap.set(tStr, {
              date: tStr,
              maxTemp: Number(Number(tMax).toFixed(1)),
              minTemp: Number(Number(tMin).toFixed(1)),
              temp: Number(((Number(tMax) + Number(tMin)) / 2.0).toFixed(1)),
              rain: Number(Number(rain).toFixed(1)),
              humidity: Number(Number(hum).toFixed(1)),
              solarRadiation: 18.5,
              source: 'Open-Meteo Recent Station Observations'
            });
          }
        });
      }
    }
  } catch (e) {
    console.warn('Gap fill warning:', e.message);
  } finally {
    clearTimeout(timeoutId);
  }

  const uniqueSeries = Array.from(dateMap.values()).sort((a, b) => a.date.localeCompare(b.date));

  return {
    success: uniqueSeries.length > 0,
    source: uniqueSeries.length > 0 ? dataSource : 'Climatological Estimate (Stations Unreachable)',
    count: uniqueSeries.length,
    series: uniqueSeries
  };
}
