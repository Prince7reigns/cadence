import { api } from './axios';

export async function getMonthLedger(year, month) {
  const response = await api.get(`/months/${year}/${month}`);
  return response.data;
}

export function getMonthErrorMessage(error) {
  if (!error.response) {
    return 'Unable to reach the server. Check your connection and try again.';
  }
  return (
    error.response.data?.error?.message ||
    'Unable to load this month. Try again.'
  );
}
