import { createContext, useContext, useEffect, useState } from 'react';
import { fetchCurrentUser, loginUser, registerUser } from '../services/authService';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('helpdesk_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('helpdesk_token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('helpdesk_token')));

  useEffect(() => {
    const verifyToken = async () => {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const res = await fetchCurrentUser();
        setUser(res.user);
        localStorage.setItem('helpdesk_user', JSON.stringify(res.user));
      } catch {
        setUser(null);
        setToken(null);
        localStorage.removeItem('helpdesk_token');
        localStorage.removeItem('helpdesk_user');
      } finally {
        setLoading(false);
      }
    };

    verifyToken();
  }, [token]);

  const saveSession = (nextToken, nextUser) => {
    localStorage.setItem('helpdesk_token', nextToken);
    localStorage.setItem('helpdesk_user', JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
  };

  const login = async (credentials) => {
    const res = await loginUser(credentials);
    saveSession(res.token, res.user);
    return res;
  };

  const register = async (payload) => {
    const res = await registerUser(payload);
    saveSession(res.token, res.user);
    return res;
  };

  const logout = () => {
    localStorage.removeItem('helpdesk_token');
    localStorage.removeItem('helpdesk_user');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
};
