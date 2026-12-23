import { api } from './axios';

export async function getHabits(params = {}) {
  const response = await api.get('/habits', { params });
  return response.data;
}

export async function createHabit(payload) {
  const response = await api.post('/habits', payload);
  return response.data;
}

export async function updateHabit(id, payload) {
  const response = await api.patch(`/habits/${id}`, payload);
  return response.data;
}

export async function archiveHabit(id, payload = {}) {
  const response = await api.post(`/habits/${id}/archive`, payload);
  return response.data;
}

export async function deleteHabit(id) {
  const response = await api.delete(`/habits/${id}`);
  return response.data;
}

export async function setMonthTarget(id, { year, month, targetCount }) {
  const response = await api.put(`/months/${year}/${month}/targets/${id}`, {
    targetCount,
  });
  return response.data;
}

export function getHabitFieldErrors(error) {
  const details = error.response?.data?.error?.details;
  if (!Array.isArray(details)) return {};

  const fields = new Set([
    'name',
    'description',
    'category',
    'frequencyType',
    'scheduledDays',
    'weeklyTarget',
    'isUncomfortable',
    'monthlyFreezeLimit',
    'startDate',
    'order',
  ]);
  return details.reduce((result, detail) => {
    const path = String(detail.path || '').split('.').pop();
    if (fields.has(path)) {
      result[path] = detail.message;
    }
    return result;
  }, {});
}

export function getHabitErrorMessage(error) {
  if (!error.response) {
    return 'Unable to reach the server. Check your connection and try again.';
  }
  return (
    error.response.data?.error?.message ||
    'Unable to complete this habit request. Try again.'
  );
}
