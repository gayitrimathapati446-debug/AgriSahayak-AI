import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, AlertCircle, Info, CheckCircle2, Droplet, ExternalLink, X } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';

export default function AlertBanner({ alerts = [], onDismiss }) {
  const { language } = useI18n();

  if (!alerts || alerts.length === 0) return null;

  const isKn = language === 'kn';
  const isHi = language === 'hi';

  return (
    <div className="alert-banners-container" style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
      {alerts.map((alert, index) => {
        const severity = alert.severity || 'GREEN';
        let alertClass = 'alert-bar-green';
        let IconComponent = CheckCircle2;

        if (severity === 'RED') {
          alertClass = 'alert-bar-red';
          IconComponent = AlertTriangle;
        } else if (severity === 'ORANGE') {
          alertClass = 'alert-bar-orange';
          IconComponent = AlertTriangle;
        } else if (severity === 'YELLOW') {
          alertClass = 'alert-bar-yellow';
          IconComponent = AlertCircle;
        }

        const title = isKn ? (alert.titleKn || alert.titleEn) : isHi ? (alert.titleHi || alert.titleEn) : (alert.titleEn || alert.titleKn);
        const message = isKn
          ? (alert.reasonKn || alert.messageKn || alert.reasonEn || alert.messageEn)
          : isHi
          ? (alert.reasonHi || alert.messageHi || alert.reasonEn || alert.messageEn)
          : (alert.reasonEn || alert.messageEn || alert.reasonKn || alert.messageKn);
        const cropName = alert.crop
          ? (isKn ? (alert.cropKn || alert.crop) : isHi ? (alert.cropHi || alert.cropEn || alert.crop) : (alert.cropEn || alert.crop))
          : null;
        const recommendedAction = isKn
          ? (alert.recommendedActionKn || alert.recommendedActionEn)
          : isHi
          ? (alert.recommendedActionHi || alert.recommendedActionEn)
          : (alert.recommendedActionEn || alert.recommendedActionKn);
        const urgencyLabel = alert.urgencyMeta
          ? (isKn ? alert.urgencyMeta.kn : isHi ? (alert.urgencyMeta.hi || alert.urgencyMeta.en) : alert.urgencyMeta.en)
          : severity;

        return (
          <div key={alert.id || index} className={`alert-bar ${alertClass}`} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', position: 'relative' }}>
            {alert.type === 'irrigation' ? (
              <Droplet size={22} style={{ flexShrink: 0, marginTop: '2px', color: severity === 'RED' ? '#dc2626' : severity === 'ORANGE' ? '#d97706' : '#2563eb' }} />
            ) : (
              <IconComponent size={22} style={{ flexShrink: 0, marginTop: '2px' }} />
            )}

            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem', flexWrap: 'wrap' }}>
                <strong style={{ fontSize: '0.95rem' }}>{title}</strong>
                <span className={`badge badge-${severity.toLowerCase()}`}>
                  {urgencyLabel}
                </span>
                {cropName && (
                  <span className="badge badge-emerald" style={{ fontSize: '0.72rem' }}>
                    🌱 {cropName}
                  </span>
                )}
              </div>

              <p style={{ fontSize: '0.88rem', lineHeight: 1.45, margin: '0 0 0.35rem' }}>
                {message}
              </p>

              {recommendedAction && (
                <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--primary-900)', marginTop: '0.25rem' }}>
                  <strong>{isKn ? 'ಶಿಫಾರಸು ಮಾಡಿದ ಕ್ರಮ:' : isHi ? 'सुझाया गया कदम:' : 'Recommended Action:'}</strong> {recommendedAction}
                </div>
              )}

              {alert.type === 'irrigation' && (
                <div style={{ marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                  <Link
                    to="/irrigation"
                    className="btn btn-sm btn-primary"
                    style={{ fontSize: '0.76rem', padding: '0.3rem 0.7rem', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                  >
                    <span>{isKn ? 'ನೀರಾವರಿ ಸಲಹಾ ಪುಟಕ್ಕೆ ಹೋಗಿ' : isHi ? 'सिंचाई सलाह पृष्ठ खोलें' : 'Open Irrigation Advisory'}</span>
                    <ExternalLink size={12} />
                  </Link>
                </div>
              )}
            </div>

            {onDismiss && (
              <button
                type="button"
                onClick={() => onDismiss(alert.id || index)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '4px',
                  color: 'inherit',
                  opacity: 0.7
                }}
                title={isKn ? 'ತೆಗೆದುಹಾಕಿ' : isHi ? 'हटाएं' : 'Dismiss'}
              >
                <X size={16} />
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}

