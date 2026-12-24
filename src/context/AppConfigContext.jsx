import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiFetch, safeReadJson } from '../utils/apiClient';

const AppConfigContext = createContext(null);

const DETECTED_LOC_STORAGE_KEY = 'agrisahayak_detected_location';
const DETECTED_LOC_MAX_AGE_MS = 6 * 60 * 60 * 1000;

function readSavedLocation() {
  try {
    const raw = localStorage.getItem(DETECTED_LOC_STORAGE_KEY) || sessionStorage.getItem(DETECTED_LOC_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && Number.isFinite(parsed.latitude) && Number.isFinite(parsed.longitude)) {
      if (!parsed.detectedAt || (Date.now() - parsed.detectedAt < DETECTED_LOC_MAX_AGE_MS)) {
        return parsed;
      }
    }
  } catch {}
  return null;
}

function computeClientSeason() {
  const m = new Date().getMonth();
  return m >= 5 && m <= 9 ? 'Kharif' : (m >= 3 && m <= 4 ? 'Zaid' : 'Rabi');
}

const BOOTSTRAP_CONFIG = {
  appName: 'AgriSahayak AI',
  appSubtitle: 'Smart Farming & Weather',
  tagline: 'Empowering Farmers with Smart AI, Weather Intelligence & Soil Science',
  helplineNumber: '',
  helplineLabel: '',
  ministryName: '',
  officialPortalUrl: '',
  defaultStateId: 'KA',
  defaultState: 'Karnataka',
  defaultDistrictId: 'KA_BENGALURU_URBAN',
  defaultDistrict: 'Bengaluru Urban',
  defaultCropId: 'rice',
  defaultCrop: 'Rice',
  defaultSoilType: 'red',
  defaultLandSize: 2.0,
  currentYear: new Date().getFullYear(),
  todayIST: new Date().toISOString().split('T')[0],
  currentSeason: computeClientSeason(),
  needsAdminSetup: false,
  ai: { primaryModel: 'gemini-4-hydrogen', mode: 'gemini_only' },
  supportedLanguages: [
    { code: 'en', label: 'English', nativeLabel: 'English' },
    { code: 'kn', label: 'Kannada', nativeLabel: 'ಕನ್ನಡ' },
    { code: 'hi', label: 'Hindi', nativeLabel: 'हिंदी' }
  ]
};

const EMPTY_REFERENCE = {
  crops: [],
  soils: [],
  seasons: [],
  irrigationMethods: [],
  irrigationAvailability: [],
  farmingTypes: [],
  previousCrops: [],
  schemeCategories: [],
  mspRates: {},
  soilThresholds: null
};

export function AppConfigProvider({ children }) {
  const [config, setConfig] = useState(BOOTSTRAP_CONFIG);
  const [reference, setReference] = useState(EMPTY_REFERENCE);
  const [loading, setLoading] = useState(true);
  const [detectingLocation, setDetectingLocation] = useState(false);
  const [detectLocationError, setDetectLocationError] = useState('');

  const [detectedLocation, setDetectedLocation] = useState(() => readSavedLocation());

  const refreshConfig = useCallback(async (signal = undefined) => {
    const waitMs = (ms) => new Promise((resolve) => {
      const timer = setTimeout(resolve, ms);
      signal?.addEventListener('abort', () => { clearTimeout(timer); resolve(); }, { once: true });
    });

    try {
      const delays = [1500, 2500, 4000];
      for (let attempt = 0; attempt <= 3; attempt += 1) {
        try {
          const [pubRes, refRes] = await Promise.all([
            apiFetch('/api/config/public', { signal }),
            apiFetch('/api/config/reference', { signal })
          ]);

          if (pubRes.ok && refRes.ok) {
            const [pubJson, refJson] = await Promise.all([safeReadJson(pubRes), safeReadJson(refRes)]);
            if (pubJson?.success && pubJson.config) {
              setConfig(prev => ({ ...prev, ...pubJson.config }));
            }
            if (refJson?.success) {
              setReference({
                crops: Array.isArray(refJson.crops) ? refJson.crops : [],
                soils: Array.isArray(refJson.soils) ? refJson.soils : [],
                seasons: Array.isArray(refJson.seasons) ? refJson.seasons : [],
                irrigationMethods: Array.isArray(refJson.irrigationMethods) ? refJson.irrigationMethods : [],
                irrigationAvailability: Array.isArray(refJson.irrigationAvailability) ? refJson.irrigationAvailability : [],
                farmingTypes: Array.isArray(refJson.farmingTypes) ? refJson.farmingTypes : [],
                previousCrops: Array.isArray(refJson.previousCrops) ? refJson.previousCrops : [],
                schemeCategories: Array.isArray(refJson.schemeCategories) ? refJson.schemeCategories : [],
                mspRates: refJson.mspRates || {},
                soilThresholds: refJson.soilThresholds || null
              });
            }
            if (pubJson?.success || refJson?.success) return;
          }

          // Retry on 5xx gateway / Render cold-start wakeups; stop early on 4xx client errors
          if ((pubRes.status < 500 && refRes.status < 500 && (await safeReadJson(pubRes.clone()))) || attempt === 3) {
            if (pubRes.ok) {
              const pubJson = await safeReadJson(pubRes);
              if (pubJson?.success && pubJson.config) {
                setConfig(prev => ({ ...prev, ...pubJson.config }));
              }
            }
            return;
          }
        } catch (err) {
          if (err?.name === 'AbortError') return;
          if (attempt === 3) {
            console.warn('Config load warning:', err?.message);
            return;
          }
        }

        if (signal?.aborted) return;
        await waitMs(delays[attempt] || 2000);
        if (signal?.aborted) return;
      }
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    refreshConfig(controller.signal);
    return () => controller.abort();
  }, [refreshConfig]);

  const detectLocation = useCallback(() => {
    return new Promise((resolve) => {
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        const msg = 'Browser geolocation is not available.';
        setDetectLocationError(msg);
        resolve({ success: false, error: msg });
        return;
      }

      setDetectingLocation(true);
      setDetectLocationError('');

      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          try {
            const { latitude, longitude } = pos.coords;
            const res = await apiFetch(
              `/api/locations/resolve?lat=${encodeURIComponent(latitude)}&lon=${encodeURIComponent(longitude)}`
            );
            const json = await safeReadJson(res);
            if (res.ok && json?.success && json.location) {
              const stamped = { ...json.location, detectedAt: Date.now() };
              setDetectedLocation(stamped);
              try {
                localStorage.setItem(DETECTED_LOC_STORAGE_KEY, JSON.stringify(stamped));
                sessionStorage.setItem(DETECTED_LOC_STORAGE_KEY, JSON.stringify(stamped));
              } catch {}
              resolve({ success: true, location: stamped });
            } else {
              const errMsg = json?.message || 'Could not resolve GPS coordinates.';
              setDetectLocationError(errMsg);
              resolve({ success: false, error: errMsg });
            }
          } catch (err) {
            const errMsg = err?.message || 'Failed to resolve coordinates.';
            setDetectLocationError(errMsg);
            resolve({ success: false, error: errMsg });
          } finally {
            setDetectingLocation(false);
          }
        },
        (geoErr) => {
          const msg = geoErr?.message || 'Location permission denied or timed out.';
          setDetectLocationError(msg);
          setDetectingLocation(false);
          resolve({ success: false, error: msg });
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
      );
    });
  }, []);

  // Automatically resolve exact user GPS location once per session if permission is available
  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return;
    if (detectedLocation?.latitude != null && detectedLocation?.detectedAt && (Date.now() - detectedLocation.detectedAt < 15 * 60 * 1000)) {
      return;
    }
    if (navigator.permissions?.query) {
      navigator.permissions.query({ name: 'geolocation' })
        .then((perm) => {
          if (perm.state === 'granted' || perm.state === 'prompt') {
            detectLocation();
          }
        })
        .catch(() => {
          if (!detectedLocation) detectLocation();
        });
    } else if (!detectedLocation) {
      detectLocation();
    }
  }, []);

  const clearDetectedLocation = useCallback(() => {
    setDetectedLocation(null);
    setDetectLocationError('');
    try {
      localStorage.removeItem(DETECTED_LOC_STORAGE_KEY);
      sessionStorage.removeItem(DETECTED_LOC_STORAGE_KEY);
    } catch {}
  }, []);

  return (
    <AppConfigContext.Provider
      value={{
        config,
        reference,
        loading,
        refreshConfig,
        detectedLocation,
        detectingLocation,
        detectLocationError,
        detectLocation,
        clearDetectedLocation
      }}
    >
      {children}
    </AppConfigContext.Provider>
  );
}

export function useAppConfig() {
  const ctx = useContext(AppConfigContext);
  if (!ctx) {
    return {
      config: BOOTSTRAP_CONFIG,
      reference: EMPTY_REFERENCE,
      loading: false,
      refreshConfig: async () => {},
      detectedLocation: null,
      detectingLocation: false,
      detectLocationError: '',
      detectLocation: async () => ({ success: false }),
      clearDetectedLocation: () => {}
    };
  }
  return ctx;
}
