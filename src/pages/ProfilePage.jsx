import React, { useState, useEffect, useMemo } from 'react';
import { User, MapPin, CheckCircle2, AlertCircle, Save, Compass, ShieldCheck } from 'lucide-react';
import { useI18n, SUPPORTED_LANGUAGES } from '../i18n/I18nContext';
import { useAuth } from '../context/AuthContext';
import { useAppConfig } from '../context/AppConfigContext';
import { useLocationCascade } from '../hooks/useLocationCascade';
import SearchableSelect from '../components/SearchableSelect';

export default function ProfilePage() {
  const { t, language, changeLanguage } = useI18n();
  const { user, isAdmin, updateProfile, loading } = useAuth();
  const { config, reference, detectedLocation, detectingLocation, detectLocation } = useAppConfig();

  const pick = (en, kn, hi) => (language === 'kn' ? kn : language === 'hi' ? hi : en);
  const normalizeLang = (code) => (code === 'kn' || code === 'hi' ? code : 'en');

  const [selectedCountry, setSelectedCountry] = useState(
    () => user?.country_id || 'IN'
  );
  const [selectedState, setSelectedState] = useState(
    () => user?.state_id || user?.state || detectedLocation?.stateId || config.defaultStateId || ''
  );
  const [selectedDistrict, setSelectedDistrict] = useState(
    () => user?.district_id || user?.district || detectedLocation?.districtId || config.defaultDistrictId || ''
  );
  const [selectedTaluk, setSelectedTaluk] = useState(
    () => user?.taluk_id || user?.taluk || ''
  );
  const [selectedVillage, setSelectedVillage] = useState(
    () => user?.village_id || user?.village || ''
  );

  const {
    selectedCountryObj,
    stateOptions,
    districtOptions,
    talukOptions,
    villageOptions,
    rawStates,
    rawDistricts,
    rawTaluks,
    selectedStateObj,
    selectedDistrictObj,
    selectedTalukObj,
    findVillage,
    loadingStates,
    loadingDistricts,
    loadingTaluks,
    loadingVillages,
    errorStates,
    errorDistricts,
    errorTaluks,
    errorVillages,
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

  // Normalize name-based legacy user state/district/taluk fields into canonical IDs once API options load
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
    }
  }, [rawDistricts, selectedDistrict]);

  useEffect(() => {
    if (selectedTaluk && rawTaluks.length > 0) {
      const m = rawTaluks.find(tl => tl.id === selectedTaluk || tl.en.toLowerCase() === String(selectedTaluk).toLowerCase());
      if (m && m.id !== selectedTaluk) setSelectedTaluk(m.id);
    }
  }, [rawTaluks, selectedTaluk]);

  const [formData, setFormData] = useState({
    fullName: user?.fullName || '',
    mobile: user?.mobile || '',
    email: user?.email || '',
    primaryCrop: user?.primary_crop_id || user?.primaryCrop || config.defaultCropId || '',
    secondaryCrop: user?.secondary_crop_id || user?.secondaryCrop || '',
    soilType: user?.soilType || config.defaultSoilType || 'red',
    irrigationAvailability: user?.irrigationAvailability || user?.irrigationSource || 'Irrigated',
    landSize: String(user?.landSize ?? config.defaultLandSize ?? 2.0),
    preferredLanguage: normalizeLang(user?.preferredLanguage || language)
  });

  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Synchronize crop/soil selection to canonical ids when reference list arrives
  useEffect(() => {
    const crops = reference?.crops || [];
    const soils = reference?.soils || [];
    setFormData(prev => {
      const pMatch = crops.find(c => c.id === prev.primaryCrop || c.en.toLowerCase() === String(prev.primaryCrop).toLowerCase());
      const sMatch = crops.find(c => c.id === prev.secondaryCrop || c.en.toLowerCase() === String(prev.secondaryCrop).toLowerCase());
      const soilMatch = soils.find(s => s.id === prev.soilType || (s.nameEn && s.nameEn.toLowerCase() === String(prev.soilType).toLowerCase()));
      const nextPrimary = pMatch ? pMatch.id : (prev.primaryCrop || crops[0]?.id || '');
      const nextSecondary = sMatch ? sMatch.id : prev.secondaryCrop;
      const nextSoil = soilMatch ? soilMatch.id : prev.soilType;
      if (nextPrimary === prev.primaryCrop && nextSecondary === prev.secondaryCrop && nextSoil === prev.soilType) return prev;
      return { ...prev, primaryCrop: nextPrimary, secondaryCrop: nextSecondary, soilType: nextSoil };
    });
  }, [reference?.crops, reference?.soils]);

  // Synchronize from user profile updates only (never overwrite active edits on GPS refresh)
  useEffect(() => {
    if (user) {
      setSelectedCountry(prev => prev || user.country_id || 'IN');
      setSelectedState(prev => prev || user.state_id || user.state || config.defaultStateId);
      setSelectedDistrict(prev => prev || user.district_id || user.district || config.defaultDistrictId);
      setSelectedTaluk(prev => prev || user.taluk_id || user.taluk || '');
      setSelectedVillage(prev => prev || user.village_id || user.village || '');
      setFormData(prev => ({
        ...prev,
        fullName: user.fullName || prev.fullName,
        mobile: user.mobile || prev.mobile,
        email: user.email || '',
        primaryCrop: user.primary_crop_id || user.primaryCrop || prev.primaryCrop,
        secondaryCrop: user.secondary_crop_id || user.secondaryCrop || prev.secondaryCrop,
        soilType: user.soilType || prev.soilType,
        irrigationAvailability: user.irrigationAvailability || user.irrigationSource || prev.irrigationAvailability,
        landSize: user.landSize !== undefined && user.landSize !== null ? String(user.landSize) : prev.landSize,
        preferredLanguage: normalizeLang(user.preferredLanguage || prev.preferredLanguage)
      }));
    }
  }, [user, config.defaultStateId, config.defaultDistrictId]);

  const allCropOptions = useMemo(() => {
    const crops = reference?.crops || [];
    return crops.map(c => ({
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

  const handleStateSelect = (newStateId) => {
    setSelectedState(newStateId);
    setSelectedDistrict('');
    setSelectedTaluk('');
    setSelectedVillage('');
  };

  const handleDistrictSelect = (newDistrictId) => {
    setSelectedDistrict(newDistrictId);
    setSelectedTaluk('');
    setSelectedVillage('');
  };

  const handleTalukSelect = (newTalukId) => {
    setSelectedTaluk(newTalukId);
    setSelectedVillage('');
  };

  const handleVillageSelect = (newVillage) => {
    setSelectedVillage(newVillage);
  };

  const handleDetectMyLocation = async () => {
    const res = await detectLocation();
    if (res.success && res.location) {
      if (res.location.stateId) setSelectedState(res.location.stateId);
      if (res.location.districtId) setSelectedDistrict(res.location.districtId);
      setSelectedTaluk('');
      setSelectedVillage('');
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleLangSelect = (code) => {
    if (code === 'en' || code === 'kn' || code === 'hi') {
      handleInputChange('preferredLanguage', code);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSuccessMsg('');
    setErrorMsg('');

    const villageObj = findVillage(selectedVillage);
    const primaryCropObj = (reference?.crops || []).find(c => c.id === formData.primaryCrop);
    const secondaryCropObj = (reference?.crops || []).find(c => c.id === formData.secondaryCrop);
    const soilObj = (reference?.soils || []).find(s => s.id === formData.soilType);
    const irrObj = (reference?.irrigationAvailability || []).find(i => i.id === formData.irrigationAvailability);

    if (!formData.fullName.trim()) {
      setErrorMsg(pick('Please enter full name.', 'ದಯವಿಟ್ಟು ಪೂರ್ಣ ಹೆಸರನ್ನು ನಮೂದಿಸಿ.', 'कृपया पूरा नाम दर्ज करें।'));
      return;
    }

    if (formData.mobile && !/^\d{10}$/.test(formData.mobile.trim())) {
      setErrorMsg(pick('Please enter a valid 10-digit mobile number.', 'ದಯವಿಟ್ಟು ಮಾನ್ಯವಾದ 10-ಅಂಕಿಯ ಮೊಬೈಲ್ ಸಂಖ್ಯೆಯನ್ನು ನಮೂದಿಸಿ.', 'कृपया मान्य 10-अंकीय मोबाइल नंबर दर्ज करें।'));
      return;
    }

    if (!selectedState || !selectedDistrict) {
      setErrorMsg(pick('Please select State and District.', 'ದಯವಿಟ್ಟು ರಾಜ್ಯ ಮತ್ತು ಜಿಲ್ಲೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ.', 'कृपया राज्य और जिला चुनें।'));
      return;
    }

    let parsedLand;
    if (!isAdmin) {
      parsedLand = parseFloat(formData.landSize);
      if (!Number.isFinite(parsedLand) || parsedLand <= 0 || parsedLand > 1000) {
        setErrorMsg(pick('Please enter a valid land size (0.1 to 1000 acres).', 'ದಯವಿಟ್ಟು ಮಾನ್ಯ ಜಮೀನಿನ ವಿಸ್ತೀರ್ಣ ನಮೂದಿಸಿ (0.1 - 1000 ಎಕರೆ).', 'कृपया मान्य भूमि क्षेत्रफल दर्ज करें (0.1 से 1000 एकड़)।'));
        return;
      }
    }

    const nextLang = normalizeLang(formData.preferredLanguage);
    const basePayload = {
      fullName: formData.fullName.trim(),
      mobile: formData.mobile.trim(),
      email: formData.email ? formData.email.trim().toLowerCase() : '',
      country: selectedCountryObj ? selectedCountryObj.en : (user?.country || 'India'),
      country_id: selectedCountry || 'IN',
      state: selectedStateObj ? selectedStateObj.en : selectedState,
      state_id: selectedStateObj ? selectedStateObj.id : selectedState,
      district: selectedDistrictObj ? selectedDistrictObj.en : selectedDistrict,
      district_id: selectedDistrictObj ? selectedDistrictObj.id : selectedDistrict,
      taluk: selectedTalukObj ? selectedTalukObj.en : selectedTaluk,
      taluk_id: selectedTalukObj ? selectedTalukObj.id : selectedTaluk,
      village: villageObj ? (villageObj.en || selectedVillage) : selectedVillage,
      village_id: selectedVillage,
      preferredLanguage: nextLang
    };

    const payload = isAdmin
      ? basePayload
      : {
          ...basePayload,
          primaryCrop: primaryCropObj ? primaryCropObj.en : formData.primaryCrop,
          primary_crop_id: primaryCropObj ? primaryCropObj.id : formData.primaryCrop,
          secondaryCrop: secondaryCropObj ? secondaryCropObj.en : formData.secondaryCrop,
          secondary_crop_id: secondaryCropObj ? secondaryCropObj.id : formData.secondaryCrop,
          soilType: soilObj ? (soilObj.nameEn || soilObj.id) : formData.soilType,
          irrigationAvailability: formData.irrigationAvailability || 'Irrigated',
          irrigationSource: irrObj ? irrObj.en : (formData.irrigationAvailability || 'Irrigated'),
          landSize: parsedLand
        };

    const res = await updateProfile(payload);
    if (res.success) {
      changeLanguage(nextLang);
      setSuccessMsg(pick('Profile updated successfully!', 'ಪ್ರೊಫೈಲ್ ಯಶಸ್ವಿಯಾಗಿ ನವೀಕರಿಸಲಾಗಿದೆ!', 'प्रोफ़ाइल सफलतापूर्वक अपडेट की गई!'));
    } else {
      setErrorMsg(res.error || pick('Failed to update profile.', 'ಪ್ರೊಫೈಲ್ ಉಳಿಸಲು ಸಾಧ್ಯವಾಗಿಲ್ಲ.', 'प्रोफ़ाइल अपडेट करने में विफल।'));
    }
  };

  return (
    <div className="profile-page" style={{ maxWidth: '720px', margin: '0 auto', paddingBottom: '2.5rem' }}>
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.6rem', display: 'flex', alignItems: 'center', gap: '0.6rem', color: isAdmin ? '#0f172a' : 'var(--primary-900)' }}>
          {isAdmin ? <ShieldCheck size={28} style={{ color: '#d97706' }} /> : <User size={28} className="text-emerald-700" />}
          <span>
            {isAdmin
              ? pick('Administrator Profile & Jurisdiction', 'ಆಡಳಿತ ಪ್ರೊಫೈಲ್ ಮತ್ತು ವ್ಯಾಪ್ತಿ', 'प्रशासक प्रोफ़ाइल एवं क्षेत्र')
              : t('profile.title', 'Farmer Profile & Preferences')}
          </span>
        </h1>
        <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', margin: '0.35rem 0 0' }}>
          {isAdmin
            ? pick('Manage administrator contact details, operations jurisdiction, and console language', 'ಆಡಳಿತಾಧಿಕಾರಿ ಸಂಪರ್ಕ ವಿವರಗಳು, ಕಾರ್ಯಾಚರಣೆ ವ್ಯಾಪ್ತಿ ಮತ್ತು ಭಾಷೆಯನ್ನು ನಿರ್ವಹಿಸಿ', 'प्रशासक संपर्क विवरण, संचालन क्षेत्र और कंसोल भाषा प्रबंधित करें')
            : t('profile.subtitle', 'Manage your farmland records, primary crops, and language preference')}
        </p>
      </div>

      {successMsg && (
        <div className="alert-bar alert-bar-green" style={{ padding: '0.75rem 1rem', fontSize: '0.88rem', marginBottom: '1.25rem', borderRadius: 'var(--radius-md)' }}>
          <CheckCircle2 size={18} style={{ flexShrink: 0 }} />
          <div>{successMsg}</div>
        </div>
      )}

      {errorMsg && (
        <div className="alert-bar alert-bar-red" style={{ padding: '0.75rem 1rem', fontSize: '0.88rem', marginBottom: '1.25rem', borderRadius: 'var(--radius-md)' }}>
          <AlertCircle size={18} style={{ flexShrink: 0 }} />
          <div>{errorMsg}</div>
        </div>
      )}

      <div className="card" style={{ borderRadius: 'var(--radius-xl)', padding: '2rem 1.75rem', boxShadow: 'var(--shadow-md)' }}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.6rem' }}>
          {/* Section 1: Personal Info */}
          <div>
            <h3 style={{ fontSize: '1.05rem', color: 'var(--primary-900)', borderBottom: '1.5px solid var(--border-subtle)', paddingBottom: '0.5rem', marginBottom: '1rem', fontWeight: 700 }}>
              1. {t('profile.personalInfo', 'Personal Information')}
            </h3>

            <div className="grid-2" style={{ gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.86rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                  {t('auth.fullName', pick('Full Name', 'ಪೂರ್ಣ ಹೆಸರು', 'पूरा नाम'))} *
                </label>
                <input
                  type="text"
                  value={formData.fullName}
                  onChange={(e) => handleInputChange('fullName', e.target.value)}
                  style={{ width: '100%', padding: '0.65rem 0.85rem' }}
                  required
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.86rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                  {t('auth.mobileNumber', pick('Mobile Number', 'ಮೊಬೈಲ್ ಸಂಖ್ಯೆ', 'मोबाइल नंबर'))}
                </label>
                <input
                  type="tel"
                  value={formData.mobile}
                  onChange={(e) => handleInputChange('mobile', e.target.value.replace(/\D/g, '').slice(0, 10))}
                  maxLength={10}
                  style={{ width: '100%', padding: '0.65rem 0.85rem' }}
                />
              </div>
            </div>

            <div style={{ marginTop: '0.85rem' }}>
              <label style={{ display: 'block', fontSize: '0.86rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                {t('auth.emailAddress', pick('Email Address', 'ಇಮೇಲ್ ವಿಳಾಸ', 'ईमेल पता'))} ({pick('Optional', 'ಐಚ್ಛಿಕ', 'वैकल्पिक')})
              </label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => handleInputChange('email', e.target.value)}
                style={{ width: '100%', padding: '0.65rem 0.85rem' }}
                placeholder="name@example.com"
              />
            </div>
          </div>

          {/* Section 2: Farmland Location (Farmer) / Operations Jurisdiction (Admin) */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', borderBottom: '1.5px solid var(--border-subtle)', paddingBottom: '0.5rem', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1.05rem', color: isAdmin ? '#0f172a' : 'var(--primary-900)', margin: 0, fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <MapPin size={18} className={isAdmin ? 'text-amber-600' : 'text-emerald-700'} />
                <span>
                  2. {isAdmin
                    ? pick('Operations Jurisdiction', 'ಕಾರ್ಯಾಚರಣೆ ವ್ಯಾಪ್ತಿ', 'संचालन क्षेत्राधिकार')
                    : t('profile.farmLocation', pick('Farmland Location', 'ಕೃಷಿ ಭೂಮಿಯ ಸ್ಥಳ', 'खेत का स्थान'))}
                </span>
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

            <div className="grid-2" style={{ gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.86rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                  {t('common.state', pick('State', 'ರಾಜ್ಯ', 'राज्य'))} *
                </label>
                <SearchableSelect
                  options={stateOptions}
                  value={selectedState}
                  onChange={handleStateSelect}
                  placeholder={pick('Select State...', 'ರಾಜ್ಯ ಆಯ್ಕೆಮಾಡಿ...', 'राज्य चुनें...')}
                  loading={loadingStates}
                  loadingText={pick('Loading states...', 'ರಾಜ್ಯಗಳನ್ನು ಲೋಡ್ ಮಾಡುತ್ತಿದೆ...', 'राज्य लोड हो रहे हैं...')}
                  error={errorStates ? pick('Failed to load states.', 'ರಾಜ್ಯಗಳನ್ನು ಲೋಡ್ ಮಾಡಲು ವಿಫಲವಾಗಿದೆ.', 'राज्य लोड करने में विफल।') : ''}
                  onRetry={retryStates}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.86rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                  {t('common.district', pick('District', 'ಜಿಲ್ಲೆ', 'जिला'))} *
                </label>
                <SearchableSelect
                  options={districtOptions}
                  value={selectedDistrict}
                  onChange={handleDistrictSelect}
                  placeholder={pick('Select District...', 'ಜಿಲ್ಲೆ ಆಯ್ಕೆಮಾಡಿ...', 'जिला चुनें...')}
                  disabled={!selectedState}
                  disabledMessage={pick('Select State first', 'ಮೊದಲು ರಾಜ್ಯವನ್ನು ಆಯ್ಕೆಮಾಡಿ', 'पहले राज्य चुनें')}
                  allowCustom={selectedCountry !== 'IN'}
                  loading={loadingDistricts}
                  loadingText={pick('Loading districts...', 'ಜಿಲ್ಲೆಗಳನ್ನು ಲೋಡ್ ಮಾಡುತ್ತಿದೆ...', 'जिले लोड हो रहे हैं...')}
                  error={errorDistricts ? pick('Failed to load districts.', 'ಜಿಲ್ಲೆಗಳನ್ನು ಲೋಡ್ ಮಾಡಲು ವಿಫಲವಾಗಿದೆ.', 'जिले लोड करने में विफल।') : ''}
                  onRetry={retryDistricts}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.86rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                  {t('common.taluk', pick('Taluk', 'ತಾಲ್ಲೂಕು', 'तहसील'))}
                </label>
                <SearchableSelect
                  options={talukOptions}
                  value={selectedTaluk}
                  onChange={handleTalukSelect}
                  placeholder={pick('Select Taluk...', 'ತಾಲ್ಲೂಕು ಆಯ್ಕೆಮಾಡಿ...', 'तहसील चुनें...')}
                  disabled={!selectedDistrict}
                  disabledMessage={pick('Select District first', 'ಮೊದಲು ಜಿಲ್ಲೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ', 'पहले जिला चुनें')}
                  allowCustom={selectedCountry !== 'IN'}
                  loading={loadingTaluks}
                  loadingText={pick('Loading taluks...', 'ತಾಲ್ಲೂಕುಗಳನ್ನು ಲೋಡ್ ಮಾಡುತ್ತಿದೆ...', 'तहसील लोड हो रही हैं...')}
                  error={errorTaluks ? pick('Failed to load taluks.', 'ತಾಲ್ಲೂಕುಗಳನ್ನು ಲೋಡ್ ಮಾಡಲು ವಿಫಲವಾಗಿದೆ.', 'तहसील लोड करने में विफल।') : ''}
                  onRetry={retryTaluks}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.86rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                  {t('common.village', pick('Village', 'ಗ್ರಾಮ', 'गाँव'))}
                </label>
                <SearchableSelect
                  options={villageOptions}
                  value={selectedVillage}
                  onChange={handleVillageSelect}
                  placeholder={pick('Search or type Village...', 'ಗ್ರಾಮ ಹುಡುಕಿ ಅಥವಾ ಬರೆಯಿರಿ...', 'गाँव खोजें या लिखें...')}
                  allowCustom={true}
                  disabled={selectedCountry === 'IN' ? !selectedTaluk : !selectedDistrict}
                  disabledMessage={selectedCountry === 'IN' ? pick('Select Taluk first', 'ಮೊದಲು ತಾಲ್ಲೂಕನ್ನು ಆಯ್ಕೆಮಾಡಿ', 'पहले तहसील चुनें') : pick('Select District/City first', 'ಮೊದಲು ಜಿಲ್ಲೆ/ನಗರ ಆಯ್ಕೆಮಾಡಿ', 'पहले जिला/शहर चुनें')}
                  loading={loadingVillages}
                  loadingText={pick('Loading villages...', 'ಗ್ರಾಮಗಳನ್ನು ಲೋಡ್ ಮಾಡುತ್ತಿದೆ...', 'गाँव लोड हो रहे हैं...')}
                  error={errorVillages ? pick('Failed to load villages.', 'ಗ್ರಾಮಗಳನ್ನು ಲೋಡ್ ಮಾಡಲು ವಿಫಲವಾಗಿದೆ.', 'गाँव लोड करने में विफल।') : ''}
                  onRetry={retryVillages}
                />
              </div>
            </div>
          </div>

          {/* Section 3: Cropping & Acreage (Farmer only) + Preferred Language */}
          <div>
            <h3 style={{ fontSize: '1.05rem', color: isAdmin ? '#0f172a' : 'var(--primary-900)', borderBottom: '1.5px solid var(--border-subtle)', paddingBottom: '0.5rem', marginBottom: '1rem', fontWeight: 700 }}>
              3. {isAdmin
                ? pick('Console Language Preference', 'ಕನ್ಸೋಲ್ ಭಾಷೆಯ ಆದ್ಯತೆ', 'कंसोल भाषा प्राथमिकता')
                : t('profile.cropland', pick('Crops, Acreage & Language', 'ಬೆಳೆ, ವಿಸ್ತೀರ್ಣ ಮತ್ತು ಭಾಷೆ', 'फसल, क्षेत्रफल और भाषा'))}
            </h3>

            <div className="grid-2" style={{ gap: '1rem' }}>
              {!isAdmin && (
                <>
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

                  <div>
                    <label style={{ display: 'block', fontSize: '0.86rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                      {t('common.landSize', pick('Land Size', 'ಜಮೀನಿನ ವಿಸ್ತೀರ್ಣ', 'भूमि का आकार'))} *
                    </label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <input
                        type="number"
                        step="0.1"
                        min="0.1"
                        max="1000"
                        value={formData.landSize}
                        onChange={(e) => handleInputChange('landSize', e.target.value)}
                        style={{ flex: 1, padding: '0.65rem 0.85rem' }}
                        required
                      />
                      <span
                        style={{
                          background: '#f0fdf4',
                          border: '1px solid var(--primary-300)',
                          color: 'var(--primary-900)',
                          padding: '0.65rem 0.9rem',
                          borderRadius: 'var(--radius-md)',
                          fontWeight: 700,
                          fontSize: '0.88rem',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        {pick('Acre', 'ಎಕರೆ', 'एकड़')}
                      </span>
                    </div>
                  </div>
                </>
              )}

              <div>
                <label style={{ display: 'block', fontSize: '0.86rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                  {t('auth.preferredLanguage', pick('Preferred Language', 'ಆದ್ಯತೆಯ ಭಾಷೆ', 'पसंदीदा भाषा'))} *
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem' }}>
                  {SUPPORTED_LANGUAGES.map(langItem => {
                    const isSelected = formData.preferredLanguage === langItem.code;
                    return (
                      <button
                        key={langItem.code}
                        type="button"
                        onClick={() => handleLangSelect(langItem.code)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '0.4rem',
                          padding: '0.65rem 0.5rem',
                          background: isSelected ? 'var(--primary-700)' : '#ffffff',
                          color: isSelected ? '#ffffff' : 'var(--text-main)',
                          border: isSelected ? '2px solid var(--primary-800)' : '1.5px solid var(--border-subtle)',
                          borderRadius: 'var(--radius-md)',
                          fontWeight: 700,
                          fontSize: '0.9rem',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        <span>{langItem.nativeLabel}</span>
                        {isSelected && <CheckCircle2 size={16} />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary btn-lg"
            style={{ width: '100%', marginTop: '0.5rem', fontWeight: 800, padding: '0.85rem' }}
          >
            <Save size={18} />
            <span>{loading ? t('common.loading', pick('Saving...', 'ಉಳಿಸಲಾಗುತ್ತಿದೆ...', 'सहेजा जा रहा है...')) : t('common.save', pick('Save Changes', 'ಬದಲಾವಣೆಗಳನ್ನು ಉಳಿಸಿ', 'परिवर्तन सहेजें'))}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
