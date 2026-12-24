import React, { useState, useRef, useEffect } from 'react';
import { Globe, Check } from 'lucide-react';
import { useI18n, SUPPORTED_LANGUAGES } from '../i18n/I18nContext';
import { useOptionalAuth } from '../context/AuthContext';

export default function LanguageSelector({ variant = 'header' }) {
  const { language, changeLanguage, t } = useI18n();
  const auth = useOptionalAuth();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const currentLangObj = SUPPORTED_LANGUAGES.find(l => l.code === language) || SUPPORTED_LANGUAGES[0];

  const handleSelect = (code) => {
    changeLanguage(code, { persistManual: true });
    if (auth?.isAuthenticated && auth?.syncPreferredLanguage) {
      auth.syncPreferredLanguage(code);
    }
    setIsOpen(false);
  };

  return (
    <div className="lang-selector-wrapper" ref={dropdownRef}>
      <button
        type="button"
        className="lang-btn"
        onClick={() => setIsOpen(!isOpen)}
        title={t('language.select', 'Language')}
        aria-label="Select Language"
      >
        <Globe size={18} className="text-emerald-700" />
        <span className="lang-label">{currentLangObj.nativeLabel}</span>
      </button>

      {isOpen && (
        <div className="lang-dropdown">
          {SUPPORTED_LANGUAGES.map(lang => (
            <button
              key={lang.code}
              type="button"
              className={`lang-option ${language === lang.code ? 'active' : ''}`}
              onClick={() => handleSelect(lang.code)}
            >
              <span>{lang.nativeLabel}</span>
              {language === lang.code && <Check size={16} className="text-emerald-600" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
