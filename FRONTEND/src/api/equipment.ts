import { request } from '@/api/client';
import type { BookingStatus, ResourceRef } from '@/types/api';
import type { BookingConflictData, SuggestedSlot } from '@/api/labs';

export type { BookingConflictData, SuggestedSlot };

/** Resource.status values applicable to equipment items. */
export type EquipmentStatus = 'AVAILABLE' | 'BOOKED' | 'CHECKED_OUT' | 'MAINTENANCE' | 'RETIRED';

/** A maintenance log's lifecycle status. */
export type MaintenanceStatus = 'REPORTED' | 'SCHEDULED' | 'IN_PROGRESS' | 'RESOLVED' | 'CANCELLED';

/** A maintenance log's priority. */
export type MaintenancePriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

/** A user reference as populated on bookings/checkouts/maintenance logs. */
export interface UserRef {
  _id: string;
  fullName: string;
  email: string;
  role?: string;
}

/** An equipment item (a Resource with type EQUIPMENT), as returned by GET /equipment. */
export interface EquipmentItem {
  _id: string;
  name: string;
  type: string;
  location?: string;
  description?: string;
  status: EquipmentStatus;
  /** Derived real-time status — reflects active checkouts/bookings on top of `status`. */
  liveStatus: EquipmentStatus;
  capacity?: number;
  tags?: string[];
  metadata?: Record<string, unknown>;
}

export type CheckoutStatus = 'ACTIVE' | 'RETURN_PENDING' | 'RETURNED' | 'OVERDUE' | 'LOST';

export interface EquipmentCheckoutInfo {
  _id: string;
  resource: string;
  createdBy: UserRef | null;
  checkedOutBy?: string;
  checkoutTime: string;
  dueTime: string;
  returnTime?: string;
  status: CheckoutStatus;
  condition?: { atCheckout?: string; atReturn?: string };
  notes?: string;
}

/** An item currently checked out to the logged-in user (their "My Equipment" view). */
export interface MyCheckout {
  checkoutId: string;
  resource: { _id: string; name: string; location?: string } | null;
  checkoutTime: string;
  dueTime: string;
  status: CheckoutStatus;
  isOverdue: boolean;
}

/** A return the borrower has marked as done, awaiting manager confirmation. */
export interface PendingEquipmentReturn {
  checkoutId: string;
  resource: { _id: string; name: string; location?: string } | null;
  createdBy: { _id: string; fullName: string; email: string } | null;
  dueTime: string;
  returnRequestedAt: string;
}

export interface MaintenanceLogEntry {
  _id: string;
  resource: string;
  description: string;
  reportedBy?: UserRef | string | null;
  reportDate: string;
  status: MaintenanceStatus;
  scheduledDate?: string;
  resolvedDate?: string;
  assignedTo?: UserRef | string | null;
  resolutionNotes?: string;
  priority?: MaintenancePriority;
}

/** GET /equipment/:id — equipment detail, including its live status and any active checkout/maintenance. */
export interface EquipmentDetail extends EquipmentItem {
  activeCheckout: EquipmentCheckoutInfo | null;
  activeMaintenance: MaintenanceLogEntry | null;
}

export interface EquipmentBooking {
  _id: string;
  resource: ResourceRef | null;
  startTime: string;
  endTime: string;
  status: BookingStatus;
  purpose?: string;
}

export interface OverdueCheckout {
  _id: string;
  resource: ResourceRef | null;
  createdBy: UserRef | null;
  dueTime: string;
  status: string;
}

export interface RequestEquipmentPayload {
  startTime: string;
  endTime: string;
  purpose: string;
}

export interface ApproveEquipmentPayload {
  dueTime?: string;
  conditionAtCheckout?: string;
  notes?: string;
}

export interface CheckinEquipmentPayload {
  conditionAtReturn?: string;
  notes?: string;
}

export interface LogMaintenancePayload {
  description: string;
  priority?: MaintenancePriority;
  scheduledDate?: string;
}

export interface EquipmentUsageRow {
  equipmentId: string;
  name: string;
  location?: string;
  totalCheckouts: number;
  avgDurationHours: number;
  overdueCount: number;
  overdueRate: number;
}

export interface EquipmentUsageReport {
  from: string;
  to: string;
  equipment: EquipmentUsageRow[];
}

/** GET /equipment — all equipment-type resources with their live status. */
export function getEquipmentList() {
  return request<EquipmentItem[]>({ method: 'GET', url: '/equipment' });
}

/** GET /equipment/:id — equipment detail (all authenticated). */
export function getEquipmentDetail(id: string) {
  return request<EquipmentDetail>({ method: 'GET', url: `/equipment/${id}` });
}

/** POST /equipment/:id/request — request a checkout. Throws ApiError (409) with `.data` as BookingConflictData on conflict. */
export function requestEquipmentCheckout(id: string, payload: RequestEquipmentPayload) {
  return request<EquipmentBooking>({ method: 'POST', url: `/equipment/${id}/request`, data: payload });
}

/** GET /equipment/bookings/me — the current user's equipment checkout requests. */
export function getMyEquipmentBookings() {
  return request<EquipmentBooking[]>({ method: 'GET', url: '/equipment/bookings/me' });
}

/** PUT /equipment/bookings/:id/approve — approve a pending request and check the item out (EQUIPMENT_MANAGER/ADMIN). */
export function approveEquipmentBooking(id: string, payload: ApproveEquipmentPayload = {}) {
  return request<{ booking: EquipmentBooking; checkout: EquipmentCheckoutInfo }>({
    method: 'PUT',
    url: `/equipment/bookings/${id}/approve`,
    data: payload,
  });
}

/** PUT /equipment/bookings/:id/reject — reject a pending checkout request with a reason (EQUIPMENT_MANAGER/ADMIN). */
export function rejectEquipmentBooking(id: string, reason: string) {
  return request<EquipmentBooking>({ method: 'PUT', url: `/equipment/bookings/${id}/reject`, data: { reason } });
}

/** PUT /equipment/checkin/:checkoutId — record the return of a checked-out item (EQUIPMENT_MANAGER/ADMIN). */
export function checkinEquipment(checkoutId: string, payload: CheckinEquipmentPayload) {
  return request<EquipmentCheckoutInfo>({ method: 'PUT', url: `/equipment/checkin/${checkoutId}`, data: payload });
}

/** GET /equipment/checkout/overdue — equipment past its due time (EQUIPMENT_MANAGER, ADMIN). */
export function getOverdueEquipmentCheckouts() {
  return request<OverdueCheckout[]>({ method: 'GET', url: '/equipment/checkout/overdue' });
}

/** POST /equipment/:id/maintenance — log a maintenance issue (EQUIPMENT_MANAGER/ADMIN). */
export function logEquipmentMaintenance(id: string, payload: LogMaintenancePayload) {
  return request<MaintenanceLogEntry>({ method: 'POST', url: `/equipment/${id}/maintenance`, data: payload });
}

/** GET /equipment/:id/maintenance — maintenance history for an item (EQUIPMENT_MANAGER/ADMIN). */
export function getEquipmentMaintenanceHistory(id: string) {
  return request<MaintenanceLogEntry[]>({ method: 'GET', url: `/equipment/${id}/maintenance` });
}

/** PUT /equipment/maintenance/:id/complete — mark a maintenance entry resolved (EQUIPMENT_MANAGER/ADMIN). */
export function completeEquipmentMaintenance(id: string, resolutionNotes?: string) {
  return request<MaintenanceLogEntry>({
    method: 'PUT',
    url: `/equipment/maintenance/${id}/complete`,
    data: { resolutionNotes },
  });
}

/** GET /equipment/reports/usage?from=&to=&format=json — usage report preview (EQUIPMENT_MANAGER/ADMIN). */
export function getEquipmentUsageReport(from: string, to: string) {
  return request<EquipmentUsageReport>({
    method: 'GET',
    url: '/equipment/reports/usage',
    params: { from, to, format: 'json' },
  });
}

/** GET /equipment/my-checkouts — equipment currently checked out to the current user. */
export function getMyEquipmentCheckouts() {
  return request<MyCheckout[]>({ method: 'GET', url: '/equipment/my-checkouts' });
}

/** POST /equipment/my-checkouts/:checkoutId/return-request — borrower marks an item as returned. */
export function requestEquipmentReturn(checkoutId: string) {
  return request<MyCheckout>({
    method: 'POST',
    url: `/equipment/my-checkouts/${checkoutId}/return-request`,
  });
}

/** GET /equipment/returns/pending — return requests awaiting manager confirmation (EQUIPMENT_MANAGER/ADMIN). */
export function getPendingEquipmentReturns() {
  return request<PendingEquipmentReturn[]>({ method: 'GET', url: '/equipment/returns/pending' });
}

/** PUT /equipment/returns/:checkoutId/deny — reject a return request with a reason (EQUIPMENT_MANAGER/ADMIN). */
export function denyEquipmentReturn(checkoutId: string, reason: string) {
  return request<EquipmentCheckoutInfo>({
    method: 'PUT',
    url: `/equipment/returns/${checkoutId}/deny`,
    data: { reason },
  });
}
