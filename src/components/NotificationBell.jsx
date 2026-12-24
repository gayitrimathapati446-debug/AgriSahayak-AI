import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  Volume2,
  VolumeX,
  Droplet,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Check,
  Trash2,
  X,
  Calendar,
  Sparkles
} from 'lucide-react';
import { useNotifications } from '../context/NotificationsContext';
import { useI18n } from '../i18n/I18nContext';
import { formatAlertRelativeTime } from '../utils/irrigationAlertAdvisor';
import IrrigationAlertModal from './IrrigationAlertModal';

export default function NotificationBell() {
  const {
    notifications,
    unreadCount,
    isMuted,
    toggleMute,
    markAsRead,
    markAllAsRead,
    dismissAlert
  } = useNotifications();
  const { language } = useI18n();
  const navigate = useNavigate();

  const [isOpen, setIsOpen] = useState(false);
  const [modalAlertId, setModalAlertId] = useState(null);
  const popoverRef = useRef(null);

  const isKn = language === 'kn';
  const isHi = language === 'hi';
  const modalAlert = modalAlertId ? (notifications.find(n => n.id === modalAlertId) || null) : null;

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(e) {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const handleOpenAdvisory = (alert) => {
    markAsRead(alert.id);
    setIsOpen(false);
    navigate('/irrigation');
  };

  const handleViewDetails = (alert) => {
    setModalAlertId(alert.id);
    setIsOpen(false);
  };

  return (
    <div style={{ position: 'relative' }} ref={popoverRef}>
      {/* Bell Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        style={{
          position: 'relative',
          background: isOpen ? '#f0fdf4' : '#ffffff',
          border: '1.5px solid var(--border-subtle)',
          borderRadius: 'var(--radius-full)',
          width: '38px',
          height: '38px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          color: unreadCount > 0 ? '#15803d' : 'var(--text-secondary)',
          boxShadow: 'var(--shadow-sm)',
          transition: 'all 0.2s ease'
        }}
        title={isKn ? 'ಎಚ್ಚರಿಕೆಗಳು ಮತ್ತು ಅಧಿಸೂಚನೆಗಳು' : isHi ? 'चेतावनियां और सूचनाएं' : 'Alerts & Notifications'}
        aria-label="Alerts and Notifications"
      >
        <Bell size={19} />
        {unreadCount > 0 && (
          <span
            style={{
              position: 'absolute',
              top: '-3px',
              right: '-3px',
              backgroundColor: '#dc2626',
              color: '#ffffff',
              fontSize: '0.68rem',
              fontWeight: 800,
              minWidth: '18px',
              height: '18px',
              borderRadius: '999px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0 4px',
              border: '2px solid #ffffff',
              boxShadow: '0 2px 4px rgba(220, 38, 38, 0.4)'
            }}
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 8px)',
            right: 0,
            width: '380px',
            maxWidth: '90vw',
            background: '#ffffff',
            borderRadius: 'var(--radius-xl)',
            boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.15), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
            border: '1.5px solid var(--border-subtle)',
            zIndex: 1000,
            display: 'flex',
            flexDirection: 'column',
            maxHeight: '520px',
            overflow: 'hidden',
            animation: 'fadeIn 0.15s ease-out'
          }}
        >
          {/* Header */}
          <div
            style={{
              padding: '0.85rem 1rem',
              borderBottom: '1px solid var(--border-subtle)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: '#f8faf9'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <Bell size={17} className="text-emerald-700" />
              <strong style={{ fontSize: '0.92rem', color: 'var(--primary-900)' }}>
                {isKn ? 'ಎಚ್ಚರಿಕೆಗಳು ಮತ್ತು ಅಧಿಸೂಚನೆಗಳು' : isHi ? 'चेतावनियां और सूचनाएं' : 'Alerts & Notifications'}
              </strong>
              {unreadCount > 0 && (
                <span className="badge badge-red" style={{ fontSize: '0.68rem', padding: '0.1rem 0.4rem' }}>
                  {unreadCount} {isKn ? 'ಹೊಸದು' : isHi ? 'नया' : 'new'}
                </span>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              {/* Sound Mute/Unmute Button */}
              <button
                type="button"
                onClick={toggleMute}
                style={{
                  background: isMuted ? '#fef2f2' : '#f0fdf4',
                  border: `1px solid ${isMuted ? '#fca5a5' : '#bbf7d0'}`,
                  color: isMuted ? '#dc2626' : '#16a34a',
                  borderRadius: 'var(--radius-md)',
                  padding: '4px 7px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
                title={isMuted ? (isKn ? 'ಧ್ವನಿ ಆನ್ ಮಾಡಿ' : isHi ? 'ध्वनि चालू करें' : 'Unmute Sound') : (isKn ? 'ಧ್ವನಿ ಮ್ಯೂಟ್ ಮಾಡಿ' : isHi ? 'ध्वनि म्यूट करें' : 'Mute Sound')}
              >
                {isMuted ? <VolumeX size={13} /> : <Volume2 size={13} />}
                <span>{isMuted ? (isKn ? 'ಮ್ಯೂಟ್' : isHi ? 'म्यूट' : 'Muted') : (isKn ? 'ಆನ್' : isHi ? 'ध्वनि' : 'Sound')}</span>
              </button>

              {/* Close Icon */}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  padding: '4px',
                  cursor: 'pointer',
                  color: 'var(--text-secondary)'
                }}
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {/* Quick Toolbar */}
          {notifications.length > 0 && (
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '0.45rem 1rem',
                fontSize: '0.75rem',
                background: '#ffffff',
                borderBottom: '1px solid var(--border-subtle)'
              }}
            >
              <span style={{ color: 'var(--text-muted)' }}>
                {notifications.length} {isKn ? 'ಸಕ್ರಿಯ ಎಚ್ಚರಿಕೆಗಳು' : isHi ? 'सक्रिय चेतावनियां' : 'active alerts'}
              </span>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllAsRead}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--primary-700)',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '3px',
                    fontSize: '0.74rem'
                  }}
                >
                  <Check size={12} />
                  <span>{isKn ? 'ಎಲ್ಲವನ್ನೂ ಓದಲಾಗಿದೆ ಎಂದು ಗುರುತಿಸಿ' : isHi ? 'सभी को पढ़ा हुआ चिह्नित करें' : 'Mark all as read'}</span>
                </button>
              )}
            </div>
          )}

          {/* Alert Items List */}
          <div style={{ overflowY: 'auto', flex: 1, maxHeight: '380px' }}>
            {notifications.length === 0 ? (
              <div style={{ padding: '2.5rem 1.5rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
                <CheckCircle2 size={36} style={{ color: '#16a34a', margin: '0 auto 0.65rem' }} />
                <strong style={{ fontSize: '0.92rem', display: 'block', color: 'var(--primary-900)' }}>
                  {isKn ? 'ಯಾವುದೇ ಸಕ್ರಿಯ ಎಚ್ಚರಿಕೆಗಳಿಲ್ಲ' : isHi ? 'कोई सक्रिय चेतावनी नहीं' : 'No Active Alerts'}
                </strong>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '0.25rem 0 0' }}>
                  {isKn ? 'ಎಲ್ಲಾ ಕೃಷಿ ಮತ್ತು ನೀರಾವರಿ ವ್ಯವಸ್ಥೆಗಳು ಸಾಮಾನ್ಯವಾಗಿವೆ.' : isHi ? 'सभी कृषि और सिंचाई मानदंड सामान्य हैं।' : 'All farm systems and irrigation parameters are normal.'}
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {notifications.map((alert) => {
                  const cropName = isKn ? (alert.cropKn || alert.crop) : isHi ? (alert.cropHi || alert.cropEn || alert.crop) : (alert.cropEn || alert.crop);
                  const title = isKn ? (alert.titleKn || alert.titleEn) : isHi ? (alert.titleHi || alert.titleEn) : (alert.titleEn || alert.titleKn);
                  const reason = isKn ? (alert.reasonKn || alert.reasonEn) : isHi ? (alert.reasonHi || alert.reasonEn) : (alert.reasonEn || alert.reasonKn);
                  const recommendedAction = isKn ? (alert.recommendedActionKn || alert.recommendedActionEn) : isHi ? (alert.recommendedActionHi || alert.recommendedActionEn) : (alert.recommendedActionEn || alert.recommendedActionKn);
                  const urgencyLabel = isKn ? alert.urgencyMeta?.kn : isHi ? (alert.urgencyMeta?.hi || alert.urgencyMeta?.en) : alert.urgencyMeta?.en;

                  return (
                    <div
                      key={alert.id}
                      style={{
                        padding: '0.85rem 1rem',
                        borderBottom: '1px solid var(--border-subtle)',
                        background: alert.read ? '#ffffff' : (alert.urgency === 'CRITICAL' ? '#fef2f2' : '#f0fdf4'),
                        transition: 'background 0.2s ease',
                        position: 'relative'
                      }}
                    >
                      {/* Top Row: Urgency badge & Time */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                          <span
                            className="badge"
                            style={{
                              background: alert.urgencyMeta?.bgColor || '#f1f5f9',
                              color: alert.urgencyMeta?.color || '#0f172a',
                              borderColor: alert.urgencyMeta?.borderColor || 'transparent',
                              fontSize: '0.68rem',
                              fontWeight: 800,
                              padding: '0.1rem 0.45rem'
                            }}
                          >
                            {urgencyLabel}
                          </span>
                          <strong style={{ fontSize: '0.82rem', color: 'var(--primary-900)' }}>
                            🌱 {cropName}
                          </strong>
                        </div>

                        <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                          {formatAlertRelativeTime(alert.createdAt, language)}
                        </span>
                      </div>

                      {/* Title */}
                      <h4 style={{ fontSize: '0.88rem', fontWeight: 800, color: alert.urgency === 'CRITICAL' ? '#b91c1c' : 'var(--text-main)', margin: '0 0 0.25rem', lineHeight: 1.3 }}>
                        {title}
                      </h4>

                      {/* Reason */}
                      <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: '0 0 0.4rem', lineHeight: 1.4 }}>
                        {reason}
                      </p>

                      {/* Recommended Action snippet */}
                      {recommendedAction && (
                        <div style={{ fontSize: '0.78rem', color: 'var(--primary-800)', background: 'rgba(21, 128, 61, 0.08)', padding: '0.35rem 0.55rem', borderRadius: 'var(--radius-sm)', marginBottom: '0.6rem' }}>
                          <strong>{isKn ? 'ಕ್ರಮ:' : isHi ? 'कदम:' : 'Action:'}</strong> {recommendedAction}
                        </div>
                      )}

                      {/* Bottom Actions */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '0.25rem' }}>
                        <div style={{ display: 'flex', gap: '0.4rem' }}>
                          <button
                            type="button"
                            onClick={() => handleViewDetails(alert)}
                            style={{
                              background: '#ffffff',
                              border: '1px solid var(--border-subtle)',
                              padding: '0.3rem 0.6rem',
                              borderRadius: 'var(--radius-sm)',
                              fontSize: '0.74rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                              color: 'var(--primary-900)'
                            }}
                          >
                            {isKn ? 'ವಿವರಗಳು' : isHi ? 'विवरण' : 'Details'}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleOpenAdvisory(alert)}
                            style={{
                              background: 'var(--primary-700)',
                              color: '#ffffff',
                              border: 'none',
                              padding: '0.3rem 0.65rem',
                              borderRadius: 'var(--radius-sm)',
                              fontSize: '0.74rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '3px'
                            }}
                          >
                            <span>{isKn ? 'ನೀರಾವರಿ ಪುಟ' : isHi ? 'सलाह' : 'Advisory'}</span>
                            <ExternalLink size={11} />
                          </button>
                        </div>

                        <div style={{ display: 'flex', gap: '0.3rem' }}>
                          {!alert.read && (
                            <button
                              type="button"
                              onClick={() => markAsRead(alert.id)}
                              style={{
                                background: 'transparent',
                                border: 'none',
                                color: 'var(--text-muted)',
                                padding: '4px',
                                cursor: 'pointer'
                              }}
                              title={isKn ? 'ಓದಲಾಗಿದೆ ಎಂದು ಗುರುತಿಸಿ' : isHi ? 'पढ़ा हुआ चिह्नित करें' : 'Mark as read'}
                            >
                              <Check size={14} />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => dismissAlert(alert.id)}
                            style={{
                              background: 'transparent',
                              border: 'none',
                              color: 'var(--text-muted)',
                              padding: '4px',
                              cursor: 'pointer'
                            }}
                            title={isKn ? 'ತೆಗೆದುಹಾಕಿ' : isHi ? 'हटाएं' : 'Dismiss'}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Footer Direct Navigation */}
          <div style={{ padding: '0.65rem 1rem', background: '#f8faf9', borderTop: '1px solid var(--border-subtle)', textAlign: 'center' }}>
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                navigate('/irrigation');
              }}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--primary-700)',
                fontSize: '0.8rem',
                fontWeight: 800,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem'
              }}
            >
              <Droplet size={14} />
              <span>{isKn ? 'ಸ್ಮಾರ್ಟ್ ನೀರಾವರಿ ಸಲಹಾ ಪುಟಕ್ಕೆ ಹೋಗಿ →' : isHi ? 'स्मार्ट सिंचाई सलाह पृष्ठ पर जाएं →' : 'Go to Smart Irrigation Advisory →'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Full Modal Popup when user clicks 'Details' */}
      {modalAlert && (
        <IrrigationAlertModal
          alert={modalAlert}
          onClose={() => setModalAlertId(null)}
          onMarkRead={markAsRead}
        />
      )}
    </div>
  );
}
