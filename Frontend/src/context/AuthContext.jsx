import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api, { setAccessToken } from '../api/axios.js';

const AuthContext = createContext(null);
let restoreSessionRequest = null;

function restoreSession() {
  if (!restoreSessionRequest) {
    restoreSessionRequest = (async () => {
      const refreshResponse = await api.post('/auth/refresh');
      setAccessToken(refreshResponse.data.accessToken);
      const profileResponse = await api.get('/auth/me');
      return profileResponse.data.user;
    })().finally(() => {
      restoreSessionRequest = null;
    });
  }
  return restoreSessionRequest;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [connectionError, setConnectionError] = useState('');

  useEffect(() => {
    let active = true;
    restoreSession()
      .then((restoredUser) => {
        if (active) setUser(restoredUser);
      })
      .catch((error) => {
        setAccessToken(null);
        if (active) {
          setUser(null);
          if (error.response?.status !== 401) {
            setConnectionError(
              error.response?.data?.message
                || (error.request
                  ? 'Unable to connect to the backend. Check the API URL and server status.'
                  : error.message),
            );
          }
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    const handleExpiredSession = () => setUser(null);
    window.addEventListener('auth:expired', handleExpiredSession);
    return () => {
      active = false;
      window.removeEventListener('auth:expired', handleExpiredSession);
    };
  }, []);

  const authenticate = useCallback(async (endpoint, credentials) => {
    const response = await api.post(endpoint, credentials);
    setAccessToken(response.data.accessToken);
    setUser(response.data.user);
    setConnectionError('');
    return response.data.user;
  }, []);

  const login = useCallback((credentials) => authenticate('/auth/login', credentials), [authenticate]);
  const register = useCallback((details) => authenticate('/auth/register', details), [authenticate]);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      setAccessToken(null);
      setUser(null);
    }
  }, []);

  const value = useMemo(
    () => ({ user, isLoading, connectionError, login, register, logout }),
    [user, isLoading, connectionError, login, register, logout],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
