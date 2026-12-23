import { useState, useEffect, useMemo, useCallback } from 'react';
import { apiFetch } from '../utils/apiClient';

// Shared in-memory caches (only non-empty successful responses are cached — never poison cache with [])
let cachedCountriesRaw = null;
let countriesPromise = null;
const statesCache = new Map();
const statesPromises = new Map();
const districtsCache = new Map();
const taluksCache = new Map();
const villagesCache = new Map();

function formatLocLabel(item, language = 'en') {
  if (!item) return '';
  if (language === 'kn') return item.kn || item.en || '';
  if (language === 'hi') return item.hi || item.en || '';
  return item.en || item.kn || '';
}

function toOption(item, language = 'en') {
  const display = formatLocLabel(item, language);
  const baseSub = language === 'en'
    ? (item.kn && item.kn !== item.en ? item.kn : '')
    : (item.en && item.en !== display ? item.en : '');
  return {
    ...item,
    value: item.id,
    label: display,
    subLabel: baseSub
  };
}

function toCountryOption(item, language = 'en') {
  const display = formatLocLabel(item, language);
  const flagPrefix = item.flag ? `${item.flag} ` : '';
  return {
    ...item,
    value: item.isoCode || item.id,
    label: `${flagPrefix}${display}`,
    en: item.en,
    kn: item.kn,
    hi: item.hi,
    subLabel: language === 'en'
      ? (item.kn && item.kn !== item.en ? item.kn : item.isoCode)
      : item.en
  };
}

async function fetchCountriesCached() {
  if (cachedCountriesRaw && cachedCountriesRaw.length > 0) return cachedCountriesRaw;
  if (!countriesPromise) {
    countriesPromise = apiFetch('/api/locations/countries')
      .then(async (r) => {
        if (!r.ok) {
          throw new Error(`HTTP ${r.status}`);
        }
        const data = await r.json();
        if (!data?.success || !Array.isArray(data.countries) || data.countries.length === 0) {
          throw new Error(data?.message || 'Empty countries response');
        }
        cachedCountriesRaw = data.countries;
        return cachedCountriesRaw;
      })
      .finally(() => {
        countriesPromise = null;
      });
  }
  return countriesPromise;
}

async function fetchStatesCached(countryId = 'IN') {
  const key = (countryId || 'IN').toUpperCase();
  const cached = statesCache.get(key);
  if (cached && cached.length > 0) return cached;

  let pending = statesPromises.get(key);
  if (!pending) {
    pending = apiFetch(`/api/locations/states?countryId=${encodeURIComponent(key)}`)
      .then(async (r) => {
        if (!r.ok) {
          throw new Error(`HTTP ${r.status}`);
        }
        const data = await r.json();
        if (!data?.success || !Array.isArray(data.states)) {
          throw new Error(data?.message || 'Invalid states response');
        }
        if (data.states.length > 0) {
          statesCache.set(key, data.states);
        }
        return data.states;
      })
      .finally(() => {
        statesPromises.delete(key);
      });
    statesPromises.set(key, pending);
  }
  return pending;
}

export function useLocationCascade({ countryId = 'IN', stateId = '', districtId = '', talukId = '', language = 'en' }) {
  const effectiveCountry = (countryId || 'IN').trim().toUpperCase();

  const [rawCountries, setRawCountries] = useState(() => cachedCountriesRaw || []);
  const [rawStates, setRawStates] = useState(() => statesCache.get(effectiveCountry) || []);
  const [rawDistricts, setRawDistricts] = useState(() => {
    const key = `${effectiveCountry}::${stateId}`;
    return (stateId && districtsCache.get(key)) || [];
  });
  const [rawTaluks, setRawTaluks] = useState(() => {
    const key = `${effectiveCountry}::${stateId}::${districtId}`;
    return (districtId && taluksCache.get(key)) || [];
  });
  const [rawVillages, setRawVillages] = useState(() => {
    const key = `${effectiveCountry}::${stateId}::${districtId}::${talukId}`;
    return (talukId && villagesCache.get(key)) || [];
  });

  const [loadingCountries, setLoadingCountries] = useState(!cachedCountriesRaw);
  const [loadingStates, setLoadingStates] = useState(!statesCache.get(effectiveCountry));
  const [loadingDistricts, setLoadingDistricts] = useState(false);
  const [loadingTaluks, setLoadingTaluks] = useState(false);
  const [loadingVillages, setLoadingVillages] = useState(false);

  const [errorCountries, setErrorCountries] = useState('');
  const [errorStates, setErrorStates] = useState('');
  const [errorDistricts, setErrorDistricts] = useState('');
  const [errorTaluks, setErrorTaluks] = useState('');
  const [errorVillages, setErrorVillages] = useState('');

  const [retryTick, setRetryTick] = useState({ countries: 0, states: 0, districts: 0, taluks: 0, villages: 0 });

  const retryCountries = useCallback(() => {
    cachedCountriesRaw = null;
    setRetryTick(prev => ({ ...prev, countries: prev.countries + 1 }));
  }, []);
  const retryStates = useCallback(() => {
    statesCache.delete(effectiveCountry);
    setRetryTick(prev => ({ ...prev, states: prev.states + 1 }));
  }, [effectiveCountry]);
  const retryDistricts = useCallback(() => {
    districtsCache.delete(`${effectiveCountry}::${stateId}`);
    setRetryTick(prev => ({ ...prev, districts: prev.districts + 1 }));
  }, [effectiveCountry, stateId]);
  const retryTaluks = useCallback(() => {
    taluksCache.delete(`${effectiveCountry}::${stateId}::${districtId}`);
    setRetryTick(prev => ({ ...prev, taluks: prev.taluks + 1 }));
  }, [effectiveCountry, stateId, districtId]);
  const retryVillages = useCallback(() => {
    villagesCache.delete(`${effectiveCountry}::${stateId}::${districtId}::${talukId}`);
    setRetryTick(prev => ({ ...prev, villages: prev.villages + 1 }));
  }, [effectiveCountry, stateId, districtId, talukId]);

  // 0. Load Countries
  useEffect(() => {
    let active = true;
    if (cachedCountriesRaw && cachedCountriesRaw.length > 0) {
      setRawCountries(cachedCountriesRaw);
      setLoadingCountries(false);
      setErrorCountries('');
      return () => { active = false; };
    }
    setLoadingCountries(true);
    setErrorCountries('');
    fetchCountriesCached()
      .then((list) => {
        if (!active) return;
        setRawCountries(list);
        setErrorCountries('');
      })
      .catch((err) => {
        if (!active) return;
        setRawCountries([]);
        setErrorCountries(err?.message || 'Unable to load countries.');
      })
      .finally(() => {
        if (active) setLoadingCountries(false);
      });
    return () => { active = false; };
  }, [retryTick.countries]);

  // 1. Load States for selected Country
  useEffect(() => {
    let active = true;
    if (!countryId) {
      setRawStates([]);
      setLoadingStates(false);
      setErrorStates('');
      return () => { active = false; };
    }
    const cached = statesCache.get(effectiveCountry);
    if (cached && cached.length > 0) {
      setRawStates(cached);
      setLoadingStates(false);
      setErrorStates('');
      return () => { active = false; };
    }
    setRawStates([]);
    setLoadingStates(true);
    setErrorStates('');
    fetchStatesCached(effectiveCountry)
      .then((list) => {
        if (!active) return;
        setRawStates(list);
        setErrorStates('');
      })
      .catch((err) => {
        if (!active) return;
        setRawStates([]);
        setErrorStates(err?.message || 'Unable to load states.');
      })
      .finally(() => {
        if (active) setLoadingStates(false);
      });
    return () => { active = false; };
  }, [countryId, effectiveCountry, retryTick.states]);

  // 2. Load Districts / Cities for selected State
  useEffect(() => {
    if (!countryId || !stateId) {
      setRawDistricts([]);
      setLoadingDistricts(false);
      setErrorDistricts('');
      return undefined;
    }
    const key = `${effectiveCountry}::${stateId}`;
    const cached = districtsCache.get(key);
    if (cached && cached.length > 0) {
      setRawDistricts(cached);
      setLoadingDistricts(false);
      setErrorDistricts('');
      return undefined;
    }
    let active = true;
    const controller = new AbortController();
    setRawDistricts([]);
    setLoadingDistricts(true);
    setErrorDistricts('');

    const qs = new URLSearchParams({ countryId: effectiveCountry, stateId });
    apiFetch(`/api/locations/districts?${qs.toString()}`, { signal: controller.signal })
      .then(async (r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const data = await r.json();
        if (!data?.success || !Array.isArray(data.districts)) {
          throw new Error(data?.message || 'Invalid districts response');
        }
        return data.districts;
      })
      .then((list) => {
        if (!active) return;
        if (list.length > 0) districtsCache.set(key, list);
        setRawDistricts(list);
        setErrorDistricts('');
      })
      .catch((err) => {
        if (!active || err?.name === 'AbortError') return;
        setRawDistricts([]);
        setErrorDistricts(err?.message || 'Unable to load districts.');
      })
      .finally(() => {
        if (active) setLoadingDistricts(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [countryId, effectiveCountry, stateId, retryTick.districts]);

  // 3. Load Taluks for selected District
  useEffect(() => {
    if (!countryId || !districtId || effectiveCountry !== 'IN') {
      setRawTaluks([]);
      setLoadingTaluks(false);
      setErrorTaluks('');
      return undefined;
    }
    const key = `${effectiveCountry}::${stateId}::${districtId}`;
    const cached = taluksCache.get(key);
    if (cached && cached.length > 0) {
      setRawTaluks(cached);
      setLoadingTaluks(false);
      setErrorTaluks('');
      return undefined;
    }
    let active = true;
    const controller = new AbortController();
    setRawTaluks([]);
    setLoadingTaluks(true);
    setErrorTaluks('');

    const qs = new URLSearchParams({ countryId: effectiveCountry, districtId });
    if (stateId) qs.set('stateId', stateId);
    apiFetch(`/api/locations/taluks?${qs.toString()}`, { signal: controller.signal })
      .then(async (r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const data = await r.json();
        if (!data?.success || !Array.isArray(data.taluks)) {
          throw new Error(data?.message || 'Invalid taluks response');
        }
        return data.taluks;
      })
      .then((list) => {
        if (!active) return;
        if (list.length > 0) taluksCache.set(key, list);
        setRawTaluks(list);
        setErrorTaluks('');
      })
      .catch((err) => {
        if (!active || err?.name === 'AbortError') return;
        setRawTaluks([]);
        setErrorTaluks(err?.message || 'Unable to load taluks.');
      })
      .finally(() => {
        if (active) setLoadingTaluks(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [countryId, effectiveCountry, stateId, districtId, retryTick.taluks]);

  // 4. Load Villages for selected Taluk
  useEffect(() => {
    if (!countryId || !talukId || effectiveCountry !== 'IN') {
      setRawVillages([]);
      setLoadingVillages(false);
      setErrorVillages('');
      return undefined;
    }
    const key = `${effectiveCountry}::${stateId}::${districtId}::${talukId}`;
    const cached = villagesCache.get(key);
    if (cached && cached.length > 0) {
      setRawVillages(cached);
      setLoadingVillages(false);
      setErrorVillages('');
      return undefined;
    }
    let active = true;
    const controller = new AbortController();
    setRawVillages([]);
    setLoadingVillages(true);
    setErrorVillages('');

    const qs = new URLSearchParams({ countryId: effectiveCountry, talukId });
    if (districtId) qs.set('districtId', districtId);
    if (stateId) qs.set('stateId', stateId);
    apiFetch(`/api/locations/villages?${qs.toString()}`, { signal: controller.signal })
      .then(async (r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const data = await r.json();
        if (!data?.success || !Array.isArray(data.villages)) {
          throw new Error(data?.message || 'Invalid villages response');
        }
        return data.villages;
      })
      .then((list) => {
        if (!active) return;
        if (list.length > 0) villagesCache.set(key, list);
        setRawVillages(list);
        setErrorVillages('');
      })
      .catch((err) => {
        if (!active || err?.name === 'AbortError') return;
        setRawVillages([]);
        setErrorVillages(err?.message || 'Unable to load villages.');
      })
      .finally(() => {
        if (active) setLoadingVillages(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [countryId, effectiveCountry, stateId, districtId, talukId, retryTick.villages]);

  const countryOptions = useMemo(() => rawCountries.map(c => toCountryOption(c, language)), [rawCountries, language]);
  const stateOptions = useMemo(() => rawStates.map(s => toOption(s, language)), [rawStates, language]);
  const districtOptions = useMemo(() => rawDistricts.map(d => toOption(d, language)), [rawDistricts, language]);
  const talukOptions = useMemo(() => rawTaluks.map(t => toOption(t, language)), [rawTaluks, language]);
  const villageOptions = useMemo(() => rawVillages.map(v => toOption(v, language)), [rawVillages, language]);

  const selectedCountryObj = useMemo(
    () => rawCountries.find(c =>
      c.isoCode?.toUpperCase() === effectiveCountry ||
      c.id?.toUpperCase() === effectiveCountry ||
      c.en?.toLowerCase() === String(countryId).toLowerCase()
    ) || null,
    [rawCountries, countryId, effectiveCountry]
  );
  const selectedStateObj = useMemo(
    () => rawStates.find(s =>
      s.id === stateId ||
      String(s.id || '').toLowerCase() === String(stateId).toLowerCase() ||
      s.en?.toLowerCase() === String(stateId).toLowerCase()
    ) || null,
    [rawStates, stateId]
  );
  const selectedDistrictObj = useMemo(
    () => rawDistricts.find(d =>
      d.id === districtId ||
      String(d.id || '').toLowerCase() === String(districtId).toLowerCase() ||
      d.en?.toLowerCase() === String(districtId).toLowerCase()
    ) || null,
    [rawDistricts, districtId]
  );
  const selectedTalukObj = useMemo(
    () => rawTaluks.find(t =>
      t.id === talukId ||
      String(t.id || '').toLowerCase() === String(talukId).toLowerCase() ||
      t.en?.toLowerCase() === String(talukId).toLowerCase()
    ) || null,
    [rawTaluks, talukId]
  );

  const findVillage = (vKey) => {
    if (!vKey) return null;
    const clean = String(vKey).trim().toLowerCase();
    return rawVillages.find(v => v.id === vKey || v.en?.toLowerCase() === clean) || null;
  };

  return {
    countryOptions,
    stateOptions,
    districtOptions,
    talukOptions,
    villageOptions,
    rawCountries,
    rawStates,
    rawDistricts,
    rawTaluks,
    rawVillages,
    selectedCountryObj,
    selectedStateObj,
    selectedDistrictObj,
    selectedTalukObj,
    findVillage,
    loadingCountries,
    loadingStates,
    loadingDistricts,
    loadingTaluks,
    loadingVillages,
    errorCountries,
    errorStates,
    errorDistricts,
    errorTaluks,
    errorVillages,
    retryCountries,
    retryStates,
    retryDistricts,
    retryTaluks,
    retryVillages
  };
}
