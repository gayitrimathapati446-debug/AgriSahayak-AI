import React from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  CloudSun,
  Sprout,
  FlaskConical,
  Camera,
  Droplets,
  TrendingUp,
  Landmark,
  Bot,
  Mic,
  User,
  Settings,
  LogOut,
  X,
  MapPin,
  ShieldCheck,
  Sparkles,
  Activity
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useAuth } from '../context/AuthContext';
import { useAppConfig } from '../context/AppConfigContext';
import { getBilingualName } from '../utils/bilingual';

export default function Sidebar({ isOpen, onClose }) {
  const { t, language } = useI18n();
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { config, detectedLocation } = useAppConfig();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    if (onClose) onClose();
    navigate('/login');
  };

  const handleNavClick = () => {
    if (onClose) onClose();
  };

  // 10 Core Agricultural Service items
  const agriMenuItems = [
    {
      id: 'dashboard',
      to: '/',
      label: t('nav.dashboard', 'Dashboard'),
      icon: LayoutDashboard,
      exact: true
    },
    {
      id: 'current-weather',
      to: '/weather',
      label: t('nav.currentWeather', 'Current Weather'),
      icon: CloudSun
    },
    {
      id: 'crop-recommendation',
      to: '/crop-recommendation',
      label: t('nav.cropRecommend', 'Crop Recommendation'),
      icon: Sprout
    },
    {
      id: 'growth-prediction',
      to: '/crop-growth-prediction',
      label: t('nav.growthPrediction', 'Growth Stage Prediction'),
      icon: Activity
    },
    {
      id: 'soil-test',
      to: '/soil-test',
      label: t('nav.soilTest', 'Soil Test'),
      icon: FlaskConical
    },
    {
      id: 'soil-camera',
      to: '/soil-camera',
      label: t('nav.soilCamera', 'Soil Camera'),
      icon: Camera
    },
    {
      id: 'irrigation',
      to: '/irrigation',
      label: t('nav.irrigation', 'Smart Irrigation'),
      icon: Droplets
    },
    {
      id: 'market-prices',
      to: '/market-prices',
      label: t('nav.marketPrices', 'Market Prices'),
      icon: TrendingUp
    },
    {
      id: 'schemes',
      to: '/schemes',
      label: t('nav.schemes', 'Government Schemes'),
      icon: Landmark
    },
    {
      id: 'ai-assistant',
      to: '/ai-assistant',
      label: t('nav.aiAssistant', 'AI Agricultural Assistant'),
      icon: Bot
    },
    {
      id: 'voice-assistant',
      to: '/voice-assistant',
      label: t('nav.voiceAssistant', 'Voice Assistant'),
      icon: Mic
    }
  ];

  // Dedicated Admin Console navigation items (cleanly separated per admin task)
  const adminMenuItems = [
    {
      id: 'admin-overview',
      to: '/admin',
      exact: true,
      label: language === 'kn' ? 'ಆಡಳಿತ ಅವಲೋಕನ' : language === 'hi' ? 'एडमिन अवलोकन' : 'Admin Overview',
      icon: LayoutDashboard
    },
    {
      id: 'admin-farmers',
      to: '/admin/farmers',
      legacyTab: 'farmers',
      label: language === 'kn' ? 'ರೈತರ ಪಟ್ಟಿ' : language === 'hi' ? 'किसान निर्देशिका' : 'Farmer Directory',
      icon: User
    },
    {
      id: 'admin-schemes',
      to: '/admin/schemes',
      legacyTab: 'addScheme',
      label: language === 'kn' ? 'ಯೋಜನೆಗಳ ನಿರ್ವಹಣೆ' : language === 'hi' ? 'सरकारी योजनाएं' : 'Schemes Manager',
      icon: Landmark
    },
    {
      id: 'admin-mandi',
      to: '/admin/mandi',
      legacyTab: 'updateMandi',
      label: language === 'kn' ? 'ಮಾರುಕಟ್ಟೆ ಮತ್ತು MSP' : language === 'hi' ? 'एपीएमसी मंडी व MSP' : 'APMC Mandi & MSP',
      icon: TrendingUp
    },
    {
      id: 'admin-config',
      to: '/admin/config',
      legacyTab: 'siteConfig',
      label: language === 'kn' ? 'ಸಿಸ್ಟಮ್ ಸೆಟ್ಟಿಂಗ್ಸ್' : language === 'hi' ? 'सिस्टम कॉन्फ़िगरेशन' : 'Site Configuration',
      icon: ShieldCheck
    }
  ];

  // Role-separated Account & Preferences items
  const accountMenuItems = isAdmin
    ? [
        {
          id: 'admin-profile',
          to: '/admin/profile',
          label: language === 'kn' ? 'ಆಡಳಿತ ಪ್ರೊಫೈಲ್' : language === 'hi' ? 'एडमिन प्रोफ़ाइल' : 'Admin Profile',
          icon: User
        },
        {
          id: 'admin-settings',
          to: '/admin/settings',
          label: language === 'kn' ? 'ಕನ್ಸೋಲ್ ಸೆಟ್ಟಿಂಗ್ಸ್' : language === 'hi' ? 'कंसोल सेटिंग्स' : 'Console Settings',
          icon: Settings
        }
      ]
    : [
        {
          id: 'profile',
          to: '/profile',
          label: t('nav.profile', 'Profile'),
          icon: User
        },
        {
          id: 'settings',
          to: '/settings',
          label: t('nav.settings', 'Settings'),
          icon: Settings
        }
      ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside className={`dashboard-sidebar ${isOpen ? 'open' : ''}`}>
        {/* Sidebar Header Brand */}
        <div className="sidebar-header">
          <NavLink to={isAdmin ? '/admin' : '/'} onClick={handleNavClick} className="sidebar-brand">
            <div className="sidebar-brand-icon">
              {isAdmin ? <ShieldCheck size={22} /> : <Sprout size={22} />}
            </div>
            <div>
              <div className="sidebar-brand-title" style={isAdmin ? { color: '#f8fafc' } : undefined}>
                {config?.appName || t('app.title', 'AgriSahayak AI')}
              </div>
              <div className="sidebar-brand-sub" style={isAdmin ? { color: '#fbbf24' } : undefined}>
                {isAdmin
                  ? (language === 'kn' ? 'ನಿರ್ವಾಹಕ ಕನ್ಸೋಲ್' : language === 'hi' ? 'प्रशासक कंसोल' : 'Admin Console')
                  : (config?.appSubtitle || t('app.subtitle', 'Smart Farming & Weather'))}
              </div>
            </div>
          </NavLink>

          {/* Close button on Mobile */}
          <button
            type="button"
            className="sidebar-close-btn"
            onClick={onClose}
            aria-label="Close Sidebar"
            style={isAdmin ? { color: '#e2e8f0' } : undefined}
          >
            <X size={20} />
          </button>
        </div>

        {/* Role-Separated Identity Card */}
        {isAuthenticated && user && (
          isAdmin ? (
            <div className="sidebar-admin-badge">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.25rem' }}>
                <ShieldCheck size={15} style={{ color: '#fbbf24', flexShrink: 0 }} />
                <strong style={{ fontSize: '0.86rem', color: '#f8fafc' }}>
                  {user.fullName || 'System Administrator'}
                </strong>
              </div>
              <div style={{ fontSize: '0.75rem', color: '#cbd5e1', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <MapPin size={12} style={{ color: '#fbbf24', flexShrink: 0 }} />
                <span>
                  {language === 'kn' ? 'ಕಾರ್ಯಾಚರಣೆ:' : language === 'hi' ? 'क्षेत्र:' : 'Ops:'}{' '}
                  {getBilingualName(user.district || detectedLocation?.district || config.defaultDistrict, language)}, {getBilingualName(user.state || detectedLocation?.state || config.defaultState, language)}
                </span>
              </div>
            </div>
          ) : (
            <div className="sidebar-farmer-badge">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.2rem' }}>
                <Sparkles size={14} className="text-amber-500" />
                <strong style={{ fontSize: '0.85rem', color: 'var(--primary-900)' }}>
                  {user.fullName || 'Farmer Member'}
                </strong>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                <MapPin size={13} className="text-emerald-700" />
                <span>
                  {user.village ? `${getBilingualName(user.village, language)}, ` : ''}
                  {getBilingualName(user.district || detectedLocation?.district || config.defaultDistrict, language)}, {getBilingualName(user.state || detectedLocation?.state || config.defaultState, language)}
                </span>
              </div>
            </div>
          )
        )}

        {/* Navigation Menu Items */}
        <nav className="sidebar-nav">
          <div className="sidebar-nav-section-title" style={isAdmin ? { color: '#94a3b8' } : undefined}>
            <span>
              {isAdmin
                ? (language === 'kn' ? 'ಆಡಳಿತ ಕಾರ್ಯಗಳು' : language === 'hi' ? 'प्रशासन कार्य' : 'Administration Tasks')
                : t('dashboard.quickActions', 'Agricultural Services')}
            </span>
          </div>

          <ul className="sidebar-menu-list">
            {(isAdmin ? adminMenuItems : agriMenuItems).map((item, index) => {
              const IconComp = item.icon;
              const legacyTab = new URLSearchParams(location.search).get('tab');
              const isItemActive = isAdmin
                ? (item.exact
                  ? (location.pathname === '/admin' && !legacyTab)
                  : (location.pathname === item.to || (location.pathname === '/admin' && legacyTab === item.legacyTab)))
                : item.exact
                ? location.pathname === item.to
                : item.id === 'growth-prediction'
                ? (location.pathname === '/crop-growth-prediction' || location.pathname === '/growth-stage')
                : location.pathname === item.to.split('#')[0] && (item.to.includes('#') ? location.hash === `#${item.to.split('#')[1]}` : true);

              return (
                <li key={item.id}>
                  <NavLink
                    to={item.to}
                    onClick={handleNavClick}
                    className={() => `sidebar-nav-link ${isItemActive ? 'active' : ''}`}
                  >
                    <span className="sidebar-menu-num">{index + 1}</span>
                    <span className="sidebar-icon-wrap">
                      <IconComp size={18} />
                    </span>
                    <span className="sidebar-link-text">{item.label}</span>
                  </NavLink>
                </li>
              );
            })}

            {/* Account & Preferences Divider */}
            <li role="presentation" className="sidebar-divider" style={{ borderTop: '1px solid var(--border-subtle)', margin: '0.75rem 0', listStyle: 'none' }} />

            <li role="presentation" className="sidebar-nav-section-title" style={{ listStyle: 'none' }}>
              <span>{t('nav.settings', 'Preferences & Account')}</span>
            </li>

            {accountMenuItems.map((item, index) => {
              const IconComp = item.icon;
              const isItemActive = location.pathname === item.to;
              const baseCount = isAdmin ? adminMenuItems.length : agriMenuItems.length;

              return (
                <li key={item.id}>
                  <NavLink
                    to={item.to}
                    onClick={handleNavClick}
                    className={({ isActive }) =>
                      `sidebar-nav-link ${isItemActive || isActive ? 'active' : ''}`
                    }
                  >
                    <span className="sidebar-menu-num">{baseCount + index + 1}</span>
                    <span className="sidebar-icon-wrap">
                      <IconComp size={18} />
                    </span>
                    <span className="sidebar-link-text">{item.label}</span>
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Sidebar Footer with Logout */}
        <div className="sidebar-footer">
          {isAuthenticated ? (
            <button
              type="button"
              onClick={handleLogout}
              className="sidebar-logout-btn"
              title="Logout"
            >
              <span className="sidebar-menu-num">{(isAdmin ? adminMenuItems.length : agriMenuItems.length) + accountMenuItems.length + 1}</span>
              <LogOut size={18} />
              <span>{t('nav.logout', 'Logout')}</span>
            </button>
          ) : (
            <div style={{ display: 'flex', gap: '0.5rem', width: '100%' }}>
              <NavLink
                to="/login"
                onClick={handleNavClick}
                className="btn btn-secondary btn-sm"
                style={{ flex: 1, justifyContent: 'center' }}
              >
                {t('nav.login', 'Login')}
              </NavLink>
              <NavLink
                to="/register"
                onClick={handleNavClick}
                className="btn btn-primary btn-sm"
                style={{ flex: 1, justifyContent: 'center' }}
              >
                {t('nav.register', 'Register')}
              </NavLink>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
