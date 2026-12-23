import { api } from './axios';

export async function createMonthlyGoal(payload) {
  const response = await api.post('/goals', payload);
  return response.data;
}

export async function updateMonthlyGoal(id, payload) {
  const response = await api.patch(`/goals/${id}`, payload);
  return response.data;
}

export async function deleteMonthlyGoal(id) {
  const response = await api.delete(`/goals/${id}`);
  return response.data;
}

export function getGoalErrorMessage(error) {
  if (!error.response) {
    return 'Unable to reach the server. Check your connection and try again.';
  }
  return (
    error.response.data?.error?.message ||
    'Unable to update this monthly goal. Try again.'
  );
}
