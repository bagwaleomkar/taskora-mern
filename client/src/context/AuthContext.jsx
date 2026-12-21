import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { setAccessToken, setUnauthorizedHandler } from '../services/api';
import {
  loginUser,
  logoutUser,
  refreshSession,
  registerUser,
} from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const clearSession = useCallback(() => {
    setAccessToken(null);
    setUser(null);
  }, []);

  // Register handler so failed background refresh redirects cleanly to /login
  useEffect(() => {
    setUnauthorizedHandler(clearSession);
    return () => setUnauthorizedHandler(null);
  }, [clearSession]);

  // On app mount / browser refresh, attempt silent session restore via HttpOnly cookie
  useEffect(() => {
    let active = true;

    async function restoreSession() {
      try {
        const res = await refreshSession();
        if (!active) return;
        const token = res.data?.accessToken;
        const restoredUser = res.data?.user;
        if (token && restoredUser) {
          setAccessToken(token);
          setUser(restoredUser);
        } else {
          clearSession();
        }
      } catch {
        if (active) {
          clearSession();
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    restoreSession();
    return () => {
      active = false;
    };
  }, [clearSession]);

  const register = useCallback(async (payload) => {
    return registerUser(payload);
  }, []);

  const login = useCallback(async (credentials) => {
    const res = await loginUser(credentials);
    const token = res.data?.accessToken;
    const authenticatedUser = res.data?.user;
    setAccessToken(token);
    setUser(authenticatedUser);
    return res;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutUser();
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      register,
      login,
      logout,
    }),
    [user, loading, register, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
