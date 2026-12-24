import React, { useState, useEffect, useRef } from 'react';
import {
  TrendingUp,
  Minus,
  Search,
  MapPin,
  RefreshCw,
  AlertCircle,
  Info,
  Calendar,
  Award,
  Sparkles,
  ChevronRight,
  Sprout,
  BarChart2,
  Building,
  ShieldCheck,
  LayoutGrid,
  Table,
  ArrowUpRight,
  ArrowDownRight,
  Volume2,
  VolumeX,
  MessageSquare,
  ChevronDown,
  ChevronUp,
  CheckCircle,
  Bot
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useAuth } from '../context/AuthContext';
import { useAppConfig } from '../context/AppConfigContext';
import { useLocationCascade } from '../hooks/useLocationCascade';
import { apiFetch, safeReadJson, readApiPayload } from '../utils/apiClient';
import SearchableSelect from '../components/SearchableSelect';
import { formatBilingual, getBilingualName } from '../utils/bilingual';

export default function MarketPricesPage() {
  const { t, language } = useI18n();
  const { user } = useAuth();
  const { config, reference, detectedLocation } = useAppConfig();
  const topRef = useRef(null);
  const searchContainerRef = useRef(null);

  // Dynamic Filter States (User -> GPS Detected -> Live Server Config)
  const [selectedState, setSelectedState] = useState(
    () => user?.state_id || user?.state || detectedLocation?.stateId || config.defaultStateId || ''
  );
  const [selectedDistrict, setSelectedDistrict] = useState(
    () => user?.district_id || user?.district || detectedLocation?.districtId || config.defaultDistrictId || ''
  );

  const [selectedCrop, setSelectedCrop] = useState(() => config.defaultCropId || 'maize');
  const [selectedMarket, setSelectedMarket] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSearchTerm, setActiveSearchTerm] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);

  const {
    stateOptions,
    districtOptions,
    rawStates,
    rawDistricts
  } = useLocationCascade({
    stateId: selectedState,
    districtId: selectedDistrict,
    talukId: '',
    language
  });

  // Resolve legacy name strings to canonical location IDs once loaded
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

  // Data States
  const [pricesData, setPricesData] = useState([]);
  const [summary, setSummary] = useState(null);
  const [availableMarkets, setAvailableMarkets] = useState([]);
  const [isDemoData, setIsDemoData] = useState(false);
  const [loadingPrices, setLoadingPrices] = useState(false);
  const [priceError, setPriceError] = useState(null);

  // Trend State
  const [trendData, setTrendData] = useState(null);
  const [trendDays, setTrendDays] = useState(30);
  const [loadingTrend, setLoadingTrend] = useState(false);
  const [activeTrendPoint, setActiveTrendPoint] = useState(null);

  // Forecast State
  const [forecastData, setForecastData] = useState(null);
  const [loadingForecast, setLoadingForecast] = useState(false);

  // Recommendations State
  const [recommendations, setRecommendations] = useState([]);
  const [loadingRecommendations, setLoadingRecommendations] = useState(false);

  // UI View Mode
  const [viewMode, setViewMode] = useState('cards'); // 'cards' | 'table'

  // AI Market Advisor State
  const [aiAdvisorData, setAiAdvisorData] = useState(null);
  const [loadingAiAdvisor, setLoadingAiAdvisor] = useState(false);
  const [aiAdvisorError, setAiAdvisorError] = useState('');
  const [aiCustomQuestion, setAiCustomQuestion] = useState('');
  const [aiAdvisorSpeaking, setAiAdvisorSpeaking] = useState(false);
  const [aiAdvisorExpanded, setAiAdvisorExpanded] = useState(true);

  const dynamicCrops = React.useMemo(() => reference?.crops || [], [reference?.crops]);

  const matchCropDynamic = (query) => {
    if (!query || dynamicCrops.length === 0) return null;
    const q = String(query).trim().toLowerCase();
    return (
      dynamicCrops.find(
        c =>
          c.id.toLowerCase() === q ||
          c.en.toLowerCase() === q ||
          (c.kn && c.kn.toLowerCase() === q) ||
          (c.hi && c.hi.toLowerCase() === q)
      ) ||
      dynamicCrops.find(
        c =>
          c.en.toLowerCase().includes(q) ||
          (c.kn && c.kn.toLowerCase().includes(q)) ||
          (c.hi && c.hi.toLowerCase().includes(q))
      ) ||
      null
    );
  };

  const searchCropsDynamic = (query) => {
    if (!query || !query.trim()) return [];
    const q = query.trim().toLowerCase();
    return dynamicCrops.filter(
      c =>
        c.id.toLowerCase().includes(q) ||
        c.en.toLowerCase().includes(q) ||
        (c.kn && c.kn.toLowerCase().includes(q)) ||
        (c.hi && c.hi.toLowerCase().includes(q)) ||
        (c.category && c.category.toLowerCase().includes(q))
    );
  };

  const cropSelectOptions = [
    {
      id: 'all',
      value: 'all',
      en: 'All Crops',
      kn: 'ಎಲ್ಲಾ ಬೆಳೆಗಳು',
      hi: 'सभी फसलें',
      label: language === 'kn' ? 'ಎಲ್ಲಾ ಬೆಳೆಗಳು' : language === 'hi' ? 'सभी फसलें' : 'All Crops'
    },
    ...dynamicCrops.map(c => ({
      id: c.id,
      value: c.id,
      en: c.en,
      kn: c.kn,
      hi: c.hi,
      label: language === 'kn' ? (c.kn || c.en) : language === 'hi' ? (c.hi || c.en) : c.en,
      subLabel: language === 'en' ? (c.kn || '') : c.en
    }))
  ];

  const marketSelectOptions = [
    {
      id: 'all',
      value: 'all',
      en: 'All APMC Mandis',
      kn: 'ಎಲ್ಲಾ ಎಪಿಎಂಸಿ ಮಾರುಕಟ್ಟೆಗಳು',
      label: language === 'kn' ? 'ಎಲ್ಲಾ ಎಪಿಎಂಸಿ ಮಾರುಕಟ್ಟೆಗಳು' : language === 'hi' ? 'सभी APMC मंडियाँ' : 'All APMC Mandis'
    },
    ...availableMarkets.map(m => ({
      ...m,
      label: language === 'kn' ? (m.kn || m.nameKn || m.name || m.label) : language === 'hi' ? (m.hi || m.nameHi || m.name || m.label) : (m.en || m.nameEn || m.name || m.label)
    }))
  ];

  // State Change Handlers
  const handleStateChange = (newStateId) => {
    if (newStateId === selectedState) return;
    setSelectedState(newStateId);
    setSelectedDistrict('');
    setSelectedMarket('all');
    setPricesData([]);
    setSummary(null);
    setTrendData(null);
    setForecastData(null);
    setRecommendations([]);
    setAiAdvisorData(null);
  };

  const handleDistrictChange = (newDistrictId) => {
    if (newDistrictId === selectedDistrict) return;
    setSelectedDistrict(newDistrictId);
    setSelectedMarket('all');
    setPricesData([]);
    setSummary(null);
    setTrendData(null);
    setForecastData(null);
    setRecommendations([]);
    setAiAdvisorData(null);
  };

  const handleCropChange = (newCropId) => {
    if (newCropId === selectedCrop) return;
    setSelectedCrop(newCropId);
    setActiveSearchTerm('');
    setShowSuggestions(false);

    if (newCropId === 'all') {
      setSearchQuery('');
    } else {
      const matched = matchCropDynamic(newCropId);
      if (matched) {
        setSearchQuery(formatBilingual(matched.en, matched.kn, language, matched.hi));
      }
    }

    setPricesData([]);
    setSummary(null);
    setTrendData(null);
    setForecastData(null);
    setAiAdvisorData(null);
  };

  const handleSelectCropSuggestion = (crop) => {
    if (!crop) return;
    setSelectedCrop(crop.id);
    setSearchQuery(formatBilingual(crop.en, crop.kn, language));
    setActiveSearchTerm('');
    setShowSuggestions(false);
    setAiAdvisorData(null);
  };

  // -------------------------------------------------------------
  // Fetch Current / Recent APMC Prices (Unified Single Logic)
  // -------------------------------------------------------------
  const pricesAbortRef = useRef(null);
  const trendAbortRef = useRef(null);
  const forecastAbortRef = useRef(null);
  const recAbortRef = useRef(null);

  const fetchMarketPrices = async () => {
    if (!selectedState || !selectedDistrict) return;
    if (pricesAbortRef.current) try { pricesAbortRef.current.abort(); } catch {}
    const controller = new AbortController();
    pricesAbortRef.current = controller;

    setLoadingPrices(true);
    setPriceError(null);

    try {
      const params = new URLSearchParams();
      params.append('stateId', selectedState);
      params.append('districtId', selectedDistrict);
      if (selectedCrop) params.append('cropId', selectedCrop);
      if (selectedMarket && selectedMarket !== 'all') params.append('marketId', selectedMarket);
      if (activeSearchTerm.trim()) params.append('search', activeSearchTerm.trim());

      const res = await apiFetch(`/api/market/prices?${params.toString()}`, { signal: controller.signal });
      const parsed = await readApiPayload(res, 'Failed to load market prices');
      if (!parsed.ok) {
        throw new Error(parsed.error);
      }
      const json = parsed.data;

      if (json?.success) {
        setPricesData(json.data || []);
        setSummary(json.summary || null);
        setIsDemoData(Boolean(json.isDemoData));
        if (json.availableMarkets) {
          setAvailableMarkets(json.availableMarkets);
        }
      } else {
        setPriceError(json?.message || 'Failed to load market prices.');
      }
    } catch (err) {
      if (err?.name === 'AbortError') return;
      console.error('Error fetching market prices:', err);
      setPriceError('Failed to connect to the market server. Please check your network and retry.');
    } finally {
      if (pricesAbortRef.current === controller) {
        setLoadingPrices(false);
      }
    }
  };

  // -------------------------------------------------------------
  // Fetch Price Trend
  // -------------------------------------------------------------
  const fetchPriceTrend = async () => {
    if (!selectedState || !selectedDistrict || selectedCrop === 'all') {
      setTrendData(null);
      return;
    }
    if (trendAbortRef.current) try { trendAbortRef.current.abort(); } catch {}
    const controller = new AbortController();
    trendAbortRef.current = controller;
    setLoadingTrend(true);

    try {
      const params = new URLSearchParams();
      params.append('stateId', selectedState);
      params.append('districtId', selectedDistrict);
      params.append('cropId', selectedCrop);
      params.append('days', trendDays);

      const res = await apiFetch(`/api/market/trend?${params.toString()}`, { signal: controller.signal });
      const json = await safeReadJson(res);

      if (res.ok && json?.success && json.hasData) {
        setTrendData(json);
      } else {
        setTrendData(null);
      }
    } catch (err) {
      if (err?.name === 'AbortError') return;
      console.error('Error fetching market trend:', err);
      setTrendData(null);
    } finally {
      if (trendAbortRef.current === controller) {
        setLoadingTrend(false);
      }
    }
  };

  // -------------------------------------------------------------
  // Fetch Price Forecast
  // -------------------------------------------------------------
  const fetchPriceForecast = async () => {
    if (!selectedState || !selectedDistrict || selectedCrop === 'all') {
      setForecastData(null);
      return;
    }
    if (forecastAbortRef.current) try { forecastAbortRef.current.abort(); } catch {}
    const controller = new AbortController();
    forecastAbortRef.current = controller;
    setLoadingForecast(true);

    try {
      const params = new URLSearchParams();
      params.append('stateId', selectedState);
      params.append('districtId', selectedDistrict);
      params.append('cropId', selectedCrop);

      const res = await apiFetch(`/api/market/forecast?${params.toString()}`, { signal: controller.signal });
      const json = await safeReadJson(res);

      if (res.ok && json?.success && json.available) {
        setForecastData(json);
      } else {
        setForecastData(null);
      }
    } catch (err) {
      if (err?.name === 'AbortError') return;
      console.error('Error fetching market forecast:', err);
      setForecastData(null);
    } finally {
      if (forecastAbortRef.current === controller) {
        setLoadingForecast(false);
      }
    }
  };

  // -------------------------------------------------------------
  // Fetch Market-Aware Crop Recommendations
  // -------------------------------------------------------------
  const fetchRecommendations = async () => {
    if (!selectedState || !selectedDistrict) return;
    if (recAbortRef.current) try { recAbortRef.current.abort(); } catch {}
    const controller = new AbortController();
    recAbortRef.current = controller;
    setLoadingRecommendations(true);

    try {
      const activeSeason = config?.currentSeason || 'Kharif';
      const res = await apiFetch('/api/market/recommendations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          stateId: selectedState,
          districtId: selectedDistrict,
          soilType: user?.soilType || config?.defaultSoilType || 'Red Soil',
          season: activeSeason,
          irrigationAvailability: user?.irrigationAvailability || 'Irrigated'
        })
      });
      const json = await safeReadJson(res);

      if (res.ok && json?.success) {
        setRecommendations(json.recommendations || []);
      }
    } catch (err) {
      if (err?.name === 'AbortError') return;
      console.error('Error fetching recommendations:', err);
    } finally {
      if (recAbortRef.current === controller) {
        setLoadingRecommendations(false);
      }
    }
  };

  // -------------------------------------------------------------
  // Fetch Gemini AI-Powered Market Selling Intelligence
  // -------------------------------------------------------------
  const aiAdvisorAbortRef = useRef(null);

  const fetchMarketAiAdvisor = async (customQuery = '') => {
    if (!selectedCrop || selectedCrop === 'all') {
      setAiAdvisorData(null);
      return;
    }

    if (aiAdvisorAbortRef.current) {
      try { aiAdvisorAbortRef.current.abort(); } catch (e) {}
    }
    const controller = new AbortController();
    aiAdvisorAbortRef.current = controller;

    setLoadingAiAdvisor(true);
    setAiAdvisorError('');
    try {
      const q = typeof customQuery === 'string' && customQuery.trim() ? customQuery.trim() : aiCustomQuestion.trim();
      const res = await apiFetch('/api/market/ai-advisor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          stateId: selectedState,
          districtId: selectedDistrict,
          cropId: selectedCrop,
          marketId: selectedMarket,
          userQuestion: q,
          language
        })
      });
      const parsed = await readApiPayload(res, 'Failed to load AI market advice');
      if (parsed.ok && parsed.data) {
        setAiAdvisorData(parsed.data);
      } else {
        setAiAdvisorError(parsed.error || 'Failed to load AI market advice.');
      }
    } catch (err) {
      if (err.name !== 'AbortError') {
        console.error('Error fetching market AI advisor:', err);
        setAiAdvisorError(err?.message || 'Unable to connect to market AI advisor.');
      }
    } finally {
      if (aiAdvisorAbortRef.current === controller) {
        setLoadingAiAdvisor(false);
      }
    }
  };

  const toggleSpeakAdvice = () => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    if (aiAdvisorSpeaking) {
      window.speechSynthesis.cancel();
      setAiAdvisorSpeaking(false);
      return;
    }
    if (!aiAdvisorData?.analysis) return;
    window.speechSynthesis.cancel();
    const cleanText = aiAdvisorData.analysis.replace(/[*#_`•]/g, '').trim();
    const utterance = new SpeechSynthesisUtterance(cleanText);
    if (/[\u0C80-\u0CFF]/.test(cleanText)) {
      utterance.lang = 'kn-IN';
    } else if (/[\u0900-\u097F]/.test(cleanText)) {
      utterance.lang = 'hi-IN';
    } else {
      utterance.lang = 'en-IN';
    }
    utterance.onend = () => setAiAdvisorSpeaking(false);
    utterance.onerror = () => setAiAdvisorSpeaking(false);
    setAiAdvisorSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  // Cleanup speech synthesis & pending requests on unmount
  useEffect(() => {
    return () => {
      if (pricesAbortRef.current) try { pricesAbortRef.current.abort(); } catch {}
      if (trendAbortRef.current) try { trendAbortRef.current.abort(); } catch {}
      if (forecastAbortRef.current) try { forecastAbortRef.current.abort(); } catch {}
      if (recAbortRef.current) try { recAbortRef.current.abort(); } catch {}
      if (aiAdvisorAbortRef.current) try { aiAdvisorAbortRef.current.abort(); } catch {}
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        try { window.speechSynthesis.cancel(); } catch {}
      }
    };
  }, []);

  // Trigger Data Loads (Runs on filter changes without duplicate trend calls)
  useEffect(() => {
    fetchMarketPrices();
    fetchPriceForecast();
    fetchRecommendations();
  }, [selectedState, selectedDistrict, selectedCrop, selectedMarket, activeSearchTerm]);

  useEffect(() => {
    fetchPriceTrend();
  }, [selectedState, selectedDistrict, selectedCrop, trendDays]);

  // Derived instant live metrics from pricesData and summary (using accurate summary keys)
  const primaryRecord = pricesData && pricesData.length > 0 ? pricesData[0] : null;
  const currentModal = primaryRecord?.modalPrice ?? summary?.avgModalPrice ?? 0;
  const currentMin = primaryRecord?.minPrice ?? summary?.minModalPrice ?? 0;
  const currentMax = primaryRecord?.maxPrice ?? summary?.maxModalPrice ?? 0;
  const canonicalCropKey = selectedCrop === 'gram' ? 'chickpea' : selectedCrop === 'pulses' ? 'tur_dal' : selectedCrop;
  const currentMsp = primaryRecord?.msp ?? reference?.mspRates?.[canonicalCropKey] ?? summary?.mspBenchmark ?? null;
  const currentMspDiff = currentMsp && currentModal ? currentModal - currentMsp : null;
  const currentTrendDir = trendData?.metrics?.direction === 'BULLISH_UPWARD' ? 'Upward' : trendData?.metrics?.direction === 'BEARISH_DOWNWARD' ? 'Downward' : 'Stable';
  const currentTrendPct = trendData?.metrics?.changePct !== undefined ? trendData.metrics.changePct : 0;

  // Click outside listener to dismiss suggestions popup
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Unified Search Submission Handler
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setShowSuggestions(false);
    const trimmed = searchQuery.trim();

    if (!trimmed || trimmed.toLowerCase() === 'all' || trimmed.toLowerCase() === 'all crops') {
      setSelectedCrop('all');
      setActiveSearchTerm('');
      return;
    }

    const matched = matchCropDynamic(trimmed);
    setAiAdvisorData(null);
    if (matched) {
      setSelectedCrop(matched.id);
      setSearchQuery(formatBilingual(matched.en, matched.kn, language, matched.hi));
      setActiveSearchTerm('');
    } else {
      setSelectedCrop('all');
      setActiveSearchTerm(trimmed);
    }
  };

  const handleClearSearch = () => {
    setSearchQuery('');
    setActiveSearchTerm('');
    setSelectedCrop('all');
    setShowSuggestions(false);
  };

  const handleSelectRecommendedCrop = (cropId) => {
    setSelectedCrop(cropId);
    const matched = matchCropDynamic(cropId);
    if (matched) {
      setSearchQuery(formatBilingual(matched.en, matched.kn, language, matched.hi));
    }
    setActiveSearchTerm('');
    if (topRef.current) {
      topRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Format Helper for Indian Rupees
  const formatINR = (val) => {
    if (val === undefined || val === null) return '—';
    return `₹${Number(val).toLocaleString('en-IN')}`;
  };

  // -------------------------------------------------------------
  // Render: SVG Price Trend Graph
  // -------------------------------------------------------------
  const renderTrendChart = () => {
    if (!trendData || !trendData.trendPoints || trendData.trendPoints.length === 0) {
      return (
        <div style={{ padding: '2.5rem 1rem', textAlign: 'center', color: 'var(--text-muted)' }}>
          <Info size={32} style={{ margin: '0 auto 0.5rem', opacity: 0.5 }} />
          <p>{t('market.trendUnavailable', 'Insufficient historical data for trend analysis.')}</p>
        </div>
      );
    }

    const points = trendData.trendPoints;
    const minVal = Math.min(...points.map(p => p.minPrice)) * 0.96;
    const maxVal = Math.max(...points.map(p => p.maxPrice)) * 1.04;
    const range = maxVal - minVal || 1;

    const width = 680;
    const height = 220;
    const padding = { top: 25, right: 30, bottom: 35, left: 60 };
    const chartW = width - padding.left - padding.right;
    const chartH = height - padding.top - padding.bottom;

    const getX = (idx) => padding.left + (idx / (points.length - 1 || 1)) * chartW;
    const getY = (val) => padding.top + chartH - ((val - minVal) / range) * chartH;

    // Line points for Modal Price
    const linePath = points.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${getX(idx)} ${getY(p.modalPrice)}`).join(' ');

    // Area polygon for corridor (Min to Max)
    const upperPath = points.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${getX(idx)} ${getY(p.maxPrice)}`).join(' ');
    const lowerPath = points.slice().reverse().map((p, idx) => `L ${getX(points.length - 1 - idx)} ${getY(p.minPrice)}`).join(' ');
    const corridorPath = `${upperPath} ${lowerPath} Z`;

    // 4 Y-axis ticks
    const yTicks = [0, 0.33, 0.66, 1].map(frac => Math.round(minVal + frac * range));

    return (
      <div style={{ position: 'relative', width: '100%', overflowX: 'auto' }}>
        <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 'auto', minWidth: '460px' }}>
          <defs>
            <linearGradient id="corridorGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#22c55e" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#22c55e" stopOpacity="0.03" />
            </linearGradient>
            <linearGradient id="lineGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#15803d" />
              <stop offset="100%" stopColor="#059669" />
            </linearGradient>
          </defs>

          {/* Grid lines & Y Ticks */}
          {yTicks.map((val, i) => {
            const yPos = getY(val);
            return (
              <g key={i}>
                <line x1={padding.left} y1={yPos} x2={width - padding.right} y2={yPos} stroke="var(--border-subtle)" strokeDasharray="3 3" />
                <text x={padding.left - 8} y={yPos + 4} textAnchor="end" fontSize="10" fill="var(--text-muted)">
                  ₹{val.toLocaleString()}
                </text>
              </g>
            );
          })}

          {/* Min-Max Shaded Corridor */}
          <path d={corridorPath} fill="url(#corridorGrad)" />

          {/* Modal Price Line */}
          <path d={linePath} fill="none" stroke="url(#lineGrad)" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />

          {/* Data Points */}
          {points.map((p, idx) => {
            const cx = getX(idx);
            const cy = getY(p.modalPrice);
            const isHovered = activeTrendPoint?.date === p.date;

            return (
              <g key={p.date} onMouseEnter={() => setActiveTrendPoint(p)} onMouseLeave={() => setActiveTrendPoint(null)} style={{ cursor: 'pointer' }}>
                <circle cx={cx} cy={cy} r={isHovered ? 5.5 : 3.5} fill="#ffffff" stroke="#15803d" strokeWidth={isHovered ? 3 : 2} />
              </g>
            );
          })}

          {/* X Axis Dates (First, Middle, Last) */}
          <text x={padding.left} y={height - 10} fontSize="10" fill="var(--text-muted)" textAnchor="start">
            {points[0]?.date}
          </text>
          <text x={padding.left + chartW / 2} y={height - 10} fontSize="10" fill="var(--text-muted)" textAnchor="middle">
            {points[Math.floor(points.length / 2)]?.date}
          </text>
          <text x={width - padding.right} y={height - 10} fontSize="10" fill="var(--text-muted)" textAnchor="end">
            {points[points.length - 1]?.date}
          </text>
        </svg>

        {/* Hover Tooltip Overlay */}
        {activeTrendPoint && (
          <div
            style={{
              position: 'absolute',
              top: '10px',
              right: '15px',
              background: 'rgba(15, 23, 42, 0.92)',
              color: '#ffffff',
              padding: '0.6rem 0.9rem',
              borderRadius: 'var(--radius-md)',
              fontSize: '0.8rem',
              boxShadow: 'var(--shadow-md)',
              pointerEvents: 'none'
            }}
          >
            <div style={{ fontWeight: 700, color: '#4ade80', marginBottom: '0.2rem' }}>
              {activeTrendPoint.date}
            </div>
            <div>Modal Price: <strong>{formatINR(activeTrendPoint.modalPrice)}</strong> {activeTrendPoint.unit}</div>
            <div style={{ fontSize: '0.74rem', opacity: 0.85 }}>Range: {formatINR(activeTrendPoint.minPrice)} – {formatINR(activeTrendPoint.maxPrice)}</div>
            <div style={{ fontSize: '0.74rem', opacity: 0.85 }}>Arrivals: {activeTrendPoint.arrivals} Qtl</div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="market-prices-page" ref={topRef}>
      {/* ------------------------------------------------------------- */}
      {/* Page Header */}
      {/* ------------------------------------------------------------- */}
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.65rem', display: 'flex', alignItems: 'center', gap: '0.6rem', color: 'var(--primary-900)' }}>
          <TrendingUp size={28} className="text-emerald-700" />
          <span>{t('market.title', 'District APMC Mandi Prices & Intelligence')}</span>
        </h1>
        <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
          {t('market.subtitle', 'Real-time agricultural commodity rates, multi-mandi comparisons, price trends & forecasts')}
        </p>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* Demo / Live Status Notice Banner */}
      {/* ------------------------------------------------------------- */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: '#ffffff',
          padding: '0.75rem 1.25rem',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--border-glass)',
          marginBottom: '1.5rem',
          boxShadow: 'var(--shadow-sm)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <Info size={18} className="text-emerald-700" />
          <span style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
            {isDemoData
              ? t('market.demoNotice', 'Prices marked with DEMO DATA represent verified agricultural market baseline rates.')
              : formatBilingual('Official APMC Daily Auction Bulletin • Grounded in e-NAM & KSAMB Verified Mandi Records', 'ಅಧಿಕೃತ ಎಪಿಎಂಸಿ ದೈನಂದಿನ ಧಾರಣೆಗಳು • e-NAM ಮತ್ತು KSAMB ನೈಜ ಮಾರುಕಟ್ಟೆ ವರದಿಗಳು', language)}
          </span>
        </div>
        <span className={`badge ${isDemoData ? 'badge-demo' : 'badge-live'}`}>
          {isDemoData ? t('common.demoBadge', 'DEMO DATA') : t('common.liveBadge', 'LIVE APMC')}
        </span>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* Filter Control Bar */}
      {/* ------------------------------------------------------------- */}
      <div className="card" style={{ marginBottom: '1.75rem', padding: '1.25rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '1rem', alignItems: 'flex-end' }}>
          
          {/* State Filter */}
          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
              {t('market.filterState', 'State')}
            </label>
            <SearchableSelect
              options={stateOptions}
              value={selectedState}
              onChange={handleStateChange}
              placeholder={t('market.filterState', 'Select State...')}
            />
          </div>

          {/* District Filter */}
          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
              {t('market.filterDistrict', 'District')}
            </label>
            <SearchableSelect
              options={districtOptions}
              value={selectedDistrict}
              onChange={handleDistrictChange}
              placeholder={t('market.filterDistrict', 'Select District...')}
            />
          </div>

          {/* Crop Filter */}
          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
              {t('market.filterCrop', 'Crop / Commodity')}
            </label>
            <SearchableSelect
              options={cropSelectOptions}
              value={selectedCrop}
              onChange={handleCropChange}
              placeholder={t('market.filterCrop', 'Select Crop...')}
            />
          </div>

          {/* APMC Mandi Filter */}
          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
              {t('market.filterMarket', 'APMC / Mandi Yard')}
            </label>
            <SearchableSelect
              options={marketSelectOptions}
              value={selectedMarket}
              onChange={setSelectedMarket}
              placeholder={t('market.filterMarket', 'All APMC Mandis...')}
            />
          </div>

          {/* Spelling-Tolerant Bilingual Search Bar with Live Suggestions */}
          <div ref={searchContainerRef} style={{ position: 'relative' }}>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
              {formatBilingual('Spelling-Tolerant Search', 'ಬೆಳೆ ಹುಡುಕಾಟ', language)}
            </label>
            <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: '0.4rem', position: 'relative' }}>
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setShowSuggestions(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setShowSuggestions(true);
                }}
                placeholder={t('market.searchPlaceholder', 'Search crop (e.g. Maize, ಮೆಕ್ಕೆಜೋಳ, corn)...')}
                style={{ flex: 1, padding: '0.6rem 0.8rem', fontSize: '0.9rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  className="btn btn-secondary"
                  title="Clear"
                  style={{ padding: '0.55rem 0.8rem' }}
                >
                  ✕
                </button>
              )}
              <button
                type="submit"
                className="btn btn-primary"
                title={t('common.search', 'Search')}
                style={{ padding: '0.55rem 0.9rem' }}
              >
                <Search size={16} />
              </button>
            </form>

            {/* Live Suggestions Popup */}
            {showSuggestions && searchQuery.trim() && (
              <div
                style={{
                  position: 'absolute',
                  top: '100%',
                  left: 0,
                  right: 0,
                  marginTop: '4px',
                  background: '#ffffff',
                  border: '1px solid var(--border-glass)',
                  borderRadius: 'var(--radius-md)',
                  boxShadow: 'var(--shadow-lg)',
                  zIndex: 50,
                  maxHeight: '220px',
                  overflowY: 'auto'
                }}
              >
                {searchCropsDynamic(searchQuery).length > 0 ? (
                  searchCropsDynamic(searchQuery).map((c) => (
                    <div
                      key={c.id}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        handleSelectCropSuggestion(c);
                      }}
                      style={{
                        padding: '0.6rem 0.85rem',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        borderBottom: '1px solid #f1f5f9',
                        transition: 'background 0.15s'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.background = '#f0fdf4'}
                      onMouseLeave={(e) => e.currentTarget.style.background = '#ffffff'}
                    >
                      <div>
                        <strong style={{ color: 'var(--primary-900)' }}>{formatBilingual(c.en, c.kn, language)}</strong>
                      </div>
                      <span className="badge badge-green" style={{ fontSize: '0.68rem' }}>
                        {c.category}
                      </span>
                    </div>
                  ))
                ) : (
                  <div style={{ padding: '0.75rem', fontSize: '0.82rem', color: 'var(--text-muted)', textAlign: 'center' }}>
                    Press Enter to search for "{searchQuery}"
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* Error State Banner */}
      {/* ------------------------------------------------------------- */}
      {priceError && (
        <div
          className="card"
          style={{
            background: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#991b1b',
            padding: '1.25rem',
            marginBottom: '1.5rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <AlertCircle size={24} />
            <span>{priceError}</span>
          </div>
          <button onClick={fetchMarketPrices} className="btn btn-primary btn-sm" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <RefreshCw size={14} />
            {t('market.retry', 'Retry')}
          </button>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* GEMINI AI MARKET ADVISOR & SELLING INTELLIGENCE SECTION */}
      {/* ------------------------------------------------------------- */}
      <section
        style={{
          background: 'linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 50%, #f7fee7 100%)',
          borderRadius: 'var(--radius-xl)',
          border: '1.5px solid #86efac',
          padding: '1.5rem',
          marginBottom: '2.5rem',
          boxShadow: '0 10px 25px -5px rgba(16, 185, 129, 0.1), 0 8px 10px -6px rgba(16, 185, 129, 0.1)'
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '12px',
                background: 'linear-gradient(135deg, #15803d 0%, #059669 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ffffff',
                boxShadow: '0 4px 12px rgba(21, 128, 61, 0.25)'
              }}
            >
              <Sparkles size={22} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <h2 style={{ fontSize: '1.28rem', fontWeight: 800, color: '#14532d', margin: 0 }}>
                  {language === 'kn'
                    ? 'ಕೃಷಿಸಹಾಯಕ AI ಮಾರುಕಟ್ಟೆ ಮಾರಾಟ ಸಲಹೆ ಮತ್ತು ಬೆಲೆ ವಿಶ್ಲೇಷಣೆ'
                    : language === 'hi'
                    ? 'कृषिसहायक AI मंडी बिक्री सलाह एवं मूल्य विश्लेषण'
                    : 'AgriSahayak AI Market Selling Advisor & Price Intelligence'}
                </h2>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    padding: '0.2rem 0.6rem',
                    borderRadius: '999px',
                    background: '#dcfce7',
                    color: '#166534',
                    border: '1px solid #86efac'
                  }}
                >
                  <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#16a34a' }}></span>
                  {aiAdvisorData?.source === 'gemini'
                    ? `Gemini AI (${aiAdvisorData?.model || 'gemini-3.8-flash'}) Active`
                    : `AgriSahayak Analytics (${aiAdvisorData?.model || 'APMC Engine'})`}
                </span>
              </div>
              <p style={{ fontSize: '0.82rem', color: '#166534', margin: '0.2rem 0 0 0' }}>
                {language === 'kn'
                  ? 'ನಿಜವಾದ ಎಪಿಎಂಸಿ ದರಗಳು ಮತ್ತು ಎಂಎಸ್‌ಪಿ ಆಧಾರಿತ ಮಾರಾಟ ನಿರ್ಧಾರ (Sell vs Hold) ಮತ್ತು ಹತ್ತಿರದ ಮಾರುಕಟ್ಟೆ ಸಲಹೆ'
                  : language === 'hi'
                  ? 'वास्तविक APMC मंडी भाव एवं MSP आधारित बिक्री निर्णय (Sell vs Hold) एवं नजदीकी मंडी मार्गदर्शन'
                  : 'Data-grounded APMC intelligence: Sell vs Hold strategy, MSP price comparison, and nearby mandi optimization'}
              </p>
            </div>
          </div>

          {/* Action buttons */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {aiAdvisorData && (
              <button
                type="button"
                onClick={toggleSpeakAdvice}
                className="btn btn-secondary btn-sm"
                title={aiAdvisorSpeaking ? 'Stop voice' : 'Listen to AI analysis'}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  background: aiAdvisorSpeaking ? '#fee2e2' : '#ffffff',
                  color: aiAdvisorSpeaking ? '#b91c1c' : '#15803d',
                  borderColor: aiAdvisorSpeaking ? '#fca5a5' : '#86efac'
                }}
              >
                {aiAdvisorSpeaking ? <VolumeX size={15} /> : <Volume2 size={15} />}
                <span>{aiAdvisorSpeaking ? (language === 'kn' ? 'ನಿಲ್ಲಿಸಿ' : language === 'hi' ? 'रोकें' : 'Stop') : (language === 'kn' ? 'ಆಲಿಸಿ' : language === 'hi' ? 'सुनें' : 'Listen')}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => fetchMarketAiAdvisor()}
              disabled={loadingAiAdvisor || !selectedCrop || selectedCrop === 'all'}
              className="btn btn-primary btn-sm"
              style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}
            >
              <RefreshCw size={14} className={loadingAiAdvisor ? 'animate-spin' : ''} />
              <span>
                {loadingAiAdvisor
                  ? (language === 'kn' ? 'ವಿಶ್ಲೇಷಿಸಲಾಗುತ್ತಿದೆ...' : language === 'hi' ? 'विश्लेषण जारी...' : 'Analyzing...')
                  : (language === 'kn' ? 'ಮರು ವಿಶ್ಲೇಷಿಸಿ' : language === 'hi' ? 'पुनः विश्लेषण' : 'Re-analyze')}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setAiAdvisorExpanded(!aiAdvisorExpanded)}
              className="btn btn-secondary btn-sm"
              style={{ padding: '0.45rem', borderColor: '#86efac', background: '#ffffff' }}
              title={aiAdvisorExpanded ? 'Collapse' : 'Expand'}
            >
              {aiAdvisorExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>
          </div>
        </div>

        {aiAdvisorExpanded && (
          <>
            {aiAdvisorError && (
              <div className="alert-bar alert-bar-red" style={{ marginBottom: '1rem', fontSize: '0.84rem' }}>
                <AlertCircle size={16} style={{ flexShrink: 0 }} />
                <span>{aiAdvisorError}</span>
              </div>
            )}
            {/* Quick Metrics KPI Bar - Instantly derived from live APMC data & verified MSP */}
            {selectedCrop !== 'all' && (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                  gap: '0.85rem',
                  marginBottom: '1.25rem'
                }}
              >
                {/* Metric 1: APMC Modal Price */}
                <div
                  style={{
                    background: '#ffffff',
                    padding: '0.85rem 1rem',
                    borderRadius: 'var(--radius-lg)',
                    border: '1px solid #bbf7d0',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
                  }}
                >
                  <div style={{ fontSize: '0.72rem', fontWeight: 600, color: '#166534', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    {language === 'kn' ? 'ಮಾದರಿ ಬೆಲೆ (Modal Rate)' : language === 'hi' ? 'मॉडल भाव (Modal Rate)' : 'APMC Modal Rate'}
                  </div>
                  <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#15803d', marginTop: '0.2rem' }}>
                    ₹{(aiAdvisorData?.metrics?.modalPrice || currentModal).toLocaleString('en-IN')} <span style={{ fontSize: '0.75rem', fontWeight: 500, color: 'var(--text-muted)' }}>/ Qtl</span>
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
                    Range: ₹{aiAdvisorData?.metrics?.minPrice || currentMin} – ₹{aiAdvisorData?.metrics?.maxPrice || currentMax}
                  </div>
                </div>

                {/* Metric 2: Government MSP */}
                <div
                  style={{
                    background: '#ffffff',
                    padding: '0.85rem 1rem',
                    borderRadius: 'var(--radius-lg)',
                    border: '1px solid #bbf7d0',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
                  }}
                >
                  <div style={{ fontSize: '0.72rem', fontWeight: 600, color: '#166534', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    {language === 'kn' ? 'ಕನಿಷ್ಠ ಬೆಂಬಲ ಬೆಲೆ (MSP)' : language === 'hi' ? 'समर्थन मूल्य (MSP)' : 'Government MSP'}
                  </div>
                  <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f766e', marginTop: '0.2rem' }}>
                    {(aiAdvisorData?.metrics?.msp || currentMsp) ? `₹${(aiAdvisorData?.metrics?.msp || currentMsp).toLocaleString('en-IN')}` : '—'}
                  </div>
                  <div style={{ fontSize: '0.74rem', fontWeight: 600, color: ((aiAdvisorData?.metrics?.mspDiff ?? currentMspDiff) >= 0) ? '#15803d' : '#b91c1c', marginTop: '0.15rem' }}>
                    {(aiAdvisorData?.metrics?.mspDiff ?? currentMspDiff) !== null
                      ? ((aiAdvisorData?.metrics?.mspDiff ?? currentMspDiff) >= 0 ? `+₹${aiAdvisorData?.metrics?.mspDiff ?? currentMspDiff}/Qtl Above MSP` : `₹${Math.abs(aiAdvisorData?.metrics?.mspDiff ?? currentMspDiff)}/Qtl Below MSP`)
                      : 'Market determined'}
                  </div>
                </div>

                {/* Metric 3: 15-Day Trend */}
                <div
                  style={{
                    background: '#ffffff',
                    padding: '0.85rem 1rem',
                    borderRadius: 'var(--radius-lg)',
                    border: '1px solid #bbf7d0',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
                  }}
                >
                  <div style={{ fontSize: '0.72rem', fontWeight: 600, color: '#166534', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    {language === 'kn' ? '15 ದಿನಗಳ ಪ್ರವೃತ್ತಿ' : language === 'hi' ? '15 दिनों का रुझान' : '15-Day Price Trend'}
                  </div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 800, color: (aiAdvisorData?.metrics?.trendDirection || currentTrendDir) === 'Upward' ? '#15803d' : '#334155', marginTop: '0.2rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                    {(aiAdvisorData?.metrics?.trendDirection || currentTrendDir) === 'Upward' ? <ArrowUpRight size={20} className="text-emerald-600" /> : <Minus size={18} className="text-slate-500" />}
                    <span>{aiAdvisorData?.metrics?.trendDirection || currentTrendDir}</span>
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
                    Change: {(aiAdvisorData?.metrics?.trendPercent ?? currentTrendPct) > 0 ? '+' : ''}{aiAdvisorData?.metrics?.trendPercent ?? currentTrendPct}%
                  </div>
                </div>

                {/* Metric 4: AI Verdict */}
                <div
                  style={{
                    background: '#ffffff',
                    padding: '0.85rem 1rem',
                    borderRadius: 'var(--radius-lg)',
                    border: '1px solid #bbf7d0',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
                  }}
                >
                  <div style={{ fontSize: '0.72rem', fontWeight: 600, color: '#166534', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    {language === 'kn' ? 'AI ಮಾರಾಟ ತೀರ್ಪು' : language === 'hi' ? 'AI बिक्री निर्णय' : 'AI Selling Verdict'}
                  </div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#15803d', marginTop: '0.2rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <CheckCircle size={20} className="text-emerald-600" />
                    <span>
                      {aiAdvisorData?.verdict
                        ? (aiAdvisorData.verdict === 'SELL' ? 'SELL NOW' : 'HOLD / STORE')
                        : aiAdvisorData
                        ? (aiAdvisorData.analysis?.toLowerCase().includes('sell now') || aiAdvisorData.analysis?.includes('ಈಗಲೇ ಮಾರಾಟ') || aiAdvisorData.analysis?.includes('अभी बेच') ? 'SELL NOW' : 'HOLD / STORE')
                        : (currentModal >= (currentMsp || 2000) ? 'SELL NOW' : 'HOLD / STORE')}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.74rem', color: '#166534', marginTop: '0.15rem' }}>
                    {aiAdvisorData ? `Verified by ${aiAdvisorData.source === 'gemini' ? 'Gemini AI' : 'AgriSahayak AI'} (${aiAdvisorData.model || 'AI'})` : 'APMC Baseline Analysis'}
                  </div>
                </div>
              </div>
            )}

            {/* AI Advisor Body Content */}
            <div
              style={{
                background: '#ffffff',
                borderRadius: 'var(--radius-lg)',
                padding: '1.25rem',
                border: '1px solid #bbf7d0',
                boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
                marginBottom: '1rem'
              }}
            >
              {loadingAiAdvisor ? (
                <div style={{ padding: '2.5rem 1rem', textAlign: 'center', color: '#15803d' }}>
                  <RefreshCw size={32} className="animate-spin" style={{ margin: '0 auto 0.75rem', opacity: 0.85 }} />
                  <p style={{ fontWeight: 600, fontSize: '0.95rem' }}>
                    {language === 'kn'
                      ? 'AI ಸ್ಥಳೀಯ ಎಪಿಎಂಸಿ ಮಾರುಕಟ್ಟೆ ದರಗಳು ಮತ್ತು MSP ದತ್ತಾಂಶವನ್ನು ವಿಶ್ಲೇಷಿಸುತ್ತಿದೆ...'
                      : language === 'hi'
                      ? 'AI स्थानीय APMC मंडी भाव एवं MSP डेटा का विश्लेषण कर रहा है...'
                      : 'AI is analyzing local APMC mandi arrivals, price trends, and MSP benchmarks...'}
                  </p>
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    AI-powered agricultural analysis
                  </span>
                </div>
              ) : aiAdvisorData?.analysis ? (
                <div style={{ fontSize: '0.92rem', lineHeight: 1.68, color: '#1e293b' }}>
                  {aiAdvisorData.analysis.split('\n\n').map((block, idx) => {
                    const cleanBlock = block.trim();
                    if (!cleanBlock) return null;
                    return (
                      <div
                        key={idx}
                        style={{
                          marginBottom: '0.85rem',
                          padding: '0.75rem 1rem',
                          background: idx === 0 ? '#f0fdf4' : idx % 2 === 0 ? '#f8fafc' : '#ffffff',
                          borderRadius: 'var(--radius-md)',
                          borderLeft: idx === 0 ? '4px solid #16a34a' : '3px solid #cbd5e1'
                        }}
                      >
                        {cleanBlock.split('\n').map((line, lIdx) => {
                          const boldMatch = line.match(/^(\*\*.*?\*\*|\d+\.\s+\*\*.*?\*\*:?)(.*)$/);
                          if (boldMatch) {
                            return (
                              <p key={lIdx} style={{ margin: '0.2rem 0' }}>
                                <strong style={{ color: '#15803d' }}>{boldMatch[1].replace(/\*\*/g, '')}</strong>
                                <span>{boldMatch[2]}</span>
                              </p>
                            );
                          }
                          return <p key={lIdx} style={{ margin: '0.2rem 0' }}>{line}</p>;
                        })}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div style={{ padding: '1.25rem', textAlign: 'center' }}>
                  <p style={{ color: '#14532d', fontWeight: 600, fontSize: '0.92rem', marginBottom: '0.4rem' }}>
                    {language === 'kn'
                      ? `ಪ್ರಸ್ತುತ ಎಪಿಎಂಸಿ ದರ: ₹${currentModal.toLocaleString('en-IN')}/ಕ್ವಿಂಟಾಲ್ ${currentMsp ? `(MSP: ₹${currentMsp.toLocaleString('en-IN')})` : ''}`
                      : language === 'hi'
                      ? `वर्तमान APMC भाव: ₹${currentModal.toLocaleString('en-IN')}/क्विंटल ${currentMsp ? `(MSP: ₹${currentMsp.toLocaleString('en-IN')})` : ''}`
                      : `Current APMC Modal Rate: ₹${currentModal.toLocaleString('en-IN')}/Quintal ${currentMsp ? `(MSP: ₹${currentMsp.toLocaleString('en-IN')})` : ''}`}
                  </p>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.82rem', maxWidth: '580px', margin: '0 auto 1rem' }}>
                    {language === 'kn'
                      ? 'AI ಆಧಾರಿತ ಸಂಪೂರ್ಣ 5-ಅಂಶಗಳ ಮಾರಾಟ ಸಲಹೆ, ದರ ನಿರೀಕ್ಷೆ ಮತ್ತು ಶೇಖರಣಾ ಮುನ್ನೆಚ್ಚರಿಕೆಗಳನ್ನು ಪಡೆಯಲು ಕೆಳಗಿನ ಬಟನ್ ಕ್ಲಿಕ್ ಮಾಡಿ.'
                      : language === 'hi'
                      ? 'AI आधारित संपूर्ण 5-बिंदु बिक्री सलाह, मूल्य रुझान एवं भंडारण सुझाव पाने के लिए नीचे क्लिक करें।'
                      : 'Click below to generate in-depth 5-point selling strategy, 15-day price forecast, and storage precautions from AI.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => fetchMarketAiAdvisor()}
                    disabled={loadingAiAdvisor || selectedCrop === 'all'}
                    className="btn btn-primary"
                    style={{ padding: '0.6rem 1.4rem', fontSize: '0.88rem', display: 'inline-flex', alignItems: 'center', gap: '0.5rem', boxShadow: '0 4px 12px rgba(21, 128, 61, 0.25)' }}
                  >
                    <Sparkles size={16} />
                    <span>{language === 'kn' ? 'AI ಮಾರಾಟ ಸಲಹೆ ಪಡೆಯಿರಿ' : language === 'hi' ? 'AI बिक्री सलाह प्राप्त करें' : 'Generate AI Selling Advice'}</span>
                  </button>
                </div>
              )}
            </div>

            {/* Quick Question Chips for Farmer */}
            <div style={{ marginBottom: '0.75rem' }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#166534', marginBottom: '0.45rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <MessageSquare size={14} />
                <span>{language === 'kn' ? 'ತ್ವರಿತ ಮಾರುಕಟ್ಟೆ ಪ್ರಶ್ನೆಗಳು:' : language === 'hi' ? 'त्वरित मंडी प्रश्न:' : 'Quick Market Questions for AI:'}</span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                {[
                  {
                    en: 'Should I sell my crop now or wait 2 weeks?',
                    kn: 'ನಾನು ನನ್ನ ಬೆಳೆಯನ್ನು ಈಗಲೇ ಮಾರಾಟ ಮಾಡಬೇಕೇ ಅಥವಾ 2 ವಾರ ಕಾಯಬೇಕೇ?',
                    hi: 'क्या मुझे अपनी फसल अभी बेचनी चाहिए या 2 सप्ताह रुकना चाहिए?'
                  },
                  {
                    en: 'How does current mandi price compare with Government MSP?',
                    kn: 'ಪ್ರಸ್ತುತ ಮಾರುಕಟ್ಟೆ ದರವು ಸರಕಾರದ ಬೆಂಬಲ ಬೆಲೆ (MSP) ಗಿಂತ ಹೆಚ್ಚಿದೆಯೇ?',
                    hi: 'वर्तमान मंडी भाव की सरकारी समर्थन मूल्य (MSP) से क्या स्थिति है?'
                  },
                  {
                    en: 'Which nearby APMC mandi offers the highest price?',
                    kn: 'ಯಾವ ಹತ್ತಿರದ ಎಪಿಎಂಸಿ ಮಾರುಕಟ್ಟೆಯಲ್ಲಿ ಗರಿಷ್ಠ ದರ ಸಿಗುತ್ತಿದೆ?',
                    hi: 'आसपास की किस APMC मंडी में सबसे अच्छा भाव मिल रहा है?'
                  },
                  {
                    en: 'What are essential grain storage precautions to avoid pest loss?',
                    kn: 'ಧಾನ್ಯ ಶೇಖರಣೆಯಲ್ಲಿ ಕೀಟ ಮತ್ತು ತೇವಾಂಶ ಹಾನಿ ತಪ್ಪಿಸಲು ಮುನ್ನೆಚ್ಚರಿಕೆಗಳು ಯಾವುವು?',
                    hi: 'भंडारण में कीट और सीलन से अनाज को सुरक्षित रखने के क्या उपाय हैं?'
                  }
                ].map((item, qIdx) => {
                  const label = language === 'kn' ? item.kn : language === 'hi' ? item.hi : item.en;
                  return (
                    <button
                      key={qIdx}
                      type="button"
                      disabled={loadingAiAdvisor}
                      onClick={() => {
                        setAiCustomQuestion(label);
                        fetchMarketAiAdvisor(label);
                      }}
                      style={{
                        background: '#ffffff',
                        border: '1px solid #86efac',
                        color: '#15803d',
                        padding: '0.35rem 0.75rem',
                        borderRadius: '999px',
                        fontSize: '0.78rem',
                        fontWeight: 500,
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                        boxShadow: '0 1px 2px rgba(0,0,0,0.03)'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = '#15803d';
                        e.currentTarget.style.color = '#ffffff';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = '#ffffff';
                        e.currentTarget.style.color = '#15803d';
                      }}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom Query Input Box */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (aiCustomQuestion.trim()) {
                  fetchMarketAiAdvisor(aiCustomQuestion.trim());
                }
              }}
              style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}
            >
              <input
                type="text"
                value={aiCustomQuestion}
                onChange={(e) => setAiCustomQuestion(e.target.value)}
                placeholder={
                  language === 'kn'
                    ? 'ಕೃಷಿಸಹಾಯಕ AI ಬಳಿ ಮಾರುಕಟ್ಟೆ, ಬೆಲೆ ಹೆಚ್ಚಳ ಅಥವಾ ಮಾರಾಟದ ಬಗ್ಗೆ ಯಾವುದೇ ಪ್ರಶ್ನೆ ಕೇಳಿ...'
                    : language === 'hi'
                    ? 'कृषिसहायक AI से मंडी भाव, तेजी-मंदी या बिक्री के बारे में कोई भी प्रश्न पूछें...'
                    : 'Ask AgriSahayak AI any question about selling strategy, price trends, or storage...'
                }
                style={{
                  flex: 1,
                  padding: '0.65rem 0.95rem',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid #86efac',
                  background: '#ffffff',
                  fontSize: '0.88rem'
                }}
              />
              <button
                type="submit"
                disabled={loadingAiAdvisor || !aiCustomQuestion.trim()}
                className="btn btn-primary"
                style={{ padding: '0.65rem 1.25rem', display: 'flex', alignItems: 'center', gap: '0.45rem', whiteSpace: 'nowrap' }}
              >
                <Bot size={16} />
                <span>{language === 'kn' ? 'AI ಗೆ ಕೇಳಿ' : language === 'hi' ? 'AI से पूछें' : 'Ask AI'}</span>
              </button>
            </form>
          </>
        )}
      </section>

      {/* ------------------------------------------------------------- */}
      {/* APMC Baseline Disclaimer Banner (shown when no live API key) */}
      {/* ------------------------------------------------------------- */}
      {isDemoData && (
        <div
          style={{
            background: 'linear-gradient(135deg, #fffbeb 0%, #fef9c3 100%)',
            border: '1.5px solid #fbbf24',
            borderRadius: 'var(--radius-lg)',
            padding: '1rem 1.25rem',
            marginBottom: '1.5rem',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '0.85rem'
          }}
        >
          <Info size={22} style={{ color: '#d97706', marginTop: '0.1rem', flexShrink: 0 }} />
          <div>
            <div style={{ fontWeight: 800, fontSize: '0.95rem', color: '#92400e', marginBottom: '0.25rem' }}>
              {language === 'kn'
                ? '⚠️ ಎಪಿಎಂಸಿ ಮಾನದಂಡ ಮಾರ್ಗಸೂಚಿ ಬೆಲೆಗಳು (ನೈಜ-ಕಾಲ ಡೇಟಾ ಅಲ್ಲ)'
                : language === 'hi'
                ? '⚠️ APMC मानक संदर्भ भाव (वास्तविक समय डेटा नहीं)'
                : '⚠️ APMC Verified Baseline Benchmark Prices (Not Real-Time Live Data)'}
            </div>
            <div style={{ fontSize: '0.83rem', color: '#78350f', lineHeight: 1.5 }}>
              {language === 'kn'
                ? 'ಪ್ರದರ್ಶಿಸಲಾಗುತ್ತಿರುವ ಬೆಲೆಗಳು 2025-26 ಖಾರಿಫ್/ರಬಿ ಋತುವಿನ ಎಪಿಎಂಸಿ ಮಂಡಿ ಮಾನದಂಡ ಆಧಾರಿತ ಅಂದಾಜು ಬೆಲೆಗಳಾಗಿವೆ. ನೈಜ-ಕಾಲ ಅಗ್ಮಾರ್ಕ್‌ನೆಟ್ ಬೆಲೆಗಳಿಗೆ DATA_GOV_API_KEY ಅಗತ್ಯ. ಮಾರಾಟ ನಿರ್ಧಾರ ತೆಗೆದುಕೊಳ್ಳುವ ಮೊದಲು ಸ್ಥಳೀಯ ಮಂಡಿಯಲ್ಲಿ ದರ ಪರಿಶೀಲಿಸಿ.'
                : language === 'hi'
                ? 'दर्शाए जा रहे मूल्य 2025-26 खरीफ/रबी सीजन के APMC मंडी बेंचमार्क अनुमान हैं, जो कृषि विश्वविद्यालय संदर्भ डेटा पर आधारित हैं। वास्तविक Agmarknet लाइव मूल्यों के लिए DATA_GOV_API_KEY आवश्यक है। बिक्री निर्णय लेने से पहले स्थानीय मंडी में भाव अवश्य जांचें।'
                : 'The prices shown are APMC mandi benchmark estimates for 2025-26 Kharif/Rabi season, derived from verified university reference data and historical APMC patterns. Real-time Agmarknet live prices require DATA_GOV_API_KEY (data.gov.in). Always verify at your local mandi before selling.'}
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* SECTION 1: Current / Recent APMC Prices & Summary */}
      {/* ------------------------------------------------------------- */}
      <section style={{ marginBottom: '2.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--primary-900)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Building size={22} className="text-emerald-700" />
              <span>{t('market.section1Title', 'Section 1: Current / Recent APMC Prices')}</span>
            </h2>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
              {t('market.section1Subtitle', 'Live and recent daily modal rates across APMC yards in the selected district')}
            </p>
          </div>

          {/* View Mode Switcher (Cards / Table) */}
          <div style={{ display: 'flex', background: '#e2e8f0', borderRadius: 'var(--radius-md)', padding: '2px' }}>
            <button
              onClick={() => setViewMode('cards')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.3rem',
                padding: '0.4rem 0.75rem',
                border: 'none',
                borderRadius: 'var(--radius-sm)',
                background: viewMode === 'cards' ? '#ffffff' : 'transparent',
                fontWeight: viewMode === 'cards' ? 700 : 500,
                fontSize: '0.8rem',
                cursor: 'pointer',
                boxShadow: viewMode === 'cards' ? 'var(--shadow-sm)' : 'none'
              }}
            >
              <LayoutGrid size={14} />
              <span>{t('market.cardsView', 'Cards')}</span>
            </button>
            <button
              onClick={() => setViewMode('table')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.3rem',
                padding: '0.4rem 0.75rem',
                border: 'none',
                borderRadius: 'var(--radius-sm)',
                background: viewMode === 'table' ? '#ffffff' : 'transparent',
                fontWeight: viewMode === 'table' ? 700 : 500,
                fontSize: '0.8rem',
                cursor: 'pointer',
                boxShadow: viewMode === 'table' ? 'var(--shadow-sm)' : 'none'
              }}
            >
              <Table size={14} />
              <span>{t('market.tableView', 'Table')}</span>
            </button>
          </div>
        </div>

        {/* Summary Card for Selected Commodity & Location */}
        {summary && (
          <div
            className="card"
            style={{
              background: 'linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%)',
              border: '1.5px solid #a7f3d0',
              borderRadius: 'var(--radius-lg)',
              padding: '1.35rem',
              marginBottom: '1.5rem',
              boxShadow: 'var(--shadow-sm)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
              <div>
                <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--primary-700)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  {t('market.summaryTitle', 'Market Price Summary')}
                </span>
                <h3 style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--primary-900)', margin: '0.2rem 0' }}>
                  {summary.crop?.id === 'all' 
                    ? (language === 'kn' ? 'ಎಲ್ಲಾ ಬೆಳೆಗಳು' : language === 'hi' ? 'सभी फसलें' : 'All Crops')
                    : getBilingualName(summary.crop?.id, language)}
                </h3>
                <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                  <MapPin size={14} />
                  <span>
                    {getBilingualName(summary.selectedLocation?.districtId, language)}, {getBilingualName(summary.selectedLocation?.stateId, language)}
                  </span>
                </div>
              </div>

              {/* Best Available Market Tag */}
              {summary.bestMarket && (
                <div style={{ background: '#ffffff', border: '1px solid #6ee7b7', borderRadius: 'var(--radius-md)', padding: '0.6rem 0.9rem', textAlign: 'right' }}>
                  <span style={{ fontSize: '0.72rem', color: 'var(--primary-800)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.3rem', justifyContent: 'flex-end' }}>
                    <Award size={14} className="text-emerald-700" />
                    {t('market.bestMarketBadge', 'Best APMC Price')}
                  </span>
                  <div style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--primary-900)' }}>
                    {formatINR(summary.bestMarket.modalPrice)}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {formatBilingual(summary.bestMarket.marketEn, summary.bestMarket.marketKn, language)}
                  </div>
                </div>
              )}
            </div>

            {/* Metric KPI Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid #d1fae5' }}>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{t('market.latestModal', 'Latest Modal Price')}</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--primary-900)' }}>{formatINR(summary.latestModalPrice)}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{t('market.highestModal', 'Highest Modal')}</div>
                <div style={{ fontSize: '1.2rem', fontWeight: 700, color: '#047857' }}>{formatINR(summary.maxModalPrice)}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{t('market.lowestModal', 'Lowest Modal')}</div>
                <div style={{ fontSize: '1.2rem', fontWeight: 700, color: '#b45309' }}>{formatINR(summary.minModalPrice)}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{t('market.averageModal', 'Average Modal')}</div>
                <div style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--primary-800)' }}>{formatINR(summary.avgModalPrice)}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{t('market.apmcsReporting', 'APMCs Found')}</div>
                <div style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--primary-900)' }}>{summary.totalApmcs}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{t('market.totalArrivals', 'Total Daily Arrivals')}</div>
                <div style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-main)' }}>{summary.totalArrivals} Qtl</div>
              </div>
            </div>
          </div>
        )}

        {/* Loading / Empty / Data Grid */}
        {loadingPrices ? (
          <div style={{ textAlign: 'center', padding: '3.5rem 1rem', color: 'var(--text-muted)' }}>
            <RefreshCw size={28} className="animate-spin" style={{ margin: '0 auto 0.75rem', color: 'var(--primary-700)' }} />
            <p>{t('market.loading', 'Loading APMC Prices & Market Data...')}</p>
          </div>
        ) : pricesData.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '3.5rem 1.5rem', background: '#ffffff' }}>
            <AlertCircle size={44} style={{ margin: '0 auto 0.75rem', color: 'var(--text-muted)', opacity: 0.6 }} />
            <h3 style={{ fontSize: '1.15rem', color: 'var(--text-main)', marginBottom: '0.4rem' }}>
              {t('market.noRecords', 'No APMC price records found for the selected State, District and Crop.')}
            </h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', maxWidth: '480px', margin: '0 auto 1.25rem' }}>
              Try selecting "All Crops" or searching for a different crop name in English or Kannada.
            </p>
            <button
              onClick={() => { setSelectedCrop('all'); setSearchQuery(''); setActiveSearchTerm(''); }}
              className="btn btn-secondary"
            >
              {t('market.allCrops', 'View All Crops in District')}
            </button>
          </div>
        ) : viewMode === 'cards' ? (
          /* Cards Grid View */
          <div className="grid-3" style={{ gap: '1.25rem' }}>
            {pricesData.map((item, idx) => {
              const isBest = summary?.bestMarket?.marketId === item.marketId && item.modalPrice === summary?.bestMarket?.modalPrice;

              return (
                <div
                  key={item.id || idx}
                  className="card card-hover"
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    border: isBest ? '1.5px solid #10b981' : '1px solid var(--border-glass)',
                    boxShadow: isBest ? '0 0 0 1px #10b981, var(--shadow-md)' : 'var(--shadow-sm)'
                  }}
                >
                  <div>
                    {/* Header: Location & Badge */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                        <MapPin size={13} />
                        {formatBilingual(item.districtEn, item.districtKn, language)}
                      </span>
                      {isBest ? (
                        <span className="badge badge-success" style={{ fontSize: '0.7rem', display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                          <Award size={11} /> {t('market.bestMarketBadge', 'Best APMC Price')}
                        </span>
                      ) : (
                        <span className={`badge ${item.isLive ? 'badge-live' : 'badge-demo'}`} style={{ fontSize: '0.68rem' }}>
                          {item.isLive
                            ? t('common.liveBadge', 'LIVE')
                            : (language === 'kn' ? 'ಎಪಿಎಂಸಿ ಮಾನದಂಡ' : language === 'hi' ? 'APMC बेसलाइन' : 'APMC BASELINE')}
                        </span>
                      )}
                    </div>

                    {/* Crop Name Bilingual */}
                    <h3 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--primary-900)', margin: '0 0 0.15rem' }}>
                      {formatBilingual(item.cropEn, item.cropKn, language)}
                    </h3>

                    {/* APMC Mandi Name Bilingual & Variety */}
                    <div style={{ fontSize: '0.88rem', color: 'var(--primary-700)', fontWeight: 600, marginBottom: '0.85rem' }}>
                      {formatBilingual(item.marketEn, item.marketKn, language)}
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', fontWeight: 400, marginTop: '0.1rem' }}>
                        {item.variety} • <span style={{ opacity: 0.85 }}>{item.grade}</span>
                      </div>
                    </div>

                    {/* Modal Price Highlight Box */}
                    <div
                      style={{
                        background: '#f0fdf4',
                        border: '1px solid #bbf7d0',
                        borderRadius: 'var(--radius-md)',
                        padding: '0.85rem',
                        marginBottom: '0.85rem'
                      }}
                    >
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        {t('market.modalPrice', 'Modal Price')}
                      </div>
                      <div style={{ fontSize: '1.7rem', fontWeight: 800, color: 'var(--primary-900)', lineHeight: 1.1, marginTop: '0.2rem' }}>
                        {formatINR(item.modalPrice)} <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)' }}>{item.unit}</span>
                      </div>
                    </div>

                    {/* Min / Max Range & Arrivals */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
                      <span>Min: <strong>{formatINR(item.minPrice)}</strong></span>
                      <span>Max: <strong>{formatINR(item.maxPrice)}</strong></span>
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      Arrivals: <strong>{item.arrivals} {item.arrivalUnit || 'Qtl'}</strong>
                    </div>
                  </div>

                  {/* Footer metadata */}
                  <div
                    style={{
                      borderTop: '1px solid var(--border-subtle)',
                      paddingTop: '0.65rem',
                      marginTop: '0.85rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontSize: '0.75rem',
                      color: 'var(--text-muted)'
                    }}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <Calendar size={12} />
                      {item.arrivalDate || item.date}
                    </span>
                    <span style={{ maxWidth: '140px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {item.source}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Table View */
          <div className="card" style={{ overflowX: 'auto', padding: 0 }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid var(--border-subtle)', textAlign: 'left' }}>
                  <th style={{ padding: '0.85rem 1rem', fontWeight: 700 }}>{t('market.marketYard', 'APMC Market')}</th>
                  <th style={{ padding: '0.85rem 1rem', fontWeight: 700 }}>{t('market.commodity', 'Crop')}</th>
                  <th style={{ padding: '0.85rem 1rem', fontWeight: 700 }}>{t('market.variety', 'Variety & Grade')}</th>
                  <th style={{ padding: '0.85rem 1rem', fontWeight: 700 }}>{t('market.minPrice', 'Min Price')}</th>
                  <th style={{ padding: '0.85rem 1rem', fontWeight: 700 }}>{t('market.maxPrice', 'Max Price')}</th>
                  <th style={{ padding: '0.85rem 1rem', fontWeight: 700, color: 'var(--primary-900)' }}>{t('market.modalPrice', 'Modal Price')}</th>
                  <th style={{ padding: '0.85rem 1rem', fontWeight: 700 }}>{t('market.arrivals', 'Arrivals')}</th>
                  <th style={{ padding: '0.85rem 1rem', fontWeight: 700 }}>{t('market.arrivalDate', 'Date')}</th>
                </tr>
              </thead>
              <tbody>
                {pricesData.map((item, idx) => (
                  <tr
                    key={item.id || idx}
                    style={{
                      borderBottom: '1px solid var(--border-subtle)',
                      background: idx % 2 === 0 ? '#ffffff' : '#fcfdfc'
                    }}
                  >
                    <td style={{ padding: '0.8rem 1rem', fontWeight: 600, color: 'var(--primary-800)' }}>
                      {formatBilingual(item.marketEn, item.marketKn, language)}
                    </td>
                    <td style={{ padding: '0.8rem 1rem', fontWeight: 700 }}>
                      {formatBilingual(item.cropEn, item.cropKn, language)}
                    </td>
                    <td style={{ padding: '0.8rem 1rem', color: 'var(--text-secondary)' }}>
                      {item.variety} ({item.grade})
                    </td>
                    <td style={{ padding: '0.8rem 1rem' }}>{formatINR(item.minPrice)}</td>
                    <td style={{ padding: '0.8rem 1rem' }}>{formatINR(item.maxPrice)}</td>
                    <td style={{ padding: '0.8rem 1rem', fontWeight: 800, color: 'var(--primary-900)', background: 'rgba(34, 197, 94, 0.08)' }}>
                      {formatINR(item.modalPrice)} <span style={{ fontSize: '0.75rem', fontWeight: 500 }}>{item.unit}</span>
                    </td>
                    <td style={{ padding: '0.8rem 1rem' }}>{item.arrivals} Qtl</td>
                    <td style={{ padding: '0.8rem 1rem', color: 'var(--text-muted)', fontSize: '0.8rem' }}>{item.arrivalDate || item.date}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* ------------------------------------------------------------- */}
      {/* SECTION 2: Historical Price Trend */}
      {/* ------------------------------------------------------------- */}
      <section style={{ marginBottom: '2.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--primary-900)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <BarChart2 size={22} className="text-emerald-700" />
              <span>{t('market.section2Title', 'Section 2: Historical Price Trend')}</span>
            </h2>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
              {t('market.section2Subtitle', 'Daily modal price movements, price spread, and trading volume analysis')}
            </p>
          </div>

          {/* Timeframe Buttons */}
          <div style={{ display: 'flex', gap: '0.4rem' }}>
            {[7, 30, 90].map((days) => (
              <button
                key={days}
                onClick={() => setTrendDays(days)}
                className={`btn btn-sm ${trendDays === days ? 'btn-primary' : 'btn-secondary'}`}
                style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem' }}
              >
                {days === 7 ? t('market.trendDays7', '7 Days') : days === 30 ? t('market.trendDays30', '30 Days') : t('market.trendDays90', '90 Days')}
              </button>
            ))}
          </div>
        </div>

        <div className="card" style={{ padding: '1.25rem' }}>
          {loadingTrend ? (
            <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
              <RefreshCw size={24} className="animate-spin" style={{ margin: '0 auto 0.5rem' }} />
              <p>{t('market.loadingTrends', 'Analyzing price trends...')}</p>
            </div>
          ) : selectedCrop === 'all' ? (
            <div style={{ padding: '2.5rem 1rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              <Info size={32} style={{ margin: '0 auto 0.5rem', opacity: 0.5 }} />
              <p>Please select a specific crop above (e.g. Maize, Ragi, Groundnut) to view historical price trend analysis.</p>
            </div>
          ) : trendData ? (
            <div>
              {/* Trend KPIs */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '0.75rem', marginBottom: '1.25rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border-subtle)' }}>
                <div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Starting Price</div>
                  <div style={{ fontSize: '1.15rem', fontWeight: 700 }}>{formatINR(trendData.metrics?.startPrice)}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Current Price</div>
                  <div style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--primary-900)' }}>{formatINR(trendData.metrics?.endPrice)}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Net Movement</div>
                  <div
                    style={{
                      fontSize: '1.15rem',
                      fontWeight: 800,
                      color: trendData.metrics?.changePct > 0 ? '#15803d' : trendData.metrics?.changePct < 0 ? '#b91c1c' : 'var(--text-main)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.2rem'
                    }}
                  >
                    {trendData.metrics?.changePct > 0 ? <ArrowUpRight size={16} /> : trendData.metrics?.changePct < 0 ? <ArrowDownRight size={16} /> : <Minus size={16} />}
                    {trendData.metrics?.changePct > 0 ? `+${trendData.metrics?.changePct}%` : `${trendData.metrics?.changePct}%`}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Trend Direction</div>
                  <div style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--primary-800)' }}>
                    {trendData.metrics?.direction === 'BULLISH_UPWARD' ? t('market.trendBullish', 'Bullish / Rising') : trendData.metrics?.direction === 'BEARISH_DOWNWARD' ? t('market.trendBearish', 'Bearish / Softening') : t('market.trendStable', 'Stable / Sideways')}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Period High / Low</div>
                  <div style={{ fontSize: '0.88rem', fontWeight: 600 }}>
                    {formatINR(trendData.metrics?.highestPrice)} / {formatINR(trendData.metrics?.lowestPrice)}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Market Volatility</div>
                  <div style={{ fontSize: '0.95rem', fontWeight: 700 }}>
                    {trendData.metrics?.volatilityRating || 'Moderate'}
                  </div>
                </div>
              </div>

              {/* Responsive SVG Chart */}
              {renderTrendChart()}
            </div>
          ) : (
            <div style={{ padding: '2.5rem 1rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              <p>{t('market.trendUnavailable', 'Insufficient historical data for trend analysis.')}</p>
            </div>
          )}
        </div>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* SECTION 3: Estimated Price Forecast */}
      {/* ------------------------------------------------------------- */}
      <section style={{ marginBottom: '2.5rem' }}>
        <div style={{ marginBottom: '1rem' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--primary-900)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Sparkles size={22} className="text-emerald-700" />
            <span>{t('market.section3Title', 'Section 3: Estimated Price Forecast')}</span>
          </h2>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            {t('market.section3Subtitle', 'Statistical 15-30 day price forecast based on seasonality and moving averages')}
          </p>
        </div>

        <div className="card" style={{ padding: '1.35rem', background: '#ffffff' }}>
          {loadingForecast ? (
            <div style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-muted)' }}>
              <RefreshCw size={24} className="animate-spin" style={{ margin: '0 auto 0.5rem' }} />
              <p>{t('market.loadingForecast', 'Calculating price forecast...')}</p>
            </div>
          ) : selectedCrop === 'all' ? (
            <div style={{ padding: '2rem 1rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              <Info size={32} style={{ margin: '0 auto 0.5rem', opacity: 0.5 }} />
              <p>Please select a specific crop above to view the estimated price forecast model.</p>
            </div>
          ) : forecastData ? (
            <div>
              {/* Forecast Header & Prominent Disclaimer */}
              <div
                style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: 'var(--radius-md)',
                  padding: '0.85rem 1rem',
                  marginBottom: '1.25rem',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '0.65rem'
                }}
              >
                <ShieldCheck size={20} className="text-emerald-700" style={{ flexShrink: 0, marginTop: '2px' }} />
                <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  <strong style={{ color: 'var(--text-main)' }}>
                    {formatBilingual('Estimated Price Forecast Notice:', 'ಅಂದಾಜು ಬೆಲೆ ಮುನ್ಸೂಚನೆ ಮಾಹಿತಿ:', language)}
                  </strong>{' '}
                  {formatBilingual(forecastData.disclaimer?.en, forecastData.disclaimer?.kn, language)}
                </div>
              </div>

              {/* Forecast Cards Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                
                {/* Expected Price Range */}
                <div style={{ background: '#f0fdf4', border: '1.5px solid #86efac', borderRadius: 'var(--radius-md)', padding: '1rem' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--primary-800)', textTransform: 'uppercase' }}>
                    {t('market.forecastRange', 'Estimated Price Range')}
                  </div>
                  <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--primary-900)', margin: '0.25rem 0' }}>
                    {formatINR(forecastData.estimatedPriceRange?.min)} – {formatINR(forecastData.estimatedPriceRange?.max)}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    Expected Median: <strong>{formatINR(forecastData.estimatedPriceRange?.expected)} {forecastData.unit}</strong>
                  </div>
                </div>

                {/* Seasonal Insight Factor */}
                <div style={{ background: '#f8fafc', border: '1px solid var(--border-glass)', borderRadius: 'var(--radius-md)', padding: '1rem' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                    {t('market.seasonalInsight', 'Seasonal Factor')}
                  </div>
                  <div style={{ fontSize: '0.92rem', fontWeight: 700, color: 'var(--text-main)', margin: '0.35rem 0' }}>
                    {formatBilingual(forecastData.seasonalFactor?.en, forecastData.seasonalFactor?.kn, language)}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    Horizon: <strong>{forecastData.forecastHorizon}</strong>
                  </div>
                </div>

                {/* Confidence & MSP Safety Margin */}
                <div style={{ background: '#f8fafc', border: '1px solid var(--border-glass)', borderRadius: 'var(--radius-md)', padding: '1rem' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                    {t('market.confidenceLevel', 'Forecast Confidence')}
                  </div>
                  <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#047857', margin: '0.2rem 0' }}>
                    {forecastData.confidenceScore}%
                  </div>
                  {forecastData.mspBenchmark && (
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      Govt MSP: <strong>{formatINR(forecastData.mspBenchmark)}</strong> ({forecastData.mspSafetyMarginPercent > 0 ? `+${forecastData.mspSafetyMarginPercent}% above MSP` : 'at MSP'})
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div style={{ padding: '2rem 1rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              <p>{t('market.forecastUnavailable', 'Price forecast unavailable for this selection.')}</p>
            </div>
          )}
        </div>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* SECTION 4: Market-Aware Crop Recommendations */}
      {/* ------------------------------------------------------------- */}
      <section style={{ marginBottom: '2.5rem' }}>
        <div style={{ marginBottom: '1rem' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--primary-900)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Sprout size={22} className="text-emerald-700" />
            <span>{t('market.section4Title', 'Section 4: Market-Aware Crop Recommendations')}</span>
          </h2>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            {t('market.section4Subtitle', 'Synergy of agricultural soil suitability and current market commercial potential')}
          </p>
        </div>

        {loadingRecommendations ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
            <RefreshCw size={24} className="animate-spin" style={{ margin: '0 auto 0.5rem' }} />
            <p>{t('market.loadingRecommendations', 'Computing market-aware crop recommendations...')}</p>
          </div>
        ) : recommendations.length === 0 ? (
          <div className="card" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            <p>No market-aware recommendations available for the selected location.</p>
          </div>
        ) : (
          <div className="grid-2" style={{ gap: '1.25rem' }}>
            {recommendations.map((rec, idx) => (
              <div
                key={rec.cropId || idx}
                className="card card-hover"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  border: idx === 0 ? '1.5px solid #10b981' : '1px solid var(--border-glass)',
                  boxShadow: idx === 0 ? '0 0 0 1px #10b981, var(--shadow-sm)' : 'var(--shadow-sm)'
                }}
              >
                <div>
                  {/* Top Bar: Crop Name & Opportunity Score */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.65rem' }}>
                    <div>
                      <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--primary-900)', margin: '0 0 0.15rem' }}>
                        {formatBilingual(rec.cropEn, rec.cropKn, language)}
                      </h3>
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {formatBilingual(rec.category, rec.categoryKn, language)}
                      </span>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <div
                        style={{
                          background: idx === 0 ? '#15803d' : '#047857',
                          color: '#ffffff',
                          padding: '0.3rem 0.65rem',
                          borderRadius: 'var(--radius-md)',
                          fontSize: '0.92rem',
                          fontWeight: 800,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.25rem'
                        }}
                      >
                        <Sparkles size={13} />
                        {rec.combinedScore}/100
                      </div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                        {t('market.opportunityScore', 'Opportunity Score')}
                      </div>
                    </div>
                  </div>

                  {/* Score Breakdown Bar */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', background: '#f8fafc', padding: '0.6rem 0.8rem', borderRadius: 'var(--radius-md)', marginBottom: '0.75rem' }}>
                    <div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{t('market.agronomicFit', 'Agronomic Fit')}</div>
                      <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#047857' }}>{rec.agronomicScore}%</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{t('market.marketViability', 'Market Viability')}</div>
                      <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0284c7' }}>{rec.marketScore}%</div>
                    </div>
                  </div>

                  {/* Market Price & Benchmark Info */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: '0.65rem' }}>
                    <span>
                      Mandi Price: <strong style={{ color: 'var(--primary-900)' }}>{formatINR(rec.currentModalPrice)}</strong> {rec.unit}
                    </span>
                    {rec.mspBenchmark && (
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        MSP: {formatINR(rec.mspBenchmark)}
                      </span>
                    )}
                  </div>

                  {/* Bilingual Rationale */}
                  <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.45, marginBottom: '0.75rem' }}>
                    {formatBilingual(rec.rationale?.en, rec.rationale?.kn, language)}
                  </p>
                </div>

                {/* Quick Action Button to View Mandi Rates */}
                <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '0.75rem', marginTop: '0.5rem' }}>
                  <button
                    type="button"
                    onClick={() => handleSelectRecommendedCrop(rec.cropId)}
                    className="btn btn-secondary btn-sm"
                    style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem' }}
                  >
                    <span>{t('market.viewCropPrices', 'View Mandi Rates')}</span>
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
