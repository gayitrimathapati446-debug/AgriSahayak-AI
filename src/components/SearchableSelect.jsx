import React, { useState, useRef, useEffect } from 'react';
import { Search, ChevronDown, Check, X, Lock } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { getBilingualName, formatBilingual, bilingualSearchMatch } from '../utils/bilingual';

export default function SearchableSelect({
  options = [],
  value = '',
  onChange,
  placeholder = 'Select...',
  disabled = false,
  disabledMessage = 'Please select previous option first',
  allowCustom = false,
  customPlaceholder = 'Or type custom name...'
}) {
  const { t, language } = useI18n();
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [highlightIndex, setHighlightIndex] = useState(0);

  const containerRef = useRef(null);
  const searchInputRef = useRef(null);
  const listRef = useRef(null);

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Helper to extract option value & localized bilingual label
  const getOptVal = (opt) => (opt && typeof opt === 'object' ? (opt.value ?? opt.id) : opt);

  const getOptLabel = (opt) => {
    if (!opt) return '';
    if (typeof opt === 'object') {
      const en = opt.nameEn || opt.en || opt.labelEn;
      const kn = opt.nameKn || opt.kn || opt.labelKn;
      const hi = opt.nameHi || opt.hi || opt.labelHi;
      if (language === 'hi' && hi) return hi;
      if (en && kn) {
        return formatBilingual(en, kn, language);
      }
      if (opt.label) {
        return getBilingualName(opt.label, language);
      }
      return opt.name || opt.value || opt.id || '';
    }
    return getBilingualName(opt, language);
  };

  const getOptSubLabel = (opt) => {
    if (!opt || typeof opt !== 'object' || !opt.subLabel) return null;
    return getBilingualName(opt.subLabel, language);
  };

  // Filter options based on bilingual search query
  const filteredOptions = options.filter(opt => {
    if (!searchTerm.trim()) return true;
    return bilingualSearchMatch(opt, searchTerm);
  });

  // Reset highlight index when filtering narrows the list
  useEffect(() => {
    setHighlightIndex(0);
  }, [searchTerm]);

  useEffect(() => {
    if (!isOpen) return undefined;
    setSearchTerm('');
    setHighlightIndex(0);
    const focusTimer = setTimeout(() => searchInputRef.current?.focus(), 50);
    return () => clearTimeout(focusTimer);
  }, [isOpen]);

  const handleSelectOption = (opt) => {
    const val = getOptVal(opt);
    onChange(val);
    setIsOpen(false);
  };

  const handleKeyDown = (e) => {
    if (!isOpen) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
        e.preventDefault();
        if (!disabled) setIsOpen(true);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (filteredOptions.length === 0) return;
      const nextIdx = Math.min(filteredOptions.length - 1, highlightIndex + 1);
      setHighlightIndex(nextIdx);
      scrollHighlightIntoView(nextIdx);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prevIdx = Math.max(0, highlightIndex - 1);
      setHighlightIndex(prevIdx);
      scrollHighlightIntoView(prevIdx);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredOptions[highlightIndex]) {
        handleSelectOption(filteredOptions[highlightIndex]);
      } else if (allowCustom && searchTerm.trim()) {
        handleSelectOption(searchTerm.trim());
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  const scrollHighlightIntoView = (index) => {
    if (listRef.current) {
      const items = listRef.current.querySelectorAll('.searchable-select-item');
      if (items[index]) {
        items[index].scrollIntoView({ block: 'nearest' });
      }
    }
  };

  // Find currently selected label
  const selectedObj = options.find(opt => getOptVal(opt) === value);
  const displayLabel = selectedObj 
    ? getOptLabel(selectedObj) 
    : (value ? getBilingualName(value, language) : placeholder);

  if (disabled) {
    return (
      <div
        style={{
          width: '100%',
          padding: '0.65rem 0.9rem',
          background: '#f3f4f6',
          border: '1.5px dashed var(--border-subtle)',
          borderRadius: 'var(--radius-md)',
          color: 'var(--text-muted)',
          fontSize: '0.9rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          cursor: 'not-allowed'
        }}
      >
        <Lock size={15} style={{ opacity: 0.6 }} />
        <span>{disabledMessage}</span>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      style={{ position: 'relative', width: '100%' }}
      onKeyDown={handleKeyDown}
    >
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0.65rem 0.9rem',
          background: '#ffffff',
          border: isOpen ? '1.5px solid var(--primary-500)' : '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-md)',
          color: value ? 'var(--text-main)' : 'var(--text-muted)',
          fontSize: '0.95rem',
          fontWeight: value ? 600 : 400,
          boxShadow: isOpen ? '0 0 0 3px rgba(34, 197, 94, 0.2)' : 'none',
          textAlign: 'left'
        }}
      >
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', paddingRight: '0.5rem' }}>
          {displayLabel}
        </span>
        <ChevronDown size={18} style={{ color: 'var(--text-muted)', transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 5px)',
            left: 0,
            right: 0,
            zIndex: 250,
            background: '#ffffff',
            border: '1px solid var(--border-glass)',
            borderRadius: 'var(--radius-md)',
            boxShadow: 'var(--shadow-xl)',
            overflow: 'hidden',
            maxHeight: '280px',
            display: 'flex',
            flexDirection: 'column',
            animation: 'fadeInDown 0.15s ease-out'
          }}
        >
          {/* Search Input Bar */}
          <div style={{ padding: '0.5rem', borderBottom: '1px solid var(--border-subtle)', background: '#f8faf9', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <Search size={16} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
            <input
              ref={searchInputRef}
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={language === 'kn' ? 'ಹುಡುಕಲು ಟೈಪ್ ಮಾಡಿ...' : language === 'hi' ? 'खोजने के लिए टाइप करें...' : 'Type to search...'}
              style={{
                width: '100%',
                border: 'none',
                background: 'transparent',
                padding: '0.35rem 0.2rem',
                fontSize: '0.88rem',
                outline: 'none',
                boxShadow: 'none'
              }}
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                style={{ background: 'none', padding: '2px', color: 'var(--text-muted)', border: 'none', cursor: 'pointer' }}
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Options List */}
          <div
            ref={listRef}
            role="listbox"
            aria-label={placeholder}
            style={{
              overflowY: 'auto',
              maxHeight: '220px',
              padding: '0.35rem 0'
            }}
          >
            {filteredOptions.length > 0 ? (
              filteredOptions.map((option, idx) => {
                const optVal = getOptVal(option);
                const optLabel = getOptLabel(option);
                const optSub = getOptSubLabel(option);
                const isSelected = value === optVal;
                const isHighlighted = highlightIndex === idx;

                return (
                  <div
                    key={typeof optVal === 'string' ? optVal : idx}
                    role="option"
                    aria-selected={isSelected}
                    className="searchable-select-item"
                    onClick={() => handleSelectOption(option)}
                    onMouseEnter={() => setHighlightIndex(idx)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '0.6rem 0.9rem',
                      cursor: 'pointer',
                      fontSize: '0.9rem',
                      background: isSelected ? 'var(--primary-100)' : isHighlighted ? 'var(--primary-50)' : 'transparent',
                      color: isSelected ? 'var(--primary-900)' : 'var(--text-main)',
                      fontWeight: isSelected ? 700 : 500
                    }}
                  >
                    <div>
                      <div>{optLabel}</div>
                      {optSub && optSub !== optLabel && (
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', fontWeight: 400 }}>{optSub}</div>
                      )}
                    </div>
                    {isSelected && <Check size={16} className="text-emerald-600" />}
                  </div>
                );
              })
            ) : (
              <div style={{ padding: '1rem', textAlign: 'center', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                {allowCustom && searchTerm.trim() ? (
                  <button
                    type="button"
                    onClick={() => handleSelectOption(searchTerm.trim())}
                    className="btn btn-secondary btn-sm"
                    style={{ width: '100%', marginTop: '0.25rem' }}
                  >
                    {language === 'kn' ? `"${searchTerm.trim()}" ಬಳಸಿ` : language === 'hi' ? `"${searchTerm.trim()}" उपयोग करें` : `Use "${searchTerm.trim()}"`}
                  </button>
                ) : (
                  language === 'kn' ? 'ಯಾವುದೇ ಹೊಂದಾಣಿಕೆಯ ಫಲಿತಾಂಶಗಳು ಕಂಡುಬಂದಿಲ್ಲ.' : language === 'hi' ? 'कोई मेल खाता परिणाम नहीं मिला।' : 'No matching results found.'
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
