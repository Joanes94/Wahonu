import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authAPI } from '../services/api';
import toast from 'react-hot-toast';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // ── Charger l'utilisateur au démarrage ───────────────────────────────
  useEffect(() => {
    const token = localStorage.getItem('wahonu_token');
    if (token) {
      authAPI.getProfile()
        .then((res) => setUser(res.data.data))
        .catch(() => {
          localStorage.removeItem('wahonu_token');
          localStorage.removeItem('wahonu_refresh_token');
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = useCallback(async (email, password) => {
    const res = await authAPI.login({ email, password });
    const { user, accessToken, refreshToken } = res.data.data;
    localStorage.setItem('wahonu_token', accessToken);
    localStorage.setItem('wahonu_refresh_token', refreshToken);
    setUser(user);
    return user;
  }, []);

  const register = useCallback(async (data) => {
    const res = await authAPI.register(data);
    const { user, accessToken, refreshToken } = res.data.data;
    localStorage.setItem('wahonu_token', accessToken);
    localStorage.setItem('wahonu_refresh_token', refreshToken);
    setUser(user);
    return user;
  }, []);

  const logout = useCallback(async () => {
    try { await authAPI.logout(); } catch {}
    localStorage.removeItem('wahonu_token');
    localStorage.removeItem('wahonu_refresh_token');
    setUser(null);
    toast.success('Déconnexion réussie.');
  }, []);

  const updateUser = useCallback((data) => {
    setUser((prev) => ({ ...prev, ...data }));
  }, []);

  const isAdmin = user?.role === 'admin';
  const isVendor = user?.role === 'vendor';
  const isClient = user?.role === 'client';

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateUser, isAdmin, isVendor, isClient }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
