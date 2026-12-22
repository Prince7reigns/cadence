import axios from 'axios';

export const TOKEN_STORAGE_KEY = 'cadence_token';
export const SESSION_EXPIRED_EVENT = 'cadence:session-expired';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

function isPublicAuthRequest(config) {
  return /(?:^|\/)auth\/(?:login|register)(?:[/?#]|$)/i.test(config?.url || '');
}

function hasBearerToken(config) {
  const headers = config?.headers;
  return Boolean(
    headers?.get?.('Authorization') ||
      headers?.Authorization ||
      headers?.authorization
  );
}

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      error.response?.status === 401 &&
      !isPublicAuthRequest(error.config) &&
      hasBearerToken(error.config)
    ) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    }
    return Promise.reject(error);
  }
);
