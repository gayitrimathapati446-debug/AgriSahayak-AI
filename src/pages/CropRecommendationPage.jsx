import React, { useState, useEffect, useRef } from 'react';
import {
  Layers,
  Sparkles,
  Droplets,
  Thermometer,
  Calendar,
  Clock,
  CheckCircle2,
  Info,
  RefreshCw,
  MapPin,
  Compass,
  Sprout,
  FlaskConical,
  Globe,
  ChevronRight,
  TrendingUp,
  AlertCircle,
  Bot,
  Send
} from 'lucide-react';
import { useI18n, SUPPORTED_LANGUAGES } from '../i18n/I18nContext';
import { useAuth } from '../context/AuthContext';
import { useAppConfig } from '../context/AppConfigContext';
import { useLocationCascade } from '../hooks/useLocationCascade';
import { apiFetch } from '../utils/apiClient';
import SearchableSelect from '../components/SearchableSelect';
import { formatBilingual } from '../utils/bilingual';

export default function CropRecommendationPage() {
  const { t, language, changeLanguage } = useI18n();
  const { user, token } = useAuth();
  const { config, reference, detectedLocation, detectingLocation, detectLocation } = useAppConfig();

  const [selectedState, setSelectedState] = useState(
    () => user?.state_id || user?.state || detectedLocation?.stateId || config.defaultStateId || ''
  );
  const [selectedDistrict, setSelectedDistrict] = useState(
    () => user?.district_id || user?.district || detectedLocation?.districtId || config.defaultDistrictId || ''
  );
  const [selectedTaluk, setSelectedTaluk] = useState(() => user?.taluk_id || user?.taluk || '');
  const [selectedVillage, setSelectedVillage] = useState(() => user?.village_id || user?.village || '');

  const {
    stateOptions,
    districtOptions,
    talukOptions,
    villageOptions,
    rawStates,
    rawDistricts,
    rawTaluks,
    selectedStateObj: stateObj,
    selectedDistrictObj: districtObj,
    selectedTalukObj: talukObj
  } = useLocationCascade({
    stateId: selectedState,
    districtId: selectedDistrict,
    talukId: selectedTaluk,
    language
  });

  useEffect(() => {
    if (selectedState && rawStates.length > 0) {
      const m = rawStates.find(s => s.id === selectedState || s.en.toLowerCase() === String(selectedState).toLowerCase());
      if (m && m.id !== selectedState) setSelectedState(m.id);
    }
  }, [rawStates, selectedState]);

  useEffect(() => {
    if (selectedDistrict && rawDistricts.length > 0) {
      const m = rawDistricts.find(d => d.id === selectedDistrict || d.en.toLowerCase() === String(selectedDistrict).toLowerCase());
      if (m && m.id !== selectedDistrict) setSelectedDistrict(m.id);
    } else if (!selectedDistrict && rawDistricts.length > 0) {
      setSelectedDistrict(rawDistricts[0].id);
    }
  }, [rawDistricts, selectedDistrict]);

  useEffect(() => {
    if (selectedTaluk && rawTaluks.length > 0) {
      const m = rawTaluks.find(tl => tl.id === selectedTaluk || tl.en.toLowerCase() === String(selectedTaluk).toLowerCase());
      if (m && m.id !== selectedTaluk) setSelectedTaluk(m.id);
    }
  }, [rawTaluks, selectedTaluk]);

  // Farm Parameters (initialized dynamically from user/config defaults)
  const [farmArea, setFarmArea] = useState(String(user?.landSize ?? config.defaultLandSize ?? 2.0));
  const [farmAreaUnit, setFarmAreaUnit] = useState('acres');
  const [irrigation, setIrrigation] = useState(user?.irrigationAvailability || 'Irrigated');
  const [previousCrop, setPreviousCrop] = useState('Fallow');
  const [farmingType, setFarmingType] = useState('Conventional');

  // Soil Parameters (hydrated from DB /api/soil/latest when logged in)
  const [soilType, setSoilType] = useState(user?.soilType || config.defaultSoilType || 'red');
  const [soilPh, setSoilPh] = useState('6.8');
  const [nitrogen, setNitrogen] = useState(280);
  const [phosphorus, setPhosphorus] = useState(24);
  const [potassium, setPotassium] = useState(180);
  const [organicCarbon, setOrganicCarbon] = useState(0.65);
  const [soilMoisture, setSoilMoisture] = useState(35);

  const [season, setSeason] = useState(config.currentSeason || 'Kharif');

  // Results & UI State
  const [recommendations, setRecommendations] = useState([]);
  const [lastParameters, setLastParameters] = useState(null);
  const [totalEvaluatedCrops, setTotalEvaluatedCrops] = useState(() => reference?.crops?.length || 0);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState('');
  const [validationErrors, setValidationErrors] = useState({});
  const [hasCalculated, setHasCalculated] = useState(false);
  const calcAbortRef = useRef(null);
  const advisoryAbortRef = useRef(null);
  const initialAutoCalcRef = useRef(false);

  // Gemini AI Crop Advisory State (supports Kannada / English / Hindi + follow-up conversation context)
  const [aiAdvisory, setAiAdvisory] = useState(null);
  const [aiAdvisoryLoading, setAiAdvisoryLoading] = useState(false);
  const [aiAdvisoryError, setAiAdvisoryError] = useState('');
  const [advisoryHistory, setAdvisoryHistory] = useState([]);
  const [advisoryQuestion, setAdvisoryQuestion] = useState('');

  const applySoilPreset = (latest) => {
    if (!latest) return;
    if (latest.n != null) setNitrogen(latest.n);
    if (latest.p != null) setPhosphorus(latest.p);
    if (latest.k != null) setPotassium(latest.k);
    if (latest.ph != null) setSoilPh(String(latest.ph));
    if (latest.organicCarbon != null) setOrganicCarbon(latest.organicCarbon);
    if (latest.soilMoisture != null) setSoilMoisture(latest.soilMoisture);
    const soilRef = latest.soilType || latest.soilId;
    if (soilRef) {
      const stLower = String(soilRef).toLowerCase();
      const matchedSoil = (reference?.soils || []).find(
        s => s.id === stLower || s.nameEn.toLowerCase() === stLower
      );
      if (matchedSoil) setSoilType(matchedSoil.id);
    }
  };

  // Hydrate latest soil test from localStorage (guest) then DB (/api/soil/latest when authenticated)
  useEffect(() => {
    try {
      const guestSaved = localStorage.getItem('agrisahayak_soil_test');
      if (guestSaved) {
        applySoilPreset(JSON.parse(guestSaved));
      }
    } catch { }
    if (!token) return;
    const controller = new AbortController();
    apiFetch('/api/soil/latest', {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal
    })
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        if (data?.latest) applySoilPreset(data.latest);
      })
      .catch(() => { });
    return () => controller.abort();
  }, [token, reference?.soils]);

  const toRefOption = (item, enKey = 'en', knKey = 'kn', hiKey = 'hi') => {
    const en = item[enKey] || item.nameEn || item.id;
    const kn = item[knKey] || item.nameKn || en;
    const hi = item[hiKey] || item.nameHi || en;
    return {
      value: item.id,
      id: item.id,
      label: language === 'kn' ? kn : language === 'hi' ? hi : en,
      subLabel: language === 'en' ? (kn !== en ? kn : '') : en
    };
  };

  const soilOptions = (reference?.soils || []).map(s => toRefOption(s, 'nameEn', 'nameKn', 'nameHi'));
  const seasonOptions = (reference?.seasons || []).map(s => toRefOption(s));
  const irrigationOptions = (reference?.irrigationAvailability || []).map(s => toRefOption(s));
  const farmingTypeOptions = (reference?.farmingTypes || []).map(s => toRefOption(s));
  const previousCropOptions = (reference?.previousCrops || []).map(s => toRefOption(s));

  const handleStateChange = (newStateId) => {
    setSelectedState(newStateId);
    setSelectedDistrict('');
    setSelectedTaluk('');
    setSelectedVillage('');
    if (validationErrors.state) setValidationErrors(prev => ({ ...prev, state: null }));
  };

  const handleDistrictChange = (newDistrictId) => {
    setSelectedDistrict(newDistrictId);
    setSelectedTaluk('');
    setSelectedVillage('');
    if (validationErrors.district) setValidationErrors(prev => ({ ...prev, district: null }));
  };

  const handleTalukChange = (newTalukId) => {
    setSelectedTaluk(newTalukId);
    setSelectedVillage('');
  };

  const handleDetectGps = async () => {
    const res = await detectLocation();
    if (res.success && res.location) {
      if (res.location.stateId) setSelectedState(res.location.stateId);
      if (res.location.districtId) setSelectedDistrict(res.location.districtId);
      setSelectedTaluk('');
      setSelectedVillage('');
    }
  };

  const validateInputs = () => {
    const errors = {};
    if (!selectedState) errors.state = language === 'kn' ? 'ದಯವಿಟ್ಟು ರಾಜ್ಯವನ್ನು ಆಯ್ಕೆಮಾಡಿ.' : language === 'hi' ? 'कृपया राज्य चुनें।' : 'Please select state.';
    if (!selectedDistrict) errors.district = language === 'kn' ? 'ದಯವಿಟ್ಟು ಜಿಲ್ಲೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ.' : language === 'hi' ? 'कृपया जिला चुनें।' : 'Please select district.';
    if (!soilType) errors.soilType = language === 'kn' ? 'ದಯವಿಟ್ಟು ಮಣ್ಣಿನ ವಿಧವನ್ನು ಆಯ್ಕೆಮಾಡಿ.' : language === 'hi' ? 'कृपया मिट्टी का प्रकार चुनें।' : 'Please select soil type.';
    if (!season) errors.season = language === 'kn' ? 'ದಯವಿಟ್ಟು ಋತುವನ್ನು ಆಯ್ಕೆಮಾಡಿ.' : language === 'hi' ? 'कृपया मौसम चुनें।' : 'Please select growing season.';
    if (!farmArea || isNaN(parseFloat(farmArea)) || parseFloat(farmArea) <= 0) {
      errors.farmArea = language === 'kn' ? 'ದಯವಿಟ್ಟು ಮಾನ್ಯವಾದ ವಿಸ್ತೀರ್ಣ ನಮೂದಿಸಿ.' : language === 'hi' ? 'कृपया मान्य क्षेत्रफल दर्ज करें।' : 'Please enter valid area.';
    }
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const fetchAiCropAdvisory = async ({ params, crops, question = '', history = [], lang = language }) => {
    if (!params || !Array.isArray(crops) || crops.length === 0) return;
    if (advisoryAbortRef.current) advisoryAbortRef.current.abort();
    const controller = new AbortController();
    advisoryAbortRef.current = controller;

    setAiAdvisoryLoading(true);
    setAiAdvisoryError('');
    try {
      const res = await apiFetch('/api/crops/ai-advisory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          parameters: params,
          recommendedCrops: crops.slice(0, 5),
          userQuestion: question,
          conversationHistory: history.slice(-12),
          language: lang
        })
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success || !data?.advisory?.text) {
        throw new Error(data?.message || 'Unable to generate AI crop advisory.');
      }
      setAiAdvisory(data.advisory);
      if (question) {
        setAdvisoryHistory(prev => [
          ...prev,
          { role: 'user', content: question },
          { role: 'assistant', content: data.advisory.text }
        ].slice(-12));
        setAdvisoryQuestion('');
      } else {
        setAdvisoryHistory([
          { role: 'assistant', content: data.advisory.text }
        ]);
      }
    } catch (err) {
      if (err?.name === 'AbortError') return;
      setAiAdvisoryError(
        lang === 'kn'
          ? 'AI ಬೆಳೆ ಸಲಹೆ ಪಡೆಯಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಪುನಃ ಪ್ರಯತ್ನಿಸಿ.'
          : lang === 'hi'
            ? 'AI फसल सलाह लोड नहीं हो सकी। कृपया पुनः प्रयास करें।'
            : 'Unable to load AI crop advisory right now. Please try again.'
      );
    } finally {
      if (advisoryAbortRef.current === controller) {
        setAiAdvisoryLoading(false);
      }
    }
  };

  const handleAdvisoryFollowUp = async (e) => {
    e.preventDefault();
    const q = advisoryQuestion.trim();
    if (!q || aiAdvisoryLoading || !lastParameters || recommendations.length === 0) return;
    await fetchAiCropAdvisory({
      params: lastParameters,
      crops: recommendations,
      question: q,
      history: advisoryHistory,
      lang: language
    });
  };

  const handleCalculate = async (e) => {
    if (e) e.preventDefault();
    if (!validateInputs()) return;

    if (calcAbortRef.current) calcAbortRef.current.abort();
    const controller = new AbortController();
    calcAbortRef.current = controller;

    setLoading(true);
    setApiError('');
    try {
      const res = await apiFetch('/api/crops/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          state: stateObj ? stateObj.en : selectedState,
          district: districtObj ? districtObj.en : selectedDistrict,
          taluk: talukObj ? talukObj.en : selectedTaluk,
          village: selectedVillage,
          ...(detectedLocation?.latitude != null && detectedLocation?.longitude != null &&
            (!selectedDistrict || String(detectedLocation.districtId || detectedLocation.district || '').toLowerCase() === String(selectedDistrict || districtObj?.en || '').toLowerCase())
            ? { lat: detectedLocation.latitude, lon: detectedLocation.longitude }
            : {}),
          soilType,
          soilPh: parseFloat(soilPh),
          season,
          irrigationAvailability: irrigation,
          farmArea: parseFloat(farmArea),
          farmAreaUnit,
          farmingType,
          previousCrop,
          nitrogen: parseFloat(nitrogen),
          phosphorus: parseFloat(phosphorus),
          potassium: parseFloat(potassium),
          organicCarbon: parseFloat(organicCarbon),
          soilMoisture: parseFloat(soilMoisture)
        })
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.message || `Server returned HTTP ${res.status}`);
      if (data && data.success) {
        const recs = data.recommendations || [];
        setRecommendations(recs);
        setLastParameters(data.parameters || null);
        setTotalEvaluatedCrops(data.totalEvaluatedCrops || data.count || reference?.crops?.length || 0);
        setHasCalculated(true);
        setAdvisoryHistory([]);
        setAdvisoryQuestion('');
        if (recs.length > 0 && data.parameters) {
          fetchAiCropAdvisory({
            params: data.parameters,
            crops: recs,
            history: [],
            lang: language
          });
        } else {
          setAiAdvisory(null);
        }
      } else {
        throw new Error(data?.message || 'Unable to generate crop recommendations.');
      }
    } catch (err) {
      if (err?.name === 'AbortError') return;
      console.error('Failed to get crop recommendations:', err);
      setApiError(
        language === 'kn'
          ? 'ಬೆಳೆ ಶಿಫಾರಸು ಪಡೆಯಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಪುನಃ ಪ್ರಯತ್ನಿಸಿ.'
          : language === 'hi'
            ? 'फसल सिफारिशें लोड नहीं हो सकीं। कृपया पुनः प्रयास करें।'
            : (err.message || 'Unable to fetch crop recommendations right now. Please try again.')
      );
    } finally {
      if (calcAbortRef.current === controller) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    if (!initialAutoCalcRef.current && stateObj?.id && districtObj?.id && !hasCalculated) {
      initialAutoCalcRef.current = true;
      handleCalculate();
    }
  }, [stateObj?.id, districtObj?.id, hasCalculated]);

  useEffect(() => {
    return () => {
      if (calcAbortRef.current) calcAbortRef.current.abort();
      if (advisoryAbortRef.current) advisoryAbortRef.current.abort();
    };
  }, []);

  const getPhStatusText = (ph) => {
    if (ph < 5.5) return formatBilingual('Acidic', 'ಆಮ್ಲೀಯ', language);
    if (ph < 6.5) return formatBilingual('Slightly Acidic', 'ಸ್ವಲ್ಪ ಆಮ್ಲೀಯ', language);
    if (ph <= 7.5) return formatBilingual('Neutral (Ideal)', 'ತಟಸ್ಥ (ಉತ್ತಮ)', language);
    if (ph <= 8.5) return formatBilingual('Slightly Alkaline', 'ಸ್ವಲ್ಪ ಕ್ಷಾರೀಯ', language);
    return formatBilingual('Alkaline', 'ಕ್ಷಾರೀಯ', language);
  };

  const handleReset = () => {
    setSelectedState(detectedLocation?.stateId || config.defaultStateId);
    setSelectedDistrict(detectedLocation?.districtId || config.defaultDistrictId);
    setSelectedTaluk('');
    setSelectedVillage('');
    setSoilType(config.defaultSoilType || 'red');
    setSoilPh('6.8');
    setSeason(config.currentSeason || 'Kharif');
    setIrrigation('Irrigated');
    setFarmArea(String(config.defaultLandSize ?? 2.0));
    setFarmingType('Conventional');
    setPreviousCrop('Fallow');
    setNitrogen(280);
    setPhosphorus(24);
    setPotassium(180);
    setOrganicCarbon(0.65);
    setSoilMoisture(35);
    setValidationErrors({});
  };

  return (
    <div className="crop-recommendation-page" style={{ maxWidth: '1240px', margin: '0 auto', width: '100%', paddingBottom: '2.5rem' }}>

      {/* ========================================================================= */}
      {/* 1. COMPACT PAGE HEADER                                                    */}
      {/* ========================================================================= */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.75rem',
          marginBottom: '1rem',
          background: 'linear-gradient(135deg, rgba(255,255,255,0.95) 0%, rgba(240,253,244,0.9) 100%)',
          padding: '0.85rem 1.25rem',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--border-glass)',
          boxShadow: 'var(--shadow-sm)'
        }}
      >
        <div>
          <h1 style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--primary-900)', display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
            <Sprout size={24} className="text-emerald-700" />
            <span>{formatBilingual('Crop Recommendation Engine', 'ಬೆಳೆ ಶಿಫಾರಸು ವ್ಯವಸ್ಥೆ', language, 'फसल सिफारिश इंजन')}</span>
          </h1>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: '0.15rem', marginBottom: 0 }}>
            {language === 'kn'
              ? 'ನಿಮ್ಮ ಸ್ಥಳ, ಜಮೀನಿನ ವಿವರ, ಮಣ್ಣಿನ ಪೋಷಕಾಂಶ ಮತ್ತು ನೀರಿನ ಲಭ್ಯತೆಯ ಆಧಾರದ ಮೇಲೆ ಸೂಕ್ತ ಬೆಳೆಗಳನ್ನು ಪಡೆಯಿರಿ.'
              : language === 'hi'
                ? 'अपने स्थान, खेत की स्थिति, मिट्टी के पोषक तत्वों और पानी की उपलब्धता के आधार पर उपयुक्त फसल सुझाव प्राप्त करें।'
                : 'Get suitable crop recommendations based on your location, farm conditions, soil parameters and available water.'}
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
      {/* 2. SINGLE PAGE COMPACT INPUT FORM CONTAINER                               */}
      {/* ========================================================================= */}
      <form onSubmit={handleCalculate}>
        <div
          className="card"
          style={{
            background: '#ffffff',
            borderRadius: 'var(--radius-xl)',
            padding: '1.25rem',
            border: '1.5px solid var(--border-subtle)',
            boxShadow: 'var(--shadow-sm)',
            display: 'flex',
            flexDirection: 'column',
            gap: '1rem'
          }}
        >
          {/* SECTION A: Location Selection */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.4rem', marginBottom: '0.5rem', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.35rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <MapPin size={16} className="text-emerald-700" />
                <h3 style={{ fontSize: '0.92rem', fontWeight: 800, color: 'var(--primary-900)', margin: 0 }}>
                  {formatBilingual('1. Geographic Location Information', '೧. ಭೌಗೋಳಿಕ ಸ್ಥಳದ ಮಾಹಿತಿ', language)}
                </h3>
              </div>
              <button
                type="button"
                onClick={handleDetectGps}
                disabled={detectingLocation}
                className="btn btn-secondary btn-sm"
                style={{ fontSize: '0.74rem', padding: '0.2rem 0.55rem', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
              >
                <Compass size={13} className={detectingLocation ? 'animate-spin' : ''} />
                <span>{detectingLocation ? '...' : 'GPS'}</span>
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.65rem' }}>
              {/* State */}
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.2rem', color: 'var(--text-main)' }}>
                  {formatBilingual('State', 'ರಾಜ್ಯ', language)} *
                </label>
                <SearchableSelect
                  options={stateOptions}
                  value={selectedState}
                  onChange={handleStateChange}
                  placeholder={language === 'kn' ? 'ರಾಜ್ಯ ಆಯ್ಕೆಮಾಡಿ...' : language === 'hi' ? 'राज्य चुनें...' : 'Select State...'}
                />
                {validationErrors.state && (
                  <div style={{ fontSize: '0.7rem', color: 'var(--danger)', marginTop: '0.15rem' }}>
                    {validationErrors.state}
                  </div>
                )}
              </div>

              {/* District */}
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.2rem', color: 'var(--text-main)' }}>
                  {formatBilingual('District', 'ಜಿಲ್ಲೆ', language, 'जिला')} *
                </label>
                <SearchableSelect
                  options={districtOptions}
                  value={selectedDistrict}
                  onChange={handleDistrictChange}
                  placeholder={language === 'kn' ? 'ಜಿಲ್ಲೆ ಆಯ್ಕೆಮಾಡಿ...' : language === 'hi' ? 'जिला चुनें...' : 'Select District...'}
                  disabled={!selectedState}
                />
                {validationErrors.district && (
                  <div style={{ fontSize: '0.7rem', color: 'var(--danger)', marginTop: '0.15rem' }}>
                    {validationErrors.district}
                  </div>
                )}
              </div>

              {/* Taluk */}
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.2rem', color: 'var(--text-main)' }}>
                  {formatBilingual('Taluk', 'ತಾಲ್ಲೂಕು', language, 'तालुका')}
                </label>
                <SearchableSelect
                  options={talukOptions}
                  value={selectedTaluk}
                  onChange={handleTalukChange}
                  placeholder={language === 'kn' ? 'ತಾಲ್ಲೂಕು ಆಯ್ಕೆಮಾಡಿ...' : language === 'hi' ? 'तालुका चुनें...' : 'Select Taluk...'}
                  disabled={!selectedDistrict}
                />
              </div>

              {/* Village */}
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.2rem', color: 'var(--text-main)' }}>
                  {formatBilingual('Village', 'ಗ್ರಾಮ', language, 'गाँव')}
                </label>
                <SearchableSelect
                  options={villageOptions}
                  value={selectedVillage}
                  onChange={(val) => setSelectedVillage(val)}
                  placeholder={language === 'kn' ? 'ಗ್ರಾಮ ಆಯ್ಕೆಮಾಡಿ...' : language === 'hi' ? 'गाँव चुनें...' : 'Select Village...'}
                  disabled={!selectedTaluk}
                  allowCustom={true}
                />
              </div>
            </div>
          </div>

          {/* SECTION B: Farm & Cultivation Parameters */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.5rem', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.35rem' }}>
              <Layers size={16} className="text-emerald-700" />
              <h3 style={{ fontSize: '0.92rem', fontWeight: 800, color: 'var(--primary-900)', margin: 0 }}>
                {formatBilingual('2. Farm & Cultivation Parameters', '೨. ಕೃಷಿ ಮತ್ತು ಭೂಮಿಯ ವಿವರಗಳು', language, '2. खेती और भूमि विवरण')}
              </h3>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.65rem' }}>
              {/* Land Size & Unit */}
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.2rem', color: 'var(--text-main)' }}>
                  {formatBilingual('Land Size', 'ಜಮೀನಿನ ವಿಸ್ತೀರ್ಣ', language, 'भूमि क्षेत्रफल')} *
                </label>
                <div style={{ display: 'flex', gap: '0.4rem' }}>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    max="1000"
                    value={farmArea}
                    onChange={(e) => {
                      setFarmArea(e.target.value);
                      if (validationErrors.farmArea) setValidationErrors(prev => ({ ...prev, farmArea: null }));
                    }}
                    style={{ width: '60%', padding: '0.42rem 0.65rem', fontSize: '0.85rem' }}
                    required
                  />
                  <select
                    value={farmAreaUnit}
                    onChange={(e) => setFarmAreaUnit(e.target.value)}
                    style={{ width: '40%', padding: '0.42rem 0.45rem', fontSize: '0.85rem', background: '#f8faf9' }}
                  >
                    <option value="acres">{formatBilingual('Acres', 'ಎಕರೆ', language, 'एकड़')}</option>
                    <option value="hectares">{formatBilingual('Hectares', 'ಹೆಕ್ಟೇರ್', language, 'हेक्टेयर')}</option>
                    <option value="guntas">{formatBilingual('Guntas', 'ಗುಂಟೆ', language, 'गुंटा')}</option>
                  </select>
                </div>
                {validationErrors.farmArea && (
                  <div style={{ fontSize: '0.7rem', color: 'var(--danger)', marginTop: '0.15rem' }}>
                    {validationErrors.farmArea}
                  </div>
                )}
              </div>

              {/* Season */}
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.2rem', color: 'var(--text-main)' }}>
                  {formatBilingual('Growing Season', 'ಬಿತ್ತನೆ ಋತು', language, 'बुवाई मौसम')} *
                </label>
                <SearchableSelect
                  options={seasonOptions}
                  value={season}
                  onChange={(val) => {
                    setSeason(val);
                    if (validationErrors.season) setValidationErrors(prev => ({ ...prev, season: null }));
                  }}
                  placeholder={language === 'kn' ? 'ಋತು ಆಯ್ಕೆಮಾಡಿ...' : language === 'hi' ? 'मौसम चुनें...' : 'Select Season...'}
                />
                {validationErrors.season && (
                  <div style={{ fontSize: '0.7rem', color: 'var(--danger)', marginTop: '0.15rem' }}>
                    {validationErrors.season}
                  </div>
                )}
              </div>

              {/* Water / Irrigation */}
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.2rem', color: 'var(--text-main)' }}>
                  {formatBilingual('Irrigation Availability', 'ನೀರಾವರಿ ಸೌಲಭ್ಯ', language, 'सिंचाई सुविधा')} *
                </label>
                <SearchableSelect
                  options={irrigationOptions}
                  value={irrigation}
                  onChange={(val) => setIrrigation(val)}
                  placeholder={language === 'kn' ? 'ನೀರಾವರಿ ಆಯ್ಕೆಮಾಡಿ...' : language === 'hi' ? 'सिंचाई चुनें...' : 'Select Irrigation...'}
                />
              </div>

              {/* Farming Type */}
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.2rem', color: 'var(--text-main)' }}>
                  {formatBilingual('Farming Practice', 'ಕೃಷಿ ವಿಧಾನ', language, 'खेती का तरीका')}
                </label>
                <SearchableSelect
                  options={farmingTypeOptions}
                  value={farmingType}
                  onChange={(val) => setFarmingType(val)}
                  placeholder={language === 'kn' ? 'ಕೃಷಿ ವಿಧಾನ ಆಯ್ಕೆಮಾಡಿ...' : language === 'hi' ? 'खेती प्रकार चुनें...' : 'Select Farming Type...'}
                />
              </div>

              {/* Previous Crop */}
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.2rem', color: 'var(--text-main)' }}>
                  {formatBilingual('Previous Crop', 'ಹಿಂದಿನ ಬೆಳೆ (Crop Rotation)', language, 'पिछली फसल')}
                </label>
                <SearchableSelect
                  options={previousCropOptions}
                  value={previousCrop}
                  onChange={(val) => setPreviousCrop(val)}
                  placeholder={language === 'kn' ? 'ಹಿಂದಿನ ಬೆಳೆ...' : language === 'hi' ? 'पिछली फसल चुनें...' : 'Select Previous Crop...'}
                />
              </div>
            </div>
          </div>

          {/* SECTION C: Soil Classification & Parameters */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.5rem', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.35rem' }}>
              <FlaskConical size={16} className="text-emerald-700" />
              <h3 style={{ fontSize: '0.92rem', fontWeight: 800, color: 'var(--primary-900)', margin: 0 }}>
                {formatBilingual('3. Soil Parameters & Nutrient Status', '೩. ಮಣ್ಣಿನ ಗುಣಲಕ್ಷಣ ಮತ್ತು ಪೋಷಕಾಂಶಗಳು', language)}
              </h3>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.65rem' }}>
              {/* Soil Type */}
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.2rem', color: 'var(--text-main)' }}>
                  {formatBilingual('Soil Classification', 'ಮಣ್ಣಿನ ವಿಧ', language)} *
                </label>
                <SearchableSelect
                  options={soilOptions}
                  value={soilType}
                  onChange={(val) => {
                    setSoilType(val);
                    if (validationErrors.soilType) setValidationErrors(prev => ({ ...prev, soilType: null }));
                  }}
                  placeholder={language === 'kn' ? 'ಮಣ್ಣಿನ ವಿಧ...' : language === 'hi' ? 'मिट्टी का प्रकार...' : 'Select Soil Type...'}
                />
                {validationErrors.soilType && (
                  <div style={{ fontSize: '0.7rem', color: 'var(--danger)', marginTop: '0.15rem' }}>
                    {validationErrors.soilType}
                  </div>
                )}
              </div>

              {/* Soil pH */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.2rem' }}>
                  <span>{formatBilingual('Soil pH', 'pH ಮೌಲ್ಯ', language)}: <strong>{soilPh}</strong></span>
                  <span style={{ color: 'var(--primary-700)', fontWeight: 600 }}>{getPhStatusText(soilPh)}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <input
                    type="range"
                    min="4.5"
                    max="9.0"
                    step="0.1"
                    value={Number.isFinite(parseFloat(soilPh)) ? parseFloat(soilPh) : 6.8}
                    onChange={(e) => setSoilPh(e.target.value)}
                    style={{ flex: 1, accentColor: 'var(--primary-600)' }}
                  />
                  <input
                    type="number"
                    step="0.1"
                    min="3.0"
                    max="11.0"
                    value={soilPh}
                    onChange={(e) => setSoilPh(e.target.value)}
                    style={{ width: '55px', padding: '0.35rem 0.4rem', fontSize: '0.85rem', textAlign: 'center', fontWeight: 700 }}
                  />
                </div>
              </div>

              {/* Nitrogen */}
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.2rem', color: 'var(--text-secondary)' }}>
                  {formatBilingual('Nitrogen (N)', 'ಸಾರಜನಕ (N)', language)} <small style={{ color: 'var(--text-muted)' }}>(kg/ha)</small>
                </label>
                <input
                  type="number"
                  min="0"
                  max="800"
                  value={nitrogen}
                  onChange={(e) => setNitrogen(e.target.value)}
                  style={{ width: '100%', padding: '0.42rem 0.65rem', fontSize: '0.85rem' }}
                />
              </div>

              {/* Phosphorus */}
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.2rem', color: 'var(--text-secondary)' }}>
                  {formatBilingual('Phosphorus (P)', 'ರಂಜಕ (P)', language)} <small style={{ color: 'var(--text-muted)' }}>(kg/ha)</small>
                </label>
                <input
                  type="number"
                  min="0"
                  max="300"
                  value={phosphorus}
                  onChange={(e) => setPhosphorus(e.target.value)}
                  style={{ width: '100%', padding: '0.42rem 0.65rem', fontSize: '0.85rem' }}
                />
              </div>

              {/* Potassium */}
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.2rem', color: 'var(--text-secondary)' }}>
                  {formatBilingual('Potassium (K)', 'ಪೊಟ್ಯಾಷ್ (K)', language)} <small style={{ color: 'var(--text-muted)' }}>(kg/ha)</small>
                </label>
                <input
                  type="number"
                  min="0"
                  max="600"
                  value={potassium}
                  onChange={(e) => setPotassium(e.target.value)}
                  style={{ width: '100%', padding: '0.42rem 0.65rem', fontSize: '0.85rem' }}
                />
              </div>

              {/* Organic Carbon */}
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.2rem', color: 'var(--text-secondary)' }}>
                  {formatBilingual('Organic Carbon (OC)', 'ಸಾವಯವ ಇಂಗಾಲ', language)} <small style={{ color: 'var(--text-muted)' }}>(%)</small>
                </label>
                <input
                  type="number"
                  step="0.05"
                  min="0.1"
                  max="3.0"
                  value={organicCarbon}
                  onChange={(e) => setOrganicCarbon(e.target.value)}
                  style={{ width: '100%', padding: '0.42rem 0.65rem', fontSize: '0.85rem' }}
                />
              </div>

              {/* Soil Moisture */}
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.2rem', color: 'var(--text-secondary)' }}>
                  {formatBilingual('Soil Moisture', 'ಮಣ್ಣಿನ ತೇವಾಂಶ', language)} <small style={{ color: 'var(--text-muted)' }}>(%)</small>
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={soilMoisture}
                  onChange={(e) => setSoilMoisture(e.target.value)}
                  style={{ width: '100%', padding: '0.42rem 0.65rem', fontSize: '0.85rem' }}
                />
              </div>
            </div>
          </div>

          {/* SECTION D: Action Buttons */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '0.75rem',
              paddingTop: '0.5rem',
              borderTop: '1px solid var(--border-subtle)'
            }}
          >
            <button
              type="button"
              onClick={handleReset}
              className="btn btn-secondary"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.55rem 1rem',
                fontSize: '0.85rem',
                fontWeight: 600
              }}
            >
              <RefreshCw size={15} />
              <span>{formatBilingual('Reset Form', 'ಮರುಹೊಂದಿಸಿ', language)}</span>
            </button>

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.55rem',
                padding: '0.65rem 1.75rem',
                fontSize: '0.98rem',
                fontWeight: 800,
                borderRadius: 'var(--radius-md)',
                boxShadow: 'var(--shadow-md)'
              }}
            >
              {loading ? (
                <>
                  <RefreshCw size={18} className="animate-spin" />
                  <span>{formatBilingual('Analyzing parameters...', 'ವಿಶ್ಲೇಷಿಸಲಾಗುತ್ತಿದೆ...', language)}</span>
                </>
              ) : (
                <>
                  <Sparkles size={18} />
                  <span>{t('crops.recommendCropBtn', formatBilingual('Recommend Crop Solutions', 'ಸೂಕ್ತ ಬೆಳೆಗಳನ್ನು ಶಿಫಾರಸು ಮಾಡಿ', language))}</span>
                </>
              )}
            </button>
          </div>

        </div>
      </form>

      {/* ========================================================================= */}
      {/* 3. RECOMMENDATION RESULT SECTION (Directly Below Form)                     */}
      {/* ========================================================================= */}
      <div style={{ marginTop: '1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.65rem', marginBottom: '1rem' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--primary-900)' }}>
            <Sparkles size={22} className="text-amber-500" />
            <span>{formatBilingual('Recommended Crops', 'ಶಿಫಾರಸು ಮಾಡಲಾದ ಬೆಳೆಗಳು', language)}</span>
          </h2>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
            <span className="badge badge-blue" style={{ fontSize: '0.78rem', padding: '0.3rem 0.65rem' }}>
              📍 {stateObj ? formatBilingual(stateObj.en, stateObj.kn, language) : selectedState} › {districtObj ? formatBilingual(districtObj.en, districtObj.kn, language) : selectedDistrict}
            </span>
            <span className="badge" style={{ background: '#f1f5f9', color: '#334155', fontSize: '0.78rem', padding: '0.3rem 0.65rem', fontWeight: 700 }}>
              {formatBilingual(`Evaluated: ${totalEvaluatedCrops}`, `ಮೌಲ್ಯಮಾಪನ: ${totalEvaluatedCrops}`, language)}
            </span>
            <span className="badge badge-green" style={{ fontSize: '0.78rem', padding: '0.3rem 0.65rem', fontWeight: 800 }}>
              {formatBilingual(`Suitable: ${recommendations.length}`, `ಸೂಕ್ತ: ${recommendations.length}`, language)}
            </span>
          </div>
        </div>

        {apiError && (
          <div className="alert-bar alert-bar-red" style={{ marginBottom: '1rem', borderRadius: 'var(--radius-md)' }}>
            <AlertCircle size={18} style={{ flexShrink: 0 }} />
            <span>{apiError}</span>
          </div>
        )}

        {/* Gemini AI Crop Advisory Panel (Kannada, English, Hindi + multi-turn follow-up) */}
        {!loading && recommendations.length > 0 && (
          <div
            className="card"
            style={{
              marginBottom: '1.15rem',
              padding: '1.15rem 1.25rem',
              borderRadius: 'var(--radius-lg)',
              border: '1.5px solid #86efac',
              background: 'linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%)',
              boxShadow: 'var(--shadow-sm)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.65rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <div style={{ background: '#15803d', color: '#fff', padding: '0.35rem', borderRadius: '8px', display: 'flex' }}>
                  <Bot size={18} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 800, color: '#14532d' }}>
                    {formatBilingual('AI Crop Advisory', 'AI ಬೆಳೆ ಸಲಹೆ', language, 'AI फसल सलाह')}
                  </h3>
                  <span style={{ fontSize: '0.73rem', fontWeight: 600, color: '#166534' }}>
                    {aiAdvisory?.source === 'gemini'
                      ? `Gemini AI (${aiAdvisory.model || 'gemini-4-hydrogen'})`
                      : aiAdvisoryLoading
                        ? (language === 'kn' ? 'ವಿಶ್ಲೇಷಿಸಲಾಗುತ್ತಿದೆ...' : language === 'hi' ? 'विश्लेषण जारी...' : 'Generating personalized advisory...')
                        : 'ICAR Agronomy Engine'}
                  </span>
                </div>
              </div>

              <button
                type="button"
                disabled={aiAdvisoryLoading}
                onClick={() => fetchAiCropAdvisory({
                  params: lastParameters,
                  crops: recommendations,
                  history: [],
                  lang: language
                })}
                className="btn btn-secondary btn-sm"
                style={{ fontSize: '0.76rem', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
              >
                <RefreshCw size={13} className={aiAdvisoryLoading ? 'animate-spin' : ''} />
                <span>{language === 'kn' ? 'ಮರುಪಡೆಯಿರಿ' : language === 'hi' ? 'रीफ्रेश करें' : 'Refresh Advisory'}</span>
              </button>
            </div>

            {aiAdvisoryError && (
              <div style={{ fontSize: '0.82rem', color: '#b91c1c', marginBottom: '0.5rem' }}>
                {aiAdvisoryError}
              </div>
            )}

            {aiAdvisoryLoading ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.88rem', color: '#166534', padding: '0.5rem 0' }}>
                <RefreshCw size={15} className="animate-spin" />
                <span>
                  {language === 'kn'
                    ? 'ನಿಮ್ಮ ಮಣ್ಣು ಮತ್ತು ಹವಾಮಾನಕ್ಕೆ ತಕ್ಕ AI ಬೆಳೆ ಸಲಹೆ ಸಿದ್ಧವಾಗುತ್ತಿದೆ...'
                    : language === 'hi'
                      ? 'आपकी मिट्टी और मौसम के अनुसार AI फसल सलाह तैयार की जा रही है...'
                      : 'Generating tailored Gemini AI crop advisory for your soil and weather...'}
                </span>
              </div>
            ) : aiAdvisory?.text ? (
              <div style={{ fontSize: '0.88rem', lineHeight: 1.6, color: '#1f2937', whiteSpace: 'pre-wrap' }}>
                {aiAdvisory.text
                  .replace(/^#{1,4}\s+/gm, '')
                  .split(/(\*\*[^*]+\*\*)/g)
                  .map((part, idx) =>
                    part.startsWith('**') && part.endsWith('**')
                      ? <strong key={idx}>{part.slice(2, -2)}</strong>
                      : <span key={idx}>{part}</span>
                  )}
              </div>
            ) : null}

            <form onSubmit={handleAdvisoryFollowUp} style={{ display: 'flex', gap: '0.5rem', marginTop: '0.85rem', flexWrap: 'wrap' }}>
              <input
                type="text"
                value={advisoryQuestion}
                onChange={(e) => setAdvisoryQuestion(e.target.value)}
                placeholder={
                  language === 'kn'
                    ? 'ಬೆಳೆ ಆಯ್ಕೆ, ಗೊಬ್ಬರ ಅಥವಾ ನೀರಾವರಿ ಬಗ್ಗೆ ಮುಂದುವರಿದ ಪ್ರಶ್ನೆ ಕೇಳಿ...'
                    : language === 'hi'
                      ? 'फसल चयन, खाद या सिंचाई पर अगला प्रश्न पूछें...'
                      : 'Ask a follow-up question about these crops, fertilizer, or water...'
                }
                disabled={aiAdvisoryLoading}
                style={{ flex: 1, minWidth: '220px', padding: '0.48rem 0.75rem', fontSize: '0.84rem', background: '#ffffff', borderRadius: 'var(--radius-md)', border: '1px solid #86efac' }}
              />
              <button
                type="submit"
                disabled={aiAdvisoryLoading || !advisoryQuestion.trim()}
                className="btn btn-primary btn-sm"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.48rem 0.9rem' }}
              >
                <Send size={14} />
                <span>{language === 'kn' ? 'ಕೇಳಿ' : language === 'hi' ? 'पूछें' : 'Ask'}</span>
              </button>
            </form>
          </div>
        )}

        {loading ? (
          <div className="card" style={{ textAlign: 'center', padding: '2.5rem 1.5rem', color: 'var(--text-muted)', background: '#ffffff' }}>
            <RefreshCw size={32} className="animate-spin text-emerald-600" style={{ margin: '0 auto 0.75rem' }} />
            <h4 style={{ fontSize: '1.05rem', color: 'var(--primary-900)', margin: '0 0 0.35rem' }}>
              {formatBilingual('Analyzing soil, weather, and farm parameters...', 'ಮಣ್ಣು, ಹವಾಮಾನ ಮತ್ತು ಕೃಷಿ ನಿಯತಾಂಕಗಳನ್ನು ವಿಶ್ಲೇಷಿಸಲಾಗುತ್ತಿದೆ...', language)}
            </h4>
            <p style={{ fontSize: '0.84rem', margin: 0 }}>
              {formatBilingual(
                `Matching agro-climatic conditions for ${districtObj?.en || selectedDistrict}, ${stateObj?.en || selectedState}.`,
                `${districtObj?.kn || selectedDistrict}, ${stateObj?.kn || selectedState} ಗೆ ಕೃಷಿ ಹವಾಮಾನ ಪರಿಸ್ಥಿತಿಗಳನ್ನು ಹೊಂದಿಸಲಾಗುತ್ತಿದೆ.`,
                language
              )}
            </p>
          </div>
        ) : recommendations.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '2.5rem 1.5rem', color: 'var(--text-muted)', background: '#ffffff' }}>
            <AlertCircle size={32} className="text-amber-500" style={{ margin: '0 auto 0.75rem' }} />
            <h4 style={{ fontSize: '1.05rem', color: 'var(--text-main)', margin: '0 0 0.35rem' }}>
              {language === 'kn'
                ? 'ಪ್ರಸ್ತುತ ಆಯ್ಕೆಮಾಡಿದ ನಿಯತಾಂಕಗಳಿಗೆ ಯಾವುದೇ ಬೆಳೆಗಳು ಹೊಂದಿಕೆಯಾಗುತ್ತಿಲ್ಲ.'
                : language === 'hi'
                  ? 'इस विशिष्ट पैरामीटर संयोजन के लिए कोई सटीक फसल मिलान नहीं मिला।'
                  : 'No exact crop matches found for this specific parameter combination.'}
            </h4>
            <p style={{ fontSize: '0.84rem', margin: '0 0 0.85rem' }}>
              {language === 'kn'
                ? 'ದಯವಿಟ್ಟು ಮಣ್ಣಿನ pH, ಋತು ಅಥವಾ ನೀರಿನ ಸೌಲಭ್ಯವನ್ನು ಸರಿಹೊಂದಿಸಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.'
                : language === 'hi'
                  ? 'कृपया ऊपर मिट्टी का pH, मौसम या सिंचाई सुविधा बदलकर पुनः प्रयास करें।'
                  : 'Try adjusting soil pH, season, or water availability above.'}
            </p>
            <button type="button" onClick={handleReset} className="btn btn-secondary btn-sm">
              {formatBilingual('Reset Form', 'ಮರುಹೊಂದಿಸಿ', language, 'फ़ॉर्म रीसेट करें')}
            </button>
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 340px), 1fr))',
              gap: '1.15rem'
            }}
          >
            {recommendations.map((crop, idx) => {
              const reasonText = language === 'kn' ? (crop.reasonsKn || crop.reasonsEn) : language === 'hi' ? (crop.reasonsHi || crop.reasonsEn) : crop.reasonsEn;
              const agronomyText = language === 'kn' ? (crop.basicAgronomyKn || crop.basicAgronomyEn) : language === 'hi' ? (crop.basicAgronomyHi || crop.basicAgronomyEn) : crop.basicAgronomyEn;
              const suitableSoilText = language === 'kn' ? (crop.suitableSoilKn || crop.suitableSoilEn) : language === 'hi' ? (crop.suitableSoilHi || crop.suitableSoilEn) : crop.suitableSoilEn;
              const growingSeasonText = language === 'kn' ? (crop.growingSeasonKn || crop.growingSeasonEn) : language === 'hi' ? (crop.growingSeasonHi || crop.growingSeasonEn) : crop.growingSeasonEn;
              const waterReqText = language === 'kn' ? (crop.waterReqKn || crop.waterReqEn) : language === 'hi' ? (crop.waterReqHi || crop.waterReqEn) : crop.waterReqEn;

              const isTopPick = idx === 0;
              const cropBilingualName = formatBilingual(crop.nameEn || crop.name, crop.nameKn, language);
              const cropCategoryBilingual = formatBilingual(crop.categoryEn || crop.category, crop.categoryKn, language);

              return (
                <div
                  key={crop.id || idx}
                  className="card card-hover"
                  style={{
                    position: 'relative',
                    borderLeft: isTopPick ? '5px solid var(--primary-600)' : '1.5px solid var(--border-subtle)',
                    boxShadow: isTopPick ? 'var(--shadow-md)' : 'var(--shadow-sm)',
                    background: isTopPick ? 'linear-gradient(180deg, #ffffff 0%, #f7fdf9 100%)' : '#ffffff',
                    padding: '1.25rem',
                    borderRadius: 'var(--radius-lg)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between'
                  }}
                >
                  <div>
                    {/* Top Bar with English & Kannada Crop Name and Match Score */}
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.75rem' }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                          <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--primary-900)', margin: 0, letterSpacing: '-0.01em' }}>
                            {cropBilingualName}
                          </h3>
                          {isTopPick && (
                            <span className="badge badge-green" style={{ fontSize: '0.7rem', padding: '0.15rem 0.45rem', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                              ★ {formatBilingual('Top Match', 'ಅಗ್ರ ಆಯ್ಕೆ', language)}
                            </span>
                          )}
                        </div>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                          {cropCategoryBilingual}
                        </span>
                      </div>

                      <div style={{ textAlign: 'right' }}>
                        <div
                          className="badge badge-green"
                          style={{
                            fontSize: '0.86rem',
                            fontWeight: 800,
                            padding: '0.3rem 0.65rem',
                            background: crop.matchPercentage >= 90 ? '#dcfce7' : '#e0f2fe',
                            color: crop.matchPercentage >= 90 ? '#15803d' : '#0369a1',
                            border: crop.matchPercentage >= 90 ? '1px solid #86efac' : '1px solid #7dd3fc'
                          }}
                        >
                          {crop.matchPercentage}% {formatBilingual('Match', 'ಹೊಂದಾಣಿಕೆ', language)}
                        </div>
                      </div>
                    </div>

                    {/* Why this crop is recommended (Localized) */}
                    <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 'var(--radius-md)', padding: '0.75rem 0.85rem', marginBottom: '0.75rem' }}>
                      <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--primary-900)', marginBottom: '0.2rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                        <CheckCircle2 size={15} className="text-emerald-700" />
                        <span>{formatBilingual('Why this crop is recommended', 'ಈ ಬೆಳೆ ಏಕೆ ಸೂಕ್ತವಾಗಿದೆ', language)}:</span>
                      </div>
                      <p style={{ fontSize: '0.84rem', color: 'var(--text-main)', margin: 0, lineHeight: 1.45 }}>
                        {reasonText}
                      </p>
                    </div>

                    {/* 4-Corner Agronomic Parameters Grid (Localized Values) */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.55rem', fontSize: '0.8rem', color: 'var(--text-main)', marginBottom: '0.75rem', background: '#f8faf9', padding: '0.65rem 0.75rem', borderRadius: 'var(--radius-md)' }}>
                      <div>
                        <strong style={{ color: 'var(--text-secondary)' }}>🌱 {formatBilingual('Suitable Soil', 'ಸೂಕ್ತ ಮಣ್ಣು', language)}:</strong>
                        <div style={{ fontWeight: 600, marginTop: '0.1rem' }}>{suitableSoilText || crop.suitableSoils?.join(', ')}</div>
                      </div>
                      <div>
                        <strong style={{ color: 'var(--text-secondary)' }}>📅 {formatBilingual('Growing Season', 'ಬಿತ್ತನೆ ಋತು', language)}:</strong>
                        <div style={{ fontWeight: 600, marginTop: '0.1rem' }}>{growingSeasonText || crop.seasons?.join(', ')}</div>
                      </div>
                      <div>
                        <strong style={{ color: 'var(--text-secondary)' }}>💧 {formatBilingual('Water Need', 'ನೀರಿನ ಅಗತ್ಯತೆ', language)}:</strong>
                        <div style={{ fontWeight: 600, marginTop: '0.1rem' }}>{waterReqText || crop.waterRequirement}</div>
                      </div>
                      <div>
                        <strong style={{ color: 'var(--text-secondary)' }}>📈 {formatBilingual('Yield Potential', 'ಸಂಭಾವ್ಯ ಇಳುವರಿ', language)}:</strong>
                        <div style={{ fontWeight: 600, marginTop: '0.1rem', color: 'var(--primary-800)' }}>{crop.yieldPotential}</div>
                      </div>
                    </div>
                  </div>

                  {/* Basic Farming Information / Agronomy Guidelines (Localized) */}
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-main)', borderTop: '1px solid var(--border-subtle)', paddingTop: '0.65rem', lineHeight: 1.45 }}>
                    <strong style={{ color: 'var(--primary-900)', display: 'block', marginBottom: '0.15rem' }}>
                      📋 {formatBilingual('Basic Farming Information', 'ಮೂಲಭೂತ ಕೃಷಿ ಮಾಹಿತಿ ಮತ್ತು ಮಾರ್ಗಸೂಚಿಗಳು', language)}:
                    </strong>
                    <span>{agronomyText}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

    </div>
  );
}
