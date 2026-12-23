import { api } from './axios';
import { getLocalDateString } from '../utils/localDate';

export async function getUrges(params = {}) {
  const response = await api.get('/urges', {
    params: params.date || (params.year && params.month)
      ? params
      : { date: getLocalDateString() },
  });
  return response.data;
}

export async function createUrge({
  date = getLocalDateString(),
  ...payload
}) {
  const response = await api.post('/urges', { date, ...payload });
  return response.data;
}

export async function deleteUrge(id) {
  const response = await api.delete(`/urges/${id}`);
  return response.data;
}

export function getUrgeErrorMessage(error) {
  if (!error.response) {
    return 'Unable to reach the server. Check your connection and try again.';
  }
  return (
    error.response.data?.error?.message ||
    'Unable to complete this urge request. Try again.'
  );
}
