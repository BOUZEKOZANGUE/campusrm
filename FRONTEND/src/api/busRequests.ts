import { request, apiClient } from '@/api/client';

export type BusRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface BusTripRequest {
  _id: string;
  requesterName: string;
  requesterEmail: string;
  route?: { _id: string; name: string; origin: string; destination: string } | null;
  origin: string;
  destination: string;
  preferredDate: string;
  preferredDepartureTime: string;
  numberOfPassengers: number;
  purpose: string;
  notes?: string;
  status: BusRequestStatus;
  rejectionReason?: string;
  reviewedAt?: string;
  reviewedBy?: { _id: string; fullName: string } | null;
  createdAt: string;
}

export interface BusTripRequestPayload {
  route?: string;
  origin?: string;
  destination: string;
  preferredDate: string;
  preferredDepartureTime: string;
  numberOfPassengers: number;
  purpose: string;
  notes?: string;
}

export function submitBusTripRequest(payload: BusTripRequestPayload) {
  return request<BusTripRequest>({ method: 'POST', url: '/bus-requests', data: payload });
}

export function getMyBusTripRequests() {
  return request<BusTripRequest[]>({ method: 'GET', url: '/bus-requests/me' });
}

export function getAllBusTripRequests(status?: BusRequestStatus | 'ALL') {
  return request<BusTripRequest[]>({
    method: 'GET',
    url: '/bus-requests',
    params: status && status !== 'ALL' ? { status } : undefined,
  });
}

export function approveBusTripRequest(id: string) {
  return request<BusTripRequest>({ method: 'PUT', url: `/bus-requests/${id}/approve` });
}

export function rejectBusTripRequest(id: string, reason: string) {
  return request<BusTripRequest>({ method: 'PUT', url: `/bus-requests/${id}/reject`, data: { reason } });
}

/** Fetches the printable HTML form and opens it in a new browser tab. */
export async function openBusTripRequestExport(id: string): Promise<void> {
  const response = await apiClient.get<string>(`/bus-requests/${id}/export`);
  const html = response.data as unknown as string;
  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const tab = window.open(url, '_blank');
  if (tab) tab.focus();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
