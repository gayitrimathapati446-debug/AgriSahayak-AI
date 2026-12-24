import React, { useState, useEffect } from 'react';
import {
  CloudSun,
  Droplets,
  Wind,
  Compass,
  Sunrise,
  Sunset,
  Thermometer,
  Gauge,
  CloudRain,
  MapPin,
  RefreshCw,
  AlertTriangle,
  Calendar,
  Clock,
  Sparkles
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useAuth } from '../context/AuthContext';
import { useAppConfig } from '../context/AppConfigContext';
import { useLocationCascade } from '../hooks/useLocationCascade';
import { useNotifications } from '../context/NotificationsContext';
import { apiFetch, readApiPayload } from '../utils/apiClient';
import SearchableSelect from '../components/SearchableSelect';
import AlertBanner from '../components/AlertBanner';

export default function WeatherPage() {
  const { t, language } = useI18n();
  const { user } = useAuth();
  const { config, detectedLocation, detectingLocation, detectLocation } = useAppConfig();
  const { activeIrrigationAlert, dismissAlert } = useNotifications();

  const [selectedState, setSelectedState] = useState(
    () => detectedLocation?.stateId || user?.state_id || user?.state || config.defaultStateId || ''
  );
  const [selectedDistrict, setSelectedDistrict] = useState(
    () => detectedLocation?.districtId || user?.district_id || user?.district || config.defaultDistrictId || ''
  );
  const [gpsCoords, setGpsCoords] = useState(() => (
    detectedLocation?.latitude != null && detectedLocation?.longitude != null
      ? { lat: detectedLocation.latitude, lon: detectedLocation.longitude }
      : null
  ));

  const [weatherData, setWeatherData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [dismissedAlertIds, setDismissedAlertIds] = useState([]);
  const abortRef = React.useRef(null);
  const lastFetchAtRef = React.useRef(0);

  const {
    stateOptions,
    districtOptions,
    rawStates,
    rawDistricts,
    selectedStateObj,
    selectedDistrictObj
  } = useLocationCascade({
    stateId: selectedState,
    districtId: selectedDistrict,
    talukId: '',
    language
  });

  // Normalize state/district names to canonical IDs once API options arrive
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

  const handleStateChange = (newStateId) => {
    setGpsCoords(null);
    setSelectedState(newStateId);
    setSelectedDistrict('');
  };

  const handleDetectGpsWeather = async () => {
    const res = await detectLocation();
    if (res.success && res.location) {
      if (res.location.stateId) setSelectedState(res.location.stateId);
      if (res.location.districtId) setSelectedDistrict(res.location.districtId);
      setGpsCoords({ lat: res.location.latitude, lon: res.location.longitude });
    }
  };

  useEffect(() => {
    if (detectedLocation?.latitude != null && detectedLocation?.longitude != null && !gpsCoords) {
      setGpsCoords({ lat: detectedLocation.latitude, lon: detectedLocation.longitude });
      if (detectedLocation.stateId && !selectedState) setSelectedState(detectedLocation.stateId);
      if (detectedLocation.districtId && !selectedDistrict) setSelectedDistrict(detectedLocation.districtId);
    }
  }, [detectedLocation?.latitude, detectedLocation?.longitude]);

  const loadWeather = async (forceRefresh = false) => {
    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(false);
    setDismissedAlertIds([]);
    try {
      const stateName = selectedStateObj?.en || selectedState;
      const districtName = selectedDistrictObj?.en || selectedDistrict;

      const qs = new URLSearchParams();
      if (gpsCoords) {
        qs.set('lat', String(gpsCoords.lat));
        qs.set('lon', String(gpsCoords.lon));
      }
      if (districtName) qs.set('district', districtName);
      if (stateName) qs.set('state', stateName);
      if (forceRefresh) qs.set('refresh', '1');

      const res = await apiFetch(`/api/weather/current?${qs.toString()}`, { signal: controller.signal });
      const parsed = await readApiPayload(res, 'Failed to load weather');
      if (!parsed.ok) throw new Error(parsed.error);
      const data = parsed.data;
      if (data && data.success) {
        lastFetchAtRef.current = Date.now();
        setWeatherData(data);
      } else {
        throw new Error(data?.message || 'Failed to fetch weather');
      }
    } catch (err) {
      if (err.name === 'AbortError') return;
      console.error('Weather load error:', err);
      setError(true);
    } finally {
      if (abortRef.current === controller) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    const canLoad = Boolean((selectedDistrict && selectedState) || gpsCoords);
    if (canLoad) {
      loadWeather(false);
    }

    const timerId = setInterval(() => {
      if (canLoad) loadWeather(true);
    }, 3 * 60 * 1000);

    const handleVisibilityChange = () => {
      if (canLoad && document.visibilityState === 'visible' && Date.now() - lastFetchAtRef.current > 60 * 1000) {
        loadWeather(true);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearInterval(timerId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (abortRef.current) abortRef.current.abort();
    };
  }, [selectedDistrict, selectedState, selectedDistrictObj?.en, selectedStateObj?.en, gpsCoords]);

  const stateDisplay = selectedStateObj
    ? (language === 'kn' ? (selectedStateObj.kn || selectedStateObj.en) : language === 'hi' ? (selectedStateObj.hi || selectedStateObj.en) : selectedStateObj.en)
    : (weatherData?.location?.state || selectedState);
  const districtDisplay = selectedDistrictObj
    ? (language === 'kn' ? (selectedDistrictObj.kn || selectedDistrictObj.en) : language === 'hi' ? (selectedDistrictObj.hi || selectedDistrictObj.en) : selectedDistrictObj.en)
    : (weatherData?.location?.district || selectedDistrict);

  const currentCondition = weatherData?.current
    ? (language === 'kn'
      ? (weatherData.current.conditionKn || weatherData.current.condition)
      : language === 'hi'
      ? (weatherData.current.conditionHi || weatherData.current.condition)
      : weatherData.current.condition)
    : (language === 'kn' ? 'ಲೋಡ್ ಆಗುತ್ತಿದೆ...' : language === 'hi' ? 'लोड हो रहा है...' : 'Loading...');

  const visibleWeatherAlerts = (weatherData?.alerts || []).filter((a, idx) => {
    const key = a.id || `weather_alert_${idx}`;
    return !dismissedAlertIds.includes(key);
  }).map((a, idx) => ({ ...a, id: a.id || `weather_alert_${idx}` }));

  return (
    <div className="weather-page" style={{ maxWidth: '1240px', margin: '0 auto', width: '100%', paddingBottom: '3rem' }}>
      
      {/* Page Header with Cascading Searchable Location Selectors */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
          marginBottom: '1.25rem',
          background: '#ffffff',
          padding: '1rem 1.25rem',
          borderRadius: 'var(--radius-xl)',
          border: '1.5px solid var(--border-subtle)',
          boxShadow: 'var(--shadow-sm)'
        }}
      >
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--primary-900)', display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
            <CloudSun size={26} className="text-emerald-700" />
            <span>{t('weather.title', 'Live Current Weather & Meteorological Intelligence')}</span>
          </h1>
          <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', margin: '0.2rem 0 0' }}>
            {language === 'kn'
              ? 'ನಿಖರ ಕೃಷಿಗಾಗಿ ನೈಜ-ಸಮಯದ ಉಪಗ್ರಹ ಮತ್ತು ಹವಾಮಾನ ವಿಶ್ಲೇಷಣೆ'
              : language === 'hi'
              ? 'सटीक खेती के लिए लाइव उपग्रह और मौसम विश्लेषण'
              : 'Detailed micro-climate telemetry, humidity curves and agronomic forecast models'}
          </p>
        </div>

        {/* Location Selector Bar */}
        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '0.65rem', minWidth: '320px' }}>
          <div style={{ minWidth: '150px', flex: 1 }}>
            <SearchableSelect
              options={stateOptions}
              value={selectedState}
              onChange={handleStateChange}
              placeholder={language === 'kn' ? 'ರಾಜ್ಯ...' : language === 'hi' ? 'राज्य...' : 'State...'}
            />
          </div>

          <div style={{ minWidth: '150px', flex: 1 }}>
            <SearchableSelect
              options={districtOptions}
              value={selectedDistrict}
              onChange={(d) => {
                setGpsCoords(null);
                setSelectedDistrict(d);
              }}
              placeholder={language === 'kn' ? 'ಜಿಲ್ಲೆ...' : language === 'hi' ? 'जिला...' : 'District...'}
              disabled={!selectedState || districtOptions.length === 0}
            />
          </div>

          <button
            type="button"
            onClick={handleDetectGpsWeather}
            disabled={detectingLocation}
            className="btn btn-secondary btn-sm"
            style={{ padding: '0.55rem 0.85rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
            title="Detect GPS Location"
          >
            <Compass size={14} className={detectingLocation ? 'animate-spin' : ''} />
            <span>{detectingLocation ? '...' : 'GPS'}</span>
          </button>

          <button
            type="button"
            onClick={() => loadWeather(true)}
            disabled={loading}
            className="btn btn-secondary btn-sm"
            style={{ padding: '0.55rem 0.85rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
            title={t('common.refresh', 'Refresh')}
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            <span>{language === 'kn' ? 'ನವೀಕರಿಸಿ' : language === 'hi' ? 'रिफ्रेश करें' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {/* Connected Irrigation & Weather Alerts */}
      {(activeIrrigationAlert || visibleWeatherAlerts.length > 0) && (
        <AlertBanner
          alerts={[
            ...(activeIrrigationAlert ? [activeIrrigationAlert] : []),
            ...visibleWeatherAlerts
          ]}
          onDismiss={(id) => {
            if (activeIrrigationAlert && id === activeIrrigationAlert.id) {
              dismissAlert(activeIrrigationAlert.id);
            } else {
              setDismissedAlertIds(prev => [...prev, id]);
            }
          }}
        />
      )}


      {/* Main Detailed Current Weather Card */}
      <div
        className="card"
        style={{
          background: 'linear-gradient(135deg, #1e3a8a 0%, #0369a1 60%, #0284c7 100%)',
          color: 'white',
          borderRadius: 'var(--radius-xl)',
          padding: '2rem',
          marginBottom: '1.5rem',
          boxShadow: 'var(--shadow-lg)'
        }}
      >
        {loading && !weatherData ? (
          <div style={{ textAlign: 'center', padding: '2rem' }}>
            <RefreshCw size={32} className="animate-spin" style={{ margin: '0 auto 0.75rem', opacity: 0.9 }} />
            <div style={{ fontSize: '1rem', fontWeight: 700 }}>
              {language === 'kn' ? 'ಲೈವ್ ಹವಾಮಾನ ಡೇಟಾ ಪಡೆಯಲಾಗುತ್ತಿದೆ...' : language === 'hi' ? 'लाइव मौसम डेटा लोड हो रहा है...' : 'Fetching live meteorological telemetry...'}
            </div>
          </div>
        ) : error ? (
          <div style={{ textAlign: 'center', padding: '1.5rem' }}>
            <AlertTriangle size={36} style={{ color: '#fca5a5', margin: '0 auto 0.5rem' }} />
            <h3 style={{ fontSize: '1.1rem', color: '#fecaca', margin: '0 0 0.5rem' }}>
              {t('weather.weatherUnavailable', 'Live weather data currently unavailable.')}
            </h3>
            <button type="button" onClick={() => loadWeather(true)} className="btn btn-secondary btn-sm" style={{ background: '#ffffff', color: '#0369a1' }}>
              {t('weather.retry', 'Retry')}
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1.5rem' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem', opacity: 0.95 }}>
                <MapPin size={18} className="text-sky-200" />
                <span style={{ fontSize: '1.1rem', fontWeight: 700 }}>{districtDisplay}, {stateDisplay}</span>
                <span className="badge badge-live" style={{ background: 'rgba(255,255,255,0.2)', color: 'white', borderColor: 'rgba(255,255,255,0.4)', fontSize: '0.72rem' }}>
                  {weatherData?.isLive ? '● LIVE SATELLITE' : 'REGIONAL'}
                </span>
                {weatherData?.coordinateMatch === 'gps' && (
                  <span className="badge" style={{ background: 'rgba(16,185,129,0.32)', color: '#d1fae5', borderColor: 'rgba(16,185,129,0.5)', fontSize: '0.7rem' }}>
                    GPS Exact
                  </span>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'baseline', gap: '1rem', margin: '0.5rem 0' }}>
                <span style={{ fontSize: '3.8rem', fontWeight: 900, lineHeight: 1 }}>
                  {weatherData?.current?.temperature != null
                    ? `${weatherData.current.temperature}°C`
                    : weatherData?.current?.temperatureExact != null
                      ? `${Math.round(weatherData.current.temperatureExact)}°C`
                      : '--'}
                </span>
                <span style={{ fontSize: '1.35rem', fontWeight: 700, color: '#bae6fd' }}>
                  {currentCondition}
                </span>
              </div>

              <div style={{ fontSize: '0.9rem', color: '#e0f2fe' }}>
                {t('weather.apparentTemp', 'Feels Like')}:{' '}
                <strong>
                  {weatherData?.current?.feelsLike != null
                    ? `${weatherData.current.feelsLike}°C`
                    : weatherData?.current?.feelsLikeExact != null
                      ? `${Math.round(weatherData.current.feelsLikeExact)}°C`
                      : '--'}
                </strong>
                {weatherData?.current?.temperatureExact != null && (
                  <span style={{ opacity: 0.85, marginLeft: '0.4rem' }}>
                    ({weatherData.current.temperatureExact}°C)
                  </span>
                )}{' '}
                • {t('weather.todayRain', 'Precipitation')}: <strong>{weatherData?.current?.precipitation ?? 0} mm</strong>
                {weatherData?.location?.lastUpdated && (
                  <span style={{ opacity: 0.85 }}> • {weatherData.location.lastUpdated}</span>
                )}
              </div>
            </div>

            {/* Key Detailed Metrics Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.85rem', minWidth: '300px' }}>
              <div style={{ background: 'rgba(255,255,255,0.14)', backdropFilter: 'blur(8px)', padding: '0.85rem', borderRadius: 'var(--radius-md)', border: '1px solid rgba(255,255,255,0.2)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', color: '#bae6fd' }}>
                  <Droplets size={15} />
                  <span>{t('weather.relativeHumidity', 'Humidity')}</span>
                </div>
                <div style={{ fontSize: '1.35rem', fontWeight: 800, marginTop: '0.2rem' }}>
                  {weatherData?.current?.humidity != null ? `${weatherData.current.humidity}%` : '--'}
                </div>
              </div>

              <div style={{ background: 'rgba(255,255,255,0.14)', backdropFilter: 'blur(8px)', padding: '0.85rem', borderRadius: 'var(--radius-md)', border: '1px solid rgba(255,255,255,0.2)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', color: '#bae6fd' }}>
                  <Wind size={15} />
                  <span>{t('weather.windSpeed', 'Wind Speed')}</span>
                </div>
                <div style={{ fontSize: '1.35rem', fontWeight: 800, marginTop: '0.2rem' }}>
                  {weatherData?.current?.windSpeed != null ? `${weatherData.current.windSpeed} km/h` : '--'}
                </div>
              </div>

              <div style={{ background: 'rgba(255,255,255,0.14)', backdropFilter: 'blur(8px)', padding: '0.85rem', borderRadius: 'var(--radius-md)', border: '1px solid rgba(255,255,255,0.2)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', color: '#bae6fd' }}>
                  <Sunrise size={15} className="text-amber-300" />
                  <span>{t('weather.sunrise', 'Sunrise')}</span>
                </div>
                <div style={{ fontSize: '1.15rem', fontWeight: 700, marginTop: '0.2rem' }}>
                  {weatherData?.current?.sunrise ?? '--'}
                </div>
              </div>

              <div style={{ background: 'rgba(255,255,255,0.14)', backdropFilter: 'blur(8px)', padding: '0.85rem', borderRadius: 'var(--radius-md)', border: '1px solid rgba(255,255,255,0.2)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', color: '#bae6fd' }}>
                  <Sunset size={15} className="text-amber-400" />
                  <span>{t('weather.sunset', 'Sunset')}</span>
                </div>
                <div style={{ fontSize: '1.15rem', fontWeight: 700, marginTop: '0.2rem' }}>
                  {weatherData?.current?.sunset ?? '--'}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 24-Hour Hourly Trend */}
      {weatherData?.hourly && (
        <div className="card" style={{ marginBottom: '1.5rem', padding: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <Clock size={20} className="text-emerald-700" />
            <h3 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0, color: 'var(--primary-900)' }}>
              {t('weather.hourlyForecast', '24-Hour Hourly Forecast Trend')}
            </h3>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', overflowX: 'auto', paddingBottom: '0.5rem' }}>
            {weatherData.hourly.slice(0, 16).map((item, idx) => (
              <div
                key={idx}
                style={{
                  minWidth: '85px',
                  textAlign: 'center',
                  background: idx === 0 ? 'var(--primary-50)' : '#f8faf9',
                  border: idx === 0 ? '1.5px solid var(--primary-300)' : '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-md)',
                  padding: '0.75rem 0.4rem'
                }}
              >
                <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                  {item.hour}
                </div>
                <div style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--primary-900)', margin: '0.25rem 0' }}>
                  {item.temp}°
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.15rem', fontSize: '0.72rem', color: '#0284c7', fontWeight: 600 }}>
                  <CloudRain size={11} />
                  <span>{item.rainProb}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 7-Day Extended Agro Forecast */}
      {weatherData?.daily && (
        <div className="card" style={{ padding: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <Calendar size={20} className="text-emerald-700" />
            <h3 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0, color: 'var(--primary-900)' }}>
              {t('weather.dailyForecast', '7-Day Extended Agro-Weather Forecast')}
            </h3>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {weatherData.daily.map((day, idx) => {
              const cond = language === 'kn'
                ? (day.conditionKn || day.condition)
                : language === 'hi'
                ? (day.conditionHi || day.condition)
                : day.condition;
              return (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.75rem 1rem',
                    background: idx === 0 ? '#f0fdf4' : '#ffffff',
                    border: idx === 0 ? '1px solid var(--primary-300)' : '1px solid var(--border-subtle)',
                    borderRadius: 'var(--radius-md)',
                    gap: '0.75rem'
                  }}
                >
                  <div style={{ minWidth: '120px', fontWeight: idx === 0 ? 800 : 600, color: idx === 0 ? 'var(--primary-800)' : 'var(--text-main)' }}>
                    {idx === 0
                      ? t('dashboard.today', 'Today')
                      : new Date(day.date).toLocaleDateString(
                          language === 'kn' ? 'kn-IN' : language === 'hi' ? 'hi-IN' : 'en-IN',
                          { weekday: 'short', month: 'short', day: 'numeric' }
                        )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: 'var(--primary-800)', minWidth: '160px', fontSize: '0.88rem' }}>
                    <CloudSun size={17} />
                    <span>{cond}</span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', color: '#0284c7', fontSize: '0.84rem', fontWeight: 600 }}>
                    <CloudRain size={14} />
                    <span>{day.rainSum} mm ({day.rainProb}%)</span>
                  </div>

                  <div style={{ minWidth: '90px', textAlign: 'right', fontSize: '0.9rem' }}>
                    <strong style={{ color: 'var(--primary-900)' }}>{day.maxTemp}°C</strong>
                    {' / '}
                    <span style={{ color: 'var(--text-muted)' }}>{day.minTemp}°C</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
