import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useI18n } from '../i18n/I18nContext';
import { apiFetch } from '../utils/apiClient';

const AuthContext = createContext(null);

async function safeReadJson(res) {
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    return null;
  }
  try {
    return await res.json();
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const { changeLanguage } = useI18n();
  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem('agrisahayak_user');
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState(() => {
    try {
      return localStorage.getItem('agrisahayak_token') || null;
    } catch {
      return null;
    }
  });

  const [loading, setLoading] = useState(false);
  const [authChecking, setAuthChecking] = useState(() => Boolean(token));

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    try {
      localStorage.removeItem('agrisahayak_token');
      localStorage.removeItem('agrisahayak_user');
    } catch {}
  }, []);

  // Verify stored JWT against backend on initial mount so tampered/expired localStorage sessions are revoked
  useEffect(() => {
    if (!token) {
      setAuthChecking(false);
      if (user) {
        setUser(null);
        try { localStorage.removeItem('agrisahayak_user'); } catch {}
      }
      return;
    }

    let active = true;
    const controller = new AbortController();
    apiFetch('/api/auth/profile', {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal
    })
      .then(async (res) => {
        if (!active) return;
        if (res.status === 401 || res.status === 403) {
          logout();
          return;
        }
        if (!res.ok) return;
        const data = await safeReadJson(res);
        if (data?.success && data.user) {
          setUser(data.user);
        }
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          console.warn('Auth profile verification notice:', err.message);
        }
      })
      .finally(() => {
        if (active) setAuthChecking(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [token, logout]);

  // Sync token to localStorage
  useEffect(() => {
    try {
      if (token) {
        localStorage.setItem('agrisahayak_token', token);
      } else {
        localStorage.removeItem('agrisahayak_token');
      }
    } catch {}
  }, [token]);

  // Sync user to localStorage (does NOT overwrite manual UI language choice on every reload)
  useEffect(() => {
    try {
      if (user) {
        localStorage.setItem('agrisahayak_user', JSON.stringify(user));
      } else {
        localStorage.removeItem('agrisahayak_user');
      }
    } catch {}
  }, [user]);

  const syncPreferredLanguage = useCallback(async (nextLang, tokenOverride = null, userOverride = null) => {
    const activeToken = tokenOverride || token;
    const activeUser = userOverride || user;
    if (!activeToken || !['en', 'kn', 'hi'].includes(nextLang)) return;
    if (activeUser?.preferredLanguage === nextLang) return;
    try {
      const res = await apiFetch('/api/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeToken}`
        },
        body: JSON.stringify({ preferredLanguage: nextLang })
      });
      if (res.ok) {
        const data = await safeReadJson(res);
        if (data?.success && data.user) {
          setUser(data.user);
        }
      }
    } catch {
      // Non-blocking background sync
    }
  }, [token, user]);

  const login = async (loginId, password) => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ loginId: String(loginId || '').trim(), password })
      });

      const data = await safeReadJson(res);
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || `Login failed (HTTP ${res.status})`);
      }

      setToken(data.token);
      setUser(data.user);

      let manualLang = null;
      try {
        if (localStorage.getItem('agrisahayak_lang_manual') === '1') {
          const saved = localStorage.getItem('agrisahayak_lang');
          if (saved === 'en' || saved === 'kn' || saved === 'hi') {
            manualLang = saved;
          }
        }
      } catch {}

      if (manualLang) {
        changeLanguage(manualLang, { persistManual: true });
        if (data.user?.preferredLanguage !== manualLang) {
          syncPreferredLanguage(manualLang, data.token, data.user);
        }
      } else if (data.user?.preferredLanguage) {
        changeLanguage(data.user.preferredLanguage, { persistManual: false });
      }
      return { success: true, user: data.user };
    } catch (err) {
      return { success: false, error: err.message || 'Login failed' };
    } finally {
      setLoading(false);
    }
  };

  const register = async (farmerData) => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(farmerData)
      });

      const data = await safeReadJson(res);
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || `Registration failed (HTTP ${res.status})`);
      }

      setToken(data.token);
      setUser(data.user);
      if (data.user?.preferredLanguage) {
        changeLanguage(data.user.preferredLanguage, { persistManual: false });
      }
      return { success: true, user: data.user };
    } catch (err) {
      return { success: false, error: err.message || 'Registration failed' };
    } finally {
      setLoading(false);
    }
  };

  const setupAdmin = async (adminData) => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/auth/setup-admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(adminData)
      });

      const data = await safeReadJson(res);
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || `Admin setup failed (HTTP ${res.status})`);
      }

      setToken(data.token);
      setUser(data.user);
      return { success: true, user: data.user };
    } catch (err) {
      return { success: false, error: err.message || 'Admin setup failed' };
    } finally {
      setLoading(false);
    }
  };

  const updateProfile = async (updates) => {
    if (!token) {
      return { success: false, error: 'Please log in to update your profile.' };
    }
    setLoading(true);
    try {
      const res = await apiFetch('/api/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(updates)
      });

      if (res.status === 401 || res.status === 403) {
        logout();
        throw new Error('Session expired. Please log in again.');
      }

      const data = await safeReadJson(res);
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || `Failed to update profile (HTTP ${res.status})`);
      }

      setUser(data.user);
      if (updates?.preferredLanguage && data.user?.preferredLanguage) {
        changeLanguage(data.user.preferredLanguage);
      }
      return { success: true, user: data.user };
    } catch (err) {
      return { success: false, error: err.message || 'Failed to update profile' };
    } finally {
      setLoading(false);
    }
  };

  const value = {
    user,
    token,
    loading,
    authChecking,
    isAuthenticated: Boolean(user && token),
    isAdmin: Boolean(user && token && user.role === 'admin'),
    login,
    register,
    setupAdmin,
    updateProfile,
    syncPreferredLanguage,
    logout
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useOptionalAuth() {
  return useContext(AuthContext);
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
