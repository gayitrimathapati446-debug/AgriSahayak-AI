import { useState, useEffect, useMemo } from 'react';
import { apiFetch, safeReadJson } from '../utils/apiClient';

// Shared in-memory caches avoid redundant API roundtrips across pages
let cachedStatesRaw = null;
let statesPromise = null;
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
  return {
    ...item,
    value: item.id,
    label: display,
    subLabel: language === 'en' ? (item.kn !== item.en ? item.kn : '') : item.en
  };
}

async function fetchStatesCached() {
  if (cachedStatesRaw && cachedStatesRaw.length > 0) return cachedStatesRaw;
  if (!statesPromise) {
    statesPromise = apiFetch('/api/locations/states')
      .then(r => (r.ok ? safeReadJson(r) : null))
      .then(data => {
        if (data?.success && Array.isArray(data.states) && data.states.length > 0) {
          cachedStatesRaw = data.states;
          return cachedStatesRaw;
        }
        statesPromise = null;
        return [];
      })
      .catch(() => {
        statesPromise = null;
        return [];
      });
  }
  return statesPromise;
}

export function useLocationCascade({ stateId = '', districtId = '', talukId = '', language = 'en' }) {
  const [rawStates, setRawStates] = useState(() => cachedStatesRaw || []);
  const [rawDistricts, setRawDistricts] = useState(() => (stateId && districtsCache.get(stateId)) || []);
  const [rawTaluks, setRawTaluks] = useState(() => {
    const key = `${stateId}::${districtId}`;
    return (districtId && taluksCache.get(key)) || [];
  });
  const [rawVillages, setRawVillages] = useState(() => {
    const key = `${stateId}::${districtId}::${talukId}`;
    return (talukId && villagesCache.get(key)) || [];
  });

  const [loadingStates, setLoadingStates] = useState(!cachedStatesRaw);
  const [loadingDistricts, setLoadingDistricts] = useState(false);
  const [loadingTaluks, setLoadingTaluks] = useState(false);
  const [loadingVillages, setLoadingVillages] = useState(false);

  // 1. Load States
  useEffect(() => {
    let active = true;
    if (cachedStatesRaw) {
      setRawStates(cachedStatesRaw);
      setLoadingStates(false);
      return;
    }
    setLoadingStates(true);
    fetchStatesCached().then(list => {
      if (active) {
        setRawStates(list);
        setLoadingStates(false);
      }
    });
    return () => { active = false; };
  }, []);

  // 2. Load Districts for selected State
  useEffect(() => {
    if (!stateId) {
      setRawDistricts([]);
      return;
    }
    const cached = districtsCache.get(stateId);
    if (cached) {
      setRawDistricts(cached);
      return;
    }
    const controller = new AbortController();
    setLoadingDistricts(true);
    apiFetch(`/api/locations/districts?stateId=${encodeURIComponent(stateId)}`, { signal: controller.signal })
      .then(r => (r.ok ? safeReadJson(r) : null))
      .then(data => {
        if (data?.success && Array.isArray(data.districts)) {
          districtsCache.set(stateId, data.districts);
          setRawDistricts(data.districts);
        } else {
          setRawDistricts([]);
        }
      })
      .catch(err => {
        if (err?.name !== 'AbortError') setRawDistricts([]);
      })
      .finally(() => setLoadingDistricts(false));

    return () => controller.abort();
  }, [stateId]);

  // 3. Load Taluks for selected District
  useEffect(() => {
    if (!districtId) {
      setRawTaluks([]);
      return;
    }
    const key = `${stateId}::${districtId}`;
    const cached = taluksCache.get(key);
    if (cached) {
      setRawTaluks(cached);
      return;
    }
    const controller = new AbortController();
    setLoadingTaluks(true);
    const qs = new URLSearchParams({ districtId });
    if (stateId) qs.set('stateId', stateId);
    apiFetch(`/api/locations/taluks?${qs.toString()}`, { signal: controller.signal })
      .then(r => (r.ok ? safeReadJson(r) : null))
      .then(data => {
        if (data?.success && Array.isArray(data.taluks)) {
          taluksCache.set(key, data.taluks);
          setRawTaluks(data.taluks);
        } else {
          setRawTaluks([]);
        }
      })
      .catch(err => {
        if (err?.name !== 'AbortError') setRawTaluks([]);
      })
      .finally(() => setLoadingTaluks(false));

    return () => controller.abort();
  }, [stateId, districtId]);

  // 4. Load Villages for selected Taluk
  useEffect(() => {
    if (!talukId) {
      setRawVillages([]);
      return;
    }
    const key = `${stateId}::${districtId}::${talukId}`;
    const cached = villagesCache.get(key);
    if (cached) {
      setRawVillages(cached);
      return;
    }
    const controller = new AbortController();
    setLoadingVillages(true);
    const qs = new URLSearchParams({ talukId });
    if (districtId) qs.set('districtId', districtId);
    if (stateId) qs.set('stateId', stateId);
    apiFetch(`/api/locations/villages?${qs.toString()}`, { signal: controller.signal })
      .then(r => (r.ok ? safeReadJson(r) : null))
      .then(data => {
        if (data?.success && Array.isArray(data.villages)) {
          villagesCache.set(key, data.villages);
          setRawVillages(data.villages);
        } else {
          setRawVillages([]);
        }
      })
      .catch(err => {
        if (err?.name !== 'AbortError') setRawVillages([]);
      })
      .finally(() => setLoadingVillages(false));

    return () => controller.abort();
  }, [stateId, districtId, talukId]);

  const stateOptions = useMemo(() => rawStates.map(s => toOption(s, language)), [rawStates, language]);
  const districtOptions = useMemo(() => rawDistricts.map(d => toOption(d, language)), [rawDistricts, language]);
  const talukOptions = useMemo(() => rawTaluks.map(t => toOption(t, language)), [rawTaluks, language]);
  const villageOptions = useMemo(() => rawVillages.map(v => toOption(v, language)), [rawVillages, language]);

  const selectedStateObj = useMemo(
    () => rawStates.find(s => s.id === stateId || s.en?.toLowerCase() === String(stateId).toLowerCase()) || null,
    [rawStates, stateId]
  );
  const selectedDistrictObj = useMemo(
    () => rawDistricts.find(d => d.id === districtId || d.en?.toLowerCase() === String(districtId).toLowerCase()) || null,
    [rawDistricts, districtId]
  );
  const selectedTalukObj = useMemo(
    () => rawTaluks.find(t => t.id === talukId || t.en?.toLowerCase() === String(talukId).toLowerCase()) || null,
    [rawTaluks, talukId]
  );

  const findVillage = (vKey) => {
    if (!vKey) return null;
    const clean = String(vKey).trim().toLowerCase();
    return rawVillages.find(v => v.id === vKey || v.en?.toLowerCase() === clean) || null;
  };

  return {
    stateOptions,
    districtOptions,
    talukOptions,
    villageOptions,
    rawStates,
    rawDistricts,
    rawTaluks,
    rawVillages,
    selectedStateObj,
    selectedDistrictObj,
    selectedTalukObj,
    findVillage,
    loadingStates,
    loadingDistricts,
    loadingTaluks,
    loadingVillages
  };
}
