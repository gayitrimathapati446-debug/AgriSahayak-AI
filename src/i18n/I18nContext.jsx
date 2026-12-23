import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import en from './en.json';
import kn from './kn.json';
import hi from './hi.json';

const translations = { en, kn, hi };

export const I18nContext = createContext(null);

export const SUPPORTED_LANGUAGES = [
  { code: 'en', label: 'English', nativeLabel: 'English' },
  { code: 'kn', label: 'Kannada', nativeLabel: 'ಕನ್ನಡ' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिंदी' }
];

export function I18nProvider({ children }) {
  const [language, setLanguageState] = useState(() => {
    try {
      const saved = localStorage.getItem('agrisahayak_lang');
      if (saved === 'en' || saved === 'kn' || saved === 'hi') {
        return saved;
      }
    } catch (e) { }
    return 'en';
  });

  const changeLanguage = useCallback((newLang, options = {}) => {
    const { persistManual = true } = options;
    if (newLang === 'en' || newLang === 'kn' || newLang === 'hi') {
      setLanguageState(newLang);
      try {
        localStorage.setItem('agrisahayak_lang', newLang);
        if (persistManual) {
          localStorage.setItem('agrisahayak_lang_manual', '1');
        }
        document.documentElement.lang = newLang;
      } catch (e) { }
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  // Translation function resolving nested dot notation (supports strings and arrays)
  const t = useCallback((path, fallback = '') => {
    if (!path) return fallback;

    const currentDict = translations[language] || translations.en;
    const fallbackDict = translations.en;

    const resolve = (dict, keyPath) => {
      const keys = keyPath.split('.');
      let current = dict;
      for (const k of keys) {
        if (current && typeof current === 'object' && k in current) {
          current = current[k];
        } else {
          return undefined;
        }
      }
      return current;
    };

    const value = resolve(currentDict, path);
    if (value !== undefined && (typeof value === 'string' || Array.isArray(value))) {
      return value;
    }

    // Try fallback dict (en)
    const fallbackValue = resolve(fallbackDict, path);
    if (fallbackValue !== undefined && (typeof fallbackValue === 'string' || Array.isArray(fallbackValue))) {
      return fallbackValue;
    }

    return fallback || path.split('.').pop() || path;
  }, [language]);

  const contextValue = useMemo(() => ({
    language,
    changeLanguage,
    setLanguage: changeLanguage,
    t,
    supportedLanguages: SUPPORTED_LANGUAGES,
    isKannada: language === 'kn',
    isHindi: language === 'hi',
    isEnglish: language === 'en'
  }), [language, changeLanguage, t]);


  return (
    <I18nContext.Provider value={contextValue}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error('useI18n must be used within an I18nProvider');
  }
  return context;
}
