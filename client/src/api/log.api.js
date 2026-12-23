import { api } from './axios';
import { getLocalDateString } from '../utils/localDate';

export async function getToday(date = getLocalDateString()) {
  const response = await api.get('/today', { params: { date } });
  return response.data;
}

export async function upsertHabitLog({
  habitId,
  status,
  note,
  date = getLocalDateString(),
}) {
  const response = await api.put('/logs', { habitId, date, status, note });
  return response.data;
}

export async function deleteHabitLog(
  habitId,
  date = getLocalDateString()
) {
  const response = await api.delete('/logs', {
    params: { habitId, date },
  });
  return response.data;
}

export function getLogErrorMessage(error) {
  if (!error.response) {
    return 'Unable to reach the server. Check your connection and try again.';
  }
  return (
    error.response.data?.error?.message ||
    'Unable to save this check-in. Try again.'
  );
}
