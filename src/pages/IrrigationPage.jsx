import React, { useState, useEffect, useRef } from 'react';
import {
  Droplet,
  Clock,
  FlaskConical,
  Volume2,
  VolumeX,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  Info,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Sparkles
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useI18n } from '../i18n/I18nContext';
import { useAuth } from '../context/AuthContext';
import { useAppConfig } from '../context/AppConfigContext';
import { useNotifications } from '../context/NotificationsContext';
import { apiFetch } from '../utils/apiClient';
import { SOIL_TYPES, IRRIGATION_METHODS } from '../data/locations';
import { getBilingualName } from '../utils/bilingual';
import { evaluateCropNutrients, SAMPLE_NUTRIENT_PRESETS } from '../utils/cropNutrientAdvisor';
import { playNutrientAlertSound } from '../utils/alertSound';

const ACTION_TRANSLATIONS = {
  IRRIGATE_NOW: {
    en: 'IRRIGATE NOW',
    kn: 'ತಕ್ಷಣ ನೀರು ಹಾಯಿಸಿ',
    hi: 'अभी सिंचाई करें'
  },
  DELAY_IRRIGATION: {
    en: 'DELAY IRRIGATION',
    kn: 'ನೀರಾವರಿ ಮುಂದೂಡಿ',
    hi: 'सिंचाई टालें'
  },
  REDUCE_IRRIGATION: {
    en: 'REDUCE IRRIGATION',
    kn: 'ನೀರಾವರಿ ಪ್ರಮಾಣ ಕಡಿಮೆ ಮಾಡಿ',
    hi: 'सिंचाई कम करें'
  },
  CRITICAL_IRRIGATION_NEEDED: {
    en: 'CRITICAL IRRIGATION NEEDED',
    kn: 'ತುರ್ತು ನೀರಾವರಿ ಅಗತ್ಯವಿದೆ',
    hi: 'तत्काल सिंचाई आवश्यक'
  },
  IRRIGATE_COOL_HOURS: {
    en: 'IRRIGATE COOL HOURS',
    kn: 'ತಂಪಾದ ಸಮಯದಲ್ಲಿ ನೀರು ಹಾಯಿಸಿ',
    hi: 'ठंडे समय में सिंचाई करें'
  },
  MAINTAIN_SCHEDULE: {
    en: 'MAINTAIN SCHEDULE',
    kn: 'ನಿಗದಿತ ವೇಳಾಪಟ್ಟಿ ಮುಂದುವರಿಸಿ',
    hi: 'निर्धारित समय-सारणी जारी रखें'
  }
};

const CRITICAL_STAGE_KN = {
  'Flowering & Grain Filling': 'ಹೂವಾಡುವ ಮತ್ತು ಕಾಳು ತುಂಬುವ',
  'Crown Root & Flowering': 'ಕಿರೀಟ ಬೇರು ಮತ್ತು ಹೂಬಿಡುವ',
  'Tasseling & Silking': 'ತೆನೆ ಮತ್ತು ರೇಷ್ಮೆ ಮೂಡುವ',
  'Grand Growth Stage': 'ತ್ವರಿತ ಬೆಳವಣಿಗೆಯ',
  'Square & Boll Formation': 'ಮೊಗ್ಗು ಮತ್ತು ಕಾಯಿ ಕಟ್ಟುವ',
  'Flowering & Fruit Setting': 'ಹೂವಾಡುವ ಮತ್ತು ಕಾಯಿ ಕಟ್ಟುವ',
  'Tuber Initiation & Bulking': 'ಗೆಡ್ಡೆ ಕಟ್ಟುವ ಮತ್ತು ಬೆಳೆಯುವ',
  'Bulb Development': 'ಗೆಡ್ಡೆ ವಿಕಸನದ',
  'Tillering & Flowering': 'ಪಿಳ್ಳೆ ಒಡೆಯುವ ಮತ್ತು ಹೂಬಿಡುವ',
  'Flowering & Fruit Enlargement': 'ಹೂವಾಡುವ ಮತ್ತು ಕಾಯಿ ಬೆಳೆಯುವ',
  'Pegging & Pod Formation': 'ಕಾಯಿ ಕಟ್ಟುವ ಮತ್ತು ಕಾಯಿಕೊಯ್ಲಿನ',
  'Pod Filling': 'ಕಾಳು ತುಂಬುವ',
  'Flowering & Siliqua Formation': 'ಹೂವಾಡುವ ಮತ್ತು ಕವಚ ಕಟ್ಟುವ'
};

export default function IrrigationPage() {
  const { t, language } = useI18n();
  const { user, token } = useAuth();
  const { config, reference, detectedLocation } = useAppConfig();
  const { syncIrrigationAlert, isMuted: soundMuted, toggleMute: toggleSoundMute } = useNotifications();

  const cropOptions = (reference?.crops || []).map(c => ({
    id: c.id,
    en: c.en,
    kn: c.kn,
    hi: c.hi,
    label: language === 'kn' ? (c.kn || c.en) : language === 'hi' ? (c.hi || c.en) : c.en
  }));

  const soilOptionsList = (reference?.soils && reference.soils.length > 0)
    ? reference.soils.map(s => ({
        value: s.nameEn,
        label: language === 'kn' ? (s.nameKn || s.nameEn) : language === 'hi' ? (s.nameHi || s.nameEn) : s.nameEn
      }))
    : SOIL_TYPES.map(st => ({ value: st, label: getBilingualName(st, language) }));

  const methodOptionsList = (reference?.irrigationMethods && reference.irrigationMethods.length > 0)
    ? reference.irrigationMethods.map(m => ({
        value: m.id,
        label: language === 'kn' ? (m.kn || m.en) : language === 'hi' ? (m.hi || m.en) : m.en
      }))
    : IRRIGATION_METHODS.map(m => ({ value: m, label: getBilingualName(m, language) }));

  const resolvedInitialCrop = user?.primaryCrop || config.defaultCrop || 'Rice';
  const resolvedInitialSoil = (() => {
    const raw = user?.soilType || config?.defaultSoilType || '';
    const m = (reference?.soils || []).find(
      s => s.id === raw.toLowerCase() || s.nameEn.toLowerCase() === raw.toLowerCase()
    );
    return m ? m.nameEn : (soilOptionsList[0]?.value || 'Red Soil');
  })();

  const [formData, setFormData] = useState({
    crop: resolvedInitialCrop,
    stage: 'veg',
    soilType: resolvedInitialSoil,
    landSize: String(user?.landSize ?? config.defaultLandSize ?? 2.0),
    method: 'Drip',
    currentTemp: '',
    humidity: '',
    rainForecast48h: '0'
  });

  useEffect(() => {
    if (reference?.soils?.length) {
      setFormData(prev => {
        const hasMatch = reference.soils.some(s => s.nameEn === prev.soilType);
        if (hasMatch) return prev;
        const rawLower = String(prev.soilType || '').toLowerCase();
        const m = reference.soils.find(s => s.id === rawLower || rawLower.includes(s.id));
        return { ...prev, soilType: m ? m.nameEn : reference.soils[0].nameEn };
      });
    }
  }, [reference?.soils]);

  const [advisory, setAdvisory] = useState(null);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState('');

  // Available Soil Test Data (DB /api/soil/latest -> localStorage -> user profile)
  const [soilTestData, setSoilTestData] = useState(() => {
    try {
      const saved = localStorage.getItem('agrisahayak_soil_test');
      return saved ? JSON.parse(saved) : (user?.soilTest || null);
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    apiFetch('/api/soil/latest', {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal
    })
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        const latest = data?.latest;
        if (!latest) return;
        setSoilTestData(prev => ({
          ...(prev || {}),
          nitrogen: latest.n,
          phosphorus: latest.p,
          potassium: latest.k,
          organicCarbon: latest.organicCarbon,
          ph: latest.ph,
          soilMoisture: latest.soilMoisture,
          moisture: latest.soilMoisture,
          soilType: latest.soilType,
          testedAt: latest.createdAt || new Date().toISOString()
        }));
      })
      .catch(() => {});
    return () => controller.abort();
  }, [token]);

  const [showQuickTestPanel, setShowQuickTestPanel] = useState(false);
  const [customNutrientInput, setCustomNutrientInput] = useState({
    nitrogen: '',
    phosphorus: '',
    potassium: '',
    organicCarbon: ''
  });

  // Ref to track last alert signature to prevent repeated sounds for unchanged alerts
  const lastAlertSignatureRef = useRef('');


  // Crop-based nutrient evaluation
  const nutrientEvaluation = evaluateCropNutrients(formData.crop, soilTestData, language);

  // Sound notification trigger effect
  useEffect(() => {
    if (!nutrientEvaluation || !nutrientEvaluation.hasData) return;

    const currentSignature = nutrientEvaluation.alertSignature;
    const prevSignature = lastAlertSignatureRef.current;

    // Trigger audio only when alert signature has genuinely changed AND there are alerts (high/low)
    if (currentSignature !== prevSignature) {
      if (nutrientEvaluation.nonNormalAlerts.length > 0) {
        playNutrientAlertSound(soundMuted);
      }
      lastAlertSignatureRef.current = currentSignature;
    }
  }, [nutrientEvaluation, soundMuted]);

  const applyPreset = (presetKey) => {
    const preset = SAMPLE_NUTRIENT_PRESETS[presetKey];
    if (!preset) return;
    setSoilTestData(prev => {
      const merged = {
        ...(prev || {}),
        nitrogen: preset.nitrogen,
        phosphorus: preset.phosphorus,
        potassium: preset.potassium,
        organicCarbon: preset.organicCarbon,
        testedAt: new Date().toISOString(),
        presetName: presetKey
      };
      try {
        localStorage.setItem('agrisahayak_soil_test', JSON.stringify(merged));
      } catch {}
      return merged;
    });
  };

  const applyCustomSoilTest = (e) => {
    if (e) e.preventDefault();
    const n = parseFloat(customNutrientInput.nitrogen);
    const p = parseFloat(customNutrientInput.phosphorus);
    const k = parseFloat(customNutrientInput.potassium);
    const oc = parseFloat(customNutrientInput.organicCarbon);
    if (isNaN(n) || isNaN(p) || isNaN(k) || isNaN(oc)) {
      alert(
        language === 'kn'
          ? 'ದಯವಿಟ್ಟು ಎಲ್ಲಾ ನಾಲ್ಕೂ ಪೋಷಕಾಂಶಗಳ ಮೌಲ್ಯಗಳನ್ನು ನಮೂದಿಸಿ (N, P, K, OC)'
          : language === 'hi'
          ? 'कृपया सभी 4 पोषक तत्वों के मान्य मान दर्ज करें (N, P, K, OC)'
          : 'Please enter valid numbers for all 4 nutrients (N, P, K, OC)'
      );
      return;
    }
    setSoilTestData(prev => {
      const merged = {
        ...(prev || {}),
        nitrogen: n,
        phosphorus: p,
        potassium: k,
        organicCarbon: oc,
        testedAt: new Date().toISOString()
      };
      try {
        localStorage.setItem('agrisahayak_soil_test', JSON.stringify(merged));
      } catch {}
      return merged;
    });
  };

  const clearSoilTestData = () => {
    setSoilTestData(null);
    lastAlertSignatureRef.current = '';
    try {
      localStorage.removeItem('agrisahayak_soil_test');
    } catch {}
  };

  // Fetch current weather to auto-populate rain forecast (with state parameter)
  useEffect(() => {
    const controller = new AbortController();
    async function loadWeatherForecast() {
      try {
        const district = user?.district || detectedLocation?.district || config.defaultDistrict;
        const state = user?.state || detectedLocation?.state || config.defaultState;
        const res = await apiFetch(
          `/api/weather/current?district=${encodeURIComponent(district)}&state=${encodeURIComponent(state)}`,
          { signal: controller.signal }
        );
        if (!res.ok) return;
        const data = await res.json().catch(() => null);
        if (data?.success && data.current) {
          const rainNext48h = (data.daily?.[0]?.rainSum || 0) + (data.daily?.[1]?.rainSum || 0);
          setFormData(prev => ({
            ...prev,
            currentTemp: data.current.temperature ?? '',
            humidity: data.current.humidity ?? '',
            rainForecast48h: String(Math.round(rainNext48h * 10) / 10)
          }));
        }
      } catch (e) {
        if (e.name !== 'AbortError') {
          console.warn('Weather auto-sync for irrigation failed:', e);
        }
      }
    }
    loadWeatherForecast();
    return () => controller.abort();
  }, [user, detectedLocation, config.defaultDistrict, config.defaultState]);

  const calcAbortRef = useRef(null);

  const handleCalculate = async (e) => {
    if (e) e.preventDefault();
    if (calcAbortRef.current) try { calcAbortRef.current.abort(); } catch {}
    const controller = new AbortController();
    calcAbortRef.current = controller;
    setLoading(true);
    setApiError('');

    try {
      const parsedLand = parseFloat(formData.landSize);
      const parsedRain = parseFloat(formData.rainForecast48h);
      const moistureVal = soilTestData?.moisture ?? soilTestData?.soilMoisture;
      const district = user?.district || detectedLocation?.district || config.defaultDistrict;
      const state = user?.state || detectedLocation?.state || config.defaultState;
      const payload = {
        ...formData,
        district,
        state,
        landSize: Number.isFinite(parsedLand) && parsedLand > 0 ? parsedLand : 1.0,
        rainForecast48h: Number.isFinite(parsedRain) && parsedRain >= 0 ? parsedRain : 0,
        soilMoisture: moistureVal !== null && moistureVal !== undefined && moistureVal !== '' ? Number(moistureVal) : null
      };

      const headers = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;

      const res = await apiFetch('/api/irrigation/calculate', {
        method: 'POST',
        headers,
        signal: controller.signal,
        body: JSON.stringify(payload)
      });

      const data = await res.json().catch(() => null);
      if (res.ok && data?.success && data.advisory) {
        setAdvisory(data.advisory);
        syncIrrigationAlert(data.advisory, payload);
      } else {
        setApiError(data?.message || `Failed to calculate irrigation advisory (HTTP ${res.status}).`);
      }
    } catch (err) {
      if (err?.name === 'AbortError') return;
      console.error('Failed to calculate irrigation:', err);
      setApiError(
        language === 'kn'
          ? 'ನೀರಾವರಿ ಸಲಹೆ ಪಡೆಯಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಪುನಃ ಪ್ರಯತ್ನಿಸಿ.'
          : language === 'hi'
          ? 'सिंचाई सलाह प्राप्त करने में असमर्थ। कृपया पुनः प्रयास करें।'
          : 'Unable to calculate irrigation advisory right now. Please retry.'
      );
    } finally {
      if (calcAbortRef.current === controller) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    handleCalculate();
    return () => {
      if (calcAbortRef.current) try { calcAbortRef.current.abort(); } catch {}
    };
  }, [
    formData.crop,
    formData.stage,
    formData.soilType,
    formData.method,
    formData.landSize,
    formData.currentTemp,
    formData.humidity,
    formData.rainForecast48h,
    soilTestData,
    token
  ]);

  let reasonText = advisory?.reasonEn;
  if (language === 'kn') {
    reasonText = advisory?.reasonKn || advisory?.reasonEn;
    if (reasonText) {
      Object.entries(CRITICAL_STAGE_KN).forEach(([enStage, knStage]) => {
        reasonText = reasonText.replace(enStage, knStage);
      });
    }
  } else if (language === 'hi') {
    reasonText = advisory?.reasonHi || advisory?.reasonEn;
  }

  const optimalTimingText = language === 'kn'
    ? (advisory?.optimalTimingKn || advisory?.optimalTimingEn)
    : language === 'hi'
    ? (advisory?.optimalTimingHi || advisory?.optimalTimingEn)
    : advisory?.optimalTimingEn;

  return (
    <div className="irrigation-page">
      {/* Page Header */}
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.6rem', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <Droplet size={28} className="text-blue-600" />
          <span>{t('irrigation.title', 'Smart Irrigation Advisory')}</span>
        </h1>
        <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
          {t('irrigation.subtitle', 'Precision watering schedules based on crop stage, soil capacity & rain forecast')}
        </p>
      </div>

      <div className="grid-2" style={{ gap: '1.5rem', alignItems: 'flex-start' }}>
        {/* Input Parameters Form */}
        <div className="card">
          <div className="card-header">
            <h3 style={{ fontSize: '1.1rem', margin: 0 }}>
              {t('irrigation.formTitle', 'Farmland Parameters')}
            </h3>
          </div>

          <form onSubmit={handleCalculate} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div className="grid-2" style={{ gap: '0.85rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                  {t('irrigation.crop', 'Crop')}
                </label>
                <select
                  value={formData.crop}
                  onChange={(e) => setFormData({ ...formData, crop: e.target.value })}
                  style={{ width: '100%' }}
                >
                  {cropOptions.map(crop => (
                    <option key={crop.id} value={crop.en}>{crop.label}</option>
                  ))}
                  {!cropOptions.some(c => c.en === formData.crop) && formData.crop && (
                    <option value={formData.crop}>{getBilingualName(formData.crop, language)}</option>
                  )}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                  {t('irrigation.growthStage', 'Growth Stage')}
                </label>
                <select
                  value={formData.stage}
                  onChange={(e) => setFormData({ ...formData, stage: e.target.value })}
                  style={{ width: '100%' }}
                >
                  <option value="initial">{t('irrigation.initialStage', 'Initial / Seedling')}</option>
                  <option value="veg">{t('irrigation.vegStage', 'Vegetative Growth')}</option>
                  <option value="mid">{t('irrigation.midStage', 'Flowering / Fruiting (Critical)')}</option>
                  <option value="late">{t('irrigation.lateStage', 'Ripening / Maturity')}</option>
                </select>
              </div>
            </div>

            <div className="grid-2" style={{ gap: '0.85rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                  {t('irrigation.soilType', 'Soil Type')}
                </label>
                <select
                  value={formData.soilType}
                  onChange={(e) => setFormData({ ...formData, soilType: e.target.value })}
                  style={{ width: '100%' }}
                >
                  {soilOptionsList.map(st => (
                    <option key={st.value} value={st.value}>{st.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                  {t('irrigation.irrigationSystem', 'Irrigation System')}
                </label>
                <select
                  value={formData.method}
                  onChange={(e) => setFormData({ ...formData, method: e.target.value })}
                  style={{ width: '100%' }}
                >
                  {methodOptionsList.map(m => (
                    <option key={m.value} value={m.value}>{m.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid-2" style={{ gap: '0.85rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                  {t('common.landSize', 'Land Size (Acres)')}
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  value={formData.landSize}
                  onChange={(e) => setFormData({ ...formData, landSize: e.target.value })}
                  style={{ width: '100%' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                  {t('irrigation.rainfallForecast', 'Rainfall Forecast for Next 48 Hours (in mm)')}
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  value={formData.rainForecast48h}
                  onChange={(e) => setFormData({ ...formData, rainForecast48h: e.target.value })}
                  style={{ width: '100%' }}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary"
              style={{ width: '100%', marginTop: '0.5rem' }}
            >
              <Droplet size={18} />
              <span>{loading ? t('irrigation.calculating', t('common.calculating', 'Calculating...')) : t('irrigation.calculateBtn', 'Calculate Irrigation Plan')}</span>
            </button>
          </form>
        </div>

        {/* Advisory Output */}
        <div>
          {apiError && (
            <div className="alert-bar alert-bar-red" style={{ marginBottom: '1rem', borderRadius: 'var(--radius-md)' }}>
              <span>{apiError}</span>
            </div>
          )}
          {advisory && (
            <div className="card" style={{ border: '2px solid #bae6fd' }}>
              <div className="card-header" style={{ borderBottom: '1px solid #e0f2fe', paddingBottom: '0.75rem', marginBottom: '1.25rem' }}>
                <div>
                  <h3 style={{ fontSize: '1.2rem', color: '#0369a1', margin: 0 }}>
                    {t('irrigation.advisoryTitle', 'Irrigation Recommendation')}
                  </h3>
                  <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    {t('irrigation.cropSummary', 'Crop')}: <strong>{getBilingualName(advisory.crop, language)}</strong> • {t('irrigation.systemSummary', 'System')}: {getBilingualName(advisory.method, language)} • {t('irrigation.areaSummary', 'Area')}: {advisory.landSize} {t('irrigation.acres', 'Acres')}
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                  <span
                    className="badge"
                    style={{
                      background: advisory.action.includes('CRITICAL') ? '#fee2e2' : advisory.action.includes('DELAY') ? '#fef3c7' : '#ecfdf5',
                      color: advisory.action.includes('CRITICAL') ? '#b91c1c' : advisory.action.includes('DELAY') ? '#b45309' : '#047857',
                      borderColor: advisory.action.includes('CRITICAL') ? '#fca5a5' : advisory.action.includes('DELAY') ? '#fde68a' : '#a7f3d0',
                      fontSize: '0.82rem',
                      fontWeight: 800
                    }}
                  >
                    {ACTION_TRANSLATIONS[advisory.action]?.[language] || advisory.action.replace(/_/g, ' ')}
                  </span>
                  <span className="badge badge-emerald" style={{ fontSize: '0.74rem' }}>
                    🔔 {t('alerts.syncedBadge', 'Synced with Alerts Module')}
                  </span>
                </div>
              </div>

              {/* Actionable Advice Box */}
              <div style={{ background: '#f0f9ff', border: '1.5px solid #bae6fd', borderRadius: 'var(--radius-md)', padding: '1rem', marginBottom: '1.25rem' }}>
                <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0369a1', marginBottom: '0.3rem' }}>
                  {t('irrigation.action', 'Immediate Action & Reason')}:
                </div>
                <p style={{ fontSize: '0.92rem', color: 'var(--text-main)', margin: '0 0 0.5rem', lineHeight: 1.5 }}>
                  {reasonText}
                </p>
                {(advisory.recommendedActionEn || advisory.recommendedActionKn || advisory.recommendedActionHi) && (
                  <div style={{ background: '#ffffff', padding: '0.65rem 0.85rem', borderRadius: 'var(--radius-sm)', border: '1px solid #bfdbfe', fontSize: '0.86rem', color: '#1e40af' }}>
                    <strong>{language === 'kn' ? 'ಶಿಫಾರಸು ಮಾಡಿದ ಕ್ರಮ:' : language === 'hi' ? 'सुझाया गया कदम:' : 'Recommended Action:'}</strong>{' '}
                    {language === 'kn'
                      ? (advisory.recommendedActionKn || advisory.recommendedActionEn)
                      : language === 'hi'
                      ? (advisory.recommendedActionHi || advisory.recommendedActionEn)
                      : advisory.recommendedActionEn}
                  </div>
                )}
              </div>


              {/* Metric Breakdown */}
              <div className="grid-2" style={{ gap: '0.85rem', marginBottom: '1.25rem' }}>
                <div style={{ background: '#f8faf9', border: '1px solid var(--border-glass)', borderRadius: 'var(--radius-md)', padding: '0.85rem' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {t('irrigation.waterVolume', 'Daily Water Quota')}
                  </div>
                  <div style={{ fontSize: '1.3rem', fontWeight: 800, color: '#0369a1', margin: '0.2rem 0' }}>
                    {advisory.totalLitresPerDay?.toLocaleString()} <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>{t('irrigation.litres', 'Litres/Day')}</span>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                    {language === 'kn'
                      ? `${t('irrigation.etcNeed', 'ದೈನಂದಿನ ನೀರಿನ ಅಗತ್ಯ (ETc)')}: ${advisory.dailyWaterNeedMm} ${t('irrigation.mmDay', 'ಮಿ.ಮೀ/ದಿನ')}`
                      : language === 'hi'
                      ? `${t('irrigation.etcNeed', 'दैनिक जल आवश्यकता (ETc)')}: ${advisory.dailyWaterNeedMm} ${t('irrigation.mmDay', 'मिमी/दिन')}`
                      : `${t('irrigation.etcNeed', 'ETc Need')}: ${advisory.dailyWaterNeedMm} ${t('irrigation.mmDay', 'mm/day')}`}
                  </div>
                </div>

                <div style={{ background: '#f8faf9', border: '1px solid var(--border-glass)', borderRadius: 'var(--radius-md)', padding: '0.85rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    <Clock size={14} />
                    <span>{t('irrigation.pumpDuration', 'Estimated Pump Run Time')}</span>
                  </div>
                  <div style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--primary-900)', margin: '0.2rem 0' }}>
                    {advisory.pumpHours} <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>{t('irrigation.hours', 'Hours')}</span>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                    {t('irrigation.pumpSpec', 'Standard 5 HP Agriculture Pump')}
                  </div>
                </div>
              </div>

              {/* Optimal Timing Box */}
              <div style={{ background: '#ffffff', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', padding: '0.85rem' }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--primary-800)', marginBottom: '0.25rem' }}>
                  {t('irrigation.optimalTiming', 'Recommended Watering Window')}:
                </div>
                <div style={{ fontSize: '0.9rem', color: 'var(--text-main)', fontWeight: 600 }}>
                  {optimalTimingText}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
                  {t('irrigation.optimalTimingDesc', 'Minimizes evaporative loss and prevents leaf scorching and fungal mildew.')}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ==================== CROP-BASED SOIL NUTRIENT ADVISORY & SMART ALERTS ==================== */}
      <div className="card" style={{ marginTop: '1.75rem', border: '1.5px solid #e2e8f0' }}>
        {/* Card Header with Audio Mute/Unmute Control */}
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div>
            <h3 style={{ fontSize: '1.25rem', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--primary-900)' }}>
              <FlaskConical size={22} className="text-emerald-600" />
              <span>{t('irrigation.nutrientCardTitle', 'Crop-Based Soil Nutrient Advisory & Alerts')}</span>
            </h3>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', margin: '0.2rem 0 0' }}>
              {t('irrigation.nutrientCardSubtitle', 'Real-time agronomic evaluation based on verified soil tests and crop nutrient requirements')}
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            {/* Audio Toggle Button */}
            <button
              type="button"
              onClick={toggleSoundMute}
              className="btn btn-secondary"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                fontSize: '0.8rem',
                padding: '0.4rem 0.75rem',
                borderRadius: 'var(--radius-md)',
                backgroundColor: soundMuted ? '#f1f5f9' : '#ecfdf5',
                color: soundMuted ? '#64748b' : '#047857',
                borderColor: soundMuted ? '#cbd5e1' : '#a7f3d0'
              }}
              title={soundMuted ? t('irrigation.unmuteBtn', 'Unmute Sound') : t('irrigation.muteBtn', 'Mute Sound')}
            >
              {soundMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
              <span>{soundMuted ? t('irrigation.soundMuted', 'Alert Sound Muted') : t('irrigation.soundEnabled', 'Alert Sound Enabled')}</span>
            </button>

            {/* Quick Presets Toggle Button */}
            <button
              type="button"
              onClick={() => setShowQuickTestPanel(prev => !prev)}
              className="btn btn-secondary"
              style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.8rem', padding: '0.4rem 0.75rem' }}
            >
              <span>{showQuickTestPanel ? t('irrigation.hideQuickTestBtn', 'Hide Test Panel') : t('irrigation.enterSoilTestDataBtn', 'Quick Test / Enter Soil Values')}</span>
              {showQuickTestPanel ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            </button>
          </div>
        </div>

        {/* Quick Test Presets & Manual Input Panel */}
        {showQuickTestPanel && (
          <div style={{ background: '#f8fafc', border: '1px dashed #cbd5e1', borderRadius: 'var(--radius-md)', padding: '1rem', margin: '0 0 1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#334155', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <Sparkles size={16} className="text-amber-500" />
                <span>{language === 'kn' ? 'ಮಣ್ಣಿನ ಪೋಷಕಾಂಶಗಳ ತ್ವರಿತ ಪರೀಕ್ಷೆ (ಕಡಿಮೆ / ಸಾಧಾರಣ / ಹೆಚ್ಚು)' : 'Test Soil Nutrient Values (Low / Medium / High)'}</span>
              </div>
              {soilTestData && (
                <button
                  type="button"
                  onClick={clearSoilTestData}
                  className="btn btn-secondary"
                  style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}
                >
                  <RotateCcw size={12} />
                  <span>{t('irrigation.clearSoilTestBtn', 'Clear Soil Data')}</span>
                </button>
              )}
            </div>

            {/* Preset Buttons */}
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
              <button
                type="button"
                onClick={() => applyPreset('low')}
                className="btn btn-secondary"
                style={{ fontSize: '0.78rem', background: '#fef2f2', borderColor: '#fca5a5', color: '#b91c1c' }}
              >
                🔴 {t('irrigation.lowPreset', 'Test Low Nutrients')} (N:{SAMPLE_NUTRIENT_PRESETS.low.nitrogen}, P:{SAMPLE_NUTRIENT_PRESETS.low.phosphorus}, K:{SAMPLE_NUTRIENT_PRESETS.low.potassium}, OC:{SAMPLE_NUTRIENT_PRESETS.low.organicCarbon}%)
              </button>
              <button
                type="button"
                onClick={() => applyPreset('medium')}
                className="btn btn-secondary"
                style={{ fontSize: '0.78rem', background: '#f0fdf4', borderColor: '#86efac', color: '#15803d' }}
              >
                🟢 {t('irrigation.mediumPreset', 'Test Balanced / Medium')} (N:{SAMPLE_NUTRIENT_PRESETS.medium.nitrogen}, P:{SAMPLE_NUTRIENT_PRESETS.medium.phosphorus}, K:{SAMPLE_NUTRIENT_PRESETS.medium.potassium}, OC:{SAMPLE_NUTRIENT_PRESETS.medium.organicCarbon}%)
              </button>
              <button
                type="button"
                onClick={() => applyPreset('high')}
                className="btn btn-secondary"
                style={{ fontSize: '0.78rem', background: '#fffbeb', borderColor: '#fde68a', color: '#b45309' }}
              >
                🟠 {t('irrigation.highPreset', 'Test High Nutrients')} (N:{SAMPLE_NUTRIENT_PRESETS.high.nitrogen}, P:{SAMPLE_NUTRIENT_PRESETS.high.phosphorus}, K:{SAMPLE_NUTRIENT_PRESETS.high.potassium}, OC:{SAMPLE_NUTRIENT_PRESETS.high.organicCarbon}%)
              </button>
            </div>

            {/* Custom Values Input Form */}
            <form onSubmit={applyCustomSoilTest} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '0.6rem', alignItems: 'flex-end' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#475569', marginBottom: '0.2rem' }}>
                  {t('irrigation.nitrogen', 'Nitrogen (N)')} [kg/ha]
                </label>
                <input
                  type="number"
                  step="1"
                  min="0"
                  max="1200"
                  placeholder="e.g. 280"
                  value={customNutrientInput.nitrogen}
                  onChange={(e) => setCustomNutrientInput({ ...customNutrientInput, nitrogen: e.target.value })}
                  style={{ width: '100%', fontSize: '0.85rem', padding: '0.4rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#475569', marginBottom: '0.2rem' }}>
                  {t('irrigation.phosphorus', 'Phosphorus (P)')} [kg/ha]
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  max="200"
                  placeholder="e.g. 18"
                  value={customNutrientInput.phosphorus}
                  onChange={(e) => setCustomNutrientInput({ ...customNutrientInput, phosphorus: e.target.value })}
                  style={{ width: '100%', fontSize: '0.85rem', padding: '0.4rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#475569', marginBottom: '0.2rem' }}>
                  {t('irrigation.potassium', 'Potassium (K)')} [kg/ha]
                </label>
                <input
                  type="number"
                  step="1"
                  min="0"
                  max="900"
                  placeholder="e.g. 190"
                  value={customNutrientInput.potassium}
                  onChange={(e) => setCustomNutrientInput({ ...customNutrientInput, potassium: e.target.value })}
                  style={{ width: '100%', fontSize: '0.85rem', padding: '0.4rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#475569', marginBottom: '0.2rem' }}>
                  {t('irrigation.organicCarbon', 'Organic Carbon (OC)')} [%]
                </label>
                <input
                  type="number"
                  step="0.05"
                  min="0"
                  max="5.0"
                  placeholder="e.g. 0.65"
                  value={customNutrientInput.organicCarbon}
                  onChange={(e) => setCustomNutrientInput({ ...customNutrientInput, organicCarbon: e.target.value })}
                  style={{ width: '100%', fontSize: '0.85rem', padding: '0.4rem' }}
                />
              </div>

              <div>
                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ width: '100%', fontSize: '0.8rem', padding: '0.45rem', height: '36px' }}
                >
                  {t('irrigation.applyCustomTestBtn', 'Apply Soil Test')}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* State A: When NO Soil Test Data is Available (Accurate Data Guarantee) */}
        {!nutrientEvaluation.hasData && (
          <div style={{ background: '#fffbeb', border: '1.5px solid #fde68a', borderRadius: 'var(--radius-md)', padding: '1.25rem', textAlign: 'center' }}>
            <AlertCircle size={36} className="text-amber-600" style={{ margin: '0 auto 0.5rem' }} />
            <h4 style={{ fontSize: '1.05rem', color: '#92400e', margin: '0 0 0.35rem' }}>
              {t('irrigation.noSoilTestDataTitle', 'Soil Testing Record Required')}
            </h4>
            <p style={{ fontSize: '0.88rem', color: '#78350f', maxWidth: '620px', margin: '0 auto 1rem', lineHeight: 1.5 }}>
              {t('irrigation.noSoilTestDataDesc', 'Accurate crop-specific N, P, K, and OC evaluation requires actual laboratory soil test results. No soil test records were found for your farmland.')}
            </p>

            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
              <Link to="/soil-test" className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', textDecoration: 'none' }}>
                <FlaskConical size={16} />
                <span>{t('irrigation.goToSoilTestBtn', 'Conduct Soil Test')}</span>
                <ExternalLink size={14} />
              </Link>

              <button
                type="button"
                onClick={() => {
                  setShowQuickTestPanel(true);
                  applyPreset('medium');
                }}
                className="btn btn-secondary"
                style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}
              >
                <Sparkles size={16} className="text-emerald-600" />
                <span>{t('irrigation.mediumPreset', 'Test Balanced / Medium')}</span>
              </button>
            </div>
          </div>
        )}

        {/* State B: When Actual Soil Test Data IS Available */}
        {nutrientEvaluation.hasData && (
          <div>
            {/* Active Record Indicator */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 0.85rem', background: '#f1f5f9', borderRadius: 'var(--radius-sm)', marginBottom: '1rem', fontSize: '0.8rem', color: '#475569' }}>
              <div>
                <strong>{t('irrigation.activeTestLabel', 'Active Soil Test Record')}:</strong> {soilTestData.testedAt ? `${t('irrigation.testedOn', 'Tested on')} ${new Date(soilTestData.testedAt).toLocaleDateString()}` : (language === 'kn' ? 'ನೈಜ ಪರೀಕ್ಷಾ ವರದಿ' : language === 'hi' ? 'सत्यापित मृदा परीक्षण डेटा' : 'Verified Soil Test Data')}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span>{language === 'kn' ? 'ಆಯ್ಕೆಮಾಡಿದ ಬೆಳೆ:' : language === 'hi' ? 'मूल्यांकित फसल:' : 'Evaluating for:'} <strong style={{ color: 'var(--primary-900)' }}>{getBilingualName(formData.crop, language)}</strong></span>
              </div>
            </div>

            {/* 4 Nutrient Status Cards (N, P, K, OC) */}
            <div className="grid-2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.85rem', marginBottom: '1.25rem' }}>
              {/* Nitrogen Card */}
              <div style={{ background: '#f8fafc', border: `1.5px solid ${nutrientEvaluation.nutrients.nitrogen.color}33`, borderRadius: 'var(--radius-md)', padding: '0.85rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#475569' }}>
                    {language === 'kn' && nutrientEvaluation.nutrients.nitrogen.nameKn
                      ? `${nutrientEvaluation.nutrients.nitrogen.nameKn} (N)`
                      : language === 'hi' && nutrientEvaluation.nutrients.nitrogen.nameHi
                      ? `${nutrientEvaluation.nutrients.nitrogen.nameHi} (N)`
                      : 'Nitrogen (N)'}
                  </span>
                  <span
                    style={{
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      padding: '0.15rem 0.5rem',
                      borderRadius: '999px',
                      backgroundColor: `${nutrientEvaluation.nutrients.nitrogen.color}18`,
                      color: nutrientEvaluation.nutrients.nitrogen.color
                    }}
                  >
                    {nutrientEvaluation.nutrients.nitrogen.statusLabel}
                  </span>
                </div>
                <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0f172a', margin: '0.3rem 0 0.15rem' }}>
                  {nutrientEvaluation.nutrients.nitrogen.value} <span style={{ fontSize: '0.75rem', fontWeight: 500, color: '#64748b' }}>kg/ha</span>
                </div>
                <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
                  {language === 'kn' ? 'ಸೂಕ್ತ ಮಿತಿ:' : language === 'hi' ? 'उचित सीमा:' : 'Optimal range:'} {nutrientEvaluation.nutrients.nitrogen.benchmark}
                </div>
              </div>

              {/* Phosphorus Card */}
              <div style={{ background: '#f8fafc', border: `1.5px solid ${nutrientEvaluation.nutrients.phosphorus.color}33`, borderRadius: 'var(--radius-md)', padding: '0.85rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#475569' }}>
                    {language === 'kn' && nutrientEvaluation.nutrients.phosphorus.nameKn
                      ? `${nutrientEvaluation.nutrients.phosphorus.nameKn} (P)`
                      : language === 'hi' && nutrientEvaluation.nutrients.phosphorus.nameHi
                      ? `${nutrientEvaluation.nutrients.phosphorus.nameHi} (P)`
                      : 'Phosphorus (P)'}
                  </span>
                  <span
                    style={{
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      padding: '0.15rem 0.5rem',
                      borderRadius: '999px',
                      backgroundColor: `${nutrientEvaluation.nutrients.phosphorus.color}18`,
                      color: nutrientEvaluation.nutrients.phosphorus.color
                    }}
                  >
                    {nutrientEvaluation.nutrients.phosphorus.statusLabel}
                  </span>
                </div>
                <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0f172a', margin: '0.3rem 0 0.15rem' }}>
                  {nutrientEvaluation.nutrients.phosphorus.value} <span style={{ fontSize: '0.75rem', fontWeight: 500, color: '#64748b' }}>kg/ha</span>
                </div>
                <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
                  {language === 'kn' ? 'ಸೂಕ್ತ ಮಿತಿ:' : language === 'hi' ? 'उचित सीमा:' : 'Optimal range:'} {nutrientEvaluation.nutrients.phosphorus.benchmark}
                </div>
              </div>

              {/* Potassium Card */}
              <div style={{ background: '#f8fafc', border: `1.5px solid ${nutrientEvaluation.nutrients.potassium.color}33`, borderRadius: 'var(--radius-md)', padding: '0.85rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#475569' }}>
                    {language === 'kn' && nutrientEvaluation.nutrients.potassium.nameKn
                      ? `${nutrientEvaluation.nutrients.potassium.nameKn} (K)`
                      : language === 'hi' && nutrientEvaluation.nutrients.potassium.nameHi
                      ? `${nutrientEvaluation.nutrients.potassium.nameHi} (K)`
                      : 'Potassium (K)'}
                  </span>
                  <span
                    style={{
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      padding: '0.15rem 0.5rem',
                      borderRadius: '999px',
                      backgroundColor: `${nutrientEvaluation.nutrients.potassium.color}18`,
                      color: nutrientEvaluation.nutrients.potassium.color
                    }}
                  >
                    {nutrientEvaluation.nutrients.potassium.statusLabel}
                  </span>
                </div>
                <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0f172a', margin: '0.3rem 0 0.15rem' }}>
                  {nutrientEvaluation.nutrients.potassium.value} <span style={{ fontSize: '0.75rem', fontWeight: 500, color: '#64748b' }}>kg/ha</span>
                </div>
                <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
                  {language === 'kn' ? 'ಸೂಕ್ತ ಮಿತಿ:' : language === 'hi' ? 'उचित सीमा:' : 'Optimal range:'} {nutrientEvaluation.nutrients.potassium.benchmark}
                </div>
              </div>

              {/* Organic Carbon Card */}
              <div style={{ background: '#f8fafc', border: `1.5px solid ${nutrientEvaluation.nutrients.organicCarbon.color}33`, borderRadius: 'var(--radius-md)', padding: '0.85rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#475569' }}>
                    {language === 'kn' && nutrientEvaluation.nutrients.organicCarbon.nameKn
                      ? `${nutrientEvaluation.nutrients.organicCarbon.nameKn} (OC)`
                      : language === 'hi' && nutrientEvaluation.nutrients.organicCarbon.nameHi
                      ? `${nutrientEvaluation.nutrients.organicCarbon.nameHi} (OC)`
                      : 'Organic Carbon (OC)'}
                  </span>
                  <span
                    style={{
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      padding: '0.15rem 0.5rem',
                      borderRadius: '999px',
                      backgroundColor: `${nutrientEvaluation.nutrients.organicCarbon.color}18`,
                      color: nutrientEvaluation.nutrients.organicCarbon.color
                    }}
                  >
                    {nutrientEvaluation.nutrients.organicCarbon.statusLabel}
                  </span>
                </div>
                <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0f172a', margin: '0.3rem 0 0.15rem' }}>
                  {nutrientEvaluation.nutrients.organicCarbon.value} <span style={{ fontSize: '0.75rem', fontWeight: 500, color: '#64748b' }}>%</span>
                </div>
                <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
                  {language === 'kn' ? 'ಸೂಕ್ತ ಮಿತಿ:' : language === 'hi' ? 'अनुकूल सीमा:' : 'Optimal range:'} {nutrientEvaluation.nutrients.organicCarbon.benchmark}
                </div>
              </div>
            </div>

            {/* Smart Alerts Feed */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {/* If All Nutrients Are Balanced */}
              {nutrientEvaluation.alerts.length === 0 && (
                <div style={{ background: '#ecfdf5', border: '1.5px solid #a7f3d0', borderRadius: 'var(--radius-md)', padding: '0.85rem 1rem', display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                  <CheckCircle2 size={22} className="text-emerald-600" />
                  <div>
                    <strong style={{ fontSize: '0.9rem', color: '#065f46' }}>
                      {t('irrigation.allNutrientsBalanced', 'All Soil Nutrients Balanced')}
                    </strong>
                    <div style={{ fontSize: '0.82rem', color: '#047857' }}>
                      {t('irrigation.allNutrientsBalancedDesc', 'Nitrogen, Phosphorus, Potassium, and Organic Carbon are within optimal agronomic ranges for this crop.')}
                    </div>
                  </div>
                </div>
              )}

              {/* Render Active Nutrient Alerts */}
              {nutrientEvaluation.alerts.map((alert) => {
                const isDanger = alert.severity === 'danger';
                const isWarning = alert.severity === 'warning';
                const isSuccess = alert.severity === 'success';

                const borderColor = isDanger ? '#fca5a5' : isWarning ? '#fde68a' : isSuccess ? '#a7f3d0' : '#bfdbfe';
                const bgColor = isDanger ? '#fef2f2' : isWarning ? '#fffbeb' : isSuccess ? '#f0fdf4' : '#eff6ff';
                const titleColor = isDanger ? '#991b1b' : isWarning ? '#92400e' : isSuccess ? '#166534' : '#1e40af';

                return (
                  <div
                    key={alert.id}
                    style={{
                      background: bgColor,
                      border: `1.5px solid ${borderColor}`,
                      borderRadius: 'var(--radius-md)',
                      padding: '0.85rem 1rem'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem', marginBottom: '0.25rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        {isDanger ? (
                          <AlertTriangle size={18} className="text-red-600" />
                        ) : isWarning ? (
                          <AlertCircle size={18} className="text-amber-600" />
                        ) : isSuccess ? (
                          <CheckCircle2 size={18} className="text-emerald-600" />
                        ) : (
                          <Info size={18} className="text-blue-600" />
                        )}
                        <strong style={{ fontSize: '0.88rem', color: titleColor }}>
                          {language === 'kn' ? alert.titleKn : language === 'hi' ? (alert.titleHi || alert.titleEn) : alert.titleEn}
                        </strong>
                      </div>

                      <span
                        style={{
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          padding: '0.1rem 0.45rem',
                          borderRadius: '999px',
                          background: isDanger ? '#fee2e2' : isWarning ? '#fef3c7' : '#dcfce7',
                          color: titleColor
                        }}
                      >
                        {alert.nutrientName} : {language === 'kn' ? (alert.level === 'Low' ? 'ಕಡಿಮೆ' : alert.level === 'High' ? 'ಹೆಚ್ಚು' : 'ಸಾಧಾರಣ') : language === 'hi' ? (alert.level === 'Low' ? 'कम' : alert.level === 'High' ? 'अधिक' : 'मध्यम') : alert.level}
                      </span>
                    </div>

                    <p style={{ fontSize: '0.82rem', color: 'var(--text-main)', margin: '0.2rem 0 0.5rem', lineHeight: 1.45 }}>
                      {language === 'kn' ? alert.messageKn : language === 'hi' ? (alert.messageHi || alert.messageEn) : alert.messageEn}
                    </p>

                    <div style={{ background: '#ffffff', border: `1px solid ${borderColor}`, borderRadius: 'var(--radius-sm)', padding: '0.45rem 0.65rem', fontSize: '0.8rem', color: '#1e293b' }}>
                      <strong style={{ color: titleColor }}>
                        {t('irrigation.recommendedNextStep', 'Recommended Next Step')}:
                      </strong>{' '}
                      {language === 'kn' ? alert.actionKn : language === 'hi' ? (alert.actionHi || alert.actionEn) : alert.actionEn}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
