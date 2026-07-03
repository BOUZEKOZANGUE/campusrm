import { request } from '@/api/client';
import type { SuggestedSlot } from '@/api/labs';

export type { SuggestedSlot };

/** Resource.status values applicable to buses. */
export type BusStatus = 'AVAILABLE' | 'BOOKED' | 'CHECKED_OUT' | 'MAINTENANCE' | 'RETIRED';

/** Lifecycle states for a scheduled trip (a Booking with a route). */
export type TripStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED' | 'REJECTED' | 'DELAYED';

/** A maintenance log's lifecycle status. */
export type MaintenanceStatus = 'REPORTED' | 'SCHEDULED' | 'IN_PROGRESS' | 'RESOLVED' | 'CANCELLED';

/** A maintenance log's priority. */
export type MaintenancePriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

/** A bus (a Resource with type BUS), as returned by GET /bus/buses. */
export interface Bus {
  _id: string;
  name: string;
  type: string;
  location?: string;
  description?: string;
  status: BusStatus;
  capacity?: number;
  tags?: string[];
}

export interface BusPayload {
  name: string;
  capacity: number;
  location?: string;
  description?: string;
}

/** A bus route, as returned by GET /bus/routes. */
export interface RouteItem {
  _id: string;
  name: string;
  origin: string;
  destination: string;
  stops?: string[];
  schedule?: string[];
  isActive: boolean;
}

export interface RoutePayload {
  name: string;
  origin: string;
  destination: string;
  stops?: string[];
  schedule?: string[];
}

/** Minimal bus reference as populated on trips/availability/bookings. */
export interface BusRef {
  _id: string;
  name: string;
  capacity?: number;
  status?: string;
}

/** Minimal route reference as populated on trips/bookings. */
export interface RouteRef {
  _id: string;
  name: string;
  origin: string;
  destination: string;
}

/** A scheduled trip (a Booking linking a bus + route), as returned by GET /bus/trips. */
export interface Trip {
  _id: string;
  resource: BusRef | null;
  route: RouteRef | null;
  startTime: string;
  endTime: string;
  status: TripStatus;
  purpose?: string;
  notes?: string;
  tripStartedAt?: string | null;
  tripCompletedAt?: string | null;
}

export interface TripPayload {
  busId: string;
  routeId: string;
  date: string;
  departureTime: string;
  arrivalTime: string;
  override?: boolean;
  justification?: string;
}

/** Existing bookings/maintenance windows that overlap the requested trip slot. */
export interface TripConflicts {
  bookings: { startTime: string; endTime: string; status: string; purpose?: string }[];
  maintenance: { scheduledDate?: string; resolvedDate?: string; status: string; issue?: string }[];
}

/** Extra `data` payload attached to a 409 response from POST /bus/trips. */
export interface TripConflictData {
  conflicts: TripConflicts;
  suggestedAlternatives: SuggestedSlot[];
}

/** A row from GET /bus/availability — a trip plus its remaining seats. */
export interface AvailabilityRow {
  tripId: string;
  bus: BusRef | null;
  route: RouteRef | null;
  startTime: string;
  endTime: string;
  status: TripStatus;
  capacity: number;
  seatsBooked: number;
  seatsAvailable: number;
}

export interface ReserveSeatPayload {
  tripId: string;
  seatNo?: number;
}

/** A trip reference as populated on a passenger's seat booking. */
export interface SeatBookingTrip {
  _id: string;
  resource: BusRef | null;
  startTime: string;
  endTime: string;
  status: TripStatus;
}

/** A passenger's seat reservation, as returned by POST /bus/bookings and GET /bus/bookings/user/:id. */
export interface SeatBooking {
  _id: string;
  trip: SeatBookingTrip | null;
  route: RouteRef | null;
  user: string;
  seatNo?: number;
  status: 'CONFIRMED' | 'CANCELLED' | 'COMPLETED';
  createdAt?: string;
}

export type TripStatusUpdate = 'DELAYED' | 'CANCELLED' | 'CONFIRMED' | 'COMPLETED';

export interface TripStatusPayload {
  status: TripStatusUpdate;
  reason?: string;
}

export interface TripLogPayload {
  odometerStart: number;
  odometerEnd?: number;
  purpose?: string;
  departedAt?: string;
  returnedAt?: string;
}

/** A recorded trip log, as returned by POST /bus/trips/:id/log. */
export interface TripLogEntry {
  _id: string;
  trip: string;
  bus: string;
  route: string;
  odometerStart: number;
  odometerEnd?: number;
  purpose?: string;
  departedAt?: string;
  returnedAt?: string;
}

export interface BusMaintenancePayload {
  type?: string;
  description?: string;
  scheduledDate: string;
  priority?: MaintenancePriority;
  assignedTo?: string;
  notes?: string;
}

/** A maintenance log entry for a bus, as returned by POST /bus/buses/:id/maintenance and PUT /bus/maintenance/:id/complete. */
export interface BusMaintenanceLog {
  _id: string;
  resource: string;
  description: string;
  status: MaintenanceStatus;
  scheduledDate?: string;
  resolvedDate?: string;
  priority?: MaintenancePriority;
  resolutionNotes?: string;
}

export interface OccupancyRow {
  busId: string;
  name: string;
  capacity?: number;
  status: string;
  trips: number;
  seatsBooked: number;
  occupancyPercent: number;
  kmTravelled: number;
}

/** GET /bus/reports/occupancy — per-bus occupancy and utilisation over [from, to]. */
export interface OccupancyReport {
  from: string;
  to: string;
  buses: OccupancyRow[];
}

/* ── Seat availability & reservations (all authenticated) ──────────────── */

/** GET /bus/availability?routeId=&date= — real-time seat availability for trips on a route/date. */
export function getAvailability(routeId: string, date: string) {
  return request<AvailabilityRow[]>({ method: 'GET', url: '/bus/availability', params: { routeId, date } });
}

/** POST /bus/bookings — reserve a seat. Throws ApiError (409) when the trip is full or the seat is taken. */
export function reserveSeat(payload: ReserveSeatPayload) {
  return request<SeatBooking>({ method: 'POST', url: '/bus/bookings', data: payload });
}

/** DELETE /bus/bookings/:id — cancel a seat reservation (owner or admin, >= 2h before departure). */
export function cancelBusBooking(id: string) {
  return request<SeatBooking>({ method: 'DELETE', url: `/bus/bookings/${id}` });
}

/** GET /bus/bookings/user/:id — a user's bus booking history (self or admin/manager). */
export function getUserBusBookings(userId: string) {
  return request<SeatBooking[]>({ method: 'GET', url: `/bus/bookings/user/${userId}` });
}

/* ── Fleet management (BUS_MANAGER / ADMIN for writes; GET is all authenticated) ── */

/** GET /bus/buses — the bus fleet. */
export function getBuses() {
  return request<Bus[]>({ method: 'GET', url: '/bus/buses' });
}

/** POST /bus/buses — add a bus to the fleet (BUS_MANAGER/ADMIN). */
export function createBus(payload: BusPayload) {
  return request<Bus>({ method: 'POST', url: '/bus/buses', data: payload });
}

/** PUT /bus/buses/:id — update a bus (BUS_MANAGER/ADMIN). */
export function updateBus(id: string, payload: Partial<BusPayload>) {
  return request<Bus>({ method: 'PUT', url: `/bus/buses/${id}`, data: payload });
}

/** DELETE /bus/buses/:id — retire a bus (BUS_MANAGER/ADMIN). */
export function removeBus(id: string) {
  return request<Bus>({ method: 'DELETE', url: `/bus/buses/${id}` });
}

/** POST /bus/buses/:id/maintenance — schedule maintenance for a bus (BUS_MANAGER/ADMIN). Excludes the bus from booking while open. */
export function scheduleBusMaintenance(busId: string, payload: BusMaintenancePayload) {
  return request<BusMaintenanceLog>({ method: 'POST', url: `/bus/buses/${busId}/maintenance`, data: payload });
}

/** PUT /bus/maintenance/:id/complete — mark a maintenance entry resolved (BUS_MANAGER/ADMIN). */
export function completeBusMaintenance(maintenanceId: string, resolutionNotes?: string) {
  return request<BusMaintenanceLog>({
    method: 'PUT',
    url: `/bus/maintenance/${maintenanceId}/complete`,
    data: { resolutionNotes },
  });
}

/* ── Route management (BUS_MANAGER / ADMIN for writes; GET is all authenticated) ── */

/** GET /bus/routes — active bus routes. */
export function getRoutes() {
  return request<RouteItem[]>({ method: 'GET', url: '/bus/routes' });
}

/** POST /bus/routes — create a route (BUS_MANAGER/ADMIN). */
export function createRoute(payload: RoutePayload) {
  return request<RouteItem>({ method: 'POST', url: '/bus/routes', data: payload });
}

/** PUT /bus/routes/:id — update a route (BUS_MANAGER/ADMIN). */
export function updateRoute(id: string, payload: Partial<RoutePayload>) {
  return request<RouteItem>({ method: 'PUT', url: `/bus/routes/${id}`, data: payload });
}

/** DELETE /bus/routes/:id — retire a route (BUS_MANAGER/ADMIN). */
export function removeRoute(id: string) {
  return request<RouteItem>({ method: 'DELETE', url: `/bus/routes/${id}` });
}

/* ── Trip scheduling, status & logging (BUS_MANAGER / ADMIN) ────────────── */

/** POST /bus/trips — schedule a trip. Throws ApiError (409) with `.data` as TripConflictData on conflict. */
export function createTrip(payload: TripPayload) {
  return request<Trip>({ method: 'POST', url: '/bus/trips', data: payload });
}

/** GET /bus/trips?routeId=&date= — list scheduled trips, optionally filtered. */
export function getTrips(params?: { routeId?: string; date?: string }) {
  return request<Trip[]>({ method: 'GET', url: '/bus/trips', params });
}

/** PUT /bus/trips/:id/status — mark a trip delayed/cancelled/confirmed/completed (notifies passengers). */
export function updateTripStatus(id: string, payload: TripStatusPayload) {
  return request<Trip>({ method: 'PUT', url: `/bus/trips/${id}/status`, data: payload });
}

/** POST /bus/trips/:id/log — record driver, odometer readings and purpose for an executed trip. */
export function logTrip(id: string, payload: TripLogPayload) {
  return request<TripLogEntry>({ method: 'POST', url: `/bus/trips/${id}/log`, data: payload });
}

/* ── Occupancy & utilisation reporting (BUS_MANAGER / ADMIN) ────────────── */

/** GET /bus/reports/occupancy?from=&to=&format=json — occupancy report preview. */
export function getOccupancyReport(from: string, to: string) {
  return request<OccupancyReport>({
    method: 'GET',
    url: '/bus/reports/occupancy',
    params: { from, to, format: 'json' },
  });
}
