import React, { useState, useEffect, useRef } from 'react';
import {
  FlaskConical,
  Activity,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Volume2,
  VolumeX,
  Printer,
  Sparkles,
  Sprout,
  ShieldCheck,
  TrendingUp,
  MapPin,
  Calendar,
  Layers,
  Thermometer,
  Droplets,
  Zap,
  Info,
  RefreshCw,
  Globe,
  X
} from 'lucide-react';
import { useI18n, SUPPORTED_LANGUAGES } from '../i18n/I18nContext';
import { useAuth } from '../context/AuthContext';
import { useAppConfig } from '../context/AppConfigContext';
import { apiFetch, safeReadJson } from '../utils/apiClient';
import SearchableSelect from '../components/SearchableSelect';
import {
  getSoilClassificationOptions,
  findSoilClassification,
  formatSoilDisplay
} from '../data/centralizedSoils';
import { formatBilingual, getBilingualName } from '../utils/bilingual';
import { calculateSoilHealthClient } from '../utils/soilCalculations';
import { evaluateSoilCriticalAlerts, SAMPLE_SOIL_TEST_PRESETS } from '../utils/soilCriticalAlertAdvisor';
import { playCriticalSoilAlertSound, stopCriticalSoilAlertSound } from '../utils/alertSound';

export default function SoilTestPage() {
  const { t, language, changeLanguage } = useI18n();
  const { user, token } = useAuth();
  const { config, reference, detectedLocation } = useAppConfig();

  // Dynamic Soil Classification Options from /api/config/reference (fallback to lightweight catalog)
  const soilOptions = (reference?.soils && reference.soils.length > 0)
    ? reference.soils.map(s => ({
        value: s.id,
        id: s.id,
        label: language === 'kn' ? (s.nameKn || s.nameEn) : language === 'hi' ? (s.nameHi || s.nameEn) : s.nameEn,
        subLabel: language === 'en' ? (s.nameKn || '') : s.nameEn
      }))
    : getSoilClassificationOptions(language);

  // Form State (restores farmer's saved soil test from localStorage if present)
  const [formData, setFormData] = useState(() => {
    const defaults = {
      soilType: user?.soilType || config?.defaultSoilType || 'red',
      ph: 6.8,
      nitrogen: 280,
      phosphorus: 24,
      potassium: 190,
      organicCarbon: 0.65,
      electricalConductivity: 0.6,
      soilMoisture: 35,
      isLaboratoryVerified: true,
      testType: 'laboratory',
      labName: 'ICAR-KVK / State Agri Dept Soil Testing Laboratory'
    };
    try {
      const saved = localStorage.getItem('agrisahayak_soil_test');
      if (saved) {
        const p = JSON.parse(saved);
        return {
          ...defaults,
          soilType: p.soilType || defaults.soilType,
          ph: p.ph ?? defaults.ph,
          nitrogen: p.nitrogen ?? defaults.nitrogen,
          phosphorus: p.phosphorus ?? defaults.phosphorus,
          potassium: p.potassium ?? defaults.potassium,
          organicCarbon: p.organicCarbon ?? defaults.organicCarbon,
          electricalConductivity: p.electricalConductivity ?? defaults.electricalConductivity,
          soilMoisture: p.soilMoisture ?? p.moisture ?? defaults.soilMoisture
        };
      }
    } catch {}
    return defaults;
  });

  // Farmer Information for Soil Health Card (User -> GPS Detected -> Live Config Default)
  const farmerName = user?.fullName || (language === 'kn' ? 'ಅತಿಥಿ ರೈತರು' : language === 'hi' ? 'अतिथि किसान' : 'Guest Farmer');
  const userVillage = user?.village || '';
  const userDistrict = user?.district || detectedLocation?.district || config.defaultDistrict;
  const userState = user?.state || detectedLocation?.state || config.defaultState;
  const userTaluk = user?.taluk || '';

  const villageDisplay = userVillage ? getBilingualName(userVillage, language) : '';
  const districtDisplay = getBilingualName(userDistrict, language);
  const stateDisplay = getBilingualName(userState, language);
  const locationHierarchy = villageDisplay
    ? `${villageDisplay}, ${districtDisplay}, ${stateDisplay}`
    : `${districtDisplay}, ${stateDisplay}`;

  // Hydrate latest soil test from DB when authenticated and re-analyze card quietly
  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    apiFetch('/api/soil/latest', {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal
    })
      .then(r => (r.ok ? safeReadJson(r) : null))
      .then(data => {
        const latest = data?.latest;
        if (!latest) return;
        const stLower = String(latest.soilType || '').toLowerCase();
        const matched = (reference?.soils || []).find(s => s.id === stLower || s.nameEn.toLowerCase() === stLower);
        setFormData(prev => {
          const nextForm = {
            ...prev,
            soilType: matched ? matched.id : (latest.soilType || prev.soilType),
            ph: latest.ph ?? prev.ph,
            nitrogen: latest.n ?? prev.nitrogen,
            phosphorus: latest.p ?? prev.phosphorus,
            potassium: latest.k ?? prev.potassium,
            organicCarbon: latest.organicCarbon ?? prev.organicCarbon,
            electricalConductivity: latest.ec ?? prev.electricalConductivity,
            soilMoisture: latest.soilMoisture ?? prev.soilMoisture
          };
          handleAnalyze(null, nextForm, false);
          return nextForm;
        });
      })
      .catch(() => {});
    return () => controller.abort();
  }, [token, reference?.soils]);

  // Initial client-side calculated default state ensures card is NEVER empty
  const [analysis, setAnalysis] = useState(() =>
    calculateSoilHealthClient({
      ...formData,
      farmerName,
      location: { village: userVillage, taluk: userTaluk, district: userDistrict, state: userState }
    })
  );

  const [loading, setLoading] = useState(false);
  const [validationErrors, setValidationErrors] = useState({});
  const [lastSubmittedValues, setLastSubmittedValues] = useState(null);

  // Sound Mute State with localStorage persistence
  const [soundMuted, setSoundMuted] = useState(() => {
    try {
      return localStorage.getItem('agrisahayak_soil_sound_muted') === 'true';
    } catch (e) {
      return false;
    }
  });

  // Track dismissed alert signature so user can dismiss the active alert
  const [dismissedAlertSignature, setDismissedAlertSignature] = useState(null);

  const toggleSoundMute = () => {
    setSoundMuted(prev => {
      const nextVal = !prev;
      if (nextVal) {
        stopCriticalSoilAlertSound();
      }
      try {
        localStorage.setItem('agrisahayak_soil_sound_muted', String(nextVal));
      } catch (e) {}
      return nextVal;
    });
  };

  // Cleanup on unmount - ensure siren is stopped
  useEffect(() => {
    return () => {
      stopCriticalSoilAlertSound();
    };
  }, []);

  // Ref to track last alert signature to prevent repeated audio playback for unchanged alerts
  const lastCriticalAlertSignatureRef = useRef('');

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (validationErrors[field]) {
      setValidationErrors(prev => ({ ...prev, [field]: null }));
    }
  };

  // Validation
  const validateInputs = (dataToValidate = formData) => {
    const errors = {};
    if (!dataToValidate.soilType) {
      errors.soilType = language === 'kn' ? 'ದಯವಿಟ್ಟು ಮಣ್ಣಿನ ವರ್ಗೀಕರಣ ಆಯ್ಕೆಮಾಡಿ.' : language === 'hi' ? 'कृपया मिट्टी का वर्गीकरण चुनें।' : 'Please select soil classification.';
    }
    const phVal = parseFloat(dataToValidate.ph);
    if (isNaN(phVal) || phVal < 3.0 || phVal > 11.0) {
      errors.ph = language === 'kn' ? 'pH ಮೌಲ್ಯವು 3.0 ರಿಂದ 11.0 ನಡುವೆ ಇರಬೇಕು.' : language === 'hi' ? 'pH मान 3.0 और 11.0 के बीच होना चाहिए।' : 'pH value must be between 3.0 and 11.0.';
    }
    const nVal = parseFloat(dataToValidate.nitrogen);
    if (isNaN(nVal) || nVal < 0 || nVal > 1500) {
      errors.nitrogen = language === 'kn' ? 'ದಯವಿಟ್ಟು ಮಾನ್ಯವಾದ ಸಾರಜನಕ ಮೌಲ್ಯವನ್ನು ನಮೂದಿಸಿ (0 - 1500 kg/ha).' : language === 'hi' ? 'मान्य नाइट्रोजन मान दर्ज करें (0 - 1500 kg/ha)।' : 'Enter valid Nitrogen value (0 - 1500 kg/ha).';
    }
    const pVal = parseFloat(dataToValidate.phosphorus);
    if (isNaN(pVal) || pVal < 0 || pVal > 500) {
      errors.phosphorus = language === 'kn' ? 'ದಯವಿಟ್ಟು ಮಾನ್ಯವಾದ ರಂಜಕ ಮೌಲ್ಯವನ್ನು ನಮೂದಿಸಿ (0 - 500 kg/ha).' : language === 'hi' ? 'मान्य फॉस्फोरस मान दर्ज करें (0 - 500 kg/ha)।' : 'Enter valid Phosphorus value (0 - 500 kg/ha).';
    }
    const kVal = parseFloat(dataToValidate.potassium);
    if (isNaN(kVal) || kVal < 0 || kVal > 1500) {
      errors.potassium = language === 'kn' ? 'ದಯವಿಟ್ಟು ಮಾನ್ಯವಾದ ಪೊಟ್ಯಾಷ್ ಮೌಲ್ಯವನ್ನು ನಮೂದಿಸಿ (0 - 1500 kg/ha).' : language === 'hi' ? 'मान्य पोटाश मान दर्ज करें (0 - 1500 kg/ha)।' : 'Enter valid Potassium value (0 - 1500 kg/ha).';
    }
    const ocVal = parseFloat(dataToValidate.organicCarbon);
    if (isNaN(ocVal) || ocVal < 0.05 || ocVal > 5.0) {
      errors.organicCarbon = language === 'kn' ? 'ಸಾವಯವ ಇಂಗಾಲವು 0.05% ರಿಂದ 5.0% ನಡುವೆ ಇರಬೇಕು.' : language === 'hi' ? 'जैविक कार्बन 0.05% से 5.0% के बीच होना चाहिए।' : 'Organic Carbon must be between 0.05% and 5.0%.';
    }
    const ecVal = parseFloat(dataToValidate.electricalConductivity);
    if (isNaN(ecVal) || ecVal < 0 || ecVal > 15.0) {
      errors.electricalConductivity = language === 'kn' ? 'ವಿದ್ಯುತ್ ವಾಹಕತೆ (EC) 0 ರಿಂದ 15 dS/m ನಡುವೆ ಇರಬೇಕು.' : language === 'hi' ? 'विद्युत चालकता (EC) 0 से 15 dS/m के बीच होनी चाहिए।' : 'Electrical Conductivity must be between 0 and 15 dS/m.';
    }
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Perform Analysis API Call with Client-Side Fallback and Sound Notification
  const handleAnalyze = async (e, overrideData = null, isUserSubmission = true) => {
    if (e) e.preventDefault();
    const sourceData = overrideData || formData;
    if (!overrideData && !validateInputs(sourceData)) return;

    setLoading(true);
    const parsedMoisture = Number(sourceData.soilMoisture);
    const payload = {
      ...sourceData,
      ph: parseFloat(sourceData.ph),
      nitrogen: parseFloat(sourceData.nitrogen),
      phosphorus: parseFloat(sourceData.phosphorus),
      potassium: parseFloat(sourceData.potassium),
      organicCarbon: parseFloat(sourceData.organicCarbon),
      electricalConductivity: parseFloat(sourceData.electricalConductivity),
      soilMoisture: Number.isFinite(parsedMoisture) ? parsedMoisture : 35,
      farmerName,
      location: {
        village: userVillage,
        taluk: userTaluk,
        district: userDistrict,
        state: userState
      }
    };

    // Evaluate critical alerts on submitted data
    const criticalEval = evaluateSoilCriticalAlerts(payload, language);

    // Audio Notification Trigger with Deduplication:
    // Only play when user explicitly submits and a NEW critical alert condition is detected
    if (isUserSubmission && criticalEval.hasCriticalAlert) {
      if (criticalEval.signature !== lastCriticalAlertSignatureRef.current) {
        playCriticalSoilAlertSound(soundMuted);
        lastCriticalAlertSignatureRef.current = criticalEval.signature;
        if (dismissedAlertSignature !== criticalEval.signature) {
          setDismissedAlertSignature(null);
        }
      }
    } else if (!criticalEval.hasCriticalAlert) {
      stopCriticalSoilAlertSound();
      lastCriticalAlertSignatureRef.current = 'none';
      setDismissedAlertSignature(null);
    }

    const persistSoilRecord = () => {
      if (!isUserSubmission) return; // Never overwrite farmer's saved soil test on passive page mount
      try {
        localStorage.setItem('agrisahayak_soil_test', JSON.stringify({
          nitrogen: payload.nitrogen,
          phosphorus: payload.phosphorus,
          potassium: payload.potassium,
          organicCarbon: payload.organicCarbon,
          ph: payload.ph,
          electricalConductivity: payload.electricalConductivity,
          soilMoisture: payload.soilMoisture,
          moisture: payload.soilMoisture,
          soilType: payload.soilType,
          testedAt: new Date().toISOString(),
          farmerName,
          location: payload.location
        }));
      } catch {}
    };

    try {
      const headers = { 'Content-Type': 'application/json' };
      if (token && isUserSubmission) {
        headers.Authorization = `Bearer ${token}`;
      }
      const res = await apiFetch('/api/soil/analyze', {
        method: 'POST',
        headers,
        body: JSON.stringify(payload)
      });

      const data = res.ok ? await safeReadJson(res) : null;
      if (data && data.success && data.analysis) {
        setAnalysis(data.analysis);
        setLastSubmittedValues({ ...payload });
      } else {
        const fallback = calculateSoilHealthClient(payload);
        setAnalysis(fallback);
        setLastSubmittedValues({ ...payload });
      }
      persistSoilRecord();
    } catch (err) {
      if (err?.name === 'AbortError') return;
      console.warn('Soil API fallback to client calculation:', err);
      const fallback = calculateSoilHealthClient(payload);
      setAnalysis(fallback);
      setLastSubmittedValues({ ...payload });
      persistSoilRecord();
    } finally {
      setLoading(false);
    }
  };

  // Preset quick tester (e.g. pH 9.4 alkaline, pH 4.8 acidic, high salinity)
  const applyPresetAndAnalyze = (presetKey) => {
    const preset = SAMPLE_SOIL_TEST_PRESETS[presetKey];
    if (!preset) return;
    const newForm = {
      ...formData,
      soilType: preset.soilType,
      ph: preset.ph,
      nitrogen: preset.nitrogen,
      phosphorus: preset.phosphorus,
      potassium: preset.potassium,
      organicCarbon: preset.organicCarbon,
      electricalConductivity: preset.electricalConductivity,
      soilMoisture: preset.soilMoisture
    };
    setFormData(newForm);
    setValidationErrors({});
    handleAnalyze(null, newForm, true);
  };

  // Initial analysis on load (quiet, no alert chime on cold load)
  useEffect(() => {
    handleAnalyze(null, null, false);
  }, []);

  const handlePrint = () => {
    window.print();
  };

  // Real-time live pH status helper
  const getLivePhStatus = (val) => {
    const ph = parseFloat(val);
    if (ph < 5.5) return { en: 'Strongly Acidic', kn: 'ತೀವ್ರ ಆಮ್ಲೀಯ', hi: 'अत्यधिक अम्लीय', color: '#b91c1c', bg: '#fee2e2' };
    if (ph < 6.5) return { en: 'Slightly Acidic', kn: 'ಸ್ವಲ್ಪ ಆಮ್ಲೀಯ', hi: 'हल्की अम्लीय', color: '#c2410c', bg: '#ffedd5' };
    if (ph <= 7.5) return { en: 'Neutral (Ideal)', kn: 'ತಟಸ್ಥ (ಅತ್ಯುತ್ತಮ)', hi: 'तटस्थ (उत्तम)', color: '#15803d', bg: '#dcfce7' };
    if (ph <= 8.4) return { en: 'Alkaline', kn: 'ಕ್ಷಾರೀಯ', hi: 'क्षारीय', color: '#a16207', bg: '#fef9c3' };
    return { en: 'Strongly Alkaline / Saline', kn: 'ತೀವ್ರ ಕ್ಷಾರೀಯ', hi: 'अत्यधिक क्षारीय', color: '#b91c1c', bg: '#fee2e2' };
  };

  const livePhStatus = getLivePhStatus(formData.ph);
  const currentSoilObj = findSoilClassification(formData.soilType);

  const totalEvaluated = analysis?.totalEvaluatedCrops || 24;
  const suitableCount = analysis?.suitableCropsCount || (analysis?.cropSuitability || []).length;
  const displaySoilName = analysis
    ? formatBilingual(analysis.soilTypeNameEn, analysis.soilTypeNameKn, language, analysis.soilTypeNameHi)
    : formatSoilDisplay(formData.soilType, language);

  // Dynamic evaluation of critical soil parameters & imbalances in current language
  const currentCriticalEval = evaluateSoilCriticalAlerts(
    lastSubmittedValues || analysis || formData,
    language
  );

  const handleDismissCriticalAlert = () => {
    stopCriticalSoilAlertSound();
    if (currentCriticalEval?.signature) {
      setDismissedAlertSignature(currentCriticalEval.signature);
    }
  };

  return (
    <div className="soil-test-page" style={{ maxWidth: '1240px', margin: '0 auto', width: '100%', paddingBottom: '3rem' }}>
      
      {/* ========================================================================= */}
      {/* 1. COMPACT PAGE HEADER WITH DEDICATED LANGUAGE SWITCHER                   */}
      {/* ========================================================================= */}
      <div
        className="no-print"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.75rem',
          marginBottom: '1.25rem',
          background: 'linear-gradient(135deg, rgba(255,255,255,0.95) 0%, rgba(240,253,244,0.9) 100%)',
          padding: '0.85rem 1.25rem',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--border-glass)',
          boxShadow: 'var(--shadow-sm)'
        }}
      >
        <div>
          <h1 style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--primary-900)', display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
            <FlaskConical size={24} className="text-emerald-700" />
            <span>{formatBilingual('Soil Testing & Health Card', 'ಮಣ್ಣು ಪರೀಕ್ಷೆ ಮತ್ತು ಆರೋಗ್ಯ ಕಾರ್ಡ್', language, 'मृदा परीक्षण एवं स्वास्थ्य कार्ड')}</span>
          </h1>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: '0.15rem', marginBottom: 0 }}>
            {language === 'kn'
              ? 'ICAR-ಪ್ರಮಾಣಿತ ಮಣ್ಣಿನ ಪೋಷಕಾಂಶಗಳ ವಿಶ್ಲೇಷಣೆ, ಸುಧಾರಣಾ ಕ್ರಮಗಳು ಮತ್ತು ಬೆಳೆ ಹೊಂದಾಣಿಕೆ'
              : language === 'hi'
              ? 'ICAR-मानक मिट्टी पोषक विश्लेषण, सुधार उपाय और उपयुक्त फसल रैंकिंग'
              : 'ICAR-standard soil nutrient interpretation, amendment advisory, and ranked crop suitability'}
          </p>
        </div>

        {/* Dedicated Language Selector */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', background: '#ffffff', padding: '0.25rem 0.5rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
          <Globe size={16} className="text-emerald-700" />
          <div style={{ display: 'flex', gap: '0.25rem' }}>
            {SUPPORTED_LANGUAGES.map((lang) => (
              <button
                key={lang.code}
                type="button"
                onClick={() => changeLanguage(lang.code)}
                style={{
                  padding: '0.25rem 0.65rem',
                  fontSize: '0.8rem',
                  fontWeight: language === lang.code ? 700 : 500,
                  borderRadius: 'var(--radius-sm)',
                  border: language === lang.code ? '1px solid var(--primary-600)' : '1px solid transparent',
                  background: language === lang.code ? 'var(--primary-600)' : 'transparent',
                  color: language === lang.code ? '#ffffff' : 'var(--text-main)',
                  cursor: 'pointer'
                }}
              >
                {lang.nativeLabel}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. MAIN 2-COLUMN RESPONSIVE LAYOUT: INPUT FORM (LEFT) + RESULTS CARD (RIGHT)*/}
      {/* ========================================================================= */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: '1.25rem', alignItems: 'flex-start' }}>
        
        {/* ======================================================================= */}
        {/* FORM PANEL (LEFT)                                                       */}
        {/* ======================================================================= */}
        <div
          className="card no-print"
          style={{
            padding: '1.25rem',
            borderRadius: 'var(--radius-xl)',
            border: '1.5px solid var(--border-subtle)',
            boxShadow: 'var(--shadow-sm)',
            background: '#ffffff'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.75rem', marginBottom: '1rem' }}>
            <h2 style={{ fontSize: '1.05rem', fontWeight: 800, margin: 0, color: 'var(--primary-900)', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <Layers size={18} className="text-emerald-700" />
              <span>{formatBilingual('Enter Soil Test Values', 'ಮಣ್ಣಿನ ವಿವರ ನಮೂದಿಸಿ', language)} *</span>
            </h2>
            <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>ICAR Lab Standard</span>
          </div>

          <form onSubmit={handleAnalyze} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            
            {/* Data Source Transparency: Laboratory vs Field Kit */}
            <div style={{ background: '#f8fafc', padding: '0.65rem 0.85rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '0.35rem', display: 'flex', justifyContent: 'space-between' }}>
                <span>{formatBilingual('Data Source / Testing Origin', 'ಮಣ್ಣಿನ ದತ್ತಾಂಶದ ಮೂಲ / ವಿಧಾನ', language)}:</span>
                <span style={{ fontSize: '0.72rem', color: formData.isLaboratoryVerified ? 'var(--primary-700)' : '#b45309', fontWeight: 700 }}>
                  {formData.isLaboratoryVerified ? 'ICAR-KVK Standard' : 'Field Estimate'}
                </span>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, isLaboratoryVerified: true, testType: 'laboratory' }))}
                  style={{
                    flex: 1,
                    padding: '0.4rem 0.5rem',
                    fontSize: '0.76rem',
                    fontWeight: formData.isLaboratoryVerified ? 800 : 600,
                    borderRadius: 'var(--radius-sm)',
                    background: formData.isLaboratoryVerified ? '#dcfce7' : '#ffffff',
                    color: formData.isLaboratoryVerified ? '#15803d' : '#64748b',
                    border: formData.isLaboratoryVerified ? '1.5px solid #16a34a' : '1px solid #cbd5e1',
                    cursor: 'pointer'
                  }}
                >
                  ✓ {formatBilingual('Certified Lab Test (KVK/RSK)', 'ಪ್ರಮಾಣೀಕೃತ ಲ್ಯಾಬ್ ಪರೀಕ್ಷೆ', language)}
                </button>
                <button
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, isLaboratoryVerified: false, testType: 'estimate' }))}
                  style={{
                    flex: 1,
                    padding: '0.4rem 0.5rem',
                    fontSize: '0.76rem',
                    fontWeight: !formData.isLaboratoryVerified ? 800 : 600,
                    borderRadius: 'var(--radius-sm)',
                    background: !formData.isLaboratoryVerified ? '#fef3c7' : '#ffffff',
                    color: !formData.isLaboratoryVerified ? '#b45309' : '#64748b',
                    border: !formData.isLaboratoryVerified ? '1.5px solid #d97706' : '1px solid #cbd5e1',
                    cursor: 'pointer'
                  }}
                >
                  ⚡ {formatBilingual('Field Kit / Estimate', 'ಫೀಲ್ಡ್ ಕಿಟ್ / ಅಂದಾಜು', language)}
                </button>
              </div>
            </div>

            {/* 1. Soil Classification (Searchable in English & Kannada) */}
            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem', color: 'var(--text-main)' }}>
                {formatBilingual('Soil Classification', 'ಮಣ್ಣಿನ ವರ್ಗೀಕರಣ', language)} *
              </label>
              <SearchableSelect
                options={soilOptions}
                value={formData.soilType}
                onChange={(val) => handleInputChange('soilType', val)}
                placeholder={language === 'kn' ? 'ಮಣ್ಣಿನ ವಿಧ ಹುಡುಕಿ / ಆಯ್ಕೆಮಾಡಿ...' : language === 'hi' ? 'मिट्टी का प्रकार खोजें / चुनें...' : 'Search / Select Soil Type...'}
              />
              {currentSoilObj && (
                <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', marginTop: '0.25rem', fontStyle: 'italic' }}>
                  {language === 'kn' ? currentSoilObj.descKn : language === 'hi' ? (currentSoilObj.descHi || currentSoilObj.descEn) : currentSoilObj.descEn}
                </div>
              )}
              {validationErrors.soilType && (
                <div style={{ fontSize: '0.74rem', color: 'var(--danger)', marginTop: '0.2rem' }}>
                  {validationErrors.soilType}
                </div>
              )}
            </div>

            {/* 2. Soil pH & Dynamic Status */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                <span>{formatBilingual('Soil pH Value (3.0 - 11.0)', 'pH ಮೌಲ್ಯ (3.0 - 11.0)', language, 'मिट्टी का pH मान (3.0 - 11.0)')} *</span>
                <span
                  style={{
                    background: livePhStatus.bg,
                    color: livePhStatus.color,
                    padding: '0.15rem 0.5rem',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '0.78rem',
                    fontWeight: 800
                  }}
                >
                  {formData.ph} • {formatBilingual(livePhStatus.en, livePhStatus.kn, language, livePhStatus.hi)}
                </span>
              </div>
              
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                <input
                  type="range"
                  min="4.0"
                  max="9.5"
                  step="0.1"
                  value={formData.ph}
                  onChange={(e) => handleInputChange('ph', parseFloat(e.target.value))}
                  style={{ flex: 1, accentColor: 'var(--primary-600)', height: '6px' }}
                />
                <input
                  type="number"
                  step="0.1"
                  min="3.0"
                  max="11.0"
                  value={formData.ph}
                  onChange={(e) => handleInputChange('ph', e.target.value)}
                  style={{ width: '70px', padding: '0.4rem 0.5rem', fontSize: '0.88rem', textAlign: 'center', fontWeight: 700 }}
                  required
                />
              </div>
              {validationErrors.ph && (
                <div style={{ fontSize: '0.74rem', color: 'var(--danger)', marginTop: '0.2rem' }}>
                  {validationErrors.ph}
                </div>
              )}
            </div>

            {/* 3. Primary Macronutrients: NPK Grid */}
            <div style={{ background: '#f8faf9', padding: '0.85rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
              <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--primary-900)', marginBottom: '0.5rem' }}>
                {formatBilingual('Primary Macronutrients (NPK in kg/ha)', 'ಪ್ರಾಥಮಿಕ ಪೋಷಕಾಂಶಗಳು (NPK kg/ha)', language)}
              </div>
              
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.65rem' }}>
                {/* Nitrogen */}
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, marginBottom: '0.2rem', color: 'var(--text-secondary)' }}>
                    {formatBilingual('Nitrogen (N)', 'ಸಾರಜನಕ (N)', language)}
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="1500"
                    value={formData.nitrogen}
                    onChange={(e) => handleInputChange('nitrogen', e.target.value)}
                    style={{ width: '100%', padding: '0.45rem 0.6rem', fontSize: '0.88rem' }}
                    placeholder="kg/ha"
                    required
                  />
                  {validationErrors.nitrogen && (
                    <div style={{ fontSize: '0.7rem', color: 'var(--danger)', marginTop: '0.15rem' }}>
                      {validationErrors.nitrogen}
                    </div>
                  )}
                </div>

                {/* Phosphorus */}
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, marginBottom: '0.2rem', color: 'var(--text-secondary)' }}>
                    {formatBilingual('Phosphorus (P)', 'ರಂಜಕ (P)', language)}
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="500"
                    value={formData.phosphorus}
                    onChange={(e) => handleInputChange('phosphorus', e.target.value)}
                    style={{ width: '100%', padding: '0.45rem 0.6rem', fontSize: '0.88rem' }}
                    placeholder="kg/ha"
                    required
                  />
                  {validationErrors.phosphorus && (
                    <div style={{ fontSize: '0.7rem', color: 'var(--danger)', marginTop: '0.15rem' }}>
                      {validationErrors.phosphorus}
                    </div>
                  )}
                </div>

                {/* Potassium */}
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, marginBottom: '0.2rem', color: 'var(--text-secondary)' }}>
                    {formatBilingual('Potassium (K)', 'ಪೊಟ್ಯಾಷ್ (K)', language)}
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="1500"
                    value={formData.potassium}
                    onChange={(e) => handleInputChange('potassium', e.target.value)}
                    style={{ width: '100%', padding: '0.45rem 0.6rem', fontSize: '0.88rem' }}
                    placeholder="kg/ha"
                    required
                  />
                  {validationErrors.potassium && (
                    <div style={{ fontSize: '0.7rem', color: 'var(--danger)', marginTop: '0.15rem' }}>
                      {validationErrors.potassium}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* 4. Secondary & Biological Parameters: EC, Organic Carbon, Moisture */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.65rem' }}>
              {/* Electrical Conductivity */}
              <div>
                <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, marginBottom: '0.2rem', color: 'var(--text-main)' }}>
                  {formatBilingual('EC (dS/m)', 'ವಿದ್ಯುತ್ ವಾಹಕತೆ (EC)', language)} *
                </label>
                <input
                  type="number"
                  step="0.05"
                  min="0.0"
                  max="15.0"
                  value={formData.electricalConductivity}
                  onChange={(e) => handleInputChange('electricalConductivity', e.target.value)}
                  style={{ width: '100%', padding: '0.45rem 0.6rem', fontSize: '0.88rem' }}
                  placeholder="0.6"
                />
              </div>

              {/* Organic Carbon */}
              <div>
                <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, marginBottom: '0.2rem', color: 'var(--text-main)' }}>
                  {formatBilingual('OC (%)', 'ಸಾವಯವ ಇಂಗಾಲ (%)', language)} *
                </label>
                <input
                  type="number"
                  step="0.05"
                  min="0.05"
                  max="5.0"
                  value={formData.organicCarbon}
                  onChange={(e) => handleInputChange('organicCarbon', e.target.value)}
                  style={{ width: '100%', padding: '0.45rem 0.6rem', fontSize: '0.88rem' }}
                  placeholder="0.65"
                  required
                />
              </div>

              {/* Soil Moisture */}
              <div>
                <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, marginBottom: '0.2rem', color: 'var(--text-main)' }}>
                  {formatBilingual('Moisture (%)', 'ತೇವಾಂಶ (%)', language)}
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={formData.soilMoisture}
                  onChange={(e) => handleInputChange('soilMoisture', e.target.value)}
                  style={{ width: '100%', padding: '0.45rem 0.6rem', fontSize: '0.88rem' }}
                  placeholder="35"
                />
              </div>
            </div>

            {/* Quick Test Scenarios Bar for Testing Critical & Normal States */}
            <div style={{ background: '#f8fafc', padding: '0.65rem 0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid #e2e8f0', marginTop: '0.2rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.45rem', flexWrap: 'wrap', gap: '0.35rem' }}>
                <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <Sparkles size={14} className="text-amber-600" />
                  <span>{language === 'kn' ? 'ತ್ವರಿತ ಪರೀಕ್ಷಾ ಮಾದರಿಗಳು (ಪ್ರಯೋಗಕ್ಕಾಗಿ):' : language === 'hi' ? 'त्वरित परीक्षण प्रीसेट (तुरंत जांच):' : 'Quick Test Presets (Instant Verification):'}</span>
                </span>
                
                {/* Audio Sound Mute / Unmute Button */}
                <button
                  type="button"
                  onClick={toggleSoundMute}
                  title={soundMuted ? (language === 'kn' ? 'ಧ್ವನಿ ಆನ್ ಮಾಡಿ' : language === 'hi' ? 'ध्वनि चालू करें' : 'Unmute sound') : (language === 'kn' ? 'ಧ್ವನಿ ಮ್ಯೂಟ್ ಮಾಡಿ' : language === 'hi' ? 'ध्वनि म्यूट करें' : 'Mute sound')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.25rem',
                    background: soundMuted ? '#fef2f2' : '#f0fdf4',
                    border: `1px solid ${soundMuted ? '#fca5a5' : '#86efac'}`,
                    color: soundMuted ? '#b91c1c' : '#15803d',
                    padding: '0.2rem 0.5rem',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  {soundMuted ? <VolumeX size={13} /> : <Volume2 size={13} />}
                  <span>{soundMuted ? (language === 'kn' ? 'ಧ್ವನಿ ಮ್ಯೂಟ್' : language === 'hi' ? 'म्यूट' : 'Muted') : (language === 'kn' ? 'ಧ್ವನಿ ಆನ್' : language === 'hi' ? 'ध्वनि चालू' : 'Sound On')}</span>
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.4rem' }}>
                {Object.entries(SAMPLE_SOIL_TEST_PRESETS).map(([key, preset]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => applyPresetAndAnalyze(key)}
                    style={{
                      padding: '0.38rem 0.5rem',
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid #cbd5e1',
                      background: '#ffffff',
                      color: '#334155',
                      textAlign: 'left',
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      transition: 'all 0.15s ease'
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--primary-600)'; e.currentTarget.style.background = '#f0fdf4'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#cbd5e1'; e.currentTarget.style.background = '#ffffff'; }}
                  >
                    {language === 'kn' ? preset.labelKn : language === 'hi' ? (preset.labelHi || preset.labelEn) : preset.labelEn}
                  </button>
                ))}
              </div>
            </div>

            {/* Action Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary"
              style={{
                width: '100%',
                padding: '0.7rem 1.25rem',
                fontSize: '0.98rem',
                fontWeight: 800,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem',
                marginTop: '0.25rem'
              }}
            >
              {loading ? (
                <>
                  <RefreshCw size={18} className="animate-spin" />
                  <span>{formatBilingual('Analyzing Soil Health...', 'ಮಣ್ಣಿನ ಆರೋಗ್ಯ ವಿಶ್ಲೇಷಿಸಲಾಗುತ್ತಿದೆ...', language)}</span>
                </>
              ) : (
                <>
                  <Activity size={18} />
                  <span>{formatBilingual('Generate Soil Health Report', 'ಮಣ್ಣಿನ ಆರೋಗ್ಯ ವರದಿ ಪಡೆಯಿರಿ', language)}</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* ======================================================================= */}
        {/* RESULTS & SOIL HEALTH CARD PANEL (RIGHT)                                */}
        {/* ======================================================================= */}
        <div>
          {analysis ? (
            <div
              className="card"
              style={{
                border: '2px solid var(--primary-300)',
                borderRadius: 'var(--radius-xl)',
                padding: '1.35rem',
                boxShadow: 'var(--shadow-md)',
                background: '#ffffff',
                display: 'flex',
                flexDirection: 'column',
                gap: '1rem'
              }}
            >
              {/* Top Soil Health Card Banner */}
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', borderBottom: '2px solid var(--primary-100)', paddingBottom: '0.85rem' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    <ShieldCheck size={22} className="text-emerald-700" />
                    <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--primary-900)', margin: 0 }}>
                      🌱 {formatBilingual('Soil Health Card Report', 'ಮಣ್ಣಿನ ಆರೋಗ್ಯ ಪತ್ರಿಕೆ', language)}
                    </h3>
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                    <strong>{farmerName}</strong> • {locationHierarchy}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    {formatBilingual('Soil', 'ಮಣ್ಣು', language)}: <strong>{displaySoilName}</strong> • {formatBilingual('Tested', 'ಪರೀಕ್ಷಿತ ದಿನಾಂಕ', language)}: {analysis?.testedAt ? new Date(analysis.testedAt).toLocaleDateString() : new Date().toLocaleDateString()}
                  </div>

                  {/* Clear Distinction: Certified Lab Results vs Estimated Values */}
                  <div style={{ marginTop: '0.4rem', display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    {analysis?.isLaboratoryVerified ? (
                      <span
                        className="badge"
                        style={{
                          background: '#dcfce7',
                          color: '#15803d',
                          border: '1.5px solid #86efac',
                          fontWeight: 800,
                          fontSize: '0.72rem',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.3rem'
                        }}
                      >
                        <ShieldCheck size={13} />
                        <span>{formatBilingual('Official Certified Laboratory Test (ICAR-KVK Standard)', 'ಅಧಿಕೃತ ಪ್ರಮಾಣೀಕೃತ ಪ್ರಯೋಗಾಲಯ ಪರೀಕ್ಷೆ (ICAR-KVK)', language)}</span>
                      </span>
                    ) : (
                      <span
                        className="badge"
                        style={{
                          background: '#fef3c7',
                          color: '#92400e',
                          border: '1.5px solid #fde68a',
                          fontWeight: 800,
                          fontSize: '0.72rem',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.3rem'
                        }}
                      >
                        <AlertTriangle size={13} />
                        <span>{formatBilingual('Rapid Field Kit / Estimated Values (Uncertified)', 'ಫೀಲ್ಡ್ ಕಿಟ್ / ಅಂದಾಜು ಮೌಲ್ಯಗಳು (ಅಪ್ರಮಾಣೀಕೃತ)', language)}</span>
                      </span>
                    )}
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                      {analysis?.isLaboratoryVerified ? 'Standard Methods: N (Kjeldahl/Permanganate), P (Olsen), K (Flame Photometry)' : 'For exact chemical dosage, submit sample to Raitha Samparka Kendra'}
                    </span>
                  </div>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '1.85rem', fontWeight: 900, color: (analysis?.healthIndex || 70) >= 75 ? '#15803d' : (analysis?.healthIndex || 70) >= 60 ? '#b45309' : '#b91c1c', lineHeight: 1 }}>
                    {analysis?.healthIndex || 70} / 100
                  </div>
                  <span className={`badge ${(analysis?.healthIndex || 70) >= 75 ? 'badge-green' : (analysis?.healthIndex || 70) >= 60 ? 'badge-yellow' : 'badge-red'}`} style={{ fontSize: '0.72rem', marginTop: '0.25rem' }}>
                    {formatBilingual(analysis?.overallSoilHealth, analysis?.overallSoilHealthKn, language)}
                  </span>
                </div>
              </div>

              {/* ======================================================================= */}
              {/* CRITICAL SOIL IMBALANCE & SCIENTIFIC WARNING ALERTS                     */}
              {/* ======================================================================= */}
              {currentCriticalEval.hasCriticalAlert ? (
                dismissedAlertSignature === currentCriticalEval.signature ? (
                  <div
                    style={{
                      background: '#fff1f2',
                      border: '1.5px solid #fecdd3',
                      borderRadius: 'var(--radius-lg)',
                      padding: '0.75rem 1rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: '0.5rem',
                      fontSize: '0.82rem',
                      color: '#9f1239'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <AlertTriangle size={17} className="text-red-600" />
                      <span>
                        {language === 'kn'
                          ? `🚨 ಮಣ್ಣಿನ ತುರ್ತು ಎಚ್ಚರಿಕೆಯನ್ನು ವಜಾಗೊಳಿಸಲಾಗಿದೆ (${currentCriticalEval.totalAlerts} ಸಮಸ್ಯೆಗಳು). ಎಚ್ಚರಿಕೆ ಧ್ವನಿ ನಿಲ್ಲಿಸಲಾಗಿದೆ.`
                          : language === 'hi'
                          ? `🚨 गंभीर मिट्टी अलर्ट खारिज किया गया (${currentCriticalEval.totalAlerts} ${currentCriticalEval.totalAlerts === 1 ? 'समस्या' : 'समस्याएं'}). चेतावनी ध्वनि बंद की गई।`
                          : `🚨 Critical soil alert dismissed (${currentCriticalEval.totalAlerts} ${currentCriticalEval.totalAlerts === 1 ? 'condition' : 'conditions'}). Warning sound stopped.`}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDismissedAlertSignature(null)}
                      style={{
                        background: '#ffffff',
                        border: '1px solid #fda4af',
                        borderRadius: 'var(--radius-sm)',
                        padding: '0.25rem 0.65rem',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        color: '#be123c',
                        cursor: 'pointer'
                      }}
                    >
                      {language === 'kn' ? 'ಎಚ್ಚರಿಕೆಯನ್ನು ಪರಿಶೀಲಿಸಿ' : language === 'hi' ? 'अलर्ट देखें' : 'Review Alert'}
                    </button>
                  </div>
                ) : (
                <div
                  style={{
                    background: 'linear-gradient(135deg, #fff5f5 0%, #fef2f2 100%)',
                    border: '2px solid #ef4444',
                    borderRadius: 'var(--radius-lg)',
                    padding: '1rem 1.15rem',
                    boxShadow: '0 4px 14px rgba(239, 68, 68, 0.12)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.85rem'
                  }}
                >
                  {/* Alert Header with Sound Indicator */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', borderBottom: '1.5px solid #fecaca', paddingBottom: '0.65rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <div style={{ background: '#fee2e2', color: '#dc2626', padding: '0.4rem', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <AlertTriangle size={20} className="text-red-600 animate-bounce" />
                      </div>
                      <div>
                        <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 900, color: '#991b1b', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                          <span>
                            {language === 'kn'
                              ? `🚨 ಮಣ್ಣಿನ ತೀವ್ರ ಅಸಮತೋಲನ ಎಚ್ಚರಿಕೆ (${currentCriticalEval.totalAlerts} ಸಮಸ್ಯೆಗಳು)`
                              : language === 'hi'
                              ? `🚨 गंभीर मिट्टी असंतुलन अलर्ट (${currentCriticalEval.totalAlerts} ${currentCriticalEval.totalAlerts === 1 ? 'समस्या' : 'समस्याएं'})`
                              : `🚨 Critical Soil Imbalance Alert (${currentCriticalEval.totalAlerts} ${currentCriticalEval.totalAlerts === 1 ? 'Condition' : 'Conditions'} Detected)`}
                          </span>
                        </h4>
                        <span style={{ fontSize: '0.74rem', color: '#b91c1c' }}>
                          {language === 'kn'
                            ? 'ಕೃಷಿ ತಜ್ಞರ ಶಿಫಾರಸುಗಳ ಆಧಾರದ ಮೇಲೆ ತುರ್ತು ಕ್ರಮ ಅಗತ್ಯವಿದೆ'
                            : language === 'hi'
                            ? 'मान्य कृषि वैज्ञानिक सीमा पार हो गई है; तुरंत ध्यान आवश्यक है'
                            : 'Validated agronomic critical threshold crossed; immediate attention required'}
                        </span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <button
                        type="button"
                        onClick={toggleSoundMute}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                          padding: '0.3rem 0.65rem',
                          borderRadius: 'var(--radius-md)',
                          border: `1.5px solid ${soundMuted ? '#fca5a5' : '#86efac'}`,
                          background: soundMuted ? '#fef2f2' : '#f0fdf4',
                          color: soundMuted ? '#b91c1c' : '#15803d',
                          fontSize: '0.76rem',
                          fontWeight: 700,
                          cursor: 'pointer'
                        }}
                      >
                        {soundMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
                        <span>{soundMuted ? (language === 'kn' ? 'ಧ್ವನಿ ಮ್ಯೂಟ್' : language === 'hi' ? 'ध्वनि म्यूट' : 'Sound Muted') : (language === 'kn' ? 'ಧ್ವನಿ ಸಕ್ರಿಯ' : language === 'hi' ? 'ध्वनि चालू' : 'Sound Active')}</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleDismissCriticalAlert}
                        title={language === 'kn' ? 'ಎಚ್ಚರಿಕೆಯನ್ನು ವಜಾಗೊಳಿಸಿ (ಧ್ವನಿ ನಿಲ್ಲಿಸಿ)' : language === 'hi' ? 'अलर्ट खारिज करें (ध्वनि बंद करें)' : 'Dismiss alert (stop sound)'}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.25rem',
                          padding: '0.3rem 0.65rem',
                          borderRadius: 'var(--radius-md)',
                          border: '1.5px solid #fca5a5',
                          background: '#ffffff',
                          color: '#b91c1c',
                          fontSize: '0.76rem',
                          fontWeight: 700,
                          cursor: 'pointer'
                        }}
                      >
                        <X size={15} />
                        <span>{language === 'kn' ? 'ವಜಾಗೊಳಿಸಿ' : language === 'hi' ? 'खारिज करें' : 'Dismiss'}</span>
                      </button>
                    </div>
                  </div>

                  {/* List of Critical Alerts */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {currentCriticalEval.alerts.map((alert) => (
                      <div
                        key={alert.id}
                        style={{
                          background: '#ffffff',
                          border: alert.severity === 'critical' ? '1.5px solid #f87171' : '1.5px solid #fcd34d',
                          borderRadius: 'var(--radius-md)',
                          padding: '0.85rem',
                          boxShadow: 'var(--shadow-sm)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '0.45rem'
                        }}
                      >
                        {/* Parameter & Severity Badges */}
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.35rem' }}>
                          <span
                            style={{
                              fontSize: '0.75rem',
                              fontWeight: 800,
                              background: '#fee2e2',
                              color: '#b91c1c',
                              padding: '0.15rem 0.5rem',
                              borderRadius: 'var(--radius-sm)',
                              border: '1px solid #fca5a5'
                            }}
                          >
                            {alert.parameterName}: {alert.value} {alert.unit} • {alert.badge}
                          </span>
                          <span
                            style={{
                              fontSize: '0.7rem',
                              fontWeight: 800,
                              background: alert.severity === 'critical' ? '#dc2626' : '#d97706',
                              color: '#ffffff',
                              padding: '0.15rem 0.45rem',
                              borderRadius: 'var(--radius-sm)'
                            }}
                          >
                            {alert.severity === 'critical'
                              ? (language === 'kn' ? 'ತುರ್ತು ಗಮನ' : language === 'hi' ? 'गंभीर कार्रवाई' : 'CRITICAL ACTION')
                              : (language === 'kn' ? 'ಎಚ್ಚರಿಕೆ' : language === 'hi' ? 'चेतावनी' : 'WARNING')}
                          </span>
                        </div>

                        {/* Alert Title */}
                        <strong style={{ fontSize: '0.92rem', color: '#1f2937', lineHeight: 1.35 }}>
                          {alert.title}
                        </strong>

                        {/* Why Needs Attention */}
                        <div style={{ fontSize: '0.8rem', color: '#4b5563', lineHeight: 1.45 }}>
                          <strong style={{ color: '#b91c1c' }}>{language === 'kn' ? 'ಏಕೆ ಗಮನಿಸಬೇಕು: ' : language === 'hi' ? 'ध्यान क्यों आवश्यक है: ' : 'Why This Needs Attention: '}</strong>
                          {alert.whyNeedsAttention}
                        </div>

                        {/* Corrective Action Box */}
                        <div
                          style={{
                            background: '#f0fdf4',
                            border: '1px solid #86efac',
                            borderRadius: 'var(--radius-sm)',
                            padding: '0.55rem 0.75rem',
                            fontSize: '0.8rem',
                            color: '#14532d',
                            lineHeight: 1.45,
                            marginTop: '0.2rem'
                          }}
                        >
                          <strong style={{ color: '#15803d' }}>{language === 'kn' ? 'ಶಿಫಾರಸು ಮಾಡಿದ ಪರಿಹಾರ ಕ್ರಮ: ' : language === 'hi' ? 'सुझाया गया सुधारात्मक उपाय: ' : 'Recommended Corrective Action: '}</strong>
                          {alert.correctiveAction}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )) : (
                <div
                  style={{
                    background: 'linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%)',
                    border: '1.5px solid #86efac',
                    borderRadius: 'var(--radius-lg)',
                    padding: '0.85rem 1.1rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '0.5rem'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                    <CheckCircle2 size={20} className="text-emerald-600" />
                    <div>
                      <strong style={{ fontSize: '0.92rem', color: '#166534', display: 'block' }}>
                        {language === 'kn' ? '✅ ಸಮತೋಲಿತ ಮಣ್ಣು: ಯಾವುದೇ ತೀವ್ರ ಅಸಮತೋಲನ ಕಂಡುಬಂದಿಲ್ಲ' : language === 'hi' ? '✅ संतुलित मिट्टी: कोई गंभीर असंतुलन नहीं पाया गया' : '✅ Balanced Soil: No Critical Imbalances Detected'}
                      </strong>
                      <span style={{ fontSize: '0.78rem', color: '#15803d' }}>
                        {language === 'kn'
                          ? 'ಪರೀಕ್ಷಿಸಲಾದ ಎಲ್ಲಾ ನಿಯತಾಂಕಗಳು (pH, N, P, K, OC, EC) ಕೃಷಿ ಸುರಕ್ಷಿತ ಮಿತಿಯೊಳಗೆ ಸಮತೋಲಿತವಾಗಿವೆ.'
                          : language === 'hi'
                          ? 'सभी जांचे गए मानदंड (pH, N, P, K, OC, EC) सुरक्षित कृषि सीमा के भीतर हैं।'
                          : 'All evaluated parameters (pH, N, P, K, OC, EC) are within safe agronomic production thresholds.'}
                      </span>
                    </div>
                  </div>
                  <span style={{ fontSize: '0.72rem', fontWeight: 700, background: '#dcfce7', color: '#15803d', padding: '0.2rem 0.5rem', borderRadius: 'var(--radius-sm)' }}>
                    {language === 'kn' ? 'ಸುರಕ್ಷಿತ ಮಿತಿ' : language === 'hi' ? 'कृषि सुरक्षित' : 'Agronomic Safe'}
                  </span>
                </div>
              )}

              {/* 6-Metric Soil Parameter Status Grid (Displays EXACT current submitted values) */}
              <div>
                <h4 style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--primary-900)', margin: '0 0 0.5rem' }}>
                  {formatBilingual('Nutrient Status & Quantitative Telemetry', 'ಪೋಷಕಾಂಶಗಳ ಮಟ್ಟ ಮತ್ತು ಪರಿಮಾಣಾತ್ಮಕ ಮಾಹಿತಿ', language)}
                </h4>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.55rem' }}>
                  {/* pH */}
                  {(() => {
                    const phMeta = getLivePhStatus(analysis?.ph ?? formData.ph);
                    return (
                      <div style={{ background: '#f8faf9', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', padding: '0.6rem' }}>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>{formatBilingual('pH Value', 'pH ಮೌಲ್ಯ', language)}</div>
                        <div style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--primary-900)', marginTop: '0.1rem' }}>
                          {analysis?.ph}
                        </div>
                        <span className="badge" style={{ fontSize: '0.68rem', padding: '0.1rem 0.35rem', background: phMeta.bg, color: phMeta.color, marginTop: '0.15rem' }}>
                          {formatBilingual(analysis?.phCategory, analysis?.phCategoryKn, language)}
                        </span>
                      </div>
                    );
                  })()}

                  {/* Nitrogen */}
                  <div style={{ background: '#f8faf9', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', padding: '0.6rem' }}>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>{formatBilingual('Nitrogen (N)', 'ಸಾರಜನಕ (N)', language)}</div>
                    <div style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--primary-900)', marginTop: '0.1rem' }}>
                      {analysis?.nitrogen?.value} <small style={{ fontSize: '0.72rem' }}>kg/ha</small>
                    </div>
                    <span className={`badge ${analysis?.nitrogen?.status === 'Medium' ? 'badge-green' : analysis?.nitrogen?.status === 'High' ? 'badge-yellow' : 'badge-red'}`} style={{ fontSize: '0.68rem', padding: '0.1rem 0.35rem', marginTop: '0.15rem' }}>
                      {formatBilingual(analysis?.nitrogen?.status, analysis?.nitrogen?.statusKn, language)}
                    </span>
                  </div>

                  {/* Phosphorus */}
                  <div style={{ background: '#f8faf9', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', padding: '0.6rem' }}>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>{formatBilingual('Phosphorus (P)', 'ರಂಜಕ (P)', language)}</div>
                    <div style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--primary-900)', marginTop: '0.1rem' }}>
                      {analysis?.phosphorus?.value} <small style={{ fontSize: '0.72rem' }}>kg/ha</small>
                    </div>
                    <span className={`badge ${analysis?.phosphorus?.status === 'Medium' ? 'badge-green' : analysis?.phosphorus?.status === 'High' ? 'badge-yellow' : 'badge-red'}`} style={{ fontSize: '0.68rem', padding: '0.1rem 0.35rem', marginTop: '0.15rem' }}>
                      {formatBilingual(analysis?.phosphorus?.status, analysis?.phosphorus?.statusKn, language)}
                    </span>
                  </div>

                  {/* Potassium */}
                  <div style={{ background: '#f8faf9', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', padding: '0.6rem' }}>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>{formatBilingual('Potassium (K)', 'ಪೊಟ್ಯಾಷ್ (K)', language)}</div>
                    <div style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--primary-900)', marginTop: '0.1rem' }}>
                      {analysis?.potassium?.value} <small style={{ fontSize: '0.72rem' }}>kg/ha</small>
                    </div>
                    <span className={`badge ${analysis?.potassium?.status === 'Medium' ? 'badge-green' : analysis?.potassium?.status === 'High' ? 'badge-yellow' : 'badge-red'}`} style={{ fontSize: '0.68rem', padding: '0.1rem 0.35rem', marginTop: '0.15rem' }}>
                      {formatBilingual(analysis?.potassium?.status, analysis?.potassium?.statusKn, language)}
                    </span>
                  </div>

                  {/* Electrical Conductivity */}
                  <div style={{ background: '#f8faf9', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', padding: '0.6rem' }}>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>{formatBilingual('EC (Salinity)', 'ವಿದ್ಯುತ್ ವಾಹಕತೆ', language)}</div>
                    <div style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--primary-900)', marginTop: '0.1rem' }}>
                      {analysis?.electricalConductivity?.value} <small style={{ fontSize: '0.72rem' }}>dS/m</small>
                    </div>
                    <span
                      className="badge"
                      style={{
                        fontSize: '0.68rem',
                        padding: '0.1rem 0.35rem',
                        background: (analysis?.electricalConductivity?.value ?? 0) < 1.0 ? '#dcfce7' : (analysis?.electricalConductivity?.value ?? 0) <= 2.0 ? '#fef9c3' : '#fee2e2',
                        color: (analysis?.electricalConductivity?.value ?? 0) < 1.0 ? '#15803d' : (analysis?.electricalConductivity?.value ?? 0) <= 2.0 ? '#a16207' : '#b91c1c',
                        marginTop: '0.15rem'
                      }}
                    >
                      {formatBilingual(analysis?.electricalConductivity?.status, analysis?.electricalConductivity?.statusKn, language)}
                    </span>
                  </div>

                  {/* Organic Carbon */}
                  <div style={{ background: '#f8faf9', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', padding: '0.6rem' }}>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>{formatBilingual('Organic Carbon', 'ಸಾವಯವ ಇಂಗಾಲ', language)}</div>
                    <div style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--primary-900)', marginTop: '0.1rem' }}>
                      {analysis?.organicCarbon?.value}%
                    </div>
                    <span className={`badge ${analysis?.organicCarbon?.status === 'High' ? 'badge-green' : analysis?.organicCarbon?.status === 'Medium' ? 'badge-yellow' : 'badge-red'}`} style={{ fontSize: '0.68rem', padding: '0.1rem 0.35rem', marginTop: '0.15rem' }}>
                      {formatBilingual(analysis?.organicCarbon?.status, analysis?.organicCarbon?.statusKn, language)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Soil Reaction / pH Verdict */}
              <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 'var(--radius-md)', padding: '0.75rem 0.85rem' }}>
                <div style={{ fontSize: '0.82rem', color: 'var(--primary-900)', lineHeight: 1.45 }}>
                  <strong>{formatBilingual('Soil Reaction', 'ಮಣ್ಣಿನ pH ಪ್ರತಿಕ್ರಿಯೆ', language, 'मिट्टी की pH प्रतिक्रिया')}:</strong> {language === 'kn' ? analysis?.phAdviceKn : language === 'hi' ? (analysis?.phAdviceHi || analysis?.phAdviceEn) : analysis?.phAdviceEn}
                </div>
              </div>

              {/* Recommended Soil Amendments */}
              <div>
                <h4 style={{ fontSize: '0.88rem', fontWeight: 800, color: 'var(--primary-900)', margin: '0 0 0.4rem' }}>
                  {formatBilingual('Recommended Soil Amendments', 'ಮಣ್ಣು ಸುಧಾರಣಾ ಕ್ರಮಗಳು', language, 'अनुशंसित मृदा सुधार उपाय')}
                </h4>
                <ul style={{ paddingLeft: '1.2rem', fontSize: '0.82rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '0.25rem', margin: 0 }}>
                  {((language === 'kn' ? analysis?.amendmentsKn : language === 'hi' ? (analysis?.amendmentsHi || analysis?.amendmentsEn) : analysis?.amendmentsEn) || []).map((amend, idx) => (
                    <li key={idx} style={{ lineHeight: 1.4 }}>{amend}</li>
                  ))}
                </ul>
              </div>

              {/* Dynamic Ranked Crop Suitability Based on Current Soil Values */}
              <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '0.85rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.6rem', flexWrap: 'wrap', gap: '0.4rem' }}>
                  <h4 style={{ fontSize: '0.92rem', fontWeight: 800, color: 'var(--primary-900)', margin: 0, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <Sprout size={16} className="text-emerald-700" />
                    <span>{formatBilingual('Suitable Crops Ranked for Current Soil', 'ಈ ಮಣ್ಣಿಗೆ ಸೂಕ್ತವಾದ ಬೆಳೆಗಳ ಶ್ರೇಯಾಂಕ', language, 'वर्तमान मिट्टी के लिए उपयुक्त फसलें')}</span>
                  </h4>
                  
                  {/* Distinct Counts: Crops Evaluated vs Suitable Crops */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.76rem' }}>
                    <span style={{ background: '#f1f5f9', color: '#334155', padding: '0.15rem 0.45rem', borderRadius: 'var(--radius-sm)', fontWeight: 700 }}>
                      {formatBilingual(`Crops Evaluated: ${totalEvaluated}`, `ಮೌಲ್ಯಮಾಪನ ಮಾಡಿದ ಬೆಳೆಗಳು: ${totalEvaluated}`, language, `जांची गई फसलें: ${totalEvaluated}`)}
                    </span>
                    <span style={{ background: '#dcfce7', color: '#15803d', padding: '0.15rem 0.45rem', borderRadius: 'var(--radius-sm)', fontWeight: 800 }}>
                      {formatBilingual(`Suitable: ${suitableCount}`, `ಸೂಕ್ತ ಬೆಳೆಗಳು: ${suitableCount}`, language, `उपयुक्त: ${suitableCount}`)}
                    </span>
                  </div>
                </div>

                {(analysis?.cropSuitability || []).length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                    {analysis.cropSuitability.map((crop, idx) => (
                      <div
                        key={crop.id || idx}
                        style={{
                          padding: '0.6rem 0.75rem',
                          background: idx === 0 ? '#f0fdf4' : '#ffffff',
                          border: idx === 0 ? '1px solid var(--primary-300)' : '1px solid var(--border-subtle)',
                          borderRadius: 'var(--radius-md)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '0.25rem'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                            <span style={{ fontSize: '0.8rem', fontWeight: 800, color: 'var(--primary-800)' }}>
                              #{idx + 1}
                            </span>
                            <strong style={{ fontSize: '0.92rem', color: 'var(--primary-900)' }}>
                              {formatBilingual(crop.nameEn || crop.name, crop.nameKn, language, crop.nameHi)}
                            </strong>
                            <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                              ({formatBilingual(crop.categoryEn || crop.category, crop.categoryKn, language, crop.categoryHi)})
                            </span>
                          </div>

                          <span
                            className="badge badge-green"
                            style={{
                              fontSize: '0.76rem',
                              fontWeight: 800,
                              background: crop.matchPercentage >= 85 ? '#dcfce7' : '#fef9c3',
                              color: crop.matchPercentage >= 85 ? '#15803d' : '#854d0e',
                              borderColor: crop.matchPercentage >= 85 ? '#86efac' : '#fde047'
                            }}
                          >
                            {crop.matchPercentage}% {formatBilingual('Suitability', 'ಹೊಂದಾಣಿಕೆ', language)}
                          </span>
                        </div>

                        <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.35 }}>
                          {language === 'kn' ? crop.reasonsKn : language === 'hi' ? (crop.reasonsHi || crop.reasonsEn) : crop.reasonsEn}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ padding: '1rem', textAlign: 'center', background: '#fef2f2', border: '1px dashed #f87171', borderRadius: 'var(--radius-md)' }}>
                    <p style={{ margin: 0, fontSize: '0.84rem', color: '#991b1b', fontWeight: 600 }}>
                      {language === 'kn'
                        ? 'ಪ್ರಸ್ತುತ ಮಣ್ಣಿನ ನಿಯತಾಂಕಗಳಿಗೆ ಯಾವುದೇ ಬೆಳೆಗಳು ನೇರವಾಗಿ ಹೊಂದಿಕೆಯಾಗುತ್ತಿಲ್ಲ. ದಯವಿಟ್ಟು ಮಣ್ಣು ಸುಧಾರಣಾ ಕ್ರಮಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.'
                        : language === 'hi'
                        ? 'वर्तमान मिट्टी मानदंडों से कोई भी फसल सीधे मेल नहीं खा रही है। कृपया मृदा सुधार उपायों की समीक्षा करें।'
                        : 'No crop currently meets the configured suitability criteria. Consider adjusting the selected crop conditions or reviewing the soil parameters.'}
                    </p>
                  </div>
                )}
              </div>

              {/* Print / Download Button */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '0.5rem', borderTop: '1px solid var(--border-subtle)' }} className="no-print">
                <button
                  type="button"
                  onClick={handlePrint}
                  className="btn btn-secondary btn-sm"
                  style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 700 }}
                >
                  <Printer size={15} />
                  <span>{formatBilingual('Print / Save Soil Health Card', 'ಮಣ್ಣಿನ ಆರೋಗ್ಯ ಕಾರ್ಡ್ ಮುದ್ರಿಸಿ / ಉಳಿಸಿ', language, 'मृदा स्वास्थ्य कार्ड प्रिंट / सेव करें')}</span>
                </button>
              </div>

            </div>
          ) : (
            <div className="card" style={{ textAlign: 'center', padding: '3rem 1.5rem', background: '#fdf8f6', border: '1.5px dashed var(--border-subtle)' }}>
              <FlaskConical size={42} style={{ margin: '0 auto 1rem', color: 'var(--text-muted)' }} />
              <h3 style={{ fontSize: '1.15rem', color: 'var(--text-main)', marginBottom: '0.4rem' }}>
                {formatBilingual('No Soil Test Analyzed Yet', 'ಇನ್ನೂ ಮಣ್ಣು ಪರೀಕ್ಷೆ ವಿಶ್ಲೇಷಿಸಲಾಗಿಲ್ಲ', language, 'अभी तक कोई मृदा परीक्षण नहीं हुआ')}
              </h3>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', maxWidth: '320px', margin: '0 auto' }}>
                {language === 'kn'
                  ? 'ಎಡಭಾಗದಲ್ಲಿ pH, NPK ಮತ್ತು ಸಾವಯವ ಇಂಗಾಲದ ಮೌಲ್ಯಗಳನ್ನು ಭರ್ತಿ ಮಾಡಿ "ವರದಿ ಪಡೆಯಿರಿ" ಕ್ಲಿಕ್ ಮಾಡಿ.'
                  : language === 'hi'
                  ? 'बाईं ओर मिट्टी का pH, NPK और जैविक कार्बन मान भरें और "मृदा स्वास्थ्य रिपोर्ट प्राप्त करें" पर क्लिक करें।'
                  : 'Fill in the soil pH, NPK, and organic carbon values on the left and click "Generate Soil Health Report".'}
              </p>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
