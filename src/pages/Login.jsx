import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { LogIn, User, Lock, AlertCircle, Sprout, ShieldCheck, Mail, Phone } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useAuth } from '../context/AuthContext';
import { useAppConfig } from '../context/AppConfigContext';
import { apiFetch, safeReadJson } from '../utils/apiClient';

export default function Login() {
  const { t, language } = useI18n();
  const { login, setupAdmin, loading, isAuthenticated, isAdmin } = useAuth();
  const { config, refreshConfig } = useAppConfig();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTarget = location.state?.from?.pathname && location.state.from.pathname !== '/login'
    ? location.state.from.pathname
    : null;

  const [portalMode, setPortalMode] = useState(() =>
    redirectTarget && redirectTarget.startsWith('/admin') ? 'admin' : 'farmer'
  );
  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const pick = (en, kn, hi) => (language === 'kn' ? kn : language === 'hi' ? hi : en);
  const isAdminPath = (p) => typeof p === 'string' && p.startsWith('/admin');

  // First-Run Initial Administrator Setup state (rendered ONLY when database has 0 admins)
  const [showAdminSetup, setShowAdminSetup] = useState(false);
  const [setupStatusNeedsAdmin, setSetupStatusNeedsAdmin] = useState(null);
  const [setupData, setSetupData] = useState({
    fullName: '',
    mobile: '',
    email: '',
    password: '',
    confirmPassword: '',
    setupToken: ''
  });

  useEffect(() => {
    const controller = new AbortController();
    apiFetch('/api/auth/setup-status', { signal: controller.signal })
      .then(r => (r.ok ? safeReadJson(r) : null))
      .then(data => {
        if (data?.success && typeof data.needsAdminSetup === 'boolean') {
          setSetupStatusNeedsAdmin(data.needsAdminSetup);
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  // Redirect already authenticated users away from /login into their role's dedicated portal
  useEffect(() => {
    if (isAuthenticated) {
      const target = isAdmin
        ? (isAdminPath(redirectTarget) ? redirectTarget : '/admin')
        : (redirectTarget && !isAdminPath(redirectTarget) ? redirectTarget : '/');
      navigate(target, { replace: true });
    }
  }, [isAuthenticated, isAdmin, navigate, redirectTarget]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!loginId.trim() || !password) {
      setError(t('auth.validationError', 'Please enter your mobile/email and password.'));
      return;
    }

    const res = await login(loginId.trim(), password);
    if (res.success) {
      const target = res.user?.role === 'admin'
        ? (isAdminPath(redirectTarget) ? redirectTarget : '/admin')
        : (redirectTarget && !isAdminPath(redirectTarget) ? redirectTarget : '/');
      navigate(target, { replace: true });
    } else {
      setError(res.error || t('common.error', 'Invalid login credentials.'));
    }
  };

  const handleAdminSetupSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!setupData.fullName.trim()) {
      setError(pick('Administrator full name is required.', 'ನಿರ್ವಾಹಕರ ಪೂರ್ಣ ಹೆಸರು ಅಗತ್ಯವಿದೆ.', 'प्रशासक का पूरा नाम आवश्यक है।'));
      return;
    }
    const emailTrim = setupData.email.trim();
    const mobileTrim = setupData.mobile.trim();
    if (!emailTrim || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrim)) {
      setError(pick('A valid administrator email address is required.', 'ಮಾನ್ಯವಾದ ನಿರ್ವಾಹಕ ಇಮೇಲ್ ವಿಳಾಸ ಅಗತ್ಯವಿದೆ.', 'एक वैध प्रशासक ईमेल पता आवश्यक है।'));
      return;
    }
    if (mobileTrim && !/^\d{10}$/.test(mobileTrim)) {
      setError(pick('If entered, mobile number must be 10 digits.', 'ಮೊಬೈಲ್ ಸಂಖ್ಯೆ 10 ಅಂಕಿಗಳಾಗಿರಬೇಕು.', 'मोबाइल नंबर 10 अंकों का होना चाहिए।'));
      return;
    }
    if (!setupData.password || setupData.password.length < 8) {
      setError(pick('Admin password must be at least 8 characters.', 'ಆಡಳಿತ ಪಾಸ್‌ವರ್ಡ್ ಕನಿಷ್ಠ 8 ಅಕ್ಷರಗಳಾಗಿರಬೇಕು.', 'एडमिन पासवर्ड कम से कम 8 अक्षरों का होना चाहिए।'));
      return;
    }
    if (setupData.password !== setupData.confirmPassword) {
      setError(pick('Passwords do not match.', 'ಪಾಸ್‌ವರ್ಡ್‌ಗಳು ಹೊಂದಾಣಿಕೆಯಾಗುತ್ತಿಲ್ಲ.', 'पासवर्ड मेल नहीं खाते।'));
      return;
    }

    const res = await setupAdmin({
      fullName: setupData.fullName.trim(),
      mobile: mobileTrim,
      email: emailTrim.toLowerCase(),
      password: setupData.password,
      setupToken: setupData.setupToken?.trim() || '',
      preferredLanguage: language
    });

    if (res.success) {
      await refreshConfig();
      navigate('/admin');
    } else {
      setError(res.error || 'Failed to initialize administrator account.');
    }
  };

  return (
    <div style={{ maxWidth: '480px', margin: '2rem auto', padding: '0 1rem' }}>
      <div className="card" style={{ borderRadius: 'var(--radius-xl)', padding: '2rem 1.75rem', boxShadow: 'var(--shadow-xl)' }}>
        {/* Clean Role Switcher: Farmer Portal vs Admin Console */}
        {!showAdminSetup && (
          <div
            role="tablist"
            aria-label={pick('Select Login Portal', 'ಲಾಗಿನ್ ಪೋರ್ಟಲ್ ಆಯ್ಕೆಮಾಡಿ', 'लॉगिन पोर्टल चुनें')}
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '0.45rem',
              padding: '0.35rem',
              borderRadius: 'var(--radius-lg)',
              background: '#f1f5f9',
              marginBottom: '1.35rem'
            }}
          >
            <button
              type="button"
              role="tab"
              aria-selected={portalMode === 'farmer'}
              onClick={() => { setPortalMode('farmer'); setError(''); }}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.4rem',
                padding: '0.6rem 0.75rem',
                borderRadius: 'var(--radius-md)',
                border: 'none',
                fontWeight: 700,
                fontSize: '0.86rem',
                cursor: 'pointer',
                background: portalMode === 'farmer' ? 'var(--primary-700)' : 'transparent',
                color: portalMode === 'farmer' ? '#ffffff' : 'var(--text-secondary)',
                transition: 'all 0.15s ease'
              }}
            >
              <Sprout size={16} />
              <span>{pick('Farmer Portal', 'ರೈತ ಪೋರ್ಟಲ್', 'किसान पोर्टल')}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={portalMode === 'admin'}
              onClick={() => { setPortalMode('admin'); setError(''); }}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.4rem',
                padding: '0.6rem 0.75rem',
                borderRadius: 'var(--radius-md)',
                border: 'none',
                fontWeight: 700,
                fontSize: '0.86rem',
                cursor: 'pointer',
                background: portalMode === 'admin' ? '#0f172a' : 'transparent',
                color: portalMode === 'admin' ? '#fbbf24' : 'var(--text-secondary)',
                transition: 'all 0.15s ease'
              }}
            >
              <ShieldCheck size={16} />
              <span>{pick('Admin Console', 'ನಿರ್ವಾಹಕ ಕನ್ಸೋಲ್', 'एडमिन कंसोल')}</span>
            </button>
          </div>
        )}

        <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
          <div
            className="brand-icon-wrapper"
            style={{
              margin: '0 auto 0.75rem',
              width: '50px',
              height: '50px',
              ...(portalMode === 'admin' || showAdminSetup
                ? { background: 'linear-gradient(135deg, #0f172a 0%, #334155 100%)', color: '#fbbf24' }
                : {})
            }}
          >
            {showAdminSetup || portalMode === 'admin' ? <ShieldCheck size={28} /> : <Sprout size={28} />}
          </div>
          <h1 style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>
            {showAdminSetup
              ? 'Initial System Administrator Setup'
              : portalMode === 'admin'
              ? pick('Administrator Sign In', 'ಆಡಳಿತಾಧಿಕಾರಿ ಸೈನ್ ಇನ್', 'प्रशासक साइन इन')
              : t('auth.welcomeBack', 'Welcome Back')}
          </h1>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
            {showAdminSetup
              ? `Configure the first administrator account for ${config.appName}`
              : portalMode === 'admin'
              ? pick(
                'Authorized governance console for farmer accounts, schemes & mandi operations',
                'ರೈತರ ಖಾತೆಗಳು, ಯೋಜನೆಗಳು ಮತ್ತು ಮಂಡಿ ಕಾರ್ಯಾಚರಣೆಗಳ ಅಧಿಕೃತ ಕನ್ಸೋಲ್',
                'किसान खातों, योजनाओं और मंडी संचालन के लिए अधिकृत कंसोल'
              )
              : t('auth.loginSubtitle', 'Access your farm advisory, weather alerts & mandi updates')}
          </p>
        </div>

        {error && (
          <div className="alert-bar alert-bar-red" style={{ padding: '0.75rem 1rem', fontSize: '0.88rem', marginBottom: '1.25rem' }}>
            <AlertCircle size={18} style={{ flexShrink: 0 }} />
            <div>{error}</div>
          </div>
        )}

        {!showAdminSetup ? (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.88rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                {portalMode === 'admin'
                  ? pick('Administrator Email or Mobile', 'ಆಡಳಿತ ಇಮೇಲ್ ಅಥವಾ ಮೊಬೈಲ್', 'प्रशासक ईमेल या मोबाइल')
                  : t('auth.mobileOrEmail', 'Mobile Number or Email')}
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type="text"
                  value={loginId}
                  onChange={(e) => setLoginId(e.target.value)}
                  placeholder={portalMode === 'admin'
                    ? 'admin@agrisahayak.ai'
                    : t('auth.enterMobileOrEmail', 'Enter 10-digit mobile or email')}
                  style={{ width: '100%', paddingLeft: '2.5rem' }}
                  required
                />
                <User size={18} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.88rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                {t('auth.password', 'Password')}
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t('auth.enterPassword', 'Enter your password')}
                  style={{ width: '100%', paddingLeft: '2.5rem' }}
                  required
                />
                <Lock size={18} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary"
              style={{ width: '100%', marginTop: '0.5rem', padding: '0.75rem' }}
            >
              <LogIn size={18} />
              <span>{loading ? t('common.loading', 'Signing in...') : t('auth.loginBtn', 'Sign In to Portal')}</span>
            </button>
          </form>
        ) : (
          <form onSubmit={handleAdminSetupSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                Administrator Full Name *
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type="text"
                  value={setupData.fullName}
                  onChange={(e) => setSetupData(prev => ({ ...prev, fullName: e.target.value }))}
                  placeholder={pick('Enter administrator name', 'ನಿರ್ವಾಹಕರ ಹೆಸರನ್ನು ನಮೂದಿಸಿ', 'प्रशासक का नाम दर्ज करें')}
                  style={{ width: '100%', paddingLeft: '2.4rem' }}
                  required
                />
                <User size={16} style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                10-Digit Mobile Number
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type="tel"
                  value={setupData.mobile}
                  onChange={(e) => setSetupData(prev => ({ ...prev, mobile: e.target.value.replace(/\D/g, '').slice(0, 10) }))}
                  placeholder={pick('10-digit mobile', '10 ಅಂಕಿಯ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ', '10 अंकों का मोबाइल नंबर')}
                  style={{ width: '100%', paddingLeft: '2.4rem' }}
                />
                <Phone size={16} style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                Admin Email Address *
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type="email"
                  value={setupData.email}
                  onChange={(e) => setSetupData(prev => ({ ...prev, email: e.target.value }))}
                  placeholder="admin@yourdomain.org"
                  style={{ width: '100%', paddingLeft: '2.4rem' }}
                  required
                />
                <Mail size={16} style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                Password (min 8 chars) *
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type="password"
                  value={setupData.password}
                  onChange={(e) => setSetupData(prev => ({ ...prev, password: e.target.value }))}
                  placeholder={pick('Create strong password', 'ಬಲವಾದ ಪಾಸ್‌ವರ್ಡ್ ರಚಿಸಿ', 'मजबूत पासवर्ड बनाएं')}
                  style={{ width: '100%', paddingLeft: '2.4rem' }}
                  required
                />
                <Lock size={16} style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                Confirm Password *
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type="password"
                  value={setupData.confirmPassword}
                  onChange={(e) => setSetupData(prev => ({ ...prev, confirmPassword: e.target.value }))}
                  placeholder={pick('Re-enter password', 'ಪಾಸ್‌ವರ್ಡ್ ಅನ್ನು ಮತ್ತೆ ನಮೂದಿಸಿ', 'पासवर्ड फिर से दर्ज करें')}
                  style={{ width: '100%', paddingLeft: '2.4rem' }}
                  required
                />
                <Lock size={16} style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                Setup Token (if configured in production)
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type="password"
                  value={setupData.setupToken}
                  onChange={(e) => setSetupData(prev => ({ ...prev, setupToken: e.target.value }))}
                  placeholder="Optional SETUP_ADMIN_TOKEN"
                  style={{ width: '100%', paddingLeft: '2.4rem' }}
                />
                <ShieldCheck size={16} style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary"
              style={{ width: '100%', marginTop: '0.35rem', padding: '0.75rem' }}
            >
              <ShieldCheck size={18} />
              <span>{loading ? 'Creating Administrator...' : 'Create Administrator & Enter Console'}</span>
            </button>
          </form>
        )}

        {/* Dynamic First-Run Administrator Bootstrap Toggle (shown ONLY when no admin exists in DB) */}
        {(setupStatusNeedsAdmin ?? config?.needsAdminSetup) && (
          <div style={{ marginTop: '1.5rem', paddingTop: '1.1rem', borderTop: '1px solid var(--border-subtle)', textAlign: 'center' }}>
            <button
              type="button"
              onClick={() => {
                setError('');
                setShowAdminSetup(prev => !prev);
              }}
              className="btn btn-secondary btn-sm"
              style={{ width: '100%', justifyContent: 'center', fontSize: '0.82rem' }}
            >
              <ShieldCheck size={15} className="text-amber-600" />
              <span>{showAdminSetup ? 'Back to Standard Sign In' : 'First-Time Setup: Initialize Admin Account'}</span>
            </button>
          </div>
        )}

        {!showAdminSetup && portalMode === 'farmer' && (
          <div style={{ textAlign: 'center', marginTop: '1.5rem', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
            {t('auth.noAccount', "Don't have an account?")}{' '}
            <Link to="/register" style={{ fontWeight: 700, color: 'var(--primary-700)' }}>
              {t('auth.registerHere', 'Register Here')}
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
