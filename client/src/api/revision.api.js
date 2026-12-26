import { api } from './axios';

export async function listRevisions({
  filter = 'due',
  subject,
  includeArchived = 'false',
  date,
  page = 1,
  limit = 12,
} = {}) {
  const params = { filter, includeArchived, page, limit };
  if (subject && subject !== 'All') {
    params.subject = subject;
  }
  if (date) {
    params.date = date;
  }
  const response = await api.get('/revisions', { params });
  return response.data;
}

export async function createRevision(payload) {
  const response = await api.post('/revisions', payload);
  return response.data.topic;
}

export async function updateRevision(id, payload) {
  const response = await api.patch(`/revisions/${id}`, payload);
  return response.data.topic;
}

export async function reviewRevision(id, payload) {
  const response = await api.post(`/revisions/${id}/review`, payload);
  return response.data.topic;
}

export async function archiveRevision(id) {
  const response = await api.delete(`/revisions/${id}`);
  return response.data;
}

export function getRevisionErrorMessage(error) {
  if (!error.response) {
    return 'Unable to reach the server. Check your connection and try again.';
  }
  return (
    error.response.data?.error?.message ||
    'Unable to complete revision request. Try again.'
  );
}

export function getRevisionFieldErrors(error) {
  const details = error.response?.data?.error?.details;
  if (!Array.isArray(details)) return {};
  const fieldErrors = {};
  for (const item of details) {
    if (item?.path && !fieldErrors[item.path]) {
      fieldErrors[item.path] = item.message;
    }
  }
  return fieldErrors;
}
