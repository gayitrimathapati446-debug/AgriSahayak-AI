import React, { useState, useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ShieldCheck,
  Users,
  Award,
  TrendingUp,
  Activity,
  Trash2,
  Plus,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Settings,
  Save,
  LayoutDashboard,
  Landmark,
  Search,
  ExternalLink
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useAuth } from '../context/AuthContext';
import { useAppConfig } from '../context/AppConfigContext';
import { useLocationCascade } from '../hooks/useLocationCascade';
import { apiFetch, safeReadJson, readApiPayload } from '../utils/apiClient';

const LEGACY_TAB_MAP = {
  farmers: 'farmers',
  addScheme: 'schemes',
  updateMandi: 'mandi',
  siteConfig: 'config'
};

function getServiceBadgeStyle(status) {
  const normalized = String(status || '').toUpperCase();
  if (['OPERATIONAL', 'HEALTHY', 'CONFIGURED', 'LIVE_ENABLED'].includes(normalized)) {
    return { background: '#dcfce7', color: '#15803d', border: '1px solid #86efac' };
  }
  if (normalized === 'BASELINE_READY') {
    return { background: '#fef3c7', color: '#b45309', border: '1px solid #fcd34d' };
  }
  return { background: '#fee2e2', color: '#b91c1c', border: '1px solid #fca5a5' };
}

export default function AdminDashboardPage({ section = 'overview' }) {
  const { t, language } = useI18n();
  const { token } = useAuth();
  const { config, reference, refreshConfig } = useAppConfig();
  const [searchParams] = useSearchParams();
  const pick = (en, kn, hi) => (language === 'kn' ? kn : language === 'hi' ? hi : en);

  // Support deep links from legacy ?tab= URLs while keeping dedicated /admin/* routes primary
  const legacyTab = searchParams.get('tab');
  const activeSection = section === 'overview' && LEGACY_TAB_MAP[legacyTab]
    ? LEGACY_TAB_MAP[legacyTab]
    : section;

  const dynamicCropObjects = reference?.crops || [];
  const schemeCategoryList = (reference?.schemeCategories || []).filter(c => c.id !== 'All');
  const dynamicSoilObjects = reference?.soils || [];

  const [stats, setStats] = useState(null);
  const [farmers, setFarmers] = useState([]);
  const [schemes, setSchemes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [farmerSearch, setFarmerSearch] = useState('');
  const [schemeSearch, setSchemeSearch] = useState('');
  const [showMspEditor, setShowMspEditor] = useState(false);
  const [feedback, setFeedback] = useState({ success: '', error: '' });

  const [newScheme, setNewScheme] = useState({
    code: 'SCH-' + Math.floor(100 + Math.random() * 900),
    category: 'financial_support',
    nameEn: '',
    nameKn: '',
    nameHi: '',
    descEn: '',
    descKn: '',
    descHi: '',
    eligibilityEn: '',
    eligibilityKn: '',
    eligibilityHi: '',
    benefitsEn: '',
    benefitsKn: '',
    benefitsHi: '',
    documentsEn: 'Aadhaar Card, Land Record, Bank Passbook',
    officialUrl: config?.officialPortalUrl || ''
  });

  const [mandiStateId, setMandiStateId] = useState(config?.defaultStateId || '');
  const [mandiDistrictId, setMandiDistrictId] = useState(config?.defaultDistrictId || '');
  const [mandiUpdate, setMandiUpdate] = useState({
    state: config?.defaultState || '',
    district: config?.defaultDistrict || '',
    market: '',
    crop: config?.defaultCropId || config?.defaultCrop || '',
    variety: 'Standard Quality',
    modalPrice: '',
    minPrice: '',
    maxPrice: ''
  });

  const { stateOptions, districtOptions, selectedStateObj, selectedDistrictObj } = useLocationCascade({
    stateId: mandiStateId,
    districtId: mandiDistrictId,
    talukId: '',
    language
  });

  const [siteForm, setSiteForm] = useState({
    appName: config?.appName || '',
    appSubtitle: config?.appSubtitle || '',
    tagline: config?.tagline || '',
    helplineNumber: config?.helplineNumber || '',
    helplineLabel: config?.helplineLabel || '',
    ministryName: config?.ministryName || '',
    officialPortalUrl: config?.officialPortalUrl || '',
    defaultState: config?.defaultState || '',
    defaultStateId: config?.defaultStateId || '',
    defaultDistrict: config?.defaultDistrict || '',
    defaultDistrictId: config?.defaultDistrictId || '',
    defaultCropId: config?.defaultCropId || '',
    defaultCrop: config?.defaultCrop || '',
    defaultSoilType: config?.defaultSoilType || '',
    defaultLandSize: String(config?.defaultLandSize ?? 2.0)
  });

  const {
    stateOptions: siteStateOptions,
    districtOptions: siteDistrictOptions
  } = useLocationCascade({
    stateId: siteForm.defaultStateId,
    districtId: siteForm.defaultDistrictId,
    talukId: '',
    language
  });

  const [mspDrafts, setMspDrafts] = useState({});

  useEffect(() => {
    setSiteForm({
      appName: config.appName || '',
      appSubtitle: config.appSubtitle || '',
      tagline: config.tagline || '',
      helplineNumber: config.helplineNumber || '',
      helplineLabel: config.helplineLabel || '',
      ministryName: config.ministryName || '',
      officialPortalUrl: config.officialPortalUrl || '',
      defaultState: config.defaultState || '',
      defaultStateId: config.defaultStateId || '',
      defaultDistrict: config.defaultDistrict || '',
      defaultDistrictId: config.defaultDistrictId || '',
      defaultCropId: config.defaultCropId || '',
      defaultCrop: config.defaultCrop || '',
      defaultSoilType: config.defaultSoilType || '',
      defaultLandSize: String(config.defaultLandSize ?? 2.0)
    });
    setNewScheme(prev => ({
      ...prev,
      officialUrl: prev.officialUrl || config.officialPortalUrl || ''
    }));
    if (!mandiStateId && config.defaultStateId) setMandiStateId(config.defaultStateId);
    if (!mandiDistrictId && config.defaultDistrictId) setMandiDistrictId(config.defaultDistrictId);
    setMandiUpdate(prev => ({
      ...prev,
      state: prev.state || config.defaultState || '',
      district: prev.district || config.defaultDistrict || '',
      market: prev.market || (config.defaultDistrict ? `${config.defaultDistrict} APMC` : ''),
      crop: prev.crop || config.defaultCropId || config.defaultCrop || ''
    }));
  }, [config]);

  useEffect(() => {
    if (reference?.mspRates) {
      const next = {};
      for (const [k, v] of Object.entries(reference.mspRates)) {
        next[k] = String(v);
      }
      setMspDrafts(next);
    }
  }, [reference?.mspRates]);

  useEffect(() => {
    if (selectedStateObj?.en) {
      setMandiUpdate(prev => ({ ...prev, state: selectedStateObj.en }));
    }
    if (selectedDistrictObj?.en) {
      setMandiUpdate(prev => ({
        ...prev,
        district: selectedDistrictObj.en,
        market: `${selectedDistrictObj.en} APMC`
      }));
    }
  }, [selectedStateObj?.en, selectedDistrictObj?.en]);

  const loadAdminData = async (signal = undefined) => {
    if (!token) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const authHeaders = { Authorization: `Bearer ${token}` };
      const [statsRes, farmersRes, schemesRes] = await Promise.all([
        apiFetch('/api/admin/stats', { headers: authHeaders, signal }),
        apiFetch('/api/admin/farmers', { headers: authHeaders, signal }),
        apiFetch('/api/schemes?includeInactive=true', { headers: authHeaders, signal })
      ]);

      if ([statsRes.status, farmersRes.status].some(code => code === 401 || code === 403)) {
        setFeedback({ success: '', error: 'Admin authentication required or session expired. Please sign in as Administrator.' });
        return;
      }
      const [statsParsed, farmersParsed, schemesData] = await Promise.all([
        readApiPayload(statsRes, 'Failed to load admin telemetry'),
        readApiPayload(farmersRes, 'Failed to load farmer directory'),
        schemesRes.ok ? safeReadJson(schemesRes) : null
      ]);

      if (!statsParsed.ok || !farmersParsed.ok) {
        throw new Error(statsParsed.error || farmersParsed.error || `Admin API returned HTTP ${statsRes.status}/${farmersRes.status}`);
      }

      const statsData = statsParsed.data;
      const farmersData = farmersParsed.data;

      if (statsData.success) setStats(statsData.stats);
      if (farmersData.success) {
        setFarmers((farmersData.farmers || []).filter(u => u.role !== 'admin'));
      }
      if (schemesData?.success) {
        setSchemes(schemesData.data || []);
      }
    } catch (err) {
      if (err?.name === 'AbortError') return;
      console.error('Failed to load admin telemetry:', err);
      setFeedback({ success: '', error: err.message || 'Failed to load admin telemetry.' });
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    loadAdminData(controller.signal);
    return () => controller.abort();
  }, [token]);

  const handleDeleteFarmer = async (farmerId) => {
    if (!window.confirm(t('admin.deleteConfirm', 'Are you sure you want to remove this farmer account?'))) {
      return;
    }

    try {
      const res = await apiFetch(`/api/admin/farmers/${farmerId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || `Failed to delete farmer (HTTP ${res.status})`);
      }
      setFeedback({ success: 'Farmer account removed.', error: '' });
      loadAdminData();
    } catch (err) {
      setFeedback({ success: '', error: err.message });
    }
  };

  const handleAddSchemeSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ success: '', error: '' });

    try {
      const res = await apiFetch('/api/schemes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(newScheme)
      });

      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || `Failed to publish scheme (HTTP ${res.status})`);
      }
      setFeedback({ success: 'New government scheme published successfully!', error: '' });
      setNewScheme({
        code: 'SCH-' + Math.floor(100 + Math.random() * 900),
        category: 'financial_support',
        nameEn: '',
        nameKn: '',
        nameHi: '',
        descEn: '',
        descKn: '',
        descHi: '',
        eligibilityEn: '',
        eligibilityKn: '',
        eligibilityHi: '',
        benefitsEn: '',
        benefitsKn: '',
        benefitsHi: '',
        documentsEn: 'Aadhaar Card, Land Record, Bank Passbook',
        officialUrl: config.officialPortalUrl || ''
      });
      loadAdminData();
      refreshConfig();
    } catch (err) {
      setFeedback({ success: '', error: err.message });
    }
  };

  const handleToggleSchemeStatus = async (scheme) => {
    setFeedback({ success: '', error: '' });
    try {
      const nextActive = scheme.isActive === false;
      const res = await apiFetch(`/api/schemes/${scheme.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ isActive: nextActive })
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || `Failed to update scheme status (HTTP ${res.status})`);
      }
      setFeedback({
        success: nextActive ? `Activated scheme "${scheme.nameEn}"` : `Paused scheme "${scheme.nameEn}"`,
        error: ''
      });
      loadAdminData();
    } catch (err) {
      setFeedback({ success: '', error: err.message });
    }
  };

  const handleDeleteScheme = async (scheme) => {
    const schemeTitle = language === 'kn' ? (scheme.nameKn || scheme.nameEn) : language === 'hi' ? (scheme.nameHi || scheme.nameEn) : scheme.nameEn;
    if (!window.confirm(pick(`Delete scheme "${schemeTitle}"? This cannot be undone.`, `"${schemeTitle}" ಯೋಜನೆಯನ್ನು ಅಳಿಸಬೇಕೇ? ಇದನ್ನು ಹಿಂಪಡೆಯಲು ಸಾಧ್ಯವಿಲ್ಲ.`, `क्या आप योजना "${schemeTitle}" को हटाना चाहते हैं?`))) {
      return;
    }
    setFeedback({ success: '', error: '' });
    try {
      const res = await apiFetch(`/api/schemes/${scheme.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || `Failed to delete scheme (HTTP ${res.status})`);
      }
      setFeedback({ success: `Scheme "${scheme.nameEn}" removed.`, error: '' });
      loadAdminData();
    } catch (err) {
      setFeedback({ success: '', error: err.message });
    }
  };

  const handleMandiUpdateSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ success: '', error: '' });

    try {
      const matchedCrop = dynamicCropObjects.find(
        c => c.id === mandiUpdate.crop || c.en === mandiUpdate.crop
      );
      const res = await apiFetch('/api/market/update', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          ...mandiUpdate,
          cropId: matchedCrop?.id || mandiUpdate.crop,
          crop: matchedCrop?.en || mandiUpdate.crop
        })
      });

      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || `Failed to update mandi rate (HTTP ${res.status})`);
      }
      setFeedback({ success: 'Mandi commodity rate updated successfully!', error: '' });
      loadAdminData();
    } catch (err) {
      setFeedback({ success: '', error: err.message });
    }
  };

  const handleSaveSiteConfig = async (e) => {
    e.preventDefault();
    setFeedback({ success: '', error: '' });

    try {
      const res = await apiFetch('/api/config', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          ...siteForm,
          defaultLandSize: Number(siteForm.defaultLandSize)
        })
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || `Failed to update configuration (HTTP ${res.status})`);
      }
      await refreshConfig();
      await loadAdminData();
      setFeedback({ success: 'Site configuration saved and pushed live across all pages!', error: '' });
    } catch (err) {
      setFeedback({ success: '', error: err.message });
    }
  };

  const handleSaveMspRates = async (e) => {
    e.preventDefault();
    setFeedback({ success: '', error: '' });

    try {
      const rates = {};
      for (const [k, v] of Object.entries(mspDrafts)) {
        const num = Number(v);
        if (Number.isFinite(num) && num > 0) rates[k] = num;
      }
      const res = await apiFetch('/api/config/msp', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ rates })
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || `Failed to update MSP rates (HTTP ${res.status})`);
      }
      await refreshConfig();
      setShowMspEditor(false);
      setFeedback({ success: data.message || 'Live MSP rates updated!', error: '' });
    } catch (err) {
      setFeedback({ success: '', error: err.message });
    }
  };

  const filteredFarmers = useMemo(() => {
    const q = farmerSearch.trim().toLowerCase();
    if (!q) return farmers;
    return farmers.filter(f =>
      String(f.fullName || '').toLowerCase().includes(q) ||
      String(f.mobile || '').toLowerCase().includes(q) ||
      String(f.email || '').toLowerCase().includes(q) ||
      String(f.district || '').toLowerCase().includes(q) ||
      String(f.state || '').toLowerCase().includes(q) ||
      String(f.primaryCrop || '').toLowerCase().includes(q)
    );
  }, [farmers, farmerSearch]);

  const filteredSchemes = useMemo(() => {
    const q = schemeSearch.trim().toLowerCase();
    if (!q) return schemes;
    return schemes.filter(s =>
      String(s.code || '').toLowerCase().includes(q) ||
      String(s.nameEn || '').toLowerCase().includes(q) ||
      String(s.nameKn || '').toLowerCase().includes(q) ||
      String(s.nameHi || '').toLowerCase().includes(q) ||
      String(s.category || '').toLowerCase().includes(q)
    );
  }, [schemes, schemeSearch]);

  const sectionMeta = {
    overview: {
      title: pick('Platform Administration Overview', 'ಪ್ಲಾಟ್‌ಫಾರ್ಮ್ ಆಡಳಿತ ಅವಲೋಕನ', 'प्लेटफ़ॉर्म प्रशासन अवलोकन'),
      subtitle: pick(
        'Live telemetry, backend AI & API service health, and quick access to admin workspaces',
        'ನೈಜ ಸಮಯದ ಅಂಕಿಅಂಶಗಳು, ಬ್ಯಾಕೆಂಡ್ ಸೇವಾ ಸ್ಥಿತಿ ಮತ್ತು ಆಡಳಿತ ವಿಭಾಗಗಳು',
        'रीयल-टाइम टेलीमेट्री, बैकएंड AI व API स्थिति और प्रशासन कार्यक्षेत्र'
      )
    },
    farmers: {
      title: pick('Farmer Account Directory', 'ರೈತರ ಖಾತೆಗಳ ಪಟ್ಟಿ', 'किसान खाता निर्देशिका'),
      subtitle: pick(
        'Search registered farmer accounts, review crop/land metadata, and manage access',
        'ನೋಂದಾಯಿತ ರೈತರ ಖಾತೆಗಳನ್ನು ಹುಡುಕಿ ಮತ್ತು ನಿರ್ವಹಿಸಿ',
        'पंजीकृत किसान खातों को खोजें, फसल व भूमि विवरण देखें और प्रबंधित करें'
      )
    },
    schemes: {
      title: pick('Government Schemes Manager', 'ಸರ್ಕಾರಿ ಯೋಜನೆಗಳ ನಿರ್ವಹಣೆ', 'सरकारी योजना प्रबंधक'),
      subtitle: pick(
        'Publish tri-lingual schemes, pause/activate visibility, or remove outdated entries',
        'ತ್ರಿಭಾಷಾ ಸರ್ಕಾರಿ ಯೋಜನೆಗಳನ್ನು ಪ್ರಕಟಿಸಿ, ಸಕ್ರಿಯಗೊಳಿಸಿ ಅಥವಾ ತೆಗೆದುಹಾಕಿ',
        'त्रि-भाषी योजनाएं प्रकाशित करें, स्थिति बदलें या पुरानी योजनाएं हटाएं'
      )
    },
    mandi: {
      title: pick('APMC Mandi & MSP Engine', 'ಎಪಿಎಂಸಿ ಮಾರುಕಟ್ಟೆ ಮತ್ತು MSP ಎಂಜಿನ್', 'एपीएमसी मंडी व MSP इंजन'),
      subtitle: pick(
        'Publish district APMC commodity modal/min/max prices and review CACP MSP benchmarks',
        'ಜಿಲ್ಲಾ ಎಪಿಎಂಸಿ ದರಗಳನ್ನು ನವೀಕರಿಸಿ ಮತ್ತು ಸರ್ಕಾರಿ ಎಂಎಸ್‌ಪಿ ಮಾನದಂಡಗಳನ್ನು ಪರಿಶೀಲಿಸಿ',
        'जिला एपीएमसी मंडी भाव अपडेट करें और सीएसीपी एमएसपी मानक देखें'
      )
    },
    config: {
      title: pick('Site Branding & Platform Defaults', 'ಸೈಟ್ ಬ್ರ್ಯಾಂಡಿಂಗ್ ಮತ್ತು ಡೀಫಾಲ್ಟ್ ಸೆಟ್ಟಿಂಗ್ಸ್', 'साइट ब्रांडिंग एवं डिफ़ॉल्ट सेटिंग्स'),
      subtitle: pick(
        'Configure live branding, helpline details, and default district/crop fallbacks across all portals',
        'ಬ್ರ್ಯಾಂಡಿಂಗ್, ಸಹಾಯವಾಣಿ ಸಂಖ್ಯೆ ಮತ್ತು ಪ್ಲಾಟ್‌ಫಾರ್ಮ್ ಡೀಫಾಲ್ಟ್‌ಗಳನ್ನು ನಿರ್ವಹಿಸಿ',
        'लाइव ब्रांडिंग, हेल्पलाइन नंबर और प्लेटफ़ॉर्म डिफ़ॉल्ट कॉन्फ़िगर करें'
      )
    }
  };

  const activeMeta = sectionMeta[activeSection] || sectionMeta.overview;
  const mandiService = (stats?.services || []).find(s => String(s.name || '').toLowerCase().includes('mandi'));
  const isMandiLive = String(mandiService?.status || '').toUpperCase() === 'LIVE_ENABLED';

  const subnavItems = [
    { id: 'overview', to: '/admin', label: pick('Overview', 'ಅವಲೋಕನ', 'अवलोकन'), icon: LayoutDashboard },
    { id: 'farmers', to: '/admin/farmers', label: `${pick('Farmers', 'ರೈತರು', 'किसान')} (${farmers.length})`, icon: Users },
    { id: 'schemes', to: '/admin/schemes', label: `${pick('Schemes', 'ಯೋಜನೆಗಳು', 'योजनाएं')} (${schemes.length})`, icon: Landmark },
    { id: 'mandi', to: '/admin/mandi', label: pick('Mandi & MSP', 'ಮಂಡಿ ಮತ್ತು MSP', 'मंडी व MSP'), icon: TrendingUp },
    { id: 'config', to: '/admin/config', label: pick('Site Config', 'ಸೈಟ್ ಸೆಟ್ಟಿಂಗ್ಸ್', 'साइट कॉन्फ़िग'), icon: Settings }
  ];

  return (
    <div className="admin-dashboard-page">
      {/* Admin Executive Task Header */}
      <div className="admin-task-header">
        <div>
          <h1 style={{ fontSize: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.6rem', color: '#f8fafc', margin: 0 }}>
            <ShieldCheck size={26} style={{ color: '#fbbf24', flexShrink: 0 }} />
            <span>{activeMeta.title}</span>
          </h1>
          <p style={{ fontSize: '0.86rem', color: '#cbd5e1', margin: '0.35rem 0 0' }}>
            {activeMeta.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadAdminData()}
          className="btn btn-sm"
          style={{
            background: 'rgba(251, 191, 36, 0.14)',
            color: '#fcd34d',
            border: '1px solid rgba(251, 191, 36, 0.35)',
            fontWeight: 700
          }}
        >
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          <span>{t('common.refresh', 'Refresh Telemetry')}</span>
        </button>
      </div>

      {/* Role-Dedicated Admin Task Navigation Pills */}
      <nav className="admin-subnav-pills" aria-label="Admin Tasks">
        {subnavItems.map(item => {
          const IconComp = item.icon;
          const isCurrent = activeSection === item.id;
          return (
            <Link
              key={item.id}
              to={item.to}
              className={`admin-subnav-pill ${isCurrent ? 'active' : ''}`}
            >
              <IconComp size={15} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {feedback.success && (
        <div className="alert-bar alert-bar-green" style={{ fontSize: '0.88rem', padding: '0.75rem 1rem', marginBottom: '1.25rem' }}>
          <CheckCircle2 size={18} style={{ flexShrink: 0 }} />
          <div>{feedback.success}</div>
        </div>
      )}

      {feedback.error && (
        <div className="alert-bar alert-bar-red" style={{ fontSize: '0.88rem', padding: '0.75rem 1rem', marginBottom: '1.25rem' }}>
          <AlertCircle size={18} style={{ flexShrink: 0 }} />
          <div>{feedback.error}</div>
        </div>
      )}

      {/* ============================================================ */}
      {/* VIEW 1: ADMIN EXECUTIVE OVERVIEW (/admin)                    */}
      {/* ============================================================ */}
      {activeSection === 'overview' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div className="grid-4" style={{ gap: '1rem' }}>
            <div className="card" style={{ padding: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: 'var(--primary-700)', marginBottom: '0.5rem' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{t('admin.totalFarmers', 'Registered Farmers')}</span>
                <Users size={20} />
              </div>
              <div style={{ fontSize: '1.85rem', fontWeight: 800, color: '#0f172a' }}>
                {stats?.totalFarmers ?? farmers.length}
              </div>
              <span style={{ fontSize: '0.75rem', color: 'var(--success)' }}>
                ● {stats?.activeFarmersToday ?? 0} {t('admin.activeToday', 'Active Last 24h')}
              </span>
            </div>

            <div className="card" style={{ padding: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: '#86198f', marginBottom: '0.5rem' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{t('admin.totalSchemes', 'Active Schemes')}</span>
                <Award size={20} />
              </div>
              <div style={{ fontSize: '1.85rem', fontWeight: 800, color: '#86198f' }}>
                {stats?.activeSchemes ?? schemes.filter(s => s.isActive !== false).length}
              </div>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                {stats?.totalSchemes ?? schemes.length} total records in catalog
              </span>
            </div>

            <div className="card" style={{ padding: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: 'var(--amber-700)', marginBottom: '0.5rem' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{t('admin.trackedCrops', 'Tracked Crops')}</span>
                <TrendingUp size={20} />
              </div>
              <div style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--amber-800)' }}>
                {stats?.trackedCropsCount ?? dynamicCropObjects.length}
              </div>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                {stats?.totalMarketRecords ?? 0} APMC Mandi Records
              </span>
            </div>

            <div className="card" style={{ padding: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: '#0369a1', marginBottom: '0.5rem' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{t('admin.systemHealth', 'System Health')}</span>
                <Activity size={20} />
              </div>
              <div style={{ fontSize: '1.85rem', fontWeight: 800, color: '#0369a1' }}>
                {stats?.systemHealthScore ?? 100}%
              </div>
              <span style={{ fontSize: '0.75rem', color: 'var(--success)' }}>
                {stats?.totalAiConsultations ?? 0} AI Consultations · {stats?.totalSoilTests ?? 0} Soil Tests
              </span>
            </div>
          </div>

          {/* Live Services Health Panel */}
          <div className="card" style={{ padding: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.85rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <h2 style={{ fontSize: '1.05rem', margin: 0, color: '#0f172a', fontWeight: 800 }}>
                {pick('Backend Services & AI Runtime Health', 'ಬ್ಯಾಕೆಂಡ್ ಸೇವೆಗಳು ಮತ್ತು AI ಸ್ಥಿತಿ', 'बैकएंड सेवाएं एवं AI स्थिति')}
              </h2>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                {stats?.registeredDistrictsCount ?? 0} districts · {stats?.registeredStatesCount ?? 0} states active
              </span>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem' }}>
              {(stats?.services || []).map((svc, idx) => (
                <span
                  key={idx}
                  className="badge"
                  style={{ ...getServiceBadgeStyle(svc.status), fontSize: '0.76rem', padding: '0.35rem 0.7rem' }}
                >
                  ● {svc.name}: {svc.status}
                </span>
              ))}
            </div>
          </div>

          {/* Dedicated Admin Task Workspace Cards */}
          <div className="grid-2" style={{ gap: '1rem' }}>
            <Link to="/admin/farmers" className="card" style={{ textDecoration: 'none', color: 'inherit', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <strong style={{ fontSize: '1.05rem', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Users size={18} className="text-emerald-700" />
                  <span>{pick('Farmer Account Directory', 'ರೈತರ ಖಾತೆಗಳ ಪಟ್ಟಿ', 'किसान खाता निर्देशिका')}</span>
                </strong>
                <span className="badge badge-emerald">{farmers.length}</span>
              </div>
              <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', margin: 0 }}>
                {pick(
                  'Inspect registered farmer accounts, primary crops, land size, and manage account removals.',
                  'ನೋಂದಾಯಿತ ರೈತರ ಖಾತೆಗಳು, ಬೆಳೆ ಮತ್ತು ಜಮೀನಿನ ವಿವರಗಳನ್ನು ನಿರ್ವಹಿಸಿ.',
                  'पंजीकृत किसानों की सूची, मुख्य फसल, भूमि विवरण और खाता प्रबंधन देखें।'
                )}
              </p>
            </Link>

            <Link to="/admin/schemes" className="card" style={{ textDecoration: 'none', color: 'inherit', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <strong style={{ fontSize: '1.05rem', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Landmark size={18} className="text-amber-600" />
                  <span>{pick('Schemes Manager', 'ಯೋಜನೆಗಳ ನಿರ್ವಹಣೆ', 'सरकारी योजना प्रबंधक')}</span>
                </strong>
                <span className="badge badge-amber">{schemes.length}</span>
              </div>
              <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', margin: 0 }}>
                {pick(
                  'Publish new tri-lingual government schemes, toggle active visibility, or clean up old entries.',
                  'ಹೊಸ ಸರ್ಕಾರಿ ಯೋಜನೆಗಳನ್ನು ಪ್ರಕಟಿಸಿ ಅಥವಾ ಅಸ್ತಿತ್ವದಲ್ಲಿರುವ ಯೋಜನೆಗಳನ್ನು ನಿರ್ವಹಿಸಿ.',
                  'नई त्रि-भाषी सरकारी योजनाएं जोड़ें, सक्रिय करें या पुरानी योजनाएं हटाएं।'
                )}
              </p>
            </Link>

            <Link to="/admin/mandi" className="card" style={{ textDecoration: 'none', color: 'inherit', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <strong style={{ fontSize: '1.05rem', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <TrendingUp size={18} className="text-blue-600" />
                  <span>{pick('APMC Mandi & MSP Engine', 'ಎಪಿಎಂಸಿ ಮಾರುಕಟ್ಟೆ ಮತ್ತು MSP', 'एपीएमसी मंडी व MSP इंजन')}</span>
                </strong>
                <span className="badge badge-blue">{stats?.totalMarketRecords ?? 0}</span>
              </div>
              <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', margin: 0 }}>
                {pick(
                  'Publish district mandi arrivals/prices and inspect or override seasonal CACP MSP rates.',
                  'ಜಿಲ್ಲಾ ಎಪಿಎಂಸಿ ಮಾರುಕಟ್ಟೆ ದರಗಳು ಮತ್ತು ಸರ್ಕಾರಿ ಎಂಎಸ್‌ಪಿ ಬೆಲೆಗಳನ್ನು ನಿರ್ವಹಿಸಿ.',
                  'जिला एपीएमसी मंडी दरें अपडेट करें और सीएसीपी एमएसपी मानक देखें।'
                )}
              </p>
            </Link>

            <Link to="/admin/config" className="card" style={{ textDecoration: 'none', color: 'inherit', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <strong style={{ fontSize: '1.05rem', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Settings size={18} className="text-slate-500" />
                  <span>{pick('Site Configuration', 'ಸೈಟ್ ಸೆಟ್ಟಿಂಗ್ಸ್', 'साइट कॉन्फ़िगरेशन')}</span>
                </strong>
                <span className="badge badge-amber">Live</span>
              </div>
              <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', margin: 0 }}>
                {pick(
                  'Update platform branding, Kisan helpline details, and default district/crop/soil fallbacks.',
                  'ಅಪ್ಲಿಕೇಶನ್ ಹೆಸರು, ಸಹಾಯವಾಣಿ ಸಂಖ್ಯೆ ಮತ್ತು ಡೀಫಾಲ್ಟ್ ಸ್ಥಳವನ್ನು ಬದಲಾಯಿಸಿ.',
                  'प्लेटफ़ॉर्म ब्रांडिंग, हेल्पलाइन नंबर और डिफ़ॉल्ट राज्य/जिला/फसल कॉन्फ़िगर करें।'
                )}
              </p>
            </Link>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* VIEW 2: FARMER ACCOUNT DIRECTORY (/admin/farmers)            */}
      {/* ============================================================ */}
      {activeSection === 'farmers' && (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid var(--border-subtle)', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.85rem', background: '#f8fafc' }}>
            <div>
              <h2 style={{ fontSize: '1.08rem', margin: 0, color: '#0f172a', fontWeight: 800 }}>
                {t('admin.farmersList', 'Registered Farmers')} ({filteredFarmers.length})
              </h2>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Administrator accounts are excluded from this farmer directory.
              </span>
            </div>

            <div style={{ position: 'relative', minWidth: '250px', flex: '0 1 320px' }}>
              <input
                type="search"
                value={farmerSearch}
                onChange={(e) => setFarmerSearch(e.target.value)}
                placeholder={pick('Search name, mobile, district, crop...', 'ಹೆಸರು, ಮೊಬೈಲ್, ಜಿಲ್ಲೆ ಹುಡುಕಿ...', 'नाम, मोबाइल, जिला या फसल खोजें...')}
                style={{ width: '100%', paddingLeft: '2.25rem', paddingRight: '0.75rem' }}
              />
              <Search size={16} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
              <thead>
                <tr style={{ background: '#f1f5f9', borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-secondary)' }}>
                  <th style={{ padding: '0.85rem 1rem' }}>Farmer Name</th>
                  <th style={{ padding: '0.85rem 1rem' }}>Mobile / Email</th>
                  <th style={{ padding: '0.85rem 1rem' }}>Location</th>
                  <th style={{ padding: '0.85rem 1rem' }}>Primary Crop</th>
                  <th style={{ padding: '0.85rem 1rem' }}>Land Size</th>
                  <th style={{ padding: '0.85rem 1rem' }}>Language</th>
                  <th style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredFarmers.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ padding: '1.75rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                      {farmers.length === 0
                        ? 'No farmers registered yet. Farmers can self-register at /register.'
                        : 'No matching farmer accounts found.'}
                    </td>
                  </tr>
                ) : (
                  filteredFarmers.map(f => (
                    <tr key={f.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      <td style={{ padding: '0.85rem 1rem', fontWeight: 600 }}>{f.fullName}</td>
                      <td style={{ padding: '0.85rem 1rem' }}>
                        <div>{f.mobile || '—'}</div>
                        {f.email && <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{f.email}</div>}
                      </td>
                      <td style={{ padding: '0.85rem 1rem' }}>
                        {[f.village, f.district, f.state].filter(Boolean).join(', ') || '—'}
                      </td>
                      <td style={{ padding: '0.85rem 1rem', fontWeight: 600, color: 'var(--primary-800)' }}>
                        {f.primaryCrop || '—'}
                      </td>
                      <td style={{ padding: '0.85rem 1rem' }}>{f.landSize ? `${f.landSize} Acres` : '—'}</td>
                      <td style={{ padding: '0.85rem 1rem', textTransform: 'uppercase' }}>{f.preferredLanguage || 'en'}</td>
                      <td style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>
                        <button
                          type="button"
                          onClick={() => handleDeleteFarmer(f.id)}
                          className="btn btn-secondary btn-sm"
                          style={{ color: 'var(--danger)', padding: '0.3rem 0.6rem' }}
                          title={t('admin.deleteFarmer', 'Remove Farmer')}
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* VIEW 3: GOVERNMENT SCHEMES MANAGER (/admin/schemes)          */}
      {/* ============================================================ */}
      {activeSection === 'schemes' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Existing Schemes Catalog with Pause & Delete Controls */}
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid var(--border-subtle)', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.85rem', background: '#f8fafc' }}>
              <div>
                <h2 style={{ fontSize: '1.08rem', margin: 0, color: '#0f172a', fontWeight: 800 }}>
                  {pick('Published Schemes Catalog', 'ಪ್ರಕಟಿತ ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು', 'प्रकाशित सरकारी योजना सूची')} ({filteredSchemes.length})
                </h2>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  Pause visibility for farmers or permanently delete outdated entries.
                </span>
              </div>

              <div style={{ position: 'relative', minWidth: '240px', flex: '0 1 300px' }}>
                <input
                  type="search"
                  value={schemeSearch}
                  onChange={(e) => setSchemeSearch(e.target.value)}
                  placeholder={pick('Filter scheme code or title...', 'ಯೋಜನೆ ಹೆಸರು ಹುಡುಕಿ...', 'योजना का नाम या कोड खोजें...')}
                  style={{ width: '100%', paddingLeft: '2.25rem', paddingRight: '0.75rem' }}
                />
                <Search size={16} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              </div>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.86rem' }}>
                <thead>
                  <tr style={{ background: '#f1f5f9', borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-secondary)' }}>
                    <th style={{ padding: '0.75rem 1rem' }}>Code</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Scheme Title</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Category</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Status</th>
                    <th style={{ padding: '0.75rem 1rem', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSchemes.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                        No schemes found matching your filter.
                      </td>
                    </tr>
                  ) : (
                    filteredSchemes.map(s => {
                      const active = s.isActive !== false;
                      return (
                        <tr key={s.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                          <td style={{ padding: '0.75rem 1rem', fontFamily: 'monospace', fontWeight: 700 }}>{s.code}</td>
                          <td style={{ padding: '0.75rem 1rem' }}>
                            <div style={{ fontWeight: 700, color: '#0f172a' }}>{s.nameEn}</div>
                            {s.officialUrl && (
                              <a
                                href={s.officialUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{ fontSize: '0.74rem', color: '#0369a1', display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}
                              >
                                <span>Portal</span>
                                <ExternalLink size={11} />
                              </a>
                            )}
                          </td>
                          <td style={{ padding: '0.75rem 1rem', textTransform: 'capitalize' }}>
                            {String(s.category || 'general').replace(/_/g, ' ')}
                          </td>
                          <td style={{ padding: '0.75rem 1rem' }}>
                            <span className={`badge ${active ? 'badge-emerald' : 'badge-amber'}`}>
                              {active ? 'Active' : 'Paused'}
                            </span>
                          </td>
                          <td style={{ padding: '0.75rem 1rem', textAlign: 'right' }}>
                            <div style={{ display: 'inline-flex', gap: '0.45rem' }}>
                              <button
                                type="button"
                                onClick={() => handleToggleSchemeStatus(s)}
                                className="btn btn-secondary btn-sm"
                                style={{ padding: '0.25rem 0.6rem', fontSize: '0.76rem' }}
                              >
                                {active ? 'Pause' : 'Activate'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteScheme(s)}
                                className="btn btn-secondary btn-sm"
                                style={{ color: 'var(--danger)', padding: '0.25rem 0.55rem' }}
                                title={pick('Delete Scheme', 'ಯೋಜನೆ ಅಳಿಸಿ', 'योजना हटाएं')}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Publish New Government Scheme Form */}
          <div className="card">
            <div className="card-header">
              <h3 style={{ fontSize: '1.12rem', margin: 0, color: '#0f172a' }}>
                {pick('Publish New Agriculture Scheme', 'ಹೊಸ ಕೃಷಿ ಯೋಜನೆ ಪ್ರಕಟಿಸಿ', 'नई कृषि योजना प्रकाशित करें')}
              </h3>
            </div>

            <form onSubmit={handleAddSchemeSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="grid-3" style={{ gap: '0.85rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }}>Scheme Code</label>
                  <input
                    type="text"
                    value={newScheme.code}
                    onChange={(e) => setNewScheme({ ...newScheme, code: e.target.value })}
                    style={{ width: '100%' }}
                    required
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }}>Category</label>
                  <select
                    value={newScheme.category}
                    onChange={(e) => setNewScheme({ ...newScheme, category: e.target.value })}
                    style={{ width: '100%' }}
                  >
                    {schemeCategoryList.map(c => (
                      <option key={c.id} value={c.id}>{c.en}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }}>Official Portal URL</label>
                  <input
                    type="url"
                    value={newScheme.officialUrl}
                    onChange={(e) => setNewScheme({ ...newScheme, officialUrl: e.target.value })}
                    style={{ width: '100%' }}
                  />
                </div>
              </div>

              <div className="grid-3" style={{ gap: '0.85rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }}>Name (English) *</label>
                  <input
                    type="text"
                    value={newScheme.nameEn}
                    onChange={(e) => setNewScheme({ ...newScheme, nameEn: e.target.value })}
                    style={{ width: '100%' }}
                    required
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }}>Name (ಕನ್ನಡ - Kannada)</label>
                  <input
                    type="text"
                    value={newScheme.nameKn}
                    onChange={(e) => setNewScheme({ ...newScheme, nameKn: e.target.value })}
                    style={{ width: '100%' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }}>Name (हिंदी - Hindi)</label>
                  <input
                    type="text"
                    value={newScheme.nameHi}
                    onChange={(e) => setNewScheme({ ...newScheme, nameHi: e.target.value })}
                    style={{ width: '100%' }}
                  />
                </div>
              </div>

              <div className="grid-3" style={{ gap: '0.85rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }}>Description (English) *</label>
                  <textarea
                    rows={3}
                    value={newScheme.descEn}
                    onChange={(e) => setNewScheme({ ...newScheme, descEn: e.target.value })}
                    style={{ width: '100%' }}
                    required
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }}>Description (ಕನ್ನಡ)</label>
                  <textarea
                    rows={3}
                    value={newScheme.descKn}
                    onChange={(e) => setNewScheme({ ...newScheme, descKn: e.target.value })}
                    style={{ width: '100%' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }}>Description (हिंदी)</label>
                  <textarea
                    rows={3}
                    value={newScheme.descHi}
                    onChange={(e) => setNewScheme({ ...newScheme, descHi: e.target.value })}
                    style={{ width: '100%' }}
                  />
                </div>
              </div>

              <div className="grid-3" style={{ gap: '0.85rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }}>Benefits & Subsidies (English) *</label>
                  <textarea
                    rows={2}
                    value={newScheme.benefitsEn}
                    onChange={(e) => setNewScheme({ ...newScheme, benefitsEn: e.target.value })}
                    style={{ width: '100%' }}
                    required
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }}>Benefits (ಕನ್ನಡ)</label>
                  <textarea
                    rows={2}
                    value={newScheme.benefitsKn}
                    onChange={(e) => setNewScheme({ ...newScheme, benefitsKn: e.target.value })}
                    style={{ width: '100%' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }}>Benefits (हिंदी)</label>
                  <textarea
                    rows={2}
                    value={newScheme.benefitsHi}
                    onChange={(e) => setNewScheme({ ...newScheme, benefitsHi: e.target.value })}
                    style={{ width: '100%' }}
                  />
                </div>
              </div>

              <div className="grid-3" style={{ gap: '0.85rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }}>Eligibility Criteria (English) *</label>
                  <input
                    type="text"
                    value={newScheme.eligibilityEn}
                    onChange={(e) => setNewScheme({ ...newScheme, eligibilityEn: e.target.value })}
                    style={{ width: '100%' }}
                    required
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }}>Eligibility (ಕನ್ನಡ)</label>
                  <input
                    type="text"
                    value={newScheme.eligibilityKn}
                    onChange={(e) => setNewScheme({ ...newScheme, eligibilityKn: e.target.value })}
                    style={{ width: '100%' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }}>Eligibility (हिंदी)</label>
                  <input
                    type="text"
                    value={newScheme.eligibilityHi}
                    onChange={(e) => setNewScheme({ ...newScheme, eligibilityHi: e.target.value })}
                    style={{ width: '100%' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }}>Required Documents (comma-separated)</label>
                <input
                  type="text"
                  value={newScheme.documentsEn}
                  onChange={(e) => setNewScheme({ ...newScheme, documentsEn: e.target.value })}
                  style={{ width: '100%' }}
                />
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: 'fit-content' }}>
                <Plus size={16} />
                <span>Publish Scheme</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* VIEW 4: APMC MANDI & MSP ENGINE (/admin/mandi)               */}
      {/* ============================================================ */}
      {activeSection === 'mandi' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Data Source Mode Banner */}
          <div
            className={`alert-bar ${isMandiLive ? 'alert-bar-green' : 'alert-bar-amber'}`}
            style={{ padding: '0.85rem 1.1rem', fontSize: '0.86rem', borderRadius: 'var(--radius-md)' }}
          >
            <TrendingUp size={18} style={{ flexShrink: 0 }} />
            <div>
              <strong>
                {isMandiLive
                  ? 'Live Data.gov.in APMC Feed Connected'
                  : 'Curated APMC Baseline Mode Active'}
              </strong>{' '}
              —{' '}
              {isMandiLive
                ? 'Market pages pull live AGMARKNET mandi quotes supplemented by admin updates below.'
                : 'DATA_GOV_API_KEY is not configured; farmers receive CACP MSP & curated APMC baselines plus any rate updates published here.'}
            </div>
          </div>

          {/* Update APMC Mandi Rate Form */}
          <div className="card">
            <div className="card-header">
              <h3 style={{ fontSize: '1.15rem', margin: 0, color: '#0f172a' }}>Update APMC Mandi Commodity Rate</h3>
            </div>

            <form onSubmit={handleMandiUpdateSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="grid-3" style={{ gap: '0.85rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }}>State</label>
                  <select
                    value={mandiStateId}
                    onChange={(e) => {
                      setMandiStateId(e.target.value);
                      setMandiDistrictId('');
                    }}
                    style={{ width: '100%' }}
                  >
                    {stateOptions.map(s => (
                      <option key={s.id} value={s.id}>{s.en}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }}>District</label>
                  <select
                    value={mandiDistrictId}
                    onChange={(e) => setMandiDistrictId(e.target.value)}
                    style={{ width: '100%' }}
                  >
                    <option value="">Select District...</option>
                    {districtOptions.map(d => (
                      <option key={d.id} value={d.id}>{d.en}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }}>APMC Market Name</label>
                  <input
                    type="text"
                    value={mandiUpdate.market}
                    onChange={(e) => setMandiUpdate({ ...mandiUpdate, market: e.target.value })}
                    style={{ width: '100%' }}
                    required
                  />
                </div>
              </div>

              <div className="grid-3" style={{ gap: '0.85rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }}>Crop</label>
                  <select
                    value={mandiUpdate.crop}
                    onChange={(e) => setMandiUpdate({ ...mandiUpdate, crop: e.target.value })}
                    style={{ width: '100%' }}
                  >
                    {dynamicCropObjects.map(c => (
                      <option key={c.id} value={c.id}>{c.en}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }}>Variety</label>
                  <input
                    type="text"
                    value={mandiUpdate.variety}
                    onChange={(e) => setMandiUpdate({ ...mandiUpdate, variety: e.target.value })}
                    style={{ width: '100%' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }}>Modal Price (₹/Quintal) *</label>
                  <input
                    type="number"
                    min="1"
                    value={mandiUpdate.modalPrice}
                    onChange={(e) => {
                      const modalVal = e.target.value;
                      const num = Number(modalVal);
                      setMandiUpdate(prev => ({
                        ...prev,
                        modalPrice: modalVal,
                        minPrice: Number.isFinite(num) && num > 0 ? String(Math.round(num * 0.94)) : prev.minPrice,
                        maxPrice: Number.isFinite(num) && num > 0 ? String(Math.round(num * 1.06)) : prev.maxPrice
                      }));
                    }}
                    placeholder={pick('Enter current modal rate', 'ಪ್ರಸ್ತುತ ಮಾದರಿ ದರ ನಮೂದಿಸಿ', 'वर्तमान मॉडल भाव दर्ज करें')}
                    style={{ width: '100%' }}
                    required
                  />
                </div>
              </div>

              <div className="grid-2" style={{ gap: '0.85rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }}>Min Price (₹/Quintal)</label>
                  <input
                    type="number"
                    min="1"
                    value={mandiUpdate.minPrice}
                    onChange={(e) => setMandiUpdate({ ...mandiUpdate, minPrice: e.target.value })}
                    style={{ width: '100%' }}
                    required
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }}>Max Price (₹/Quintal)</label>
                  <input
                    type="number"
                    min="1"
                    value={mandiUpdate.maxPrice}
                    onChange={(e) => setMandiUpdate({ ...mandiUpdate, maxPrice: e.target.value })}
                    style={{ width: '100%' }}
                    required
                  />
                </div>
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: 'fit-content' }}>
                <TrendingUp size={16} />
                <span>Update Mandi Rate</span>
              </button>
            </form>
          </div>

          {/* Government CACP MSP Benchmarks (Read-Only Reference by Default, Optional Override Toggle) */}
          <div className="card">
            <div className="card-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
              <div>
                <h3 style={{ fontSize: '1.12rem', margin: 0, color: '#0f172a' }}>
                  Active Govt CACP MSP Benchmarks (₹ / Quintal)
                </h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '0.2rem 0 0' }}>
                  Pre-loaded automatically from system CACP MSP tables. Override only when seasonal rates change.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowMspEditor(prev => !prev)}
                className="btn btn-secondary btn-sm"
              >
                <Settings size={14} />
                <span>{showMspEditor ? 'Cancel Edit' : 'Override MSP Rates'}</span>
              </button>
            </div>

            {showMspEditor ? (
              <form onSubmit={handleSaveMspRates}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '0.85rem', marginBottom: '1rem' }}>
                  {Object.entries(mspDrafts).map(([cropId, rateVal]) => (
                    <div key={cropId}>
                      <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, textTransform: 'capitalize', marginBottom: '0.25rem' }}>
                        {cropId.replace(/_/g, ' ')}
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={rateVal}
                        onChange={(e) => setMspDrafts(prev => ({ ...prev, [cropId]: e.target.value }))}
                        style={{ width: '100%' }}
                      />
                    </div>
                  ))}
                </div>
                <button type="submit" className="btn btn-primary">
                  <Save size={16} />
                  <span>Save Live MSP Benchmarks</span>
                </button>
              </form>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))', gap: '0.75rem' }}>
                {Object.entries(mspDrafts).map(([cropId, rateVal]) => (
                  <div
                    key={cropId}
                    style={{
                      padding: '0.65rem 0.85rem',
                      borderRadius: 'var(--radius-md)',
                      background: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.5rem'
                    }}
                  >
                    <span style={{ fontSize: '0.82rem', fontWeight: 600, textTransform: 'capitalize', color: '#334155' }}>
                      {cropId.replace(/_/g, ' ')}
                    </span>
                    <strong style={{ fontSize: '0.88rem', color: '#0f172a' }}>₹{rateVal}</strong>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* VIEW 5: LIVE SITE CONFIGURATION (/admin/config)              */}
      {/* ============================================================ */}
      {activeSection === 'config' && (
        <div className="card">
          <div className="card-header">
            <h3 style={{ fontSize: '1.15rem', margin: 0, color: '#0f172a' }}>
              Dynamic Site Branding, Helpline & Portal Defaults
            </h3>
          </div>
          <form onSubmit={handleSaveSiteConfig} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div className="grid-3" style={{ gap: '0.85rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.3rem' }}>Application Name</label>
                <input type="text" value={siteForm.appName} onChange={(e) => setSiteForm({ ...siteForm, appName: e.target.value })} style={{ width: '100%' }} required />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.3rem' }}>Subtitle</label>
                <input type="text" value={siteForm.appSubtitle} onChange={(e) => setSiteForm({ ...siteForm, appSubtitle: e.target.value })} style={{ width: '100%' }} required />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.3rem' }}>Helpline Number</label>
                <input type="text" value={siteForm.helplineNumber} onChange={(e) => setSiteForm({ ...siteForm, helplineNumber: e.target.value })} style={{ width: '100%' }} required />
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.3rem' }}>Platform Tagline</label>
              <input type="text" value={siteForm.tagline} onChange={(e) => setSiteForm({ ...siteForm, tagline: e.target.value })} style={{ width: '100%' }} />
            </div>

            <div className="grid-2" style={{ gap: '0.85rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.3rem' }}>Ministry / Authority Label</label>
                <input type="text" value={siteForm.ministryName} onChange={(e) => setSiteForm({ ...siteForm, ministryName: e.target.value })} style={{ width: '100%' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.3rem' }}>Official Scheme Portal URL</label>
                <input type="url" value={siteForm.officialPortalUrl} onChange={(e) => setSiteForm({ ...siteForm, officialPortalUrl: e.target.value })} style={{ width: '100%' }} />
              </div>
            </div>

            <div className="grid-3" style={{ gap: '0.85rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.3rem' }}>Default State</label>
                <select
                  value={siteForm.defaultStateId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    const matched = siteStateOptions.find(s => s.id === nextId);
                    setSiteForm(prev => ({
                      ...prev,
                      defaultStateId: nextId,
                      defaultState: matched?.en || '',
                      defaultDistrictId: '',
                      defaultDistrict: ''
                    }));
                  }}
                  style={{ width: '100%' }}
                >
                  <option value="">Select State...</option>
                  {siteStateOptions.map(s => (
                    <option key={s.id} value={s.id}>{s.en}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.3rem' }}>Default District</label>
                <select
                  value={siteForm.defaultDistrictId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    const matched = siteDistrictOptions.find(d => d.id === nextId);
                    setSiteForm(prev => ({
                      ...prev,
                      defaultDistrictId: nextId,
                      defaultDistrict: matched?.en || ''
                    }));
                  }}
                  style={{ width: '100%' }}
                >
                  <option value="">Select District...</option>
                  {siteDistrictOptions.map(d => (
                    <option key={d.id} value={d.id}>{d.en}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.3rem' }}>Default Crop</label>
                <select
                  value={siteForm.defaultCropId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    const matched = dynamicCropObjects.find(c => c.id === nextId);
                    setSiteForm(prev => ({
                      ...prev,
                      defaultCropId: nextId,
                      defaultCrop: matched?.en || nextId
                    }));
                  }}
                  style={{ width: '100%' }}
                >
                  <option value="">Select Crop...</option>
                  {dynamicCropObjects.map(c => (
                    <option key={c.id} value={c.id}>{c.en}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid-2" style={{ gap: '0.85rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.3rem' }}>Default Soil Type</label>
                <select
                  value={siteForm.defaultSoilType}
                  onChange={(e) => setSiteForm({ ...siteForm, defaultSoilType: e.target.value })}
                  style={{ width: '100%' }}
                >
                  <option value="">Select Soil Type...</option>
                  {dynamicSoilObjects.map(soil => (
                    <option key={soil.id} value={soil.id}>{soil.nameEn || soil.id}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.3rem' }}>Default Land Size (Acres)</label>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="100"
                  value={siteForm.defaultLandSize}
                  onChange={(e) => setSiteForm({ ...siteForm, defaultLandSize: e.target.value })}
                  style={{ width: '100%' }}
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: 'fit-content' }}>
              <Save size={16} />
              <span>Save Live Site Config</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
