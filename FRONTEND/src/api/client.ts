import axios, { type AxiosRequestConfig } from 'axios';
import { ApiError, type ApiEnvelope, type PageMeta } from '@/types/api';
import { useAuthStore } from '@/store/auth';

const BASE_URL = import.meta.env.VITE_API_BASE_URL as string;

export const apiClient = axios.create({
  baseURL: BASE_URL,
});

let hasRedirectedToLogin = false;

apiClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => {
    const body = response.data as ApiEnvelope<unknown>;
    if (body && typeof body === 'object' && 'success' in body) {
      if (body.success) {
        return response;
      }
      throw new ApiError(body.error?.message ?? 'Request failed', response.status, body.error?.details);
    }
    return response;
  },
  (error) => {
    const status = error.response?.status as number | undefined;
    const body = error.response?.data as ApiEnvelope<unknown> | undefined;
    const message = body?.error?.message ?? error.message ?? 'Network error';
    const url = error.config?.url ?? '';
    const isAuthEndpoint = url.includes('/auth/login') || url.includes('/auth/register');

    if (status === 401 && !isAuthEndpoint) {
      useAuthStore.getState().logout();
      if (!hasRedirectedToLogin) {
        hasRedirectedToLogin = true;
        // Full page navigation (no React Router context here), so the Sign In tab
        // is reopened via a query param rather than router state.
        window.location.href = '/?auth=login';
      }
    }

    return Promise.reject(new ApiError(message, status, body?.error?.details, body?.data));
  }
);

/**
 * Performs a request and returns the unwrapped `data` (and `meta`, if present)
 * from the backend envelope.
 */
export async function request<T>(config: AxiosRequestConfig): Promise<{ data: T; meta?: PageMeta }> {
  const response = await apiClient.request<ApiEnvelope<T>>(config);
  return { data: response.data.data as T, meta: response.data.meta };
}
