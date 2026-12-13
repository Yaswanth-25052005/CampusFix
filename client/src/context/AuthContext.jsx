import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import authService from '../services/authService.js';
import {
  clearStoredToken,
  getStoredToken,
  setStoredToken,
} from '../services/api.js';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredToken());
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(getStoredToken()));
  const sessionVersionRef = useRef(0);

  const clearSession = useCallback(() => {
    sessionVersionRef.current += 1;
    clearStoredToken();
    setToken(null);
    setUser(null);
  }, []);

  const persistSession = useCallback((authData) => {
    sessionVersionRef.current += 1;
    if (authData?.token) {
      setStoredToken(authData.token);
      setToken(authData.token);
    }
    setUser(authData?.user ?? null);
  }, []);

  useEffect(() => {
    let isMounted = true;
    const controller = new AbortController();
    const startVersion = sessionVersionRef.current;

    const restoreSession = async () => {
      const storedToken = getStoredToken();
      if (!storedToken) {
        if (isMounted && sessionVersionRef.current === startVersion) {
          setLoading(false);
        }
        return;
      }

      try {
        const data = await authService.getMe({ signal: controller.signal });
        if (isMounted && sessionVersionRef.current === startVersion) {
          setToken(storedToken);
          setUser(data.user ?? null);
        }
      } catch (error) {
        if (
          error?.isCanceled ||
          !isMounted ||
          sessionVersionRef.current !== startVersion
        ) {
          return;
        }
        if (error?.status === 401 || error?.status === 403) {
          clearStoredToken();
          setToken(null);
        }
        setUser(null);
      } finally {
        if (isMounted && !controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    restoreSession();

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, []);

  const login = useCallback(
    async (credentials) => {
      const data = await authService.login(credentials);
      persistSession(data);
      return data;
    },
    [persistSession]
  );

  const register = useCallback(
    async (userData) => {
      const data = await authService.register(userData);
      persistSession(data);
      return data;
    },
    [persistSession]
  );

  const logout = useCallback(() => {
    clearSession();
  }, [clearSession]);

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      isAuthenticated: Boolean(user && token),
      login,
      register,
      logout,
    }),
    [user, token, loading, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return context;
}
