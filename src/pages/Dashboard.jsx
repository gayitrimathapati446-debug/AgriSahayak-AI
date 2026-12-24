import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Sprout,
  FlaskConical,
  Camera,
  Droplets,
  TrendingUp,
  Landmark,
  Bot,
  Mic,
  CloudSun,
  Sun,
  CloudRain,
  CloudLightning,
  Cloud,
  Wind,
  Thermometer,
  MapPin,
  Calendar,
  RefreshCw,
  ArrowRight,
  User,
  AlertCircle,
  Layers,
  Sparkles,
  ExternalLink
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useAuth } from '../context/AuthContext';
import { useAppConfig } from '../context/AppConfigContext';
import { useLocationCascade } from '../hooks/useLocationCascade';
import { useNotifications } from '../context/NotificationsContext';
import { apiFetch, safeReadJson, readApiPayload } from '../utils/apiClient';
import AlertBanner from '../components/AlertBanner';
import { formatBilingual, getBilingualName } from '../utils/bilingual';


// Helper to pick weather icon based on condition string/code
function getWeatherIconComponent(conditionStr, iconName) {
  const str = String(iconName || conditionStr || '').toLowerCase();
  if (str.includes('rain') || str.includes('drizzle') || str.includes('shower')) return CloudRain;
  if (str.includes('thunder') || str.includes('lightning') || str.includes('storm')) return CloudLightning;
  if (str.includes('cloud') || str.includes('overcast')) return str.includes('partly') || str.includes('sun') ? CloudSun : Cloud;
  if (str.includes('wind')) return Wind;
  if (str.includes('clear') || str.includes('sun')) return Sun;
  return CloudSun;
}

export default function Dashboard() {
  const { t, language, changeLanguage } = useI18n();
  const { user, token, isAuthenticated, isAdmin } = useAuth();
  const { config, detectedLocation, detectingLocation, detectLocation } = useAppConfig();
  const { syncIrrigationAlert, activeIrrigationAlert, dismissAlert } = useNotifications();

  const [weatherData, setWeatherData] = useState(null);
  const [weatherLoading, setWeatherLoading] = useState(true);
  const [weatherError, setWeatherError] = useState(false);
  const [lastUpdatedTime, setLastUpdatedTime] = useState('');
  const [dbLatestSoil, setDbLatestSoil] = useState(null);
  const [gpsPinnedCoords, setGpsPinnedCoords] = useState(null);
  const weatherAbortRef = useRef(null);
  const lastWeatherFetchRef = useRef(0);

  // Farmer Profile & Authentication State
  const isGuest = !isAuthenticated || !user?.fullName;
  const farmerName = user?.fullName || (language === 'kn' ? 'ಅತಿಥಿ ರೈತರು' : language === 'hi' ? 'अतिथि किसान' : 'Guest Farmer');

  // Dynamic State & District: manual override -> user profile -> GPS detected -> live config default
  const [districtOverride, setDistrictOverride] = useState(null);
  const [activeDistrict, setActiveDistrict] = useState(() => {
    try {
      return user?.district || detectedLocation?.district || localStorage.getItem('agrisahayak_user_district') || config.defaultDistrict;
    } catch {
      return user?.district || detectedLocation?.district || config.defaultDistrict;
    }
  });

  useEffect(() => {
    if (!districtOverride) {
      if (user?.district) {
        setActiveDistrict(user.district);
      } else if (detectedLocation?.district) {
        setActiveDistrict(detectedLocation.district);
      } else if (config.defaultDistrict) {
        setActiveDistrict(prev => prev || config.defaultDistrict);
      }
    }
  }, [user?.district, detectedLocation?.district, config.defaultDistrict, districtOverride]);

  const userDistrict = districtOverride || user?.district || activeDistrict || config.defaultDistrict;
  const userState = user?.state || detectedLocation?.state || config.defaultState;
  const activeStateId = user?.state_id || detectedLocation?.stateId || config.defaultStateId || userState;

  const { stateOptions, districtOptions, rawStates, rawDistricts } = useLocationCascade({
    stateId: activeStateId,
    districtId: '',
    talukId: '',
    language
  });

  const handleDistrictChange = (newDist) => {
    setGpsPinnedCoords(null);
    setDistrictOverride(newDist);
    setActiveDistrict(newDist);
    try {
      localStorage.setItem('agrisahayak_user_district', newDist);
    } catch {}
  };

  const handleDetectGps = async () => {
    const res = await detectLocation();
    if (res.success && res.location) {
      if (res.location.latitude != null && res.location.longitude != null) {
        setGpsPinnedCoords({ lat: res.location.latitude, lon: res.location.longitude });
      }
      if (res.location.district) {
        setDistrictOverride(res.location.district);
        setActiveDistrict(res.location.district);
        try {
          localStorage.setItem('agrisahayak_user_district', res.location.district);
        } catch {}
      }
    }
  };

  const userTaluk = districtOverride ? '' : (user?.taluk || '');
  const userVillage = districtOverride ? '' : (user?.village || '');

  const stateObj = rawStates.find(s => s.id === activeStateId || s.en.toLowerCase() === String(userState).toLowerCase());
  const districtObj = rawDistricts.find(d => d.en.toLowerCase() === String(userDistrict).toLowerCase() || d.id === userDistrict);

  const villageName = userVillage;
  const talukName = userTaluk;
  const districtName = districtObj?.en || userDistrict;
  const stateName = stateObj?.en || userState;

  const villageDisplay = userVillage ? getBilingualName(userVillage, language) : '';
  const talukDisplay = talukName ? getBilingualName(talukName, language) : '';
  const districtDisplay = districtObj ? formatBilingual(districtObj.en, districtObj.kn, language) : districtName;
  const stateDisplay = stateObj ? formatBilingual(stateObj.en, stateObj.kn, language) : stateName;

  // Hierarchical location string
  const locationSimple = villageName ? `${villageName}, ${talukName}, ${districtName}, ${stateName}` : `${districtName}, ${stateName}`;
  const locationBilingual = villageDisplay ? `${villageDisplay}, ${talukDisplay}, ${districtDisplay}, ${stateDisplay}` : `${districtDisplay}, ${stateDisplay}`;
  const locationHierarchy = locationBilingual;

  // Hydrate latest soil test from DB when authenticated
  useEffect(() => {
    if (!token) {
      setDbLatestSoil(null);
      return;
    }
    const controller = new AbortController();
    apiFetch('/api/soil/latest', {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal
    })
      .then(r => (r.ok ? safeReadJson(r) : null))
      .then(data => {
        if (data?.success && data.latest) setDbLatestSoil(data.latest);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [token]);

  // Current Date formatted in English, Kannada, or Hindi
  const getFormattedDate = () => {
    const now = new Date();
    if (language === 'kn') {
      const monthsKn = ['ಜನವರಿ', 'ಫೆಬ್ರವರಿ', 'ಮಾರ್ಚ್', 'ಏಪ್ರಿಲ್', 'ಮೇ', 'ಜೂನ್', 'ಜುಲೈ', 'ಆಗಸ್ಟ್', 'ಸೆಪ್ಟೆಂಬರ್', 'ಅಕ್ಟೋಬರ್', 'ನವೆಂಬರ್', 'ಡಿಸೆಂಬರ್'];
      const daysKn = ['ಭಾನುವಾರ', 'ಸೋಮವಾರ', 'ಮಂಗಳವಾರ', 'ಬುಧವಾರ', 'ಗುರುವಾರ', 'ಶುಕ್ರವಾರ', 'ಶನಿವಾರ'];
      return `${daysKn[now.getDay()]}, ${now.getDate()} ${monthsKn[now.getMonth()]} ${now.getFullYear()}`;
    }
    if (language === 'hi') {
      return now.toLocaleDateString('hi-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    }
    return now.toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  };

  // Live Weather API Integration (uses exact GPS lat/lon when active location matches detected GPS)
  const loadLiveWeather = async (forceRefresh = false) => {
    if (weatherAbortRef.current) weatherAbortRef.current.abort();
    const controller = new AbortController();
    weatherAbortRef.current = controller;

    setWeatherLoading(true);
    setWeatherError(false);
    try {
      const qs = new URLSearchParams();
      if (userDistrict) qs.set('district', userDistrict);
      if (userState) qs.set('state', userState);
      if (userTaluk) qs.set('taluk', userTaluk);
      if (userVillage) qs.set('village', userVillage);

      const gpsMatchesActive = Boolean(
        gpsPinnedCoords ||
        (
          !districtOverride &&
          detectedLocation?.latitude != null &&
          detectedLocation?.longitude != null &&
          (!detectedLocation.district || String(detectedLocation.district).toLowerCase() === String(userDistrict).toLowerCase())
        )
      );
      if (gpsMatchesActive) {
        const coords = gpsPinnedCoords || { lat: detectedLocation.latitude, lon: detectedLocation.longitude };
        qs.set('lat', String(coords.lat));
        qs.set('lon', String(coords.lon));
      }
      if (forceRefresh) {
        qs.set('refresh', '1');
      }

      const res = await apiFetch(
        `/api/weather/current?${qs.toString()}`,
        { signal: controller.signal }
      );
      const parsed = await readApiPayload(res, 'Weather API request failed');
      if (!parsed.ok) throw new Error(parsed.error);
      const data = parsed.data;

      if (data && data.success) {
        lastWeatherFetchRef.current = Date.now();
        setWeatherData(data);
        const now = new Date();
        const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        setLastUpdatedTime(timeStr);
      } else {
        throw new Error(data?.message || 'Failed to fetch weather');
      }
    } catch (err) {
      if (err?.name === 'AbortError') return;
      console.error('Dashboard weather load error:', err);
      setWeatherError(true);
    } finally {
      if (weatherAbortRef.current === controller) {
        setWeatherLoading(false);
      }
    }
  };

  useEffect(() => {
    loadLiveWeather(false);

    const timerId = setInterval(() => {
      loadLiveWeather(true);
    }, 3 * 60 * 1000);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastWeatherFetchRef.current > 60 * 1000) {
        loadLiveWeather(true);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearInterval(timerId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (weatherAbortRef.current) weatherAbortRef.current.abort();
    };
  }, [userDistrict, userState, userTaluk, userVillage, detectedLocation?.latitude, detectedLocation?.longitude, gpsPinnedCoords]);

  // Synchronize live weather & crop with Irrigation Recommendations & Alerts
  useEffect(() => {
    if (!weatherData?.current) return;
    const controller = new AbortController();
    const rainNext48h = (weatherData.daily?.[0]?.rainSum || 0) + (weatherData.daily?.[1]?.rainSum || 0);
    const crop = user?.primaryCrop || config.defaultCrop || 'Rice';
    const soilType = dbLatestSoil?.soilType || user?.soilType || config.defaultSoilType || 'Red Soil';

    let savedSoilMoisture = dbLatestSoil?.soilMoisture ?? null;
    if (savedSoilMoisture == null) {
      try {
        const st = localStorage.getItem('agrisahayak_soil_test');
        if (st) {
          const parsed = JSON.parse(st);
          if (parsed.moisture != null || parsed.soilMoisture != null) {
            savedSoilMoisture = parsed.soilMoisture ?? parsed.moisture;
          }
        }
      } catch {}
    }

    const payload = {
      crop,
      stage: 'mid',
      soilType,
      district: userDistrict,
      state: userState,
      taluk: userTaluk,
      village: userVillage,
      currentTemp: weatherData.current.temperature ?? null,
      humidity: weatherData.current.humidity ?? null,
      rainForecast48h: Math.round(rainNext48h * 10) / 10,
      soilMoisture: savedSoilMoisture
    };

    apiFetch('/api/irrigation/calculate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify(payload)
    })
      .then(res => (res.ok ? safeReadJson(res) : null))
      .then(resData => {
        if (resData?.success && resData.advisory) {
          syncIrrigationAlert(resData.advisory, payload);
        }
      })
      .catch(err => {
        if (err?.name !== 'AbortError') {
          console.warn('Dashboard irrigation alert sync background notice:', err);
        }
      });

    return () => controller.abort();
  }, [weatherData, user?.primaryCrop, user?.soilType, userDistrict, userState, userTaluk, userVillage, dbLatestSoil, config.defaultCrop, config.defaultSoilType, syncIrrigationAlert]);


  // Current Weather Condition display (EN / KN / HI)
  const currentConditionText = weatherData?.current
    ? (language === 'kn'
      ? (weatherData.current.conditionKn || weatherData.current.condition)
      : language === 'hi'
      ? (weatherData.current.conditionHi || weatherData.current.condition)
      : weatherData.current.condition)
    : weatherData?.isLive === false
      ? (language === 'kn' ? 'ಹವಾಮಾನ ಡೇಟಾ ಲಭ್ಯವಿಲ್ಲ' : language === 'hi' ? 'मौसम डेटा अनुपलब्ध है' : 'Live Weather Unavailable')
      : (language === 'kn' ? 'ಲೈವ್ ಹವಾಮಾನ ಪಡೆಯಲಾಗುತ್ತಿದೆ...' : language === 'hi' ? 'लाइव मौसम प्राप्त किया जा रहा है...' : 'Loading live weather...');

  const CurrentIconComp = getWeatherIconComponent(weatherData?.current?.condition, weatherData?.current?.icon);

  // 8 Agricultural Services Cards
  const farmServices = [
    {
      id: 'crop-recommendation',
      title: formatBilingual('Crop Recommendation', 'ಬೆಳೆ ಶಿಫಾರಸು', language, 'फसल सिफारिश'),
      desc: language === 'kn'
        ? 'ಮಣ್ಣು, ಸ್ಥಳ, ಋತು ಮತ್ತು ಹವಾಮಾನದ ಆಧಾರದ ಮೇಲೆ ಸೂಕ್ತ ಬೆಳೆಗಳನ್ನು ಪಡೆಯಿರಿ.'
        : language === 'hi'
        ? 'मिट्टी, स्थान, मौसम और जलवायु के आधार पर उपयुक्त फसलों की सिफारिश पाएं।'
        : 'Get crop recommendations based on soil, location, season and weather.',
      icon: Sprout,
      to: '/crop-recommendation',
      color: '#15803d',
      bgLight: '#f0fdf4',
      badge: 'AI Powered'
    },
    {
      id: 'growth-prediction',
      title: formatBilingual('Crop Growth Stage Prediction', 'ಬೆಳೆ ಬೆಳವಣಿಗೆ ಹಂತ ಮುನ್ಸೂಚನೆ', language, 'फसल वृद्धि चरण पूर्वानुमान'),
      desc: language === 'kn'
        ? 'ಬಿತ್ತನೆ ದಿನಾಂಕ, ನಾಸಾ ಹವಾಮಾನ ಮತ್ತು GDD ಆಧಾರದ ಮೇಲೆ ಬೆಳೆಯ ಪ್ರಸ್ತುತ ಹಂತ ಮತ್ತು ಕೊಯ್ಲು ಅಂದಾಜಿಸಿ.'
        : language === 'hi'
        ? 'बुवाई की तारीख, NASA मौसम और GDD द्वारा वर्तमान फसल चरण व कटाई समय जानें।'
        : 'Predict real crop growth stage, next stage transition, and harvest window using GDD & weather.',
      icon: Layers,
      to: '/crop-growth-prediction',
      color: '#059669',
      bgLight: '#ecfdf5',
      badge: 'ML & GDD'
    },
    {
      id: 'soil-test',
      title: formatBilingual('Soil Test & Health', 'ಮಣ್ಣು ಪರೀಕ್ಷೆ ಮತ್ತು ಆರೋಗ್ಯ', language, 'मिट्टी जांच व स्वास्थ्य'),
      desc: language === 'kn'
        ? 'ಮಣ್ಣಿನ ಪೋಷಕಾಂಶಗಳನ್ನು ವಿಶ್ಲೇಷಿಸಿ ಮಣ್ಣಿನ ಸ್ಥಿತಿಯನ್ನು ಅರ್ಥಮಾಡಿಕೊಳ್ಳಿ.'
        : language === 'hi'
        ? 'मिट्टी के पोषक तत्वों (NPK, pH) का विश्लेषण करें और उर्वरता सुधारें।'
        : 'Analyze soil parameters and understand your soil condition.',
      icon: FlaskConical,
      to: '/soil-test',
      color: '#0284c7',
      bgLight: '#f0f9ff',
      badge: 'NPK & pH'
    },
    {
      id: 'soil-camera',
      title: formatBilingual('Soil Camera AI', 'ಮಣ್ಣು ಕ್ಯಾಮೆರಾ', language, 'मृदा कैमरा AI'),
      desc: language === 'kn'
        ? 'ಮಣ್ಣಿನ ಬಣ್ಣ ಮತ್ತು ರಚನೆಯ ತ್ವರಿತ ದೃಶ್ಯ ವಿಶ್ಲೇಷಣೆ ಪಡೆಯಿರಿ.'
        : language === 'hi'
        ? 'रंग और बनावट की तुरंत जांच के लिए मिट्टी की फोटो अपलोड करें।'
        : 'Upload or capture a soil image for visual spectrum analysis assistance.',
      icon: Camera,
      to: '/soil-camera',
      color: '#b45309',
      bgLight: '#fefce8',
      badge: 'Vision AI'
    },
    {
      id: 'irrigation',
      title: formatBilingual('Smart Irrigation', 'ಸ್ಮಾರ್ಟ್ ನೀರಾವರಿ', language, 'स्मार्ट सिंचाई'),
      desc: language === 'kn'
        ? 'ಬೆಳೆ, ಮಣ್ಣು ಮತ್ತು ಮಳೆ ಮುನ್ಸೂಚನೆಯ ಆಧಾರದ ಮೇಲೆ ನೀರಾವರಿ ಮಾರ್ಗದರ್ಶನ.'
        : language === 'hi'
        ? 'फसल, मिट्टी और बारिश के पूर्वानुमान के अनुसार सटीक सिंचाई सलाह पाएं।'
        : 'Get irrigation guidance based on crop, soil and weather conditions.',
      icon: Droplets,
      to: '/irrigation',
      color: '#0369a1',
      bgLight: '#eff6ff',
      badge: 'Weather Smart'
    },
    {
      id: 'market-prices',
      title: formatBilingual('APMC Market Prices', 'ಎಪಿಎಂಸಿ ಮಾರುಕಟ್ಟೆ ದರಗಳು', language, 'APMC मंडी भाव'),
      desc: language === 'kn'
        ? 'ಲಭ್ಯವಿರುವ ಮಾರುಕಟ್ಟೆ ಮತ್ತು ಮಂಡಿ ಬೆಲೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.'
        : language === 'hi'
        ? 'नजदीकी कृषि मंडियों के लाइव भाव, MSP और रुझान देखें।'
        : 'Check available agricultural market and mandi prices.',
      icon: TrendingUp,
      to: '/market-prices',
      color: '#166534',
      bgLight: '#f0fdf4',
      badge: 'APMC Live'
    },
    {
      id: 'schemes',
      title: formatBilingual('Government Schemes', 'ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು', language, 'सरकारी योजनाएं'),
      desc: language === 'kn'
        ? 'ಕೃಷಿ ಸಂಬಂಧಿತ ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು ಮತ್ತು ಸೌಲಭ್ಯಗಳನ್ನು ತಿಳಿಯಿರಿ.'
        : language === 'hi'
        ? 'कृषि संबंधित सरकारी सब्सिडी, बीमा और कल्याणकारी योजनाएं देखें।'
        : 'Explore agriculture-related government schemes and benefits.',
      icon: Landmark,
      to: '/schemes',
      color: '#7c2d12',
      bgLight: '#fff7ed',
      badge: 'Direct Benefit'
    },
    {
      id: 'ai-assistant',
      title: formatBilingual('AI Agricultural Assistant', 'ಕೃಷಿ AI ಸಹಾಯಕ', language, 'AI कृषि सहायक'),
      desc: language === 'kn'
        ? 'ಕೃಷಿ ಸಂಬಂಧಿತ ಪ್ರಶ್ನೆಗಳನ್ನು ಕೇಳಿ ತಜ್ಞ ಸಲಹೆ ಪಡೆಯಿರಿ.'
        : language === 'hi'
        ? 'खेती से जुड़े कोई भी प्रश्न पूछें और तुरंत वैज्ञानिक सलाह प्राप्त करें।'
        : 'Ask agriculture-related questions and get AI assistance.',
      icon: Bot,
      to: '/ai-assistant',
      color: '#4338ca',
      bgLight: '#eef2ff',
      badge: '24/7 AI'
    },
    {
      id: 'voice-assistant',
      title: formatBilingual('Voice Assistant', 'ಧ್ವನಿ ಸಹಾಯಕ', language, 'वॉइस असिस्टेंट'),
      desc: language === 'kn'
        ? 'ಧ್ವನಿ ಆಜ್ಞೆಗಳ ಮೂಲಕ ಕೃಷಿ ಸಹಾಯಕರೊಂದಿಗೆ ಮಾತನಾಡಿ.'
        : language === 'hi'
        ? 'आवाज़ से कृषि सहायक से अपनी भाषा में बात करें।'
        : 'Interact with the agricultural assistant using voice.',
      icon: Mic,
      to: '/voice-assistant',
      color: '#0d9488',
      bgLight: '#f0fdfa',
      badge: 'Voice Guided'
    }
  ];

  // Farm Summary values - Read actual user profile or indicate setup required
  const hasFarmProfile = Boolean(user?.primaryCrop || user?.landSize);
  const primaryCropFormatted = user?.primaryCrop
    ? getBilingualName(user.primaryCrop, language)
    : formatBilingual('Not Configured', 'ಹೊಂದಿಸಲಾಗಿಲ್ಲ', language, 'कॉन्फ़िगर नहीं है');
  const secondaryCropFormatted = user?.secondaryCrop ? getBilingualName(user.secondaryCrop, language) : null;
  const landSizeFormatted = user?.landSize
    ? `${user.landSize} ${formatBilingual('Acres', 'ಎಕರೆ', language, 'एकड़')}`
    : formatBilingual('Not Specified', 'ನಮೂದಿಸಿಲ್ಲ', language, 'निर्दिष्ट नहीं');
  const irrigationSource = user?.irrigationSource
    ? getBilingualName(user.irrigationSource, language)
    : formatBilingual('Not Specified', 'ನಮೂದಿಸಿಲ್ಲ', language, 'निर्दिष्ट नहीं');
  const soilType = user?.soilType
    ? getBilingualName(user.soilType, language)
    : formatBilingual('Not Specified', 'ನಮೂದಿಸಿಲ್ಲ', language, 'निर्दिष्ट नहीं');
  // Dynamic Agricultural Season from live server config
  const seasonObj = config?.currentSeasonLabels;
  const seasonEn = seasonObj?.en || config?.currentSeason || 'Kharif';
  const currentSeason = language === 'kn'
    ? (seasonObj?.kn || seasonEn)
    : language === 'hi'
      ? (seasonObj?.hi || seasonEn)
      : seasonEn;

  return (
    <div className="farmer-dashboard-container" style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem', maxWidth: '1240px', margin: '0 auto', width: '100%' }}>
      
      {/* ========================================================================= */}
      {/* 1. TOP WELCOME & LOCATION HEADER                                          */}
      {/* ========================================================================= */}
      <div
        className="card farmer-welcome-banner"
        style={{
          background: 'linear-gradient(135deg, #092c15 0%, #15803d 60%, #166534 100%)',
          color: '#ffffff',
          borderRadius: 'var(--radius-xl)',
          padding: '1.75rem 2rem',
          position: 'relative',
          overflow: 'hidden',
          boxShadow: 'var(--shadow-lg)'
        }}
      >
        <div style={{ position: 'relative', zIndex: 2, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1.25rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.4rem' }}>
              <span className="badge" style={{ background: 'rgba(255,255,255,0.2)', color: '#ffffff', border: '1px solid rgba(255,255,255,0.3)', fontSize: '0.78rem', letterSpacing: '0.04em' }}>
                🌱 {config?.appName || t('app.title', 'AgriSahayak AI')}
              </span>
              <span style={{ fontSize: '0.82rem', color: '#bbf7d0', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <Calendar size={14} />
                {getFormattedDate()}
              </span>
            </div>

            <h1 style={{ fontSize: '2rem', fontWeight: 800, color: '#ffffff', margin: '0.15rem 0 0.35rem', lineHeight: 1.2 }}>
              {t('dashboard.welcome', 'Welcome')}, {farmerName} 👋
            </h1>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '1rem', color: '#dcfce7', fontWeight: 600 }}>
              <MapPin size={17} className="text-emerald-300" style={{ flexShrink: 0 }} />
              <span>{locationSimple}</span>
            </div>

            <div style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.75)', marginTop: '0.2rem' }}>
              {locationBilingual}
            </div>
          </div>

          {/* Language Switcher & Quick Profile Link */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.65rem' }}>
            <div
              style={{
                display: 'inline-flex',
                background: 'rgba(0, 0, 0, 0.25)',
                padding: '0.25rem',
                borderRadius: 'var(--radius-full)',
                border: '1px solid rgba(255,255,255,0.25)'
              }}
            >
              <button
                type="button"
                onClick={() => changeLanguage('en')}
                style={{
                  padding: '0.35rem 0.85rem',
                  fontSize: '0.84rem',
                  fontWeight: 700,
                  borderRadius: 'var(--radius-full)',
                  background: language === 'en' ? '#ffffff' : 'transparent',
                  color: language === 'en' ? '#15803d' : '#ffffff',
                  boxShadow: language === 'en' ? '0 2px 6px rgba(0,0,0,0.15)' : 'none'
                }}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => changeLanguage('kn')}
                style={{
                  padding: '0.35rem 0.85rem',
                  fontSize: '0.84rem',
                  fontWeight: 700,
                  borderRadius: 'var(--radius-full)',
                  background: language === 'kn' ? '#ffffff' : 'transparent',
                  color: language === 'kn' ? '#15803d' : '#ffffff',
                  boxShadow: language === 'kn' ? '0 2px 6px rgba(0,0,0,0.15)' : 'none'
                }}
              >
                ಕನ್ನಡ
              </button>
              <button
                type="button"
                onClick={() => changeLanguage('hi')}
                style={{
                  padding: '0.35rem 0.85rem',
                  fontSize: '0.84rem',
                  fontWeight: 700,
                  borderRadius: 'var(--radius-full)',
                  background: language === 'hi' ? '#ffffff' : 'transparent',
                  color: language === 'hi' ? '#15803d' : '#ffffff',
                  boxShadow: language === 'hi' ? '0 2px 6px rgba(0,0,0,0.15)' : 'none'
                }}
              >
                हिंदी
              </button>
            </div>

            <Link
              to="/profile"
              className="btn"
              style={{
                background: 'rgba(255,255,255,0.18)',
                color: '#ffffff',
                border: '1px solid rgba(255,255,255,0.35)',
                backdropFilter: 'blur(6px)',
                fontSize: '0.84rem',
                padding: '0.4rem 0.85rem',
                borderRadius: 'var(--radius-md)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem'
              }}
            >
              <User size={14} />
              <span>{t('dashboard.viewProfile', 'View Profile')}</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Guest Mode Informational Banner */}
      {isGuest && (
        <div
          style={{
            background: '#fefce8',
            border: '1.5px solid #fde047',
            borderRadius: 'var(--radius-lg)',
            padding: '0.85rem 1.25rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.85rem',
            boxShadow: 'var(--shadow-sm)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', color: '#854d0e', fontSize: '0.9rem' }}>
            <AlertCircle size={20} className="text-amber-600" style={{ flexShrink: 0 }} />
            <div>
              <span style={{ fontWeight: 800 }}>
                {language === 'kn' ? 'ಅತಿಥಿ ಮೋಡ್ ಸಕ್ರಿಯವಾಗಿದೆ:' : language === 'hi' ? 'अतिथि किसान मोड सक्रिय:' : 'Guest Farmer Mode Active:'}
              </span>{' '}
              <span>
                {language === 'kn'
                  ? 'ನಿಮ್ಮ ನಿಖರವಾದ ಜಮೀನಿನ ವಿಸ್ತೀರ್ಣ, ಬೆಳೆಗಳು ಮತ್ತು ಮಣ್ಣಿನ ಪ್ರಕಾರಕ್ಕೆ ತಕ್ಕಂತೆ ವೈಯಕ್ತಿಕಗೊಳಿಸಿದ ಸಲಹೆಗಳನ್ನು ಪಡೆಯಲು ನಿಮ್ಮ ಪ್ರೊಫೈಲ್ ಅನ್ನು ಪೂರ್ಣಗೊಳಿಸಿ.'
                  : language === 'hi'
                  ? 'व्यक्तिगत फसल सिफारिशें, सिंचाई समय-सारणी और पोषक गणना पाने के लिए अपनी भूमि का आकार, फसल और मिट्टी का प्रकार प्रोफ़ाइल में सेट करें।'
                  : 'Configure your Farm Profile with your exact land size, crops, and soil type to unlock personalized crop recommendations, irrigation schedules, and nutrient calculations.'}
              </span>
            </div>
          </div>
          <Link
            to="/profile"
            className="btn btn-primary"
            style={{
              fontSize: '0.82rem',
              padding: '0.45rem 1rem',
              fontWeight: 800,
              whiteSpace: 'nowrap'
            }}
          >
            {language === 'kn' ? 'ಪ್ರೊಫೈಲ್ ರಚಿಸಿ →' : language === 'hi' ? 'प्रोफ़ाइल सेट करें →' : 'Set Up Profile →'}
          </Link>
        </div>
      )}

      {/* Real-Time Irrigation Alert Banner (connected to Irrigation Recommendations module) */}
      {activeIrrigationAlert && (
        <AlertBanner
          alerts={[activeIrrigationAlert]}
          onDismiss={() => dismissAlert(activeIrrigationAlert.id)}
        />
      )}

      {/* ========================================================================= */}
      {/* 2. ONLY ONE CURRENT WEATHER CARD (No Duplicate Forecast Cards)             */}
      {/* ========================================================================= */}

      <div
        className="card"
        style={{
          background: 'linear-gradient(135deg, #1e3a8a 0%, #0369a1 60%, #0284c7 100%)',
          color: '#ffffff',
          borderRadius: 'var(--radius-xl)',
          padding: '1.75rem 2rem',
          boxShadow: 'var(--shadow-md)',
          position: 'relative',
          overflow: 'hidden'
        }}
      >
        {/* Top Header of Weather Card */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1.25rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
              <CloudSun size={22} className="text-sky-300" />
              <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#ffffff', margin: 0 }}>
                {t('dashboard.currentWeatherTitle', 'Current Weather')}
              </h2>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.9rem', color: '#e0f2fe' }}>
              <MapPin size={14} className="text-sky-200" />
              <span>{locationHierarchy}</span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
            {/* Dynamic District Selector (Populated live from /api/locations/districts) */}
            <select
              value={districtObj?.en || userDistrict}
              onChange={(e) => handleDistrictChange(e.target.value)}
              title="Select District for Live Weather"
              style={{
                background: 'rgba(255, 255, 255, 0.22)',
                color: '#ffffff',
                border: '1px solid rgba(255, 255, 255, 0.45)',
                borderRadius: 'var(--radius-md)',
                padding: '0.35rem 0.65rem',
                fontSize: '0.82rem',
                fontWeight: 700,
                cursor: 'pointer',
                outline: 'none'
              }}
            >
              {districtOptions.length > 0 ? (
                districtOptions.map(d => (
                  <option key={d.id} value={d.en} style={{ color: '#0f172a' }}>
                    {d.en}{d.kn && d.kn !== d.en ? ` (${d.kn})` : ''}
                  </option>
                ))
              ) : (
                <option value={userDistrict} style={{ color: '#0f172a' }}>{userDistrict}</option>
              )}
            </select>

            <button
              type="button"
              onClick={handleDetectGps}
              disabled={detectingLocation}
              className="btn"
              style={{
                background: 'rgba(255,255,255,0.18)',
                color: '#ffffff',
                border: '1px solid rgba(255,255,255,0.35)',
                padding: '0.38rem 0.7rem',
                borderRadius: 'var(--radius-md)',
                fontSize: '0.78rem',
                fontWeight: 700
              }}
              title="Detect GPS Location"
            >
              <MapPin size={13} />
              <span>{detectingLocation ? '...' : 'GPS'}</span>
            </button>

            <span
              className="badge"
              style={{
                background: weatherData?.isLive ? 'rgba(34, 197, 94, 0.3)' : 'rgba(255,255,255,0.2)',
                color: '#ffffff',
                border: '1px solid rgba(255,255,255,0.3)',
                fontSize: '0.74rem',
                fontWeight: 700
              }}
            >
              {weatherData?.isLive ? '● LIVE SATELLITE' : 'REGIONAL'}
            </span>

            <button
              type="button"
              onClick={() => loadLiveWeather(true)}
              disabled={weatherLoading}
              className="btn"
              style={{
                background: 'rgba(255,255,255,0.2)',
                color: '#ffffff',
                border: '1px solid rgba(255,255,255,0.35)',
                padding: '0.4rem 0.85rem',
                borderRadius: 'var(--radius-md)',
                fontSize: '0.82rem',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem'
              }}
              title={t('dashboard.refreshWeather', 'Refresh Weather')}
            >
              <RefreshCw size={14} className={weatherLoading ? 'animate-spin' : ''} />
              <span>{language === 'kn' ? 'ನವೀಕರಿಸಿ' : language === 'hi' ? 'रिफ्रेश करें' : 'Refresh'}</span>
            </button>

            <Link
              to="/weather"
              style={{
                background: '#ffffff',
                color: '#0369a1',
                padding: '0.4rem 0.85rem',
                borderRadius: 'var(--radius-md)',
                fontSize: '0.82rem',
                fontWeight: 800,
                display: 'flex',
                alignItems: 'center',
                gap: '0.35rem',
                textDecoration: 'none',
                boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
              }}
            >
              <span>{language === 'kn' ? 'ವಿವರವಾದ ಹವಾಮಾನ' : language === 'hi' ? 'विस्तृत मौसम' : 'Detailed View'}</span>
              <ExternalLink size={13} />
            </Link>
          </div>
        </div>

        {weatherError ? (
          <div style={{ padding: '2rem 1.5rem', textAlign: 'center', background: 'rgba(0,0,0,0.25)', borderRadius: 'var(--radius-lg)', margin: '0.5rem 0' }}>
            <AlertCircle size={36} style={{ color: '#fca5a5', margin: '0 auto 0.75rem' }} />
            <div style={{ fontSize: '1.05rem', fontWeight: 700, color: '#fecaca', marginBottom: '0.25rem' }}>
              {t('dashboard.weatherUnavailable', 'Weather data unavailable.')}
            </div>
            <p style={{ fontSize: '0.85rem', color: '#e0f2fe', margin: '0 0 1rem' }}>
              {language === 'kn'
                ? 'ಹವಾಮಾನ ಸರ್ವರ್‌ನಿಂದ ಡೇಟಾ ಪಡೆಯಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.'
                : language === 'hi'
                ? 'लाइव मौसम केंद्र से संपर्क नहीं हो सका। कृपया पुनः प्रयास करें।'
                : 'Could not connect to live weather station. Please retry.'}
            </p>
            <button
              type="button"
              onClick={() => loadLiveWeather(true)}
              className="btn"
              style={{
                background: '#ffffff',
                color: '#0369a1',
                fontSize: '0.9rem',
                padding: '0.5rem 1.4rem',
                borderRadius: 'var(--radius-md)',
                fontWeight: 800,
                boxShadow: 'var(--shadow-sm)'
              }}
            >
              {language === 'kn' ? 'ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ' : language === 'hi' ? 'पुनः प्रयास करें' : 'Try Again'}
            </button>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '1.5rem', alignItems: 'center' }}>
            
            {/* Left: Big Icon, Temperature & Condition */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
              <div
                style={{
                  background: 'rgba(255,255,255,0.18)',
                  backdropFilter: 'blur(8px)',
                  padding: '1.15rem',
                  borderRadius: 'var(--radius-xl)',
                  border: '1px solid rgba(255,255,255,0.3)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                }}
              >
                <CurrentIconComp size={54} className="text-amber-300" />
              </div>

              <div>
                <div style={{ fontSize: '3.6rem', fontWeight: 900, lineHeight: 1, letterSpacing: '-0.02em' }}>
                  {weatherData?.current?.temperature != null
                    ? `${weatherData.current.temperature}°C`
                    : weatherData?.current?.temperatureExact != null
                      ? `${Math.round(weatherData.current.temperatureExact)}°C`
                      : '--'}
                </div>
                <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#bae6fd', marginTop: '0.3rem' }}>
                  {currentConditionText}
                </div>
                <div style={{ fontSize: '0.85rem', color: '#e0f2fe', marginTop: '0.15rem' }}>
                  {t('dashboard.feelsLike', 'Feels Like')}:{' '}
                  <strong>
                    {weatherData?.current?.feelsLike != null
                      ? `${weatherData.current.feelsLike}°C`
                      : weatherData?.current?.feelsLikeExact != null
                        ? `${Math.round(weatherData.current.feelsLikeExact)}°C`
                        : '--'}
                  </strong>
                  {weatherData?.current?.temperatureExact != null && (
                    <span style={{ opacity: 0.85, marginLeft: '0.45rem' }}>
                      ({weatherData.current.temperatureExact}°C)
                    </span>
                  )}
                  {weatherData?.coordinateMatch === 'gps' && (
                    <span style={{ marginLeft: '0.5rem', fontSize: '0.72rem', background: 'rgba(16,185,129,0.28)', padding: '0.1rem 0.45rem', borderRadius: '999px', color: '#d1fae5' }}>
                      GPS Exact
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Right: 4 Clear Metric Boxes */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '0.75rem' }}>
              {/* Feels Like */}
              <div style={{ background: 'rgba(255,255,255,0.14)', backdropFilter: 'blur(6px)', padding: '0.75rem 0.9rem', borderRadius: 'var(--radius-md)', border: '1px solid rgba(255,255,255,0.2)' }}>
                <div style={{ fontSize: '0.75rem', color: '#bae6fd', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                  <Thermometer size={14} />
                  <span>{t('dashboard.feelsLike', 'Feels Like')}</span>
                </div>
                <div style={{ fontSize: '1.2rem', fontWeight: 800, marginTop: '0.2rem' }}>
                  {weatherData?.current?.feelsLike != null
                    ? `${weatherData.current.feelsLike}°C`
                    : weatherData?.current?.feelsLikeExact != null
                      ? `${Math.round(weatherData.current.feelsLikeExact)}°C`
                      : '--'}
                </div>
              </div>

              {/* Humidity */}
              <div style={{ background: 'rgba(255,255,255,0.14)', backdropFilter: 'blur(6px)', padding: '0.75rem 0.9rem', borderRadius: 'var(--radius-md)', border: '1px solid rgba(255,255,255,0.2)' }}>
                <div style={{ fontSize: '0.75rem', color: '#bae6fd', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                  <Droplets size={14} />
                  <span>{t('dashboard.humidity', 'Humidity')}</span>
                </div>
                <div style={{ fontSize: '1.2rem', fontWeight: 800, marginTop: '0.2rem' }}>
                  {weatherData?.current?.humidity != null ? `${weatherData.current.humidity}%` : '--'}
                </div>
              </div>

              {/* Wind */}
              <div style={{ background: 'rgba(255,255,255,0.14)', backdropFilter: 'blur(6px)', padding: '0.75rem 0.9rem', borderRadius: 'var(--radius-md)', border: '1px solid rgba(255,255,255,0.2)' }}>
                <div style={{ fontSize: '0.75rem', color: '#bae6fd', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                  <Wind size={14} />
                  <span>{t('dashboard.wind', 'Wind')}</span>
                </div>
                <div style={{ fontSize: '1.2rem', fontWeight: 800, marginTop: '0.2rem' }}>
                  {weatherData?.current?.windSpeed != null ? `${weatherData.current.windSpeed} km/h` : '--'}
                </div>
              </div>

              {/* Rainfall / Precipitation */}
              <div style={{ background: 'rgba(255,255,255,0.14)', backdropFilter: 'blur(6px)', padding: '0.75rem 0.9rem', borderRadius: 'var(--radius-md)', border: '1px solid rgba(255,255,255,0.2)' }}>
                <div style={{ fontSize: '0.75rem', color: '#bae6fd', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                  <CloudRain size={14} />
                  <span>{t('dashboard.rainfall', 'Rainfall')}</span>
                </div>
                <div style={{ fontSize: '1.2rem', fontWeight: 800, marginTop: '0.2rem' }}>
                  {weatherData?.current?.precipitation != null ? `${weatherData.current.precipitation} mm` : '0 mm'}
                </div>
              </div>
            </div>

          </div>
        )}

        {/* Bottom Footer Bar */}
        <div style={{ marginTop: '1.25rem', paddingTop: '0.75rem', borderTop: '1px solid rgba(255,255,255,0.2)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', fontSize: '0.8rem', color: '#e0f2fe' }}>
          <div>
            {t('dashboard.lastUpdated', 'Last updated')}: <strong>{weatherData?.location?.lastUpdated || lastUpdatedTime}</strong>
          </div>
          <div style={{ fontStyle: 'italic', opacity: 0.9 }}>
            {language === 'kn' ? 'ಲೈವ್ ಹವಾಮಾನ ಮುನ್ಸೂಚನೆ ಕೃಷಿ ನಿರ್ಧಾರಗಳಿಗೆ ಉಪಯುಕ್ತವಾಗಿದೆ' : language === 'hi' ? 'आपके क्षेत्र के लिए लाइव मौसम जानकारी सक्रिय है' : 'Live weather intelligence active for your micro-region'}
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. AGRICULTURAL SERVICES (8 Feature Cards Responsive Grid)                 */}
      {/* ========================================================================= */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.1rem' }}>
          <div>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--primary-900)', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Sprout size={22} className="text-emerald-700" />
              <span>{t('dashboard.agriculturalServices', 'Agricultural Services')}</span>
            </h2>
            <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', margin: '0.15rem 0 0' }}>
              {language === 'kn'
                ? 'ರೈತರಿಗಾಗಿ ವಿನ್ಯಾಸಗೊಳಿಸಲಾದ ಕೃಷಿ, ಮಣ್ಣು ಮತ್ತು ಹವಾಮಾನ ಸೇವೆಗಳು'
                : language === 'hi'
                ? 'किसानों के लिए बुद्धिमान कृषि, मृदा विज्ञान, मंडी भाव और फसल सलाह उपकरण'
                : 'Intelligent agriculture, soil science, market pricing and crop advisory tools'}
            </p>
          </div>
        </div>

        {/* 8-Card Responsive Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
            gap: '1.15rem'
          }}
        >
          {farmServices.map((service) => {
            const IconComp = service.icon;

            return (
              <Link
                key={service.id}
                to={service.to}
                className="card card-hover"
                style={{
                  borderRadius: 'var(--radius-lg)',
                  padding: '1.35rem',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  border: '1.5px solid var(--border-subtle)',
                  boxShadow: 'var(--shadow-sm)',
                  textDecoration: 'none',
                  color: 'inherit',
                  transition: 'transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease'
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.85rem' }}>
                    <div
                      style={{
                        width: '44px',
                        height: '44px',
                        borderRadius: 'var(--radius-md)',
                        background: service.bgLight,
                        color: service.color,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      <IconComp size={22} />
                    </div>

                    <span
                      className="badge"
                      style={{
                        background: service.bgLight,
                        color: service.color,
                        borderColor: 'transparent',
                        fontSize: '0.72rem',
                        fontWeight: 700
                      }}
                    >
                      {service.badge}
                    </span>
                  </div>

                  <h3 style={{ fontSize: '1.08rem', fontWeight: 800, color: 'var(--primary-900)', marginBottom: '0.35rem' }}>
                    {service.title}
                  </h3>

                  <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.45, marginBottom: '1rem' }}>
                    {service.desc}
                  </p>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingTop: '0.65rem',
                    borderTop: '1px solid var(--border-subtle)',
                    fontSize: '0.84rem',
                    fontWeight: 700,
                    color: service.color
                  }}
                >
                  <span>{t('dashboard.openService', 'Open Service')}</span>
                  <ArrowRight size={15} />
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 4. FARMER PROFILE & FARM SUMMARY (Compact 2-Card Layout)                  */}
      {/* ========================================================================= */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '1.25rem', marginTop: '0.25rem' }}>
        
        {/* Card A: Farmer Profile Card */}
        <div
          className="card"
          style={{
            borderRadius: 'var(--radius-xl)',
            padding: '1.5rem',
            border: '1.5px solid var(--border-subtle)',
            boxShadow: 'var(--shadow-sm)',
            background: '#ffffff',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between'
          }}
        >
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--primary-900)', margin: 0, display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <User size={18} className="text-emerald-700" />
                <span>{t('dashboard.farmerProfile', 'Farmer Profile')}</span>
              </h3>

              <span className={`badge ${isGuest ? 'badge-amber' : 'badge-emerald'}`} style={{ fontSize: '0.72rem' }}>
                {isAdmin ? 'ADMIN' : (isGuest ? 'GUEST FARMER' : t('dashboard.farmerBadge', 'Registered'))}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', marginBottom: '1rem' }}>
              <div
                style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '50%',
                  background: isGuest ? '#64748b' : 'linear-gradient(135deg, var(--primary-700), var(--primary-900))',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.25rem',
                  fontWeight: 800,
                  boxShadow: '0 4px 10px rgba(22, 101, 52, 0.2)'
                }}
              >
                {farmerName.charAt(0).toUpperCase()}
              </div>

              <div>
                <h4 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--primary-900)', margin: 0 }}>
                  {farmerName}
                </h4>
                <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: '0.1rem' }}>
                  {isGuest ? `${districtName}, ${stateName}` : (villageName ? `${villageName}, ${districtName}` : districtName)}
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  {stateName} {isGuest && '(Micro-region)'}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', background: '#f8faf9', padding: '0.75rem 0.9rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>{t('dashboard.primaryCrop', 'Primary Crop')}:</span>
                <strong style={{ color: 'var(--primary-900)' }}>{primaryCropFormatted}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>{t('dashboard.landSize', 'Land Size')}:</span>
                <strong style={{ color: 'var(--primary-900)' }}>{landSizeFormatted}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>{t('common.taluk', 'Taluk')}:</span>
                <strong style={{ color: 'var(--primary-900)' }}>{talukDisplay}</strong>
              </div>
            </div>
          </div>

          <Link
            to="/profile"
            className="btn btn-primary"
            style={{
              marginTop: '1rem',
              fontWeight: 800,
              padding: '0.55rem 1.15rem',
              borderRadius: 'var(--radius-md)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.45rem',
              fontSize: '0.88rem'
            }}
          >
            <span>{t('dashboard.viewProfile', 'View Profile')}</span>
            <ArrowRight size={15} />
          </Link>
        </div>

        {/* Card B: Farm Summary Card */}
        <div
          className="card"
          style={{
            borderRadius: 'var(--radius-xl)',
            padding: '1.5rem',
            border: '1.5px solid var(--border-subtle)',
            boxShadow: 'var(--shadow-sm)',
            background: '#ffffff',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between'
          }}
        >
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--primary-900)', margin: 0, display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <Layers size={18} className="text-emerald-700" />
                <span>{t('dashboard.farmSummary', 'Farm Summary')}</span>
              </h3>

              <span className="badge badge-amber" style={{ fontSize: '0.72rem' }}>
                {currentSeason}
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.75rem' }}>
              <div style={{ background: '#f0fdf4', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--primary-100)' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--primary-800)', fontWeight: 600 }}>
                  {t('dashboard.farmArea', 'Farm Area')}
                </div>
                <div style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--primary-900)', marginTop: '0.15rem' }}>
                  {landSizeFormatted}
                </div>
              </div>

              <div style={{ background: '#f0fdf4', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--primary-100)' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--primary-800)', fontWeight: 600 }}>
                  {t('dashboard.primaryCrop', 'Primary Crop')}
                </div>
                <div style={{ fontSize: '0.92rem', fontWeight: 800, color: 'var(--primary-900)', marginTop: '0.15rem' }}>
                  {primaryCropFormatted}
                </div>
              </div>

              {secondaryCropFormatted && (
                <div style={{ background: '#f8faf9', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                    {t('dashboard.secondaryCrop', 'Secondary Crop')}
                  </div>
                  <div style={{ fontSize: '0.92rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '0.15rem' }}>
                    {secondaryCropFormatted}
                  </div>
                </div>
              )}

              <div style={{ background: '#f8faf9', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                  {t('dashboard.irrigationAvailability', 'Irrigation Availability')}
                </div>
                <div style={{ fontSize: '0.88rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '0.15rem' }}>
                  {irrigationSource}
                </div>
              </div>

              <div style={{ background: '#f8faf9', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)', gridColumn: secondaryCropFormatted ? 'auto' : 'span 2' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                  {t('dashboard.soilType', 'Soil Type')}
                </div>
                <div style={{ fontSize: '0.88rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '0.15rem' }}>
                  {soilType}
                </div>
              </div>
            </div>

            {!hasFarmProfile && (
              <div style={{ marginTop: '0.85rem', padding: '0.65rem 0.85rem', background: '#eff6ff', borderRadius: 'var(--radius-md)', border: '1px solid #bfdbfe', fontSize: '0.82rem', color: '#1e40af', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.4rem' }}>
                <span>{language === 'kn' ? 'ನಿಮ್ಮ ಬೆಳೆ ಮತ್ತು ಭೂಮಿಯ ವಿವರಗಳನ್ನು ನಮೂದಿಸಿ:' : language === 'hi' ? 'सटीक सलाह के लिए अपनी फसल और खेत का विवरण जोड़ें:' : 'Set your farm details for tailored advice:'}</span>
                <Link to="/profile" style={{ fontWeight: 800, color: '#1d4ed8', textDecoration: 'underline' }}>
                  {language === 'kn' ? 'ಪ್ರೊಫೈಲ್ ಪೂರ್ಣಗೊಳಿಸಿ →' : language === 'hi' ? 'खेत प्रोफ़ाइल सेट करें →' : 'Set Up Farm →'}
                </Link>
              </div>
            )}
          </div>

          <div style={{ marginTop: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '0.65rem', borderTop: '1px solid var(--border-subtle)' }}>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              {t('dashboard.currentSeason', 'Current Season')}: <strong>{currentSeason}</strong>
            </span>
            <Link to="/settings" style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--primary-700)' }}>
              {t('nav.settings', 'Settings')} →
            </Link>
          </div>
        </div>

      </div>

    </div>
  );
}
