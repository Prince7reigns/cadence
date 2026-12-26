import { api } from './axios';

export async function getYearSummary(year, date) {
  const response = await api.get(`/year/${year}`, {
    params: date ? { date } : undefined,
  });
  return response.data;
}

export function getYearErrorMessage(error) {
  if (!error.response) {
    return 'Unable to reach the server. Check your connection and try again.';
  }
  return (
    error.response.data?.error?.message ||
    'Unable to load this year. Try again.'
  );
}
