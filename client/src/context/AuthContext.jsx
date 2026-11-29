import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState
} from 'react';

import { authApi } from '../api';
import { clearToken, getToken, saveToken } from '../api/token';
import { AUTH_UNAUTHORIZED_EVENT } from '../constants/auth';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getToken());
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState(() => (getToken() ? 'checking' : 'ready'));

  // При первом старте, если токен сохранён, восстанавливаем сессию через /me.
  useEffect(() => {
    let cancelled = false;

    if (!getToken()) {
      setStatus('ready');
      return undefined;
    }

    setStatus('checking');
    authApi
      .me()
      .then((data) => {
        if (!cancelled) {
          setUser(data.user);
          setStatus('ready');
        }
      })
      .catch(() => {
        if (!cancelled) {
          clearToken();
          setToken(null);
          setUser(null);
          setStatus('ready');
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Перехватчик axios сообщает, что токен истёк/недействителен.
  useEffect(() => {
    function handleUnauthorized() {
      setToken(null);
      setUser(null);
      setStatus('ready');
    }

    window.addEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized);
    return () => window.removeEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized);
  }, []);

  const login = useCallback(async (credentials) => {
    const data = await authApi.login(credentials);
    saveToken(data.token);
    setToken(data.token);
    setUser(data.user);
    setStatus('ready');
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const data = await authApi.register(payload);
    saveToken(data.token);
    setToken(data.token);
    setUser(data.user);
    setStatus('ready');
    return data.user;
  }, []);

  const logout = useCallback(() => {
    clearToken();
    setToken(null);
    setUser(null);
    setStatus('ready');
  }, []);

  const value = useMemo(
    () => ({
      token,
      user,
      status,
      isAuthenticated: Boolean(user),
      login,
      register,
      logout
    }),
    [token, user, status, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth должен использоваться внутри AuthProvider.');
  }

  return context;
}
