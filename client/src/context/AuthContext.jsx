import { useCallback, useEffect, useMemo, useState } from 'react';
import { fetchMe, loginUser, registerUser } from '../api/auth.api';
import {
  SESSION_EXPIRED_EVENT,
  TOKEN_STORAGE_KEY,
} from '../api/axios';
import { AuthContext } from './auth-context';

function clearStoredSession() {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const [loading, setLoading] = useState(() =>
    Boolean(localStorage.getItem(TOKEN_STORAGE_KEY))
  );
  const [authError, setAuthError] = useState(null);

  const hydrate = useCallback(async (initial = false) => {
    const storedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!initial) {
      setLoading(true);
      setAuthError(null);
    }

    if (!storedToken) {
      if (initial) return;
      setUser(null);
      setLoading(false);
      return;
    }

    if (!initial) setToken(storedToken);
    try {
      const response = await fetchMe();
      setUser(response.user);
    } catch (error) {
      if (error.response?.status === 401) {
        clearStoredSession();
        setToken(null);
        setUser(null);
      } else {
        setAuthError('Unable to verify your session. Check your connection and retry.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    function handleSessionExpired() {
      clearStoredSession();
      setToken(null);
      setUser(null);
      setAuthError(null);
      setLoading(false);
    }

    window.addEventListener(SESSION_EXPIRED_EVENT, handleSessionExpired);
    Promise.resolve().then(() => hydrate(true));
    return () => {
      window.removeEventListener(SESSION_EXPIRED_EVENT, handleSessionExpired);
    };
  }, [hydrate]);

  const login = useCallback(async (credentials) => {
    const response = await loginUser(credentials);
    localStorage.setItem(TOKEN_STORAGE_KEY, response.token);
    setToken(response.token);
    setUser(response.user);
    setAuthError(null);
    return response;
  }, []);

  const register = useCallback(async (details) => {
    const response = await registerUser(details);
    localStorage.setItem(TOKEN_STORAGE_KEY, response.token);
    setToken(response.token);
    setUser(response.user);
    setAuthError(null);
    return response;
  }, []);

  const logout = useCallback(() => {
    clearStoredSession();
    setToken(null);
    setUser(null);
    setAuthError(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      authError,
      login,
      register,
      logout,
      retryAuth: hydrate,
    }),
    [user, token, loading, authError, login, register, logout, hydrate]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
