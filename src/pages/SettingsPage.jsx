import React, { useState, useEffect, useRef } from 'react';
import { Settings, Globe, CheckCircle2, Bell, User, LogOut, LogIn, ShieldCheck, LayoutDashboard } from 'lucide-react';
import { useI18n, SUPPORTED_LANGUAGES } from '../i18n/I18nContext';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationsContext';
import { Link, useNavigate } from 'react-router-dom';

const SMS_ALERTS_KEY = 'agrisahayak_sms_alerts';

export default function SettingsPage() {
  const { t, language, changeLanguage } = useI18n();
  const { user, isAuthenticated, isAdmin, updateProfile, logout } = useAuth();
  const { isMuted, toggleMute } = useNotifications();
  const navigate = useNavigate();

  const [savedSuccess, setSavedSuccess] = useState(false);
  const [smsAlerts, setSmsAlerts] = useState(() => {
    try {
      const saved = localStorage.getItem(SMS_ALERTS_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  const savedTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (savedTimerRef.current) {
        clearTimeout(savedTimerRef.current);
      }
    };
  }, []);

  const flashSaved = () => {
    setSavedSuccess(true);
    if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
    savedTimerRef.current = setTimeout(() => setSavedSuccess(false), 3000);
  };

  const handleLanguageChange = async (newLang) => {
    if (newLang === 'en' || newLang === 'kn' || newLang === 'hi') {
      changeLanguage(newLang);
      if (user && updateProfile) {
        try {
          await updateProfile({ preferredLanguage: newLang });
        } catch (e) {
          console.warn('Could not sync language to profile backend:', e);
        }
      }
      flashSaved();
    }
  };

  const handleSmsAlertsToggle = (checked) => {
    setSmsAlerts(checked);
    try {
      localStorage.setItem(SMS_ALERTS_KEY, String(checked));
    } catch {}
    flashSaved();
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const pick = (en, kn, hi) => (language === 'kn' ? kn : language === 'hi' ? hi : en);

  return (
    <div className="settings-page" style={{ maxWidth: '720px', margin: '0 auto', paddingBottom: '2.5rem' }}>
      {/* Page Header */}
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.6rem', display: 'flex', alignItems: 'center', gap: '0.6rem', color: isAdmin ? '#0f172a' : 'var(--primary-900)' }}>
          {isAdmin ? <ShieldCheck size={28} style={{ color: '#d97706' }} /> : <Settings size={28} className="text-emerald-700" />}
          <span>
            {isAdmin
              ? pick('Admin Console Settings', 'ಆಡಳಿತ ಕನ್ಸೋಲ್ ಸೆಟ್ಟಿಂಗ್ಸ್', 'एडमिन कंसोल सेटिंग्स')
              : pick('Settings & Preferences', 'ಸೆಟ್ಟಿಂಗ್ಸ್ ಮತ್ತು ಆದ್ಯತೆಗಳು', 'सेटिंग्स और प्राथमिकताएं')}
          </span>
        </h1>
        <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', margin: '0.35rem 0 0' }}>
          {isAdmin
            ? pick(
              'Manage administrator interface language, console session, and governance shortcuts.',
              'ಆಡಳಿತ ಇಂಟರ್ಫೇಸ್ ಭಾಷೆ, ಕನ್ಸೋಲ್ ಸೆಷನ್ ಮತ್ತು ಆಡಳಿತ ಶಾರ್ಟ್‌ಕಟ್‌ಗಳನ್ನು ನಿರ್ವಹಿಸಿ.',
              'प्रशासक इंटरफ़ेस भाषा, कंसोल सत्र और प्रशासन शॉर्टकट प्रबंधित करें।'
            )
            : pick(
              'Manage application preferences, language settings, and account options.',
              'ಅಪ್ಲಿಕೇಶನ್ ಭಾಷೆ, ಅಧಿಸೂಚನೆಗಳು ಮತ್ತು ಖಾತೆಯ ಆದ್ಯತೆಗಳನ್ನು ನಿರ್ವಹಿಸಿ.',
              'एप्लिकेशन की भाषा, अलर्ट सूचनाएं और खाते की प्राथमिकताएं प्रबंधित करें।'
            )}
        </p>
      </div>

      {savedSuccess && (
        <div className="alert-bar alert-bar-green" style={{ padding: '0.75rem 1rem', fontSize: '0.88rem', marginBottom: '1.25rem', borderRadius: 'var(--radius-md)' }}>
          <CheckCircle2 size={18} style={{ flexShrink: 0 }} />
          <div>{pick('Preferences saved successfully!', 'ಆದ್ಯತೆಗಳನ್ನು ಯಶಸ್ವಿಯಾಗಿ ಉಳಿಸಲಾಗಿದೆ!', 'प्राथमिकताएं सफलतापूर्वक सहेजी गईं!')}</div>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        {/* 1. Language Settings Card */}
        <div className="card" style={{ borderRadius: 'var(--radius-xl)', padding: '1.75rem', boxShadow: 'var(--shadow-sm)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', borderBottom: '1.5px solid var(--border-subtle)', paddingBottom: '0.75rem', marginBottom: '1.25rem' }}>
            <Globe size={22} className="text-emerald-700" />
            <div>
              <h2 style={{ fontSize: '1.15rem', margin: 0, fontWeight: 800, color: 'var(--primary-900)' }}>
                {pick('Preferred Language', 'ಆದ್ಯತೆಯ ಭಾಷೆ', 'पसंदीदा भाषा')}
              </h2>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                {pick(
                  'Select interface language for the entire application',
                  'ಅಪ್ಲಿಕೇಶನ್ ಇಂಟರ್ಫೇಸ್ ಭಾಷೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ',
                  'संपूर्ण एप्लिकेशन के लिए इंटरफ़ेस भाषा चुनें'
                )}
              </span>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '1rem' }}>
            {SUPPORTED_LANGUAGES.map(langItem => {
              const isSelected = language === langItem.code;
              return (
                <button
                  key={langItem.code}
                  type="button"
                  onClick={() => handleLanguageChange(langItem.code)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '1.1rem 1.25rem',
                    background: isSelected ? '#f0fdf4' : '#ffffff',
                    border: isSelected ? '2px solid var(--primary-700)' : '1.5px solid var(--border-subtle)',
                    borderRadius: 'var(--radius-lg)',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    boxShadow: isSelected ? '0 4px 12px rgba(22, 101, 52, 0.12)' : 'none'
                  }}
                >
                  <div style={{ textAlign: 'left' }}>
                    <div style={{ fontSize: '1.15rem', fontWeight: 800, color: isSelected ? 'var(--primary-900)' : 'var(--text-main)' }}>
                      {langItem.nativeLabel}
                    </div>
                  </div>
                  {isSelected && (
                    <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: 'var(--primary-700)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <CheckCircle2 size={18} />
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Notifications & Alerts Preferences (Farmer Portal Only) */}
        {!isAdmin && (
          <div className="card" style={{ borderRadius: 'var(--radius-xl)', padding: '1.75rem', boxShadow: 'var(--shadow-sm)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', borderBottom: '1.5px solid var(--border-subtle)', paddingBottom: '0.75rem', marginBottom: '1.25rem' }}>
              <Bell size={22} className="text-emerald-700" />
              <div>
                <h2 style={{ fontSize: '1.15rem', margin: 0, fontWeight: 800, color: 'var(--primary-900)' }}>
                  {pick('Notifications & Alerts', 'ಅಧಿಸೂಚನೆಗಳು ಮತ್ತು ಎಚ್ಚರಿಕೆಗಳು', 'सूचनाएं और अलर्ट')}
                </h2>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  {pick(
                    'Agricultural notices and communication preferences',
                    'ಕೃಷಿ ಮಾಹಿತಿ ಮತ್ತು ಸಂದೇಶಗಳ ಆದ್ಯತೆಗಳು',
                    'कृषि सूचनाएं और संचार प्राथमिकताएं'
                  )}
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem', background: '#f8faf9', borderRadius: 'var(--radius-md)', cursor: 'pointer' }}>
                <div>
                  <strong style={{ fontSize: '0.92rem', color: 'var(--text-main)', display: 'block' }}>
                    {pick('Mobile SMS Alerts', 'ಮೊಬೈಲ್ SMS ಎಚ್ಚರಿಕೆಗಳು', 'मोबाइल SMS अलर्ट')}
                  </strong>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    {pick(
                      'Important farming updates on registered mobile number',
                      'ತುರ್ತು ಕೃಷಿ ಸಲಹೆಗಳು ಮತ್ತು ಸಂದೇಶಗಳು',
                      'पंजीकृत मोबाइल नंबर पर महत्वपूर्ण कृषि अपडेट'
                    )}
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={smsAlerts}
                  onChange={(e) => handleSmsAlertsToggle(e.target.checked)}
                  style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                />
              </label>

              <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem', background: '#f8faf9', borderRadius: 'var(--radius-md)', cursor: 'pointer' }}>
                <div>
                  <strong style={{ fontSize: '0.92rem', color: 'var(--text-main)', display: 'block' }}>
                    {pick('Alert Chimes & Audio Notifications', 'ಎಚ್ಚರಿಕೆ ಧ್ವನಿ ಮತ್ತು ಆಡಿಯೋ ಪರಿಣಾಮಗಳು', 'अलर्ट ध्वनि और ऑडियो सूचनाएं')}
                  </strong>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    {pick(
                      'Audible chime for critical irrigation and crop alerts',
                      'ತುರ್ತು ನೀರಾವರಿ ಮತ್ತು ಕೃಷಿ ಎಚ್ಚರಿಕೆಗಳಿಗೆ ಆಡಿಯೋ ಧ್ವನಿ',
                      'गंभीर सिंचाई और फसल अलर्ट के लिए ऑडियो ध्वनि'
                    )}
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={!isMuted}
                  onChange={toggleMute}
                  style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                />
              </label>
            </div>
          </div>
        )}

        {/* 3. Account & Profile Shortcuts */}
        <div className="card" style={{ borderRadius: 'var(--radius-xl)', padding: '1.75rem', boxShadow: 'var(--shadow-sm)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', borderBottom: '1.5px solid var(--border-subtle)', paddingBottom: '0.75rem', marginBottom: '1.25rem' }}>
            {isAdmin ? <ShieldCheck size={22} style={{ color: '#d97706' }} /> : <User size={22} className="text-emerald-700" />}
            <div>
              <h2 style={{ fontSize: '1.15rem', margin: 0, fontWeight: 800, color: isAdmin ? '#0f172a' : 'var(--primary-900)' }}>
                {isAdmin
                  ? pick('Administrator Session & Console', 'ಆಡಳಿತ ಸೆಷನ್ ಮತ್ತು ಕನ್ಸೋಲ್', 'प्रशासक सत्र एवं कंसोल')
                  : pick('Account Management', 'ಖಾತೆ ನಿರ್ವಹಣೆ', 'खाता प्रबंधन')}
              </h2>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                {isAdmin
                  ? pick('Manage administrator profile, platform config, and console session', 'ಆಡಳಿತ ಪ್ರೊಫೈಲ್ ಮತ್ತು ಕನ್ಸೋಲ್ ಸೆಷನ್ ನಿರ್ವಹಿಸಿ', 'प्रशासक प्रोफ़ाइल और कंसोल सत्र प्रबंधित करें')
                  : pick('Your farmer profile & session management', 'ನಿಮ್ಮ ಪ್ರೊಫೈಲ್ ಮತ್ತು ಲಾಗ್‌ಔಟ್ ಆಯ್ಕೆಗಳು', 'आपकी किसान प्रोफ़ाइल और सत्र प्रबंधन')}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
            {isAuthenticated ? (
              <>
                <Link
                  to={isAdmin ? '/admin/profile' : '/profile'}
                  className="btn btn-secondary"
                  style={{ flex: 1, minWidth: '170px', justifyContent: 'center' }}
                >
                  <User size={16} />
                  <span>{isAdmin ? pick('Admin Profile', 'ಆಡಳಿತ ಪ್ರೊಫೈಲ್', 'एडमिन प्रोफ़ाइल') : pick('View / Edit Profile', 'ಪ್ರೊಫೈಲ್ ವೀಕ್ಷಿಸಿ / ತಿದ್ದುಪಡಿ', 'प्रोफ़ाइल देखें / संपादित करें')}</span>
                </Link>

                {isAdmin && (
                  <Link
                    to="/admin"
                    className="btn btn-secondary"
                    style={{ flex: 1, minWidth: '170px', justifyContent: 'center' }}
                  >
                    <LayoutDashboard size={16} />
                    <span>{pick('Admin Overview', 'ಆಡಳಿತ ಅವಲೋಕನ', 'एडमिन अवलोकन')}</span>
                  </Link>
                )}

                <button
                  type="button"
                  onClick={handleLogout}
                  className="btn"
                  style={{
                    background: '#fef2f2',
                    color: '#b91c1c',
                    border: '1px solid #fecaca',
                    fontWeight: 700,
                    padding: '0.65rem 1.25rem',
                    borderRadius: 'var(--radius-md)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    cursor: 'pointer'
                  }}
                >
                  <LogOut size={16} />
                  <span>{t('nav.logout', 'Logout')}</span>
                </button>
              </>
            ) : (
              <Link
                to="/login"
                className="btn btn-primary"
                style={{ flex: 1, minWidth: '180px', justifyContent: 'center' }}
              >
                <LogIn size={16} />
                <span>{t('nav.login', 'Login')}</span>
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
