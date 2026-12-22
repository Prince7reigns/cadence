import { api } from './axios';

export async function registerUser(payload) {
  const response = await api.post('/auth/register', payload);
  return response.data;
}

export async function loginUser(payload) {
  const response = await api.post('/auth/login', payload);
  return response.data;
}

export async function fetchMe() {
  const response = await api.get('/auth/me');
  return response.data;
}

export function getAuthFieldErrors(error) {
  const details = error.response?.data?.error?.details;
  if (!Array.isArray(details)) return {};

  const fields = new Set(['displayName', 'email', 'password']);
  return details.reduce((result, detail) => {
    const path = String(detail.path || '').split('.').pop();
    if (fields.has(path)) {
      result[path] = detail.message;
    }
    return result;
  }, {});
}

export function getAuthErrorMessage(error) {
  if (!error.response) {
    return 'Unable to reach the server. Check your connection and try again.';
  }

  const { status, data } = error.response;
  if (status === 401) {
    return data?.error?.message || 'Invalid email or password';
  }
  if (status === 409) {
    return data?.error?.message || 'An account with this email already exists.';
  }
  if (status === 400) {
    return 'Please check the submitted fields and try again.';
  }
  return 'Unable to complete your request right now. Try again.';
}
