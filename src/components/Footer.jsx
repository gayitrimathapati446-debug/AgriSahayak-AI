import React from 'react';
import { Sprout, PhoneCall, ShieldCheck, Heart } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useAppConfig } from '../context/AppConfigContext';
import { useAuth } from '../context/AuthContext';
import LanguageSelector from './LanguageSelector';

export default function Footer() {
  const { t, language } = useI18n();
  const { config } = useAppConfig();
  const { isAdmin } = useAuth();

  const pick = (en, kn, hi) => (language === 'kn' ? kn : language === 'hi' ? hi : en);
  const brandName = config?.appName || t('app.title', 'AgriSahayak AI');
  const brandTagline = isAdmin
    ? pick(
      'Platform Administration, Governance, Scheme Publishing & APMC Telemetry Operations',
      'ವೇದಿಕೆ ಆಡಳಿತ, ಯೋಜನೆ ಪ್ರಕಟಣೆ ಮತ್ತು ಎಪಿಎಂಸಿ ದರ ಕಾರ್ಯಾಚರಣೆಗಳು',
      'प्लेटफ़ॉर्म प्रशासन, सरकारी योजना प्रबंधन एवं एपीएमसी मंडी संचालन'
    )
    : (config?.tagline || t('app.tagline', 'Empowering Farmers with Smart AI, Weather Intelligence & Soil Science'));
  const currentYear = config?.currentYear || new Date().getFullYear();
  const langNames = Array.isArray(config?.supportedLanguages) && config.supportedLanguages.length > 0
    ? config.supportedLanguages.map(l => l.nativeLabel || l.label).join(' • ')
    : 'English • ಕನ್ನಡ • हिंदी';

  return (
    <footer
      className="footer"
      style={{
        background: isAdmin ? '#0f172a' : 'var(--primary-dark)',
        color: 'white',
        marginTop: 'auto',
        borderTop: isAdmin ? '4px solid #f59e0b' : '4px solid var(--primary-600)'
      }}
    >
      <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '2.5rem 1rem 1.5rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '2rem', marginBottom: '2rem' }}>
          {/* Brand Col */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.75rem' }}>
              <div
                className="brand-icon-wrapper"
                style={{
                  width: '36px',
                  height: '36px',
                  ...(isAdmin ? { background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)', color: '#0f172a' } : {})
                }}
              >
                {isAdmin ? <ShieldCheck size={20} /> : <Sprout size={20} />}
              </div>
              <span style={{ fontSize: '1.25rem', fontWeight: 800, color: 'white' }}>
                {isAdmin ? `${brandName} · Admin` : brandName}
              </span>
            </div>
            <p style={{ fontSize: '0.85rem', color: '#9ca3af', lineHeight: 1.5 }}>
              {brandTagline}
            </p>
          </div>

          {/* Support / Operations Helpline */}
          <div>
            <h4 style={{ color: 'var(--amber-400)', fontSize: '0.95rem', marginBottom: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              {isAdmin
                ? pick('Operations & Governance Desk', 'ಆಡಳಿತ ಮತ್ತು ಕಾರ್ಯಾಚರಣೆ ವಿಭಾಗ', 'प्रशासन एवं संचालन सहायता')
                : 'Farmer Helpline / ಸಹಾಯವಾಣಿ / हेल्पलाइन'}
            </h4>
            {config?.helplineNumber && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: '#e5e7eb', fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                <PhoneCall size={18} className="text-amber-400" />
                <span>
                  {config.helplineNumber}
                  {config.helplineLabel ? ` (${config.helplineLabel})` : ''}
                </span>
              </div>
            )}
            {config?.ministryName && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: '#9ca3af', fontSize: '0.85rem' }}>
                <ShieldCheck size={18} className={isAdmin ? 'text-amber-400' : 'text-emerald-400'} />
                <span>{config.ministryName}</span>
              </div>
            )}
          </div>

          {/* Quick Language */}
          <div>
            <h4 style={{ color: 'var(--amber-400)', fontSize: '0.95rem', marginBottom: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              {t('language.select', 'Language')} / ಭಾಷೆ / भाषा
            </h4>
            <LanguageSelector />
          </div>
        </div>

        <div style={{ borderTop: '1px solid rgba(255, 255, 255, 0.1)', paddingTop: '1.25rem', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', fontSize: '0.82rem', color: '#9ca3af' }}>
          <div>
            © {currentYear} {brandName} System. All rights reserved.
          </div>
          {isAdmin ? (
            <div>
              {pick('Role-Isolated Administration Console', 'ಪ್ರತ್ಯೇಕ ಆಡಳಿತ ನಿಯಂತ್ರಣ ಕನ್ಸೋಲ್', 'पृथक प्रशासन नियंत्रण कंसोल')} ({langNames})
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              Built with <Heart size={14} color="#ef4444" fill="#ef4444" /> for Indian Farmers ({langNames})
            </div>
          )}
        </div>
      </div>
    </footer>
  );
}
