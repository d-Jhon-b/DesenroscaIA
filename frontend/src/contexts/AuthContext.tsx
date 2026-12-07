import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  signInWithGoogleAndGetIdToken,
  signOutFirebaseIfActive,
} from '../infrastructure/firebase';
import { getStoredToken, setStoredToken } from '../services/api';
import { authService } from '../services/authService';
import type { User } from '../types/models';
import { AuthContext } from './authContextInstance';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setLoading(false);
      return;
    }

    authService
      .me()
      .then((res) => setUser(res.user))
      .catch(() => {
        setStoredToken(null);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (input: { email: string; password: string }) => {
    const res = await authService.login(input);
    setStoredToken(res.token);
    setUser(res.user);
  }, []);

  const register = useCallback(
    async (input: { name: string; email: string; password: string }) => {
      const res = await authService.register(input);
      setStoredToken(res.token);
      setUser(res.user);
    },
    []
  );

  const loginWithGoogle = useCallback(async () => {
    const idToken = await signInWithGoogleAndGetIdToken();
    const res = await authService.loginWithGoogle(idToken);
    setStoredToken(res.token);
    setUser(res.user);
  }, []);

  const updatePreferences = useCallback(
    async (input: { emailNotificationsEnabled?: boolean; name?: string }) => {
      const res = await authService.updatePreferences(input);
      setUser(res.user);
    },
    []
  );

  const logout = useCallback(() => {
    setStoredToken(null);
    setUser(null);
    void signOutFirebaseIfActive();
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      login,
      register,
      loginWithGoogle,
      updatePreferences,
      logout,
    }),
    [user, loading, login, register, loginWithGoogle, updatePreferences, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
