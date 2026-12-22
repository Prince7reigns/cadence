import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export function useApiHealth() {
  const [health, setHealth] = useState({
    state: 'loading',
    db: null,
    timestamp: null,
    error: null,
  });

  const check = useCallback(async () => {
    try {
      const res = await axios.get(`${API_BASE}/health`, { timeout: 5000 });
      const dbStatus = res?.data?.db === 'connected' ? 'connected' : 'disconnected';
      setHealth({
        state: dbStatus === 'connected' ? 'online' : 'db_off',
        db: dbStatus,
        timestamp: res?.data?.timestamp || null,
        error: null,
      });
    } catch (err) {
      const message =
        err?.response?.data?.error?.message ||
        err?.message ||
        'API unreachable';
      setHealth({
        state: 'offline',
        db: null,
        timestamp: null,
        error: message,
      });
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    axios
      .get(`${API_BASE}/health`, { timeout: 5000 })
      .then((res) => {
        if (!mounted) return;
        const dbStatus = res?.data?.db === 'connected' ? 'connected' : 'disconnected';
        setHealth({
          state: dbStatus === 'connected' ? 'online' : 'db_off',
          db: dbStatus,
          timestamp: res?.data?.timestamp || null,
          error: null,
        });
      })
      .catch((err) => {
        if (!mounted) return;
        const message =
          err?.response?.data?.error?.message ||
          err?.message ||
          'API unreachable';
        setHealth({
          state: 'offline',
          db: null,
          timestamp: null,
          error: message,
        });
      });

    return () => {
      mounted = false;
    };
  }, []);

  return { health, refresh: check };
}
