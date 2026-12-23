import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus, User, Phone, Mail, Lock, MapPin, Globe, AlertCircle, Sprout, CheckCircle2, Compass } from 'lucide-react';
import { useI18n, SUPPORTED_LANGUAGES } from '../i18n/I18nContext';
import { useAuth } from '../context/AuthContext';
import { useAppConfig } from '../context/AppConfigContext';
import { useLocationCascade } from '../hooks/useLocationCascade';
import SearchableSelect from '../components/SearchableSelect';

export default function Register() {
  const { t, language, changeLanguage } = useI18n();
  const { register, loading } = useAuth();
  const { config, reference, detectedLocation, detectingLocation, detectLocation } = useAppConfig();
  const navigate = useNavigate();

  const pick = (en, kn, hi) => (language === 'kn' ? kn : language === 'hi' ? hi : en);
  const normalizeLang = (code) => (code === 'kn' || code === 'hi' ? code : 'en');

  const [selectedCountry, setSelectedCountry] = useState('IN');
  const [selectedState, setSelectedState] = useState(
    () => detectedLocation?.stateId || config.defaultStateId || ''
  );
  const [selectedDistrict, setSelectedDistrict] = useState(
    () => detectedLocation?.districtId || config.defaultDistrictId || ''
  );
  const [selectedTaluk, setSelectedTaluk] = useState('');
  const [selectedVillage, setSelectedVillage] = useState('');
  const initialDefaultsAppliedRef = useRef(Boolean(detectedLocation?.stateId || config.defaultStateId));
  const isIndia = !selectedCountry || selectedCountry === 'IN';

  const {
    countryOptions,
    stateOptions,
    districtOptions,
    talukOptions,
    villageOptions,
    selectedCountryObj,
    selectedStateObj,
    selectedDistrictObj,
    selectedTalukObj,
    findVillage,
    loadingCountries,
    loadingStates,
    loadingDistricts,
    loadingTaluks,
    loadingVillages,
    errorCountries,
    errorStates,
    errorDistricts,
    errorTaluks,
    errorVillages,
    retryCountries,
    retryStates,
    retryDistricts,
    retryTaluks,
    retryVillages
  } = useLocationCascade({
    countryId: selectedCountry,
    stateId: selectedState,
    districtId: selectedDistrict,
    talukId: selectedTaluk,
    language
  });

  const [formData, setFormData] = useState({
    fullName: '',
    mobile: '',
    email: '',
    password: '',
    primaryCrop: config.defaultCropId || '',
    secondaryCrop: '',
    soilType: config.defaultSoilType || 'red',
    irrigationAvailability: 'Irrigated',
    landSize: String(config.defaultLandSize ?? 2.0),
    preferredLanguage: normalizeLang(language)
  });

  const [fieldErrors, setFieldErrors] = useState({});
  const [generalError, setGeneralError] = useState('');

  // Auto-align initial crop/soil defaults once dynamic config & reference arrive
  useEffect(() => {
    setFormData(prev => {
      const crops = reference?.crops || [];
      const nextPrimary = prev.primaryCrop || config.defaultCropId || crops[0]?.id || '';
      const nextSecondary = prev.secondaryCrop || crops.find(c => c.id !== nextPrimary)?.id || '';
      const nextSoil = prev.soilType || config.defaultSoilType || 'red';
      if (nextPrimary === prev.primaryCrop && nextSecondary === prev.secondaryCrop && nextSoil === prev.soilType) {
        return prev;
      }
      return { ...prev, primaryCrop: nextPrimary, secondaryCrop: nextSecondary, soilType: nextSoil };
    });
  }, [config.defaultCropId, config.defaultSoilType, reference?.crops]);

  // Apply initial default state/district ONCE on first mount only (never overrides user changes!)
  useEffect(() => {
    if (initialDefaultsAppliedRef.current) return;
    if (selectedCountry === 'IN' && (detectedLocation?.stateId || config.defaultStateId)) {
      initialDefaultsAppliedRef.current = true;
      if (!selectedState) setSelectedState(detectedLocation?.stateId || config.defaultStateId);
      if (!selectedDistrict && (detectedLocation?.districtId || config.defaultDistrictId)) {
        setSelectedDistrict(detectedLocation?.districtId || config.defaultDistrictId);
      }
    }
  }, [config.defaultStateId, config.defaultDistrictId, detectedLocation, selectedCountry, selectedState, selectedDistrict]);

  // Synchronize language state if user changes global language
  useEffect(() => {
    setFormData(prev => ({ ...prev, preferredLanguage: normalizeLang(language) }));
  }, [language]);

  const allCropOptions = useMemo(() => {
    const list = reference?.crops || [];
    return list.map(c => ({
      id: c.id,
      value: c.id,
      en: c.en,
      kn: c.kn,
      hi: c.hi,
      label: language === 'kn' ? (c.kn || c.en) : language === 'hi' ? (c.hi || c.en) : c.en,
      subLabel: language === 'en' ? (c.kn || '') : c.en
    }));
  }, [reference?.crops, language]);

  const secondaryCropOptions = allCropOptions.filter(c => c.id !== formData.primaryCrop);

  const soilOptions = useMemo(() => {
    return (reference?.soils || []).map(s => ({
      id: s.id,
      value: s.id,
      en: s.nameEn || s.en || s.id,
      label: language === 'kn' ? (s.nameKn || s.nameEn || s.id) : language === 'hi' ? (s.nameHi || s.nameEn || s.id) : (s.nameEn || s.id),
      subLabel: language === 'en' ? (s.nameKn || '') : (s.nameEn || '')
    }));
  }, [reference?.soils, language]);

  const irrigationOptions = useMemo(() => {
    return (reference?.irrigationAvailability || []).map(item => ({
      id: item.id,
      value: item.id,
      en: item.en || item.id,
      label: language === 'kn' ? (item.kn || item.en) : language === 'hi' ? (item.hi || item.en) : item.en,
      subLabel: language === 'en' ? (item.kn || '') : item.en
    }));
  }, [reference?.irrigationAvailability, language]);

  const handleCountrySelect = (newCountryId) => {
    setSelectedCountry(newCountryId);
    setSelectedState('');
    setSelectedDistrict('');
    setSelectedTaluk('');
    setSelectedVillage('');
    initialDefaultsAppliedRef.current = true;
    if (fieldErrors.country || fieldErrors.state || fieldErrors.district || fieldErrors.taluk || fieldErrors.village) {
      setFieldErrors(prev => ({ ...prev, country: '', state: '', district: '', taluk: '', village: '' }));
    }
  };

  const handleStateSelect = (newStateId) => {
    setSelectedState(newStateId);
    setSelectedDistrict('');
    setSelectedTaluk('');
    setSelectedVillage('');
    initialDefaultsAppliedRef.current = true;
    if (fieldErrors.state || fieldErrors.district || fieldErrors.taluk || fieldErrors.village) {
      setFieldErrors(prev => ({ ...prev, state: '', district: '', taluk: '', village: '' }));
    }
  };

  const handleDistrictSelect = (newDistrictId) => {
    setSelectedDistrict(newDistrictId);
    setSelectedTaluk('');
    setSelectedVillage('');
    if (fieldErrors.district || fieldErrors.taluk || fieldErrors.village) {
      setFieldErrors(prev => ({ ...prev, district: '', taluk: '', village: '' }));
    }
  };

  const handleTalukSelect = (newTalukId) => {
    setSelectedTaluk(newTalukId);
    setSelectedVillage('');
    if (fieldErrors.taluk || fieldErrors.village) {
      setFieldErrors(prev => ({ ...prev, taluk: '', village: '' }));
    }
  };

  const handleVillageSelect = (newVillage) => {
    setSelectedVillage(newVillage);
    if (fieldErrors.village) setFieldErrors(prev => ({ ...prev, village: '' }));
  };

  const handleDetectMyLocation = async () => {
    const res = await detectLocation();
    if (res.success && res.location) {
      initialDefaultsAppliedRef.current = true;
      setSelectedCountry('IN');
      if (res.location.stateId) setSelectedState(res.location.stateId);
      if (res.location.districtId) setSelectedDistrict(res.location.districtId);
      setSelectedTaluk('');
      setSelectedVillage('');
    }
  };

  const handleLanguageSelect = (langCode) => {
    if (langCode === 'en' || langCode === 'kn' || langCode === 'hi') {
      changeLanguage(langCode);
      setFormData(prev => ({ ...prev, preferredLanguage: langCode }));
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const validateForm = () => {
    const errors = {};

    if (!formData.fullName.trim()) {
      errors.fullName = pick("Please enter farmer's full name.", 'ದಯವಿಟ್ಟು ರೈತರ ಪೂರ್ಣ ಹೆಸರನ್ನು ನಮೂದಿಸಿ.', 'कृपया किसान का पूरा नाम दर्ज करें।');
    }
    if (!/^\d{10}$/.test(formData.mobile.trim())) {
      errors.mobile = pick('Please enter a valid 10-digit mobile number.', 'ದಯವಿಟ್ಟು ಮಾನ್ಯವಾದ 10-ಅಂಕಿಯ ಮೊಬೈಲ್ ಸಂಖ್ಯೆಯನ್ನು ನಮೂದಿಸಿ.', 'कृपया एक मान्य 10-अंकीय मोबाइल नंबर दर्ज करें।');
    }
    if (!formData.password || formData.password.length < 6) {
      errors.password = pick('Please create a password (at least 6 characters).', 'ದಯವಿಟ್ಟು ಪಾಸ್‌ವರ್ಡ್ ರಚಿಸಿ (ಕನಿಷ್ಠ 6 ಅಕ್ಷರಗಳು).', 'कृपया कम से कम 6 अक्षरों का पासवर्ड बनाएं।');
    }
    if (!selectedCountry) {
      errors.country = pick('Please select your country.', 'ದಯವಿಟ್ಟು ನಿಮ್ಮ ದೇಶವನ್ನು ಆಯ್ಕೆಮಾಡಿ.', 'कृपया अपना देश चुनें।');
    }
    if (!selectedState) {
      errors.state = pick('Please select your state.', 'ದಯವಿಟ್ಟು ನಿಮ್ಮ ರಾಜ್ಯವನ್ನು ಆಯ್ಕೆಮಾಡಿ.', 'कृपया अपना राज्य चुनें।');
    }
    if (!selectedDistrict) {
      errors.district = pick('Please select your district.', 'ದಯವಿಟ್ಟು ನಿಮ್ಮ ಜಿಲ್ಲೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ.', 'कृपया अपना जिला चुनें।');
    }
    if (isIndia && !selectedTaluk) {
      errors.taluk = pick('Please select your taluk.', 'ದಯವಿಟ್ಟು ನಿಮ್ಮ ತಾಲೂಕನ್ನು ಆಯ್ಕೆಮಾಡಿ.', 'कृपया अपना तालुका/तहसील चुनें।');
    }
    if (isIndia && (!selectedVillage || !selectedVillage.trim())) {
      errors.village = pick('Please select or enter your village.', 'ದಯವಿಟ್ಟು ಗ್ರಾಮವನ್ನು ಆಯ್ಕೆಮಾಡಿ ಅಥವಾ ಬರೆಯಿರಿ.', 'कृपया अपना गाँव चुनें या लिखें।');
    }

    const parsedLand = parseFloat(formData.landSize);
    if (!Number.isFinite(parsedLand) || parsedLand <= 0 || parsedLand > 1000) {
      errors.landSize = pick('Enter valid land size (0.1 to 1000 acres).', 'ಮಾನ್ಯ ಜಮೀನಿನ ವಿಸ್ತೀರ್ಣ ನಮೂದಿಸಿ (0.1 - 1000 ಎಕರೆ).', 'मान्य भूमि क्षेत्रफल दर्ज करें (0.1 से 1000 एकड़)।');
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setGeneralError('');

    if (!validateForm()) {
      setGeneralError(pick('Please fill all required registration details properly.', 'ದಯವಿಟ್ಟು ಎಲ್ಲಾ ಅಗತ್ಯ ವಿವರಗಳನ್ನು ಭರ್ತಿ ಮಾಡಿ.', 'कृपया सभी आवश्यक पंजीकरण विवरण सही से भरें।'));
      return;
    }

    const villageObj = findVillage(selectedVillage);
    const primaryCropObj = (reference?.crops || []).find(c => c.id === formData.primaryCrop);
    const secondaryCropObj = (reference?.crops || []).find(c => c.id === formData.secondaryCrop);
    const soilObj = (reference?.soils || []).find(s => s.id === formData.soilType);
    const irrObj = (reference?.irrigationAvailability || []).find(i => i.id === formData.irrigationAvailability);
    const parsedLand = parseFloat(formData.landSize);

    const payload = {
      fullName: formData.fullName.trim(),
      mobile: formData.mobile.trim(),
      email: formData.email ? formData.email.trim().toLowerCase() : '',
      password: formData.password,
      country: selectedCountryObj ? selectedCountryObj.en : (selectedCountry === 'IN' ? 'India' : selectedCountry),
      country_id: selectedCountry || 'IN',
      state: selectedStateObj ? selectedStateObj.en : selectedState,
      state_id: selectedState,
      district: selectedDistrictObj ? selectedDistrictObj.en : selectedDistrict,
      district_id: selectedDistrict,
      taluk: selectedTalukObj ? selectedTalukObj.en : selectedTaluk.trim(),
      taluk_id: selectedTaluk.trim(),
      village: villageObj ? (villageObj.en || selectedVillage.trim()) : selectedVillage.trim(),
      village_id: selectedVillage.trim(),
      primaryCrop: primaryCropObj ? primaryCropObj.en : formData.primaryCrop,
      primary_crop_id: formData.primaryCrop,
      secondaryCrop: secondaryCropObj ? secondaryCropObj.en : formData.secondaryCrop,
      secondary_crop_id: formData.secondaryCrop,
      soilType: soilObj ? (soilObj.nameEn || soilObj.id) : formData.soilType,
      irrigationAvailability: formData.irrigationAvailability || 'Irrigated',
      irrigationSource: irrObj ? irrObj.en : (formData.irrigationAvailability || 'Irrigated'),
      landSize: Number.isFinite(parsedLand) && parsedLand > 0 ? parsedLand : 1.0,
      preferredLanguage: normalizeLang(formData.preferredLanguage)
    };

    const res = await register(payload);
    if (res.success) {
      navigate('/');
    } else {
      setGeneralError(res.error || pick('Registration failed.', 'ನೋಂದಣಿ ವಿಫಲವಾಗಿದೆ.', 'पंजीकरण विफल रहा।'));
    }
  };

  return (
    <div style={{ maxWidth: '720px', margin: '1.5rem auto', padding: '0 1rem', paddingBottom: '2.5rem' }}>
      <div className="card" style={{ borderRadius: 'var(--radius-xl)', padding: '2rem 1.75rem', boxShadow: 'var(--shadow-xl)', overflow: 'visible' }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
          <div className="brand-icon-wrapper" style={{ margin: '0 auto 0.75rem', width: '52px', height: '52px' }}>
            <Sprout size={30} />
          </div>
          <h1 style={{ fontSize: '1.65rem', marginBottom: '0.35rem', color: 'var(--primary-900)' }}>
            {t('auth.createAccount', pick('Farmer Registration', 'ರೈತರ ನೋಂದಣಿ', 'किसान पंजीकरण'))}
          </h1>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
            {t('auth.registerSubtitle', `Join ${config.appName}'s Dynamic Agricultural Network`)}
          </p>
        </div>

        {generalError && (
          <div className="alert-bar alert-bar-red" style={{ padding: '0.75rem 1rem', fontSize: '0.88rem', marginBottom: '1.25rem', borderRadius: 'var(--radius-md)' }}>
            <AlertCircle size={18} style={{ flexShrink: 0 }} />
            <div>{generalError}</div>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.6rem' }}>
          {/* 1. Preferred Language Selector */}
          <div style={{ background: '#f0fdf4', border: '1.5px solid var(--primary-300)', borderRadius: 'var(--radius-lg)', padding: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
              <Globe size={18} className="text-emerald-700" />
              <label style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--primary-900)' }}>
                {t('auth.preferredLanguage', pick('Preferred Language', 'ಆದ್ಯತೆಯ ಭಾಷೆ', 'पसंदीदा भाषा'))} *
              </label>
            </div>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '0.85rem' }}>
              {t('auth.preferredLanguageDesc', 'Select your language for application interface and voice guidance')}
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: '0.75rem' }}>
              {SUPPORTED_LANGUAGES.map(langItem => {
                const isSelected = formData.preferredLanguage === langItem.code;
                return (
                  <button
                    key={langItem.code}
                    type="button"
                    onClick={() => handleLanguageSelect(langItem.code)}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '0.85rem 0.5rem',
                      background: isSelected ? 'var(--primary-700)' : '#ffffff',
                      color: isSelected ? '#ffffff' : 'var(--text-main)',
                      border: isSelected ? '2px solid var(--primary-800)' : '1.5px solid var(--primary-200)',
                      borderRadius: 'var(--radius-md)',
                      boxShadow: isSelected ? '0 4px 12px rgba(22, 101, 52, 0.25)' : 'var(--shadow-sm)',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease'
                    }}
                  >
                    <span style={{ fontSize: '1.05rem', fontWeight: 800 }}>{langItem.nativeLabel}</span>
                    {isSelected && <CheckCircle2 size={16} style={{ marginTop: '0.25rem' }} />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Personal Information */}
          <div>
            <h3 style={{ fontSize: '1.05rem', color: 'var(--primary-900)', borderBottom: '1.5px solid var(--border-subtle)', paddingBottom: '0.5rem', marginBottom: '1rem', fontWeight: 700 }}>
              1. {t('profile.personalInfo', pick('Personal Information', 'ವೈಯಕ್ತಿಕ ವಿವರಗಳು', 'व्यक्तिगत विवरण'))}
            </h3>

            <div className="grid-2" style={{ gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.86rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                  {t('auth.fullName', pick('Full Name', 'ಪೂರ್ಣ ಹೆಸರು', 'पूरा नाम'))} *
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="text"
                    value={formData.fullName}
                    onChange={(e) => handleInputChange('fullName', e.target.value)}
                    placeholder={t('auth.enterFullName', 'Enter farmer full name')}
                    style={{ width: '100%', paddingLeft: '2.4rem', borderColor: fieldErrors.fullName ? 'var(--danger)' : undefined }}
                  />
                  <User size={16} style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                </div>
                {fieldErrors.fullName && <div style={{ fontSize: '0.78rem', color: 'var(--danger)', marginTop: '0.2rem' }}>{fieldErrors.fullName}</div>}
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.86rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                  {t('auth.mobileNumber', pick('Mobile Number', 'ಮೊಬೈಲ್ ಸಂಖ್ಯೆ', 'मोबाइल नंबर'))} *
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="tel"
                    value={formData.mobile}
                    onChange={(e) => handleInputChange('mobile', e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder={t('auth.enterMobile', '10-digit mobile number')}
                    maxLength={10}
                    style={{ width: '100%', paddingLeft: '2.4rem', borderColor: fieldErrors.mobile ? 'var(--danger)' : undefined }}
                  />
                  <Phone size={16} style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                </div>
                {fieldErrors.mobile && <div style={{ fontSize: '0.78rem', color: 'var(--danger)', marginTop: '0.2rem' }}>{fieldErrors.mobile}</div>}
              </div>
            </div>

            <div className="grid-2" style={{ gap: '1rem', marginTop: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.86rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                  {t('auth.emailAddress', pick('Email Address', 'ಇಮೇಲ್ ವಿಳಾಸ', 'ईमेल पता'))} ({pick('Optional', 'ಐಚ್ಛಿಕ', 'वैकल्पिक')})
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                    placeholder="name@example.com"
                    style={{ width: '100%', paddingLeft: '2.4rem' }}
                  />
                  <Mail size={16} style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.86rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                  {t('auth.password', pick('Password', 'ಪಾಸ್‌ವರ್ಡ್', 'पासवर्ड'))} *
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="password"
                    value={formData.password}
                    onChange={(e) => handleInputChange('password', e.target.value)}
                    placeholder={t('auth.enterPassword', 'Create password (min 6 chars)')}
                    style={{ width: '100%', paddingLeft: '2.4rem', borderColor: fieldErrors.password ? 'var(--danger)' : undefined }}
                  />
                  <Lock size={16} style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                </div>
                {fieldErrors.password && <div style={{ fontSize: '0.78rem', color: 'var(--danger)', marginTop: '0.2rem' }}>{fieldErrors.password}</div>}
              </div>
            </div>
          </div>

          {/* 3. Dynamic Cascading Location (Loaded live from /api/locations/*) */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', borderBottom: '1.5px solid var(--border-subtle)', paddingBottom: '0.5rem', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1.05rem', color: 'var(--primary-900)', margin: 0, fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <MapPin size={18} className="text-emerald-700" />
                <span>2. {t('auth.locationDetails', pick('Farmland Location', 'ಕೃಷಿ ಭೂಮಿಯ ಸ್ಥಳ', 'खेत का स्थान'))}</span>
              </h3>
              <button
                type="button"
                onClick={handleDetectMyLocation}
                disabled={detectingLocation}
                className="btn btn-secondary btn-sm"
                style={{ fontSize: '0.76rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
              >
                <Compass size={14} className={detectingLocation ? 'animate-spin' : ''} />
                <span>{detectingLocation ? pick('Detecting...', 'ಪತ್ತೆಹಚ್ಚುತ್ತಿದೆ...', 'खोज रहे हैं...') : pick('Detect GPS Location', 'GPS ಸ್ಥಳ ಪತ್ತೆ', 'GPS स्थान पहचानें')}</span>
              </button>
            </div>

            {/* Country Dropdown (India + 249 countries via ISO-3166 dataset) */}
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', fontSize: '0.86rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                {t('common.country', pick('Country', 'ದೇಶ', 'देश'))} *
              </label>
              <SearchableSelect
                options={countryOptions}
                value={selectedCountry}
                onChange={handleCountrySelect}
                placeholder={pick('Select Country...', 'ದೇಶ ಆಯ್ಕೆಮಾಡಿ...', 'देश चुनें...')}
                loading={loadingCountries}
                loadingText={pick('Loading countries...', 'ದೇಶಗಳನ್ನು ಲೋಡ್ ಮಾಡುತ್ತಿದೆ...', 'देश लोड हो रहे हैं...')}
                error={errorCountries ? pick('Failed to load countries. Tap retry.', 'ದೇಶಗಳನ್ನು ಲೋಡ್ ಮಾಡಲು ವಿಫಲವಾಗಿದೆ.', 'देश लोड करने में विफल।') : ''}
                onRetry={retryCountries}
              />
              {fieldErrors.country && <div style={{ fontSize: '0.78rem', color: 'var(--danger)', marginTop: '0.2rem' }}>{fieldErrors.country}</div>}
            </div>

            <div className="grid-2" style={{ gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.86rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                  {isIndia ? t('common.state', pick('State / UT', 'ರಾಜ್ಯ / ಕೇಂದ್ರಾಡಳಿತ ಪ್ರದೇಶ', 'राज्य / केंद्र शासित प्रदेश')) : pick('State / Province', 'ರಾಜ್ಯ / ಪ್ರಾಂತ್ಯ', 'राज्य / प्रांत')} *
                </label>
                <SearchableSelect
                  options={stateOptions}
                  value={selectedState}
                  onChange={handleStateSelect}
                  placeholder={pick('Select State...', 'ರಾಜ್ಯ ಆಯ್ಕೆಮಾಡಿ...', 'राज्य चुनें...')}
                  disabled={!selectedCountry}
                  disabledMessage={pick('Select Country first', 'ಮೊದಲು ದೇಶವನ್ನು ಆಯ್ಕೆಮಾಡಿ', 'पहले देश चुनें')}
                  allowCustom={!isIndia && stateOptions.length === 0 && !errorStates}
                  customPlaceholder={pick('Type state/province...', 'ರಾಜ್ಯ/ಪ್ರಾಂತ್ಯ ಬರೆಯಿರಿ...', 'राज्य/प्रांत लिखें...')}
                  loading={loadingStates}
                  loadingText={pick('Loading states...', 'ರಾಜ್ಯಗಳನ್ನು ಲೋಡ್ ಮಾಡುತ್ತಿದೆ...', 'राज्य लोड हो रहे हैं...')}
                  error={errorStates ? pick('Failed to load states. Tap retry.', 'ರಾಜ್ಯಗಳನ್ನು ಲೋಡ್ ಮಾಡಲು ವಿಫಲವಾಗಿದೆ.', 'राज्य लोड करने में विफल।') : ''}
                  onRetry={retryStates}
                />
                {fieldErrors.state && <div style={{ fontSize: '0.78rem', color: 'var(--danger)', marginTop: '0.2rem' }}>{fieldErrors.state}</div>}
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.86rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                  {isIndia ? t('common.district', pick('District', 'ಜಿಲ್ಲೆ', 'जिला')) : pick('District / City', 'ಜಿಲ್ಲೆ / ನಗರ', 'जिला / शहर')} *
                </label>
                <SearchableSelect
                  options={districtOptions}
                  value={selectedDistrict}
                  onChange={handleDistrictSelect}
                  placeholder={isIndia ? pick('Select District...', 'ಜಿಲ್ಲೆ ಆಯ್ಕೆಮಾಡಿ...', 'जिला चुनें...') : pick('Select or type city...', 'ನಗರ ಆಯ್ಕೆಮಾಡಿ ಅಥವಾ ಬರೆಯಿರಿ...', 'शहर चुनें या लिखें...')}
                  disabled={!selectedState}
                  disabledMessage={pick('Select State first', 'ಮೊದಲು ರಾಜ್ಯವನ್ನು ಆಯ್ಕೆಮಾಡಿ', 'पहले राज्य चुनें')}
                  allowCustom={!isIndia}
                  loading={loadingDistricts}
                  loadingText={pick('Loading districts...', 'ಜಿಲ್ಲೆಗಳನ್ನು ಲೋಡ್ ಮಾಡುತ್ತಿದೆ...', 'जिले लोड हो रहे हैं...')}
                  error={errorDistricts ? pick('Failed to load districts. Tap retry.', 'ಜಿಲ್ಲೆಗಳನ್ನು ಲೋಡ್ ಮಾಡಲು ವಿಫಲವಾಗಿದೆ.', 'जिले लोड करने में विफल।') : ''}
                  onRetry={retryDistricts}
                />
                {fieldErrors.district && <div style={{ fontSize: '0.78rem', color: 'var(--danger)', marginTop: '0.2rem' }}>{fieldErrors.district}</div>}
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.86rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                  {t('common.taluk', pick('Taluk', 'ತಾಲ್ಲೂಕು', 'तहसील'))}{isIndia ? ' *' : ` (${pick('Optional', 'ಐಚ್ಛಿಕ', 'वैकल्पिक')})`}
                </label>
                <SearchableSelect
                  options={talukOptions}
                  value={selectedTaluk}
                  onChange={handleTalukSelect}
                  placeholder={isIndia ? pick('Select Taluk...', 'ತಾಲ್ಲೂಕು ಆಯ್ಕೆಮಾಡಿ...', 'तहसील चुनें...') : pick('Type taluk / sub-district...', 'ತಾಲ್ಲೂಕು / ಉಪಜಿಲ್ಲೆ ಬರೆಯಿರಿ...', 'तहसील / उप-जिला लिखें...')}
                  disabled={!selectedDistrict}
                  disabledMessage={pick('Select District first', 'ಮೊದಲು ಜಿಲ್ಲೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ', 'पहले जिला चुनें')}
                  allowCustom={!isIndia}
                  loading={loadingTaluks}
                  loadingText={pick('Loading taluks...', 'ತಾಲ್ಲೂಕುಗಳನ್ನು ಲೋಡ್ ಮಾಡುತ್ತಿದೆ...', 'तहसील लोड हो रही हैं...')}
                  error={errorTaluks ? pick('Failed to load taluks. Tap retry.', 'ತಾಲ್ಲೂಕುಗಳನ್ನು ಲೋಡ್ ಮಾಡಲು ವಿಫಲವಾಗಿದೆ.', 'तहसील लोड करने में विफल।') : ''}
                  onRetry={retryTaluks}
                />
                {fieldErrors.taluk && <div style={{ fontSize: '0.78rem', color: 'var(--danger)', marginTop: '0.2rem' }}>{fieldErrors.taluk}</div>}
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.86rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                  {t('common.village', pick('Village', 'ಗ್ರಾಮ', 'गाँव'))}{isIndia ? ' *' : ` (${pick('Optional', 'ಐಚ್ಛಿಕ', 'वैकल्पिक')})`}
                </label>
                <SearchableSelect
                  options={villageOptions}
                  value={selectedVillage}
                  onChange={handleVillageSelect}
                  placeholder={pick('Search or type village...', 'ಗ್ರಾಮ ಹುಡುಕಿ ಅಥವಾ ಬರೆಯಿರಿ...', 'गाँव खोजें या लिखें...')}
                  allowCustom={true}
                  disabled={isIndia ? !selectedTaluk : !selectedDistrict}
                  disabledMessage={isIndia ? pick('Select Taluk first', 'ಮೊದಲು ತಾಲ್ಲೂಕನ್ನು ಆಯ್ಕೆಮಾಡಿ', 'पहले तहसील चुनें') : pick('Select District/City first', 'ಮೊದಲು ಜಿಲ್ಲೆ/ನಗರ ಆಯ್ಕೆಮಾಡಿ', 'पहले जिला/शहर चुनें')}
                  loading={loadingVillages}
                  loadingText={pick('Loading villages...', 'ಗ್ರಾಮಗಳನ್ನು ಲೋಡ್ ಮಾಡುತ್ತಿದೆ...', 'गाँव लोड हो रहे हैं...')}
                  error={errorVillages ? pick('Failed to load villages. Tap retry.', 'ಗ್ರಾಮಗಳನ್ನು ಲೋಡ್ ಮಾಡಲು ವಿಫಲವಾಗಿದೆ.', 'गाँव लोड करने में विफल।') : ''}
                  onRetry={retryVillages}
                />
                {fieldErrors.village && <div style={{ fontSize: '0.78rem', color: 'var(--danger)', marginTop: '0.2rem' }}>{fieldErrors.village}</div>}
              </div>
            </div>
          </div>

          {/* 4. Dynamic Crops & Acreage */}
          <div>
            <h3 style={{ fontSize: '1.05rem', color: 'var(--primary-900)', borderBottom: '1.5px solid var(--border-subtle)', paddingBottom: '0.5rem', marginBottom: '1rem', fontWeight: 700 }}>
              3. {t('auth.farmDetails', pick('Cropping & Farmland Size', 'ಬೆಳೆ ಮತ್ತು ಜಮೀನಿನ ವಿಸ್ತೀರ್ಣ', 'फसल और भूमि का आकार'))}
            </h3>

            <div className="grid-3" style={{ gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.86rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                  {t('auth.primaryCrop', pick('Primary Crop', 'ಮುಖ್ಯ ಬೆಳೆ', 'मुख्य फसल'))} *
                </label>
                <SearchableSelect
                  options={allCropOptions}
                  value={formData.primaryCrop}
                  onChange={(val) => handleInputChange('primaryCrop', val)}
                  placeholder={pick('Select Primary Crop...', 'ಮುಖ್ಯ ಬೆಳೆ ಆಯ್ಕೆಮಾಡಿ...', 'मुख्य फसल चुनें...')}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.86rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                  {t('auth.secondaryCrop', pick('Secondary Crop', 'ಎರಡನೇ ಬೆಳೆ', 'दूसरी फसल'))}
                </label>
                <SearchableSelect
                  options={secondaryCropOptions}
                  value={formData.secondaryCrop}
                  onChange={(val) => handleInputChange('secondaryCrop', val)}
                  placeholder={pick('Select Secondary Crop...', 'ಎರಡನೇ ಬೆಳೆ ಆಯ್ಕೆಮಾಡಿ...', 'दूसरी फसल चुनें...')}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.86rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                  {t('common.landSize', pick('Land Size', 'ಜಮೀನಿನ ವಿಸ್ತೀರ್ಣ', 'भूमि का आकार'))} *
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    max="1000"
                    value={formData.landSize}
                    onChange={(e) => handleInputChange('landSize', e.target.value)}
                    style={{ flex: 1, padding: '0.65rem 0.85rem', borderColor: fieldErrors.landSize ? 'var(--danger)' : undefined }}
                    required
                  />
                  <span
                    style={{
                      background: '#f0fdf4',
                      border: '1px solid var(--primary-300)',
                      color: 'var(--primary-900)',
                      padding: '0.65rem 0.75rem',
                      borderRadius: 'var(--radius-md)',
                      fontWeight: 700,
                      fontSize: '0.82rem',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {pick('Acre', 'ಎಕರೆ', 'एकड़')}
                  </span>
                </div>
                {fieldErrors.landSize && <div style={{ fontSize: '0.78rem', color: 'var(--danger)', marginTop: '0.2rem' }}>{fieldErrors.landSize}</div>}
              </div>
            </div>

            <div className="grid-2" style={{ gap: '1rem', marginTop: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.86rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                  {pick('Soil Type', 'ಮಣ್ಣಿನ ವಿಧ', 'मिट्टी का प्रकार')}
                </label>
                <SearchableSelect
                  options={soilOptions}
                  value={formData.soilType}
                  onChange={(val) => handleInputChange('soilType', val)}
                  placeholder={pick('Select Soil Type...', 'ಮಣ್ಣಿನ ವಿಧ ಆಯ್ಕೆಮಾಡಿ...', 'मिट्टी चुनें...')}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.86rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                  {pick('Irrigation Availability', 'ನೀರಾವರಿ ಸೌಲಭ್ಯ', 'सिंचाई उपलब्धता')}
                </label>
                <SearchableSelect
                  options={irrigationOptions}
                  value={formData.irrigationAvailability}
                  onChange={(val) => handleInputChange('irrigationAvailability', val)}
                  placeholder={pick('Select Irrigation...', 'ನೀರಾವರಿ ಆಯ್ಕೆಮಾಡಿ...', 'सिंचाई चुनें...')}
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary btn-lg"
            style={{ width: '100%', marginTop: '0.5rem', fontWeight: 800, padding: '0.85rem' }}
          >
            <UserPlus size={18} />
            <span>{loading ? t('common.loading', pick('Registering...', 'ನೋಂದಾಯಿಸಲಾಗುತ್ತಿದೆ...', 'पंजीकरण हो रहा है...')) : t('auth.registerBtn', pick('Complete Farmer Registration', 'ರೈತರ ನೋಂದಣಿ ಪೂರ್ಣಗೊಳಿಸಿ', 'पंजीकरण पूरा करें'))}</span>
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '1.5rem', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
          {t('auth.alreadyRegistered', 'Already have an account?')}{' '}
          <Link to="/login" style={{ fontWeight: 700, color: 'var(--primary-700)' }}>
            {t('auth.loginHere', 'Sign In Here')}
          </Link>
        </div>
      </div>
    </div>
  );
}
