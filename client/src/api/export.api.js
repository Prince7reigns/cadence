import { api } from './axios';
import { getLocalDateString } from '../utils/localDate';

function extractFilename(contentDisposition, fallback) {
  if (!contentDisposition) return fallback;
  const match = /filename="?([^";]+)"?/i.exec(contentDisposition);
  return match?.[1] || fallback;
}

export async function parseExportErrorMessage(error) {
  if (!error.response) {
    return 'Unable to reach the server. Check your connection and try again.';
  }

  const data = error.response.data;
  if (data instanceof Blob) {
    try {
      const text = await data.text();
      const parsed = JSON.parse(text);
      if (parsed?.error?.message) {
        return parsed.error.message;
      }
    } catch {
      // Ignore parse failure and fall through to generic message.
    }
  }

  return data?.error?.message || 'Unable to export data. Try again.';
}

export async function downloadExport({ format = 'json', date } = {}) {
  const localDate = date || getLocalDateString();
  const response = await api.get('/export', {
    params: { format, date: localDate },
    responseType: 'blob',
  });

  const fallbackName = `cadence-export-${localDate}.${format}`;
  const filename = extractFilename(
    response.headers?.['content-disposition'],
    fallbackName
  );

  const blob =
    response.data instanceof Blob
      ? response.data
      : new Blob([response.data], {
          type:
            format === 'csv'
              ? 'text/csv; charset=utf-8'
              : 'application/json; charset=utf-8',
        });

  const url = URL.createObjectURL(blob);
  try {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } finally {
    URL.revokeObjectURL(url);
  }

  return filename;
}
