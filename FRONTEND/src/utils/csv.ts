import { apiClient } from '@/api/client';

/**
 * Triggers a browser download for the given blob.
 */
export function downloadCsv(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Fetches a CSV report from the given endpoint and triggers a download.
 * The backend returns raw `text/csv` with the filename in `Content-Disposition`.
 */
export async function fetchCsv(endpoint: string, params?: Record<string, unknown>): Promise<void> {
  const response = await apiClient.get(endpoint, {
    params,
    responseType: 'blob',
    headers: { Accept: 'text/csv' },
  });

  const disposition = response.headers['content-disposition'] as string | undefined;
  const match = disposition?.match(/filename="?([^"]+)"?/);
  const filename = match?.[1] ?? 'report.csv';

  downloadCsv(response.data as Blob, filename);
}
