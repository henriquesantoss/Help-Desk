import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest, getStoredToken, setStoredToken } from '../services/api.js';

const AuthContext = createContext(null);

const DEFAULT_PRIMARY = '#4f46e5';

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(() => {
    setStoredToken(null);
    setUsuario(null);
  }, []);

  useEffect(() => {
    const color = usuario?.empresa_cor || DEFAULT_PRIMARY;
    document.documentElement.style.setProperty('--primary', color);
    document.documentElement.style.setProperty('--primary-hover', color);
  }, [usuario?.empresa_cor]);

  useEffect(() => {
    const handleUnauthorized = () => {
      setUsuario(null);
    };
    window.addEventListener('helpdesk:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('helpdesk:unauthorized', handleUnauthorized);
  }, []);

  const refreshUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) return null;
    const data = await apiRequest('/auth/me');
    setUsuario(data.usuario);
    return data.usuario;
  }, []);

  useEffect(() => {
    let active = true;

    async function loadSession() {
      const token = getStoredToken();
      if (!token) {
        if (active) setLoading(false);
        return;
      }

      try {
        const data = await apiRequest('/auth/me');
        if (active) {
          setUsuario(data.usuario);
        }
      } catch {
        setStoredToken(null);
        if (active) {
          setUsuario(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadSession();
    return () => {
      active = false;
    };
  }, []);

  async function login(email, senha) {
    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, senha }),
    });
    setStoredToken(data.token);
    setUsuario(data.usuario);
    return data.usuario;
  }

  async function register({ empresa_slug, nome, email, senha }) {
    const data = await apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ empresa_slug, nome, email, senha }),
    });
    setStoredToken(data.token);
    setUsuario(data.usuario);
    return data.usuario;
  }

  return (
    <AuthContext.Provider
      value={{
        usuario,
        loading,
        isAuthenticated: Boolean(usuario),
        login,
        register,
        refreshUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth deve ser utilizado dentro de AuthProvider.');
  }
  return ctx;
}
