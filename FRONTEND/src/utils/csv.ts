import { apiClient } from '@/api/client';

/**
 * Triggers a browser download for the given blob.
 */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function filenameFromDisposition(disposition: string | undefined, fallback: string): string {
  const match = disposition?.match(/filename="?([^"]+)"?/);
  return match?.[1] ?? fallback;
}

/**
 * Fetches a CSV report from the given endpoint and triggers a download.
 * The backend returns raw `text/csv` with the filename in `Content-Disposition`.
 */
export async function fetchCsv(endpoint: string, params?: Record<string, unknown>): Promise<void> {
  const response = await apiClient.get(endpoint, {
    params: { ...params, format: 'csv' },
    responseType: 'blob',
    headers: { Accept: 'text/csv' },
  });

  const filename = filenameFromDisposition(response.headers['content-disposition'] as string | undefined, 'report.csv');
  downloadBlob(response.data as Blob, filename);
}

/**
 * Fetches a PDF report from the given endpoint and triggers a download.
 * The backend returns raw `application/pdf` with the filename in `Content-Disposition`.
 */
export async function fetchPdf(endpoint: string, params?: Record<string, unknown>): Promise<void> {
  const response = await apiClient.get(endpoint, {
    params: { ...params, format: 'pdf' },
    responseType: 'blob',
    headers: { Accept: 'application/pdf' },
  });

  const filename = filenameFromDisposition(response.headers['content-disposition'] as string | undefined, 'report.pdf');
  downloadBlob(response.data as Blob, filename);
}
