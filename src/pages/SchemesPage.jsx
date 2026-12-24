import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Award, Search, ExternalLink, ChevronRight, X, Info, AlertCircle } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useAppConfig } from '../context/AppConfigContext';
import { apiFetch, readApiPayload } from '../utils/apiClient';

function isSafeHttpUrl(url) {
  return typeof url === 'string' && /^https?:\/\//i.test(url.trim());
}

export default function SchemesPage() {
  const { t, language } = useI18n();
  const { reference } = useAppConfig();

  const [schemes, setSchemes] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeModalScheme, setActiveModalScheme] = useState(null);
  const abortRef = useRef(null);

  const pick = (en, kn, hi) => (language === 'kn' ? (kn || en) : language === 'hi' ? (hi || en) : en);

  const categories = (reference?.schemeCategories && reference.schemeCategories.length > 0)
    ? reference.schemeCategories.map(c => ({
        id: c.id,
        label: pick(c.en, c.kn, c.hi)
      }))
    : [
        { id: 'All', label: pick('All Schemes', 'ಎಲ್ಲಾ ಯೋಜನೆಗಳು', 'सभी योजनाएं') }
      ];

  const loadSchemes = useCallback(async (category = selectedCategory, query = searchQuery) => {
    if (abortRef.current) {
      abortRef.current.abort();
    }
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (category !== 'All') params.append('category', category);
      if (query.trim()) params.append('search', query.trim());

      const res = await apiFetch(`/api/schemes?${params.toString()}`, { signal: controller.signal });
      const parsed = await readApiPayload(res, 'Failed to load schemes');
      if (!parsed.ok) {
        throw new Error(parsed.error);
      }
      const data = parsed.data;
      if (data.success) {
        setSchemes(Array.isArray(data.data) ? data.data : []);
      } else {
        throw new Error(data.message || 'Failed to load schemes');
      }
    } catch (err) {
      if (err.name === 'AbortError') return;
      console.error('Failed to load schemes:', err);
      setError(
        pick(
          'Unable to load government schemes right now. Please try again.',
          'ಸರ್ಕಾರಿ ಯೋಜನೆಗಳನ್ನು ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಪುನಃ ಪ್ರಯತ್ನಿಸಿ.',
          'सरकारी योजनाएं अभी लोड नहीं हो सकीं। कृपया पुनः प्रयास करें।'
        )
      );
    } finally {
      if (abortRef.current === controller) {
        setLoading(false);
      }
    }
  }, [language]);

  const searchQueryRef = useRef(searchQuery);
  useEffect(() => {
    searchQueryRef.current = searchQuery;
  }, [searchQuery]);

  useEffect(() => {
    loadSchemes(selectedCategory, searchQueryRef.current);
    return () => {
      if (abortRef.current) abortRef.current.abort();
    };
  }, [selectedCategory, loadSchemes]);

  // Close modal with Escape key
  useEffect(() => {
    if (!activeModalScheme) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setActiveModalScheme(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeModalScheme]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    loadSchemes(selectedCategory, searchQuery);
  };

  return (
    <div className="schemes-page">
      {/* Page Header */}
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.6rem', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <Award size={28} className="text-emerald-700" />
          <span>{t('schemes.title', 'Government Agriculture Schemes')}</span>
        </h1>
        <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
          {t('schemes.subtitle', 'Explore direct benefit transfers, crop insurance, solar pumps & subsidies')}
        </p>
      </div>

      {/* Category Tabs */}
      <div style={{ display: 'flex', gap: '0.5rem', overflowX: 'auto', paddingBottom: '0.75rem', marginBottom: '1.25rem' }}>
        {categories.map(cat => (
          <button
            key={cat.id}
            type="button"
            className={`btn btn-sm ${selectedCategory === cat.id ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setSelectedCategory(cat.id)}
            style={{ whiteSpace: 'nowrap', borderRadius: 'var(--radius-full)' }}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Search Bar */}
      <div className="card" style={{ marginBottom: '1.75rem', padding: '1rem 1.25rem' }}>
        <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: '0.6rem' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('schemes.searchScheme', 'Search schemes by name or keyword...')}
              style={{ width: '100%', paddingLeft: '2.5rem' }}
            />
            <Search size={18} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          </div>
          <button type="submit" className="btn btn-primary">
            {t('common.search', 'Search')}
          </button>
        </form>
      </div>

      {error && (
        <div className="alert-bar alert-bar-red" style={{ marginBottom: '1.25rem', borderRadius: 'var(--radius-md)' }}>
          <AlertCircle size={18} style={{ flexShrink: 0 }} />
          <span>{error}</span>
        </div>
      )}

      {/* Schemes Grid */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
          {t('common.loading', 'Loading schemes...')}
        </div>
      ) : schemes.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem 1.5rem' }}>
          <Info size={40} style={{ margin: '0 auto 0.75rem', color: 'var(--text-muted)' }} />
          <h3 style={{ fontSize: '1.1rem', color: 'var(--text-main)' }}>
            {pick('No schemes found', 'ಯಾವುದೇ ಯೋಜನೆಗಳು ಕಂಡುಬಂದಿಲ್ಲ', 'कोई योजना नहीं मिली')}
          </h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            {pick(
              'Try choosing "All Schemes" or clearing your search filter.',
              '"ಎಲ್ಲಾ ಯೋಜನೆಗಳು" ಆಯ್ಕೆಮಾಡಿ ಅಥವಾ ಹುಡುಕಾಟವನ್ನು ತೆರವುಗೊಳಿಸಿ.',
              '"सभी योजनाएं" चुनें या खोज फ़िल्टर साफ़ करें।'
            )}
          </p>
        </div>
      ) : (
        <div className="grid-2" style={{ gap: '1.25rem' }}>
          {schemes.map(sch => {
            const name = pick(sch.nameEn, sch.nameKn, sch.nameHi);
            const desc = pick(sch.descEn, sch.descKn, sch.descHi);
            const benefits = pick(sch.benefitsEn, sch.benefitsKn, sch.benefitsHi);
            const safeUrl = isSafeHttpUrl(sch.officialUrl) ? sch.officialUrl.trim() : null;

            return (
              <div key={sch.id} className="card card-hover" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.65rem' }}>
                    <span className="badge badge-green" style={{ fontSize: '0.75rem' }}>
                      {sch.code}
                    </span>
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {pick('Government Initiative', 'ಸರ್ಕಾರಿ ಯೋಜನೆ', 'सरकारी पहल')}
                    </span>
                  </div>

                  <h3 style={{ fontSize: '1.2rem', color: 'var(--primary-900)', marginBottom: '0.4rem', lineHeight: 1.3 }}>
                    {name}
                  </h3>

                  <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.45, marginBottom: '1rem' }}>
                    {desc}
                  </p>

                  <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 'var(--radius-md)', padding: '0.75rem', marginBottom: '1rem' }}>
                    <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--primary-800)', marginBottom: '0.2rem' }}>
                      {t('schemes.benefits', 'Benefits')}:
                    </div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-main)', lineHeight: 1.4 }}>
                      {benefits}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid var(--border-subtle)', paddingTop: '0.85rem' }}>
                  <button
                    type="button"
                    onClick={() => setActiveModalScheme(sch)}
                    className="btn btn-secondary btn-sm"
                  >
                    <span>{t('common.viewDetails', 'View Full Details')}</span>
                    <ChevronRight size={15} />
                  </button>

                  {safeUrl && (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-primary btn-sm"
                      style={{ fontSize: '0.8rem' }}
                    >
                      <span>{t('schemes.officialWebsite', 'Official Portal')}</span>
                      <ExternalLink size={14} />
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Scheme Detail Modal */}
      {activeModalScheme && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setActiveModalScheme(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.6)',
            backdropFilter: 'blur(5px)',
            zIndex: 350,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem'
          }}
        >
          <div
            className="card"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '680px',
              maxHeight: '90vh',
              overflowY: 'auto',
              borderRadius: 'var(--radius-xl)',
              background: '#ffffff',
              boxShadow: 'var(--shadow-xl)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', borderBottom: '1px solid var(--border-glass)', paddingBottom: '1rem', marginBottom: '1.25rem' }}>
              <div>
                <span className="badge badge-green" style={{ marginBottom: '0.35rem' }}>{activeModalScheme.code}</span>
                <h2 style={{ fontSize: '1.35rem', color: 'var(--primary-900)', margin: 0 }}>
                  {pick(activeModalScheme.nameEn, activeModalScheme.nameKn, activeModalScheme.nameHi)}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setActiveModalScheme(null)}
                style={{ background: 'none', padding: '6px', color: 'var(--text-muted)', border: 'none', cursor: 'pointer' }}
              >
                <X size={22} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem', fontSize: '0.9rem', color: 'var(--text-main)' }}>
              <div>
                <h4 style={{ fontSize: '0.95rem', color: 'var(--primary-800)', marginBottom: '0.35rem' }}>
                  {t('schemes.eligibility', 'Eligibility Criteria')}
                </h4>
                <p style={{ background: '#f8faf9', padding: '0.75rem', borderRadius: 'var(--radius-md)', margin: 0 }}>
                  {pick(activeModalScheme.eligibilityEn, activeModalScheme.eligibilityKn, activeModalScheme.eligibilityHi)}
                </p>
              </div>

              <div>
                <h4 style={{ fontSize: '0.95rem', color: 'var(--primary-800)', marginBottom: '0.35rem' }}>
                  {t('schemes.benefits', 'Key Benefits & Subsidies')}
                </h4>
                <p style={{ background: '#f0fdf4', padding: '0.75rem', borderRadius: 'var(--radius-md)', margin: 0, border: '1px solid #bbf7d0' }}>
                  {pick(activeModalScheme.benefitsEn, activeModalScheme.benefitsKn, activeModalScheme.benefitsHi)}
                </p>
              </div>

              <div>
                <h4 style={{ fontSize: '0.95rem', color: 'var(--primary-800)', marginBottom: '0.35rem' }}>
                  {t('schemes.requiredDocs', 'Required Documents')}
                </h4>
                <p style={{ background: '#f8faf9', padding: '0.75rem', borderRadius: 'var(--radius-md)', margin: 0 }}>
                  {pick(activeModalScheme.documentsEn, activeModalScheme.documentsKn, activeModalScheme.documentsHi)}
                </p>
              </div>

              <div>
                <h4 style={{ fontSize: '0.95rem', color: 'var(--primary-800)', marginBottom: '0.35rem' }}>
                  {t('schemes.howToApply', 'Application Procedure')}
                </h4>
                <p style={{ background: '#f8faf9', padding: '0.75rem', borderRadius: 'var(--radius-md)', margin: 0 }}>
                  {pick(activeModalScheme.applicationProcessEn, activeModalScheme.applicationProcessKn, activeModalScheme.applicationProcessHi)}
                </p>
              </div>
            </div>

            <div style={{ marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              <button
                type="button"
                onClick={() => setActiveModalScheme(null)}
                className="btn btn-secondary btn-sm"
              >
                {t('common.close', 'Close')}
              </button>
              {isSafeHttpUrl(activeModalScheme.officialUrl) && (
                <a
                  href={activeModalScheme.officialUrl.trim()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary btn-sm"
                >
                  <span>{t('schemes.officialWebsite', 'Visit Official Portal')}</span>
                  <ExternalLink size={15} />
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
