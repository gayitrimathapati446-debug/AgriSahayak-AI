import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Droplet,
  Clock,
  CloudRain,
  Thermometer,
  Calendar,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  X,
  ExternalLink,
  ShieldCheck,
  Check
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { formatAlertRelativeTime } from '../utils/irrigationAlertAdvisor';

export default function IrrigationAlertModal({ alert, onClose, onMarkRead }) {
  const { language, t } = useI18n();
  const navigate = useNavigate();

  useEffect(() => {
    if (!alert) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape' && onClose) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [alert, onClose]);

  if (!alert) return null;

  const isKn = language === 'kn';
  const isHi = language === 'hi';
  const cropName = isKn ? (alert.cropKn || alert.crop) : isHi ? (alert.cropHi || alert.cropEn || alert.crop) : (alert.cropEn || alert.crop);
  const actionLabel = isKn ? (alert.actionLabelKn || alert.action) : isHi ? (alert.actionLabelHi || alert.actionLabelEn || alert.action) : (alert.actionLabelEn || alert.action);
  const title = isKn ? (alert.titleKn || alert.titleEn) : isHi ? (alert.titleHi || alert.titleEn) : (alert.titleEn || alert.titleKn);
  const reason = isKn ? (alert.reasonKn || alert.reasonEn) : isHi ? (alert.reasonHi || alert.reasonEn) : (alert.reasonEn || alert.reasonKn);
  const recommendedAction = isKn ? (alert.recommendedActionKn || alert.recommendedActionEn) : isHi ? (alert.recommendedActionHi || alert.recommendedActionEn) : (alert.recommendedActionEn || alert.recommendedActionKn);
  const optimalTiming = isKn ? (alert.optimalTimingKn || alert.optimalTimingEn) : isHi ? (alert.optimalTimingHi || alert.optimalTimingEn) : (alert.optimalTimingEn || alert.optimalTimingKn);
  const stageLabel = isKn ? (alert.growthStageLabelKn || alert.stage) : isHi ? (alert.growthStageLabelHi || alert.growthStageLabelEn || alert.stage) : (alert.growthStageLabelEn || alert.stage);
  const urgencyLabel = isKn ? alert.urgencyMeta?.kn : isHi ? (alert.urgencyMeta?.hi || alert.urgencyMeta?.en) : alert.urgencyMeta?.en;

  const handleNavigateToIrrigation = () => {
    if (onMarkRead) onMarkRead(alert.id);
    if (onClose) onClose();
    navigate('/irrigation');
  };

  const handleMarkAsReadClick = () => {
    if (onMarkRead) onMarkRead(alert.id);
    if (onClose) onClose();
  };

  return (
    <div
      className="modal-backdrop"
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(4px)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem'
      }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="card"
        style={{
          width: '100%',
          maxWidth: '560px',
          maxHeight: '90vh',
          overflowY: 'auto',
          background: '#ffffff',
          borderRadius: 'var(--radius-xl)',
          padding: '1.75rem',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
          position: 'relative'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.25rem', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.85rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <div
              style={{
                width: '42px',
                height: '42px',
                borderRadius: 'var(--radius-md)',
                background: alert.urgency === 'CRITICAL' ? '#fee2e2' : alert.urgency === 'HIGH' ? '#ffedd5' : '#eff6ff',
                color: alert.urgency === 'CRITICAL' ? '#dc2626' : alert.urgency === 'HIGH' ? '#d97706' : '#2563eb',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <Droplet size={24} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                <span
                  className="badge"
                  style={{
                    background: alert.urgencyMeta?.bgColor || '#f1f5f9',
                    color: alert.urgencyMeta?.color || '#0f172a',
                    borderColor: alert.urgencyMeta?.borderColor || 'transparent',
                    fontSize: '0.74rem',
                    fontWeight: 800
                  }}
                >
                  {urgencyLabel}
                </span>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  <Calendar size={12} style={{ display: 'inline', marginRight: '3px' }} />
                  {formatAlertRelativeTime(alert.createdAt, language)}
                </span>
              </div>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--primary-900)', margin: '0.2rem 0 0' }}>
                {cropName}: {actionLabel}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            style={{
              background: '#f1f5f9',
              border: 'none',
              borderRadius: '50%',
              width: '32px',
              height: '32px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: 'var(--text-secondary)'
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Alert Title Banner */}
        <div
          style={{
            background: alert.urgency === 'CRITICAL' ? '#fef2f2' : alert.urgency === 'HIGH' ? '#fffbeb' : '#f0fdf4',
            border: `1.5px solid ${alert.urgencyMeta?.borderColor || '#cbd5e1'}`,
            borderRadius: 'var(--radius-lg)',
            padding: '1rem',
            marginBottom: '1.25rem'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
            {alert.urgency === 'CRITICAL' ? (
              <AlertTriangle size={18} style={{ color: '#dc2626', flexShrink: 0 }} />
            ) : (
              <CheckCircle2 size={18} style={{ color: '#16a34a', flexShrink: 0 }} />
            )}
            <strong style={{ fontSize: '0.98rem', color: alert.urgencyMeta?.color || 'var(--text-main)' }}>
              {title}
            </strong>
          </div>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-main)', margin: 0, lineHeight: 1.5 }}>
            {reason}
          </p>
        </div>

        {/* Recommended Action Box */}
        <div style={{ marginBottom: '1.25rem' }}>
          <h4 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--primary-900)', marginBottom: '0.4rem' }}>
            {isKn ? 'ಶಿಫಾರಸು ಮಾಡಿದ ಕ್ರಮ:' : isHi ? 'सुझाया गया कदम:' : 'Recommended Action:'}
          </h4>
          <div
            style={{
              background: '#f8faf9',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-md)',
              padding: '0.85rem',
              fontSize: '0.88rem',
              color: 'var(--text-main)',
              lineHeight: 1.5
            }}
          >
            {recommendedAction}
          </div>
        </div>

        {/* Key Metrics Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, 1fr)',
            gap: '0.75rem',
            marginBottom: '1.25rem'
          }}
        >
          <div style={{ background: '#f8fafc', padding: '0.65rem 0.8rem', borderRadius: 'var(--radius-md)', border: '1px solid #e2e8f0' }}>
            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
              {isKn ? 'ಬೆಳೆಯ ಹಂತ' : isHi ? 'फसल चरण' : 'Growth Stage'}
            </div>
            <div style={{ fontSize: '0.86rem', fontWeight: 700, color: 'var(--text-main)', marginTop: '0.15rem' }}>
              {stageLabel}
            </div>
          </div>

          <div style={{ background: '#f8fafc', padding: '0.65rem 0.8rem', borderRadius: 'var(--radius-md)', border: '1px solid #e2e8f0' }}>
            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
              {isKn ? '48 ಗಂಟೆಗಳ ಮಳೆ' : isHi ? '48 घंटे बारिश पूर्वानुमान' : '48h Rain Forecast'}
            </div>
            <div style={{ fontSize: '0.86rem', fontWeight: 700, color: 'var(--text-main)', marginTop: '0.15rem' }}>
              {alert.rainForecast48h}
            </div>
          </div>

          {alert.currentTemp && (
            <div style={{ background: '#f8fafc', padding: '0.65rem 0.8rem', borderRadius: 'var(--radius-md)', border: '1px solid #e2e8f0' }}>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                {isKn ? 'ತಾಪಮಾನ' : isHi ? 'तापमान' : 'Temperature'}
              </div>
              <div style={{ fontSize: '0.86rem', fontWeight: 700, color: 'var(--text-main)', marginTop: '0.15rem' }}>
                {alert.currentTemp}
              </div>
            </div>
          )}

          {alert.soilMoisture && (
            <div style={{ background: '#f8fafc', padding: '0.65rem 0.8rem', borderRadius: 'var(--radius-md)', border: '1px solid #e2e8f0' }}>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                {isKn ? 'ಮಣ್ಣಿನ ತೇವಾಂಶ' : isHi ? 'मिट्टी की नमी' : 'Soil Moisture'}
              </div>
              <div style={{ fontSize: '0.86rem', fontWeight: 700, color: 'var(--text-main)', marginTop: '0.15rem' }}>
                {alert.soilMoisture}
              </div>
            </div>
          )}

          {alert.pumpHours != null && alert.action !== 'DELAY_IRRIGATION' && (
            <div style={{ background: '#f8fafc', padding: '0.65rem 0.8rem', borderRadius: 'var(--radius-md)', border: '1px solid #e2e8f0' }}>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                {isKn ? 'ಪಂಪ್ ಚಲಾಯಿಸುವ ಸಮಯ' : isHi ? 'पंप चलाने का समय' : 'Pump Run Time'}
              </div>
              <div style={{ fontSize: '0.86rem', fontWeight: 700, color: 'var(--text-main)', marginTop: '0.15rem' }}>
                {alert.pumpHours} {isKn ? 'ಗಂಟೆಗಳು' : isHi ? 'घंटे' : 'Hours'}
              </div>
            </div>
          )}
        </div>

        {/* Optimal Timing window */}
        {optimalTiming && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.82rem', color: 'var(--text-secondary)', background: '#eff6ff', padding: '0.65rem 0.85rem', borderRadius: 'var(--radius-md)', marginBottom: '1.25rem' }}>
            <Clock size={16} className="text-blue-600" style={{ flexShrink: 0 }} />
            <div>
              <strong>{isKn ? 'ಸೂಕ್ತ ಸಮಯ:' : isHi ? 'उचित समय:' : 'Optimal Window:'}</strong> {optimalTiming}
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
          {!alert.read && (
            <button
              type="button"
              onClick={handleMarkAsReadClick}
              className="btn btn-secondary"
              style={{ fontSize: '0.85rem', padding: '0.5rem 0.95rem' }}
            >
              <Check size={15} />
              <span>{isKn ? 'ಓದಲಾಗಿದೆ ಎಂದು ಗುರುತಿಸಿ' : isHi ? 'पढ़ा हुआ चिह्नित करें' : 'Mark as Read'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleNavigateToIrrigation}
            className="btn btn-primary"
            style={{ fontSize: '0.85rem', padding: '0.5rem 1rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}
          >
            <span>{isKn ? 'ನೀರಾವರಿ ಸಲಹಾ ಪುಟಕ್ಕೆ ಹೋಗಿ' : isHi ? 'सिंचाई सलाह पृष्ठ पर जाएं' : 'Go to Irrigation Advisory'}</span>
            <ExternalLink size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}
