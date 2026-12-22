import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { get, post, TOKEN_KEY } from '../services/api';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!localStorage.getItem(TOKEN_KEY));

  const refresh = useCallback(async () => {
    try { setUser((await get('/auth/me')).data); } catch { localStorage.removeItem(TOKEN_KEY); setUser(null); } finally { setLoading(false); }
  }, []);

  useEffect(() => { if (localStorage.getItem(TOKEN_KEY)) refresh(); }, [refresh]);

  const finish = (res) => { localStorage.setItem(TOKEN_KEY, res.data.token); setUser(res.data.user); return res.data.user; };
  const login = async (email, password) => finish(await post('/auth/login', { email, password }));
  const register = async (payload) => finish(await post('/auth/register', payload));
  const logout = async () => { try { await post('/auth/logout'); } catch { /* token is discarded anyway */ } localStorage.removeItem(TOKEN_KEY); setUser(null); };

  return <AuthContext.Provider value={{ user, loading, login, register, logout, refresh }}>{children}</AuthContext.Provider>;
}
