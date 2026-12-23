import React, { createContext, useContext, useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { buildIrrigationAlert } from '../utils/irrigationAlertAdvisor';
import { playCriticalIrrigationSound } from '../utils/alertSound';

const NotificationsContext = createContext(null);

const STORAGE_KEY = 'agrisahayak_notifications';
const SOUND_MUTED_KEY = 'agrisahayak_alert_sound_muted';

const URGENCY_RANK = {
  CRITICAL: 4,
  HIGH: 3,
  MEDIUM: 2,
  NORMAL: 1
};

export function NotificationsProvider({ children }) {
  // Saved notifications state
  const [notifications, setNotifications] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  // Sound Mute State
  const [isMuted, setIsMuted] = useState(() => {
    try {
      return localStorage.getItem(SOUND_MUTED_KEY) === 'true';
    } catch {
      return false;
    }
  });

  // Track last played sound dedupeKey to prevent repeated chimes
  const lastSoundKeyRef = useRef('');
  const pendingCriticalSoundKeyRef = useRef(null);

  // Persist notifications to storage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(notifications));
    } catch (e) {
      console.warn('Failed to persist notifications:', e);
    }
  }, [notifications]);

  // Play critical irrigation sound as a pure side effect (outside state updaters for React 19 StrictMode safety)
  useEffect(() => {
    const key = pendingCriticalSoundKeyRef.current;
    if (key && key !== lastSoundKeyRef.current) {
      lastSoundKeyRef.current = key;
      pendingCriticalSoundKeyRef.current = null;
      if (!isMuted) {
        playCriticalIrrigationSound(false);
      }
    }
  }, [notifications, isMuted]);

  // Persist mute preference
  const toggleMute = useCallback(() => {
    setIsMuted(prev => {
      const next = !prev;
      try {
        localStorage.setItem(SOUND_MUTED_KEY, String(next));
      } catch {}
      return next;
    });
  }, []);

  /**
   * Synchronizes an irrigation advisory into the Notifications & Alerts module.
   * Pure state updater; sound trigger runs in effect above.
   * Stable identity (no dependency on isMuted) so toggling mute never triggers re-fetches.
   */
  const syncIrrigationAlert = useCallback((advisory, context = {}) => {
    if (!advisory) return null;

    const newAlert = buildIrrigationAlert(advisory, context);

    setNotifications(prev => {
      const existingIdx = prev.findIndex(n => n.type === 'irrigation' && n.crop === newAlert.crop);

      if (existingIdx !== -1) {
        const existing = prev[existingIdx];
        if (existing.dedupeKey === newAlert.dedupeKey) {
          return prev;
        }

        const updated = {
          ...newAlert,
          read: existing.action === newAlert.action ? existing.read : false
        };

        const nextList = [...prev];
        nextList[existingIdx] = updated;

        if (updated.urgency === 'CRITICAL') {
          pendingCriticalSoundKeyRef.current = updated.dedupeKey;
        }
        return nextList;
      }

      if (newAlert.urgency === 'CRITICAL') {
        pendingCriticalSoundKeyRef.current = newAlert.dedupeKey;
      }
      return [newAlert, ...prev];
    });

    return newAlert;
  }, []);

  const markAsRead = useCallback((id) => {
    setNotifications(prev => prev.map(item => (item.id === id ? { ...item, read: true } : item)));
  }, []);

  const markAllAsRead = useCallback(() => {
    setNotifications(prev => prev.map(item => ({ ...item, read: true })));
  }, []);

  const dismissAlert = useCallback((id) => {
    setNotifications(prev => prev.filter(item => item.id !== id));
  }, []);

  const unreadCount = useMemo(() => notifications.filter(n => !n.read).length, [notifications]);

  // Active irrigation alerts sorted strictly by criticality (CRITICAL > HIGH > MEDIUM > NORMAL)
  const irrigationAlerts = useMemo(() => {
    return notifications
      .filter(n => n.type === 'irrigation')
      .sort((a, b) => (URGENCY_RANK[b.urgency] || 0) - (URGENCY_RANK[a.urgency] || 0));
  }, [notifications]);

  const activeIrrigationAlert = irrigationAlerts[0] || null;

  return (
    <NotificationsContext.Provider
      value={{
        notifications,
        unreadCount,
        isMuted,
        toggleMute,
        syncIrrigationAlert,
        markAsRead,
        markAllAsRead,
        dismissAlert,
        irrigationAlerts,
        activeIrrigationAlert
      }}
    >
      {children}
    </NotificationsContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationsContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationsProvider');
  }
  return context;
}
