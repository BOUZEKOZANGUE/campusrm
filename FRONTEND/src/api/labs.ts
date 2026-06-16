import { request } from '@/api/client';
import type { BookingStatus, ResourceRef } from '@/types/api';

export interface LabResource {
  _id: string;
  name: string;
  type: string;
  location?: string;
  capacity?: number;
  status: string;
  description?: string;
}

export interface LabBooking {
  _id: string;
  resource: ResourceRef | null;
  createdBy?: { _id: string; fullName: string; email: string; role: string } | null;
  startTime: string;
  endTime: string;
  status: BookingStatus;
  purpose?: string;
  notes?: string;
}

/** A lab plus its CONFIRMED/PENDING bookings, as returned by GET /labs/:id/schedule. */
export interface LabSchedule {
  lab: LabResource;
  bookings: LabBooking[];
}

/** A free time slot suggested when the requested booking conflicts. */
export interface SuggestedSlot {
  startTime: string;
  endTime: string;
}

/** Existing bookings/maintenance windows that overlap the requested slot. */
export interface BookingConflicts {
  bookings: { startTime: string; endTime: string; status: string; purpose?: string }[];
  maintenance: { scheduledDate?: string; resolvedDate?: string; status: string; issue?: string }[];
}

/** Extra `data` payload attached to a 409 response from POST /labs/:id/book. */
export interface BookingConflictData {
  conflicts: BookingConflicts;
  suggestedAlternatives: SuggestedSlot[];
}

export interface BookLabPayload {
  startTime: string;
  endTime: string;
  purpose: string;
}

export interface LabUtilizationRow {
  labId: string;
  name: string;
  location?: string;
  capacity?: number;
  bookedHours: number;
  availableHours: number;
  utilizationPercent: number;
}

export interface LabUtilizationReport {
  from: string;
  to: string;
  labs: LabUtilizationRow[];
}

/** GET /labs — all bookable labs/rooms (read-only, all authenticated users). */
export function getLabs() {
  return request<LabResource[]>({ method: 'GET', url: '/labs' });
}

/** GET /labs/:id/schedule — a lab plus its active bookings, optionally filtered by date range. */
export function getLabSchedule(id: string, from?: string, to?: string) {
  return request<LabSchedule>({ method: 'GET', url: `/labs/${id}/schedule`, params: { from, to } });
}

/** POST /labs/:id/book — request a lab booking. Throws ApiError (409) with `.data` as BookingConflictData on conflict. */
export function bookLab(id: string, payload: BookLabPayload) {
  return request<LabBooking>({ method: 'POST', url: `/labs/${id}/book`, data: payload });
}

/** GET /labs/bookings/me — the current user's lab/room booking requests. */
export function getMyLabBookings() {
  return request<LabBooking[]>({ method: 'GET', url: '/labs/bookings/me' });
}

/** PUT /labs/bookings/:id/approve — confirm a pending booking (LAB_MANAGER/ADMIN). */
export function approveLabBooking(id: string) {
  return request<LabBooking>({ method: 'PUT', url: `/labs/bookings/${id}/approve` });
}

/** PUT /labs/bookings/:id/reject — reject a pending booking with a reason (LAB_MANAGER/ADMIN). */
export function rejectLabBooking(id: string, reason: string) {
  return request<LabBooking>({ method: 'PUT', url: `/labs/bookings/${id}/reject`, data: { reason } });
}

/** DELETE /labs/bookings/:id — cancel a pending/confirmed booking (owner or admin). */
export function cancelLabBooking(id: string) {
  return request<LabBooking>({ method: 'DELETE', url: `/labs/bookings/${id}` });
}

/** GET /labs/reports/utilization?from=&to=&format=json — utilisation report preview (LAB_MANAGER/ADMIN). */
export function getLabUtilizationReport(from: string, to: string) {
  return request<LabUtilizationReport>({
    method: 'GET',
    url: '/labs/reports/utilization',
    params: { from, to, format: 'json' },
  });
}
