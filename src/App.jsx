import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Link } from 'react-router-dom';
import { I18nProvider } from './i18n/I18nContext';
import { AuthProvider } from './context/AuthContext';
import { AppConfigProvider } from './context/AppConfigContext';
import { NotificationsProvider } from './context/NotificationsContext';

import DashboardLayout from './components/DashboardLayout';
import ProtectedRoute from './components/ProtectedRoute';
import LanguageSelector from './components/LanguageSelector';
import { Sprout } from 'lucide-react';
import { useAppConfig } from './context/AppConfigContext';

// Route-level code splitting keeps heavy modules (TF.js MobileNet, 8MB India location catalog, Admin) out of the initial bundle
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const WeatherPage = lazy(() => import('./pages/WeatherPage'));
const CropRecommendationPage = lazy(() => import('./pages/CropRecommendationPage'));
const CropGrowthPredictionPage = lazy(() => import('./pages/CropGrowthPredictionPage'));
const SoilTestPage = lazy(() => import('./pages/SoilTestPage'));
const SoilCameraPage = lazy(() => import('./pages/SoilCameraPage'));
const IrrigationPage = lazy(() => import('./pages/IrrigationPage'));
const MarketPricesPage = lazy(() => import('./pages/MarketPricesPage'));
const SchemesPage = lazy(() => import('./pages/SchemesPage'));
const AIAssistantPage = lazy(() => import('./pages/AIAssistantPage'));
const VoiceAssistantPage = lazy(() => import('./pages/VoiceAssistantPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage'));

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected rendering error occurred.'
    };
  }

  componentDidCatch(error, errorInfo) {
    console.error('[AgriSahayak ErrorBoundary]', error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '60vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '2rem'
          }}
        >
          <div
            className="card"
            style={{
              maxWidth: '520px',
              width: '100%',
              textAlign: 'center',
              padding: '2rem',
              border: '1px solid #fecaca',
              background: '#ffffff'
            }}
          >
            <div style={{ fontSize: '2.25rem', marginBottom: '0.75rem' }}>🌾</div>
            <h2 style={{ color: '#991b1b', marginBottom: '0.5rem', fontSize: '1.25rem' }}>
              Something went wrong on this page
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1.25rem' }}>
              {this.state.errorMessage}
            </p>
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-primary" onClick={this.handleReset}>
                Try Again
              </button>
              <Link to="/" className="btn btn-secondary" onClick={this.handleReset}>
                Go to Dashboard
              </Link>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

function PageLoader() {
  return (
    <div
      style={{
        minHeight: '55vh',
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
          width: '34px',
          height: '34px',
          borderRadius: '50%',
          border: '3px solid #dcfce7',
          borderTopColor: '#15803d'
        }}
      />
      <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>Loading AgriSahayak...</span>
    </div>
  );
}

function AuthLayout({ children }) {
  const { config } = useAppConfig();
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg-body)' }}>
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0.85rem 1.5rem',
          background: 'rgba(255, 255, 255, 0.92)',
          backdropFilter: 'blur(10px)',
          borderBottom: '1px solid var(--border-glass)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          <div className="brand-icon-wrapper" style={{ width: '38px', height: '38px' }}>
            <Sprout size={20} />
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: '1.05rem', color: 'var(--primary-900)', lineHeight: 1.1 }}>
              {config?.appName || 'AgriSahayak AI'}
            </div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
              {config?.appSubtitle || 'Smart Farming & Weather'}
            </div>
          </div>
        </div>
        <LanguageSelector />
      </header>
      <main style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
        <div style={{ width: '100%' }}>
          <ErrorBoundary>
            <Suspense fallback={<PageLoader />}>{children}</Suspense>
          </ErrorBoundary>
        </div>
      </main>
    </div>
  );
}

function LayoutRoute({ children, protectedRoute = false, adminOnly = false, farmerOnly = false }) {
  const content = (
    <DashboardLayout>
      <ErrorBoundary>
        <Suspense fallback={<PageLoader />}>{children}</Suspense>
      </ErrorBoundary>
    </DashboardLayout>
  );

  if (protectedRoute) {
    return <ProtectedRoute adminOnly={adminOnly} farmerOnly={farmerOnly}>{content}</ProtectedRoute>;
  }
  return content;
}

export default function App() {
  return (
    <I18nProvider>
      <AppConfigProvider>
        <AuthProvider>
          <NotificationsProvider>
            <BrowserRouter>
              <ErrorBoundary>
                <Routes>
                  {/* Public Authentication Routes (shown first when signed out) */}
                  <Route path="/login" element={<AuthLayout><Login /></AuthLayout>} />
                  <Route path="/register" element={<AuthLayout><Register /></AuthLayout>} />

                  {/* Protected Farmer Dashboard & Core Agricultural Services */}
                  <Route path="/" element={<LayoutRoute protectedRoute farmerOnly><Dashboard /></LayoutRoute>} />
                  <Route path="/weather" element={<LayoutRoute protectedRoute farmerOnly><WeatherPage /></LayoutRoute>} />
                  <Route path="/crop-recommendation" element={<LayoutRoute protectedRoute farmerOnly><CropRecommendationPage /></LayoutRoute>} />
                  <Route path="/crop-growth-prediction" element={<LayoutRoute protectedRoute farmerOnly><CropGrowthPredictionPage /></LayoutRoute>} />
                  <Route path="/growth-stage" element={<LayoutRoute protectedRoute farmerOnly><CropGrowthPredictionPage /></LayoutRoute>} />
                  <Route path="/soil-test" element={<LayoutRoute protectedRoute farmerOnly><SoilTestPage /></LayoutRoute>} />
                  <Route path="/soil-camera" element={<LayoutRoute protectedRoute farmerOnly><SoilCameraPage /></LayoutRoute>} />
                  <Route path="/irrigation" element={<LayoutRoute protectedRoute farmerOnly><IrrigationPage /></LayoutRoute>} />
                  <Route path="/market-prices" element={<LayoutRoute protectedRoute farmerOnly><MarketPricesPage /></LayoutRoute>} />
                  <Route path="/schemes" element={<LayoutRoute protectedRoute farmerOnly><SchemesPage /></LayoutRoute>} />
                  <Route path="/ai-assistant" element={<LayoutRoute protectedRoute farmerOnly><AIAssistantPage /></LayoutRoute>} />
                  <Route path="/voice-assistant" element={<LayoutRoute protectedRoute farmerOnly><VoiceAssistantPage /></LayoutRoute>} />

                  {/* Protected Farmer Profile & Settings */}
                  <Route path="/profile" element={<LayoutRoute protectedRoute farmerOnly><ProfilePage /></LayoutRoute>} />
                  <Route path="/settings" element={<LayoutRoute protectedRoute farmerOnly><SettingsPage /></LayoutRoute>} />

                  {/* Protected Admin Console Routes (Cleanly separated by task) */}
                  <Route path="/admin" element={<LayoutRoute protectedRoute adminOnly><AdminDashboardPage section="overview" /></LayoutRoute>} />
                  <Route path="/admin/farmers" element={<LayoutRoute protectedRoute adminOnly><AdminDashboardPage section="farmers" /></LayoutRoute>} />
                  <Route path="/admin/schemes" element={<LayoutRoute protectedRoute adminOnly><AdminDashboardPage section="schemes" /></LayoutRoute>} />
                  <Route path="/admin/mandi" element={<LayoutRoute protectedRoute adminOnly><AdminDashboardPage section="mandi" /></LayoutRoute>} />
                  <Route path="/admin/config" element={<LayoutRoute protectedRoute adminOnly><AdminDashboardPage section="config" /></LayoutRoute>} />
                  <Route path="/admin/profile" element={<LayoutRoute protectedRoute adminOnly><ProfilePage /></LayoutRoute>} />
                  <Route path="/admin/settings" element={<LayoutRoute protectedRoute adminOnly><SettingsPage /></LayoutRoute>} />

                  {/* Fallback route */}
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </ErrorBoundary>
            </BrowserRouter>
          </NotificationsProvider>
        </AuthProvider>
      </AppConfigProvider>
    </I18nProvider>
  );
}
