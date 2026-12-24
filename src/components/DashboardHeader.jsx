import React from 'react';
import { Link } from 'react-router-dom';
import { Menu, MapPin } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useAuth } from '../context/AuthContext';
import { useAppConfig } from '../context/AppConfigContext';
import LanguageSelector from './LanguageSelector';
import NotificationBell from './NotificationBell';

import { getBilingualName } from '../utils/bilingual';

export default function DashboardHeader({ onToggleSidebar }) {
  const { t, language } = useI18n();
  const { user, isAuthenticated, isAdmin } = useAuth();
  const { config, detectedLocation } = useAppConfig();

  const pick = (en, kn, hi) => (language === 'kn' ? kn : language === 'hi' ? hi : en);
  const displayName = user?.fullName || (isAdmin
    ? pick('Administrator', 'ನಿರ್ವಾಹಕರು', 'प्रशासक')
    : (language === 'kn' ? 'ರೈತ ಮಿತ್ರ' : language === 'hi' ? 'किसान मित्र' : 'Farmer Friend'));
  const village = user?.village || '';
  const district = user?.district || detectedLocation?.district || config.defaultDistrict;
  const state = user?.state || detectedLocation?.state || config.defaultState;

  const villageDisplay = village ? getBilingualName(village, language) : '';
  const districtDisplay = getBilingualName(district, language);
  const stateDisplay = getBilingualName(state, language);
  const locationDisplay = villageDisplay ? `${villageDisplay}, ${districtDisplay}, ${stateDisplay}` : `${districtDisplay}, ${stateDisplay}`;
  const adminJurisdictionDisplay = `${districtDisplay}, ${stateDisplay}`;

  return (
    <header className="dashboard-top-header">
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
        {/* Mobile Hamburger Menu Toggle */}
        <button
          type="button"
          className="dashboard-hamburger-btn"
          onClick={onToggleSidebar}
          aria-label="Toggle Navigation Menu"
        >
          <Menu size={22} />
        </button>

        {/* Role-Separated Greeting & Location / Jurisdiction Context */}
        {isAdmin ? (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                {pick('AgriSahayak Admin Console', 'ಅಗ್ರಿಸಹಾಯಕ ಆಡಳಿತ ಕನ್ಸೋಲ್', 'एग्रीसहायक एडमिन कंसोल')}
              </h2>
              <span className="badge badge-amber" style={{ fontSize: '0.72rem', padding: '0.15rem 0.55rem' }}>
                {t('dashboard.adminBadge', 'Administrator')}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
              <MapPin size={13} style={{ color: '#d97706', flexShrink: 0 }} />
              <span>
                {pick('Operations Region', 'ಕಾರ್ಯಾಚರಣೆ ಪ್ರದೇಶ', 'संचालन क्षेत्र')}: <strong>{adminJurisdictionDisplay}</strong> · {displayName}
              </span>
            </div>
          </div>
        ) : (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--primary-900)', margin: 0 }}>
                {t('dashboard.welcome', 'Welcome')}, {displayName}! 🌾
              </h2>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
              <MapPin size={13} className="text-emerald-700" style={{ flexShrink: 0 }} />
              <span>
                {t('dashboard.yourLocation', 'Your location')}: <strong>{locationDisplay}</strong>
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Header Actions: Notification Bell (Farmer only) + Language Selector + Role Profile Link */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        {!isAdmin && <NotificationBell />}

        {/* Multilingual Selector */}
        <LanguageSelector />

        {/* Profile / Account Button */}
        {isAuthenticated ? (
          <Link
            to={isAdmin ? '/admin/profile' : '/profile'}
            className="btn btn-secondary btn-sm"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
              padding: '0.45rem 0.75rem',
              borderRadius: 'var(--radius-full)',
              background: isAdmin ? '#f8fafc' : '#f0fdf4',
              borderColor: isAdmin ? '#cbd5e1' : 'var(--primary-200)',
              color: isAdmin ? '#0f172a' : 'var(--primary-900)'
            }}
            title={isAdmin ? pick('Admin Profile', 'ಆಡಳಿತ ಪ್ರೊಫೈಲ್', 'एडमिन प्रोफ़ाइल') : t('nav.profile', 'My Profile')}
          >
            <div
              style={{
                width: '26px',
                height: '26px',
                borderRadius: '50%',
                background: isAdmin ? '#0f172a' : 'var(--primary-700)',
                color: isAdmin ? '#fbbf24' : 'white',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0.8rem',
                fontWeight: 700
              }}
            >
              {displayName.charAt(0).toUpperCase()}
            </div>
            <span style={{ fontSize: '0.85rem', fontWeight: 700 }} className="farmer-name-desktop">
              {displayName.split(' ')[0]}
            </span>
          </Link>
        ) : (
          <Link to="/login" className="btn btn-primary btn-sm">
            {t('nav.login', 'Login')}
          </Link>
        )}
      </div>
    </header>
  );
}
