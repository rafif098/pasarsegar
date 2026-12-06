import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiFetch } from '../utils/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('pasarsegar_token'));
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('pasarsegar_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('pasarsegar_token')));

  const saveSession = useCallback((nextToken, nextUser) => {
    setToken(nextToken);
    setUser(nextUser);
    localStorage.setItem('pasarsegar_token', nextToken);
    localStorage.setItem('pasarsegar_user', JSON.stringify(nextUser));
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('pasarsegar_token');
    localStorage.removeItem('pasarsegar_user');
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!localStorage.getItem('pasarsegar_token')) {
      setLoading(false);
      return;
    }
    try {
      const res = await apiFetch('/auth/me');
      setUser(res.user);
      localStorage.setItem('pasarsegar_user', JSON.stringify(res.user));
    } catch {
      logout();
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  const login = async (email, password, loginAs) => {
    const res = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, loginAs }),
    });
    saveSession(res.token, res.user);
    return res.user;
  };

  const registerBuyer = async (payload) => {
    const res = await apiFetch('/auth/register/pembeli', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    saveSession(res.token, res.user);
    return res.user;
  };

  const registerSeller = async (payload) => {
    const res = await apiFetch('/auth/register/penjual', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    saveSession(res.token, res.user);
    return res.user;
  };

  const updateProfile = async (payload) => {
    const res = await apiFetch('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    setUser(res.user);
    localStorage.setItem('pasarsegar_user', JSON.stringify(res.user));
    return res.user;
  };

  const loginWithGoogle = async (credential, role) => {
    const res = await apiFetch('/auth/google', {
      method: 'POST',
      body: JSON.stringify({ credential, role }),
    });
    saveSession(res.token, res.user);
    return res.user;
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        loading,
        login,
        loginWithGoogle,
        registerBuyer,
        registerSeller,
        updateProfile,
        refreshProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
