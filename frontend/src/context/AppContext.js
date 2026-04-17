import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { authAPI, farmsAPI } from '../services/api';

const AuthContext = createContext(null);
const FarmContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('agri_user')); } catch { return null; }
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('agri_token');
    if (token) {
      authAPI.getMe()
        .then(res => setUser(res.data))
        .catch(() => {
          localStorage.removeItem('agri_token');
          localStorage.removeItem('agri_user');
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email, password) => {
    const res = await authAPI.login({ email, password });
    const { user, token } = res.data;
    localStorage.setItem('agri_token', token);
    localStorage.setItem('agri_user', JSON.stringify(user));
    setUser(user);
    return user;
  };

  const register = async (data) => {
    const res = await authAPI.register(data);
    const { user, token } = res.data;
    localStorage.setItem('agri_token', token);
    localStorage.setItem('agri_user', JSON.stringify(user));
    setUser(user);
    return user;
  };

  const logout = () => {
    localStorage.removeItem('agri_token');
    localStorage.removeItem('agri_user');
    setUser(null);
    window.location.href = '/login';
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const FarmProvider = ({ children }) => {
  const [farms, setFarms] = useState([]);
  const [activeFarm, setActiveFarmState] = useState(
    () => localStorage.getItem('agri_active_farm') || null
  );
  const [farmDetails, setFarmDetails] = useState(null);
  const [loading, setLoading] = useState(false);
  const initializedRef = useRef(false);

  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;

    farmsAPI.getAll()
      .then(res => {
        setFarms(res.data);
        if (res.data.length > 0) {
          const saved = localStorage.getItem('agri_active_farm');
          const valid = res.data.find(f => f.id === saved);
          if (!valid) {
            setActiveFarmState(res.data[0].id);
            localStorage.setItem('agri_active_farm', res.data[0].id);
          }
        }
      })
      .catch(err => console.error('Failed to load farms', err));
  }, []);

  useEffect(() => {
    if (!activeFarm) return;
    setLoading(true);
    farmsAPI.get(activeFarm)
      .then(res => setFarmDetails(res.data))
      .catch(err => console.error('Failed to load farm details', err))
      .finally(() => setLoading(false));
  }, [activeFarm]);

  const setActiveFarm = (id) => {
    setActiveFarmState(id);
    localStorage.setItem('agri_active_farm', id);
    setFarmDetails(null);
  };

  const loadFarms = () => {
    farmsAPI.getAll()
      .then(res => setFarms(res.data))
      .catch(console.error);
  };

  return (
    <FarmContext.Provider value={{
      farms,
      activeFarm,
      farmDetails,
      loading,
      setActiveFarm,
      loadFarms,
      activeFarmObj: farms.find(f => f.id === activeFarm) || null,
    }}>
      {children}
    </FarmContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
export const useFarm = () => useContext(FarmContext);
