import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../i18n/I18nContext';

export function ProtectedRoute({ children, adminOnly = false, farmerOnly = false }) {
  const { user, isAuthenticated, authChecking } = useAuth();
  const { language } = useI18n();
  const location = useLocation();

  if (authChecking) {
    return (
      <div
        style={{
          minHeight: '60vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '0.75rem',
          color: 'var(--primary-800)'
        }}
      >
        <div
          className="animate-spin"
          style={{
            width: '32px',
            height: '32px',
            borderRadius: '50%',
            border: '3px solid #dcfce7',
            borderTopColor: '#15803d'
          }}
        />
        <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>
          {language === 'kn' ? 'ಸೆಷನ್ ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ...' : language === 'hi' ? 'सत्र सत्यापित किया जा रहा है...' : 'Verifying session...'}
        </span>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (adminOnly && user?.role !== 'admin') {
    return <Navigate to="/" replace />;
  }

  if (farmerOnly && user?.role === 'admin') {
    return <Navigate to="/admin" replace />;
  }

  return children;
}

export default ProtectedRoute;
