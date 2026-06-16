/**
 * Roles supported by the backend.
 */
export type Role =
  | 'STUDENT'
  | 'FACULTY'
  | 'STAFF'
  | 'ADMIN'
  | 'LIBRARIAN'
  | 'LAB_MANAGER'
  | 'EQUIPMENT_MANAGER'
  | 'BUS_MANAGER';

/**
 * Pagination metadata returned alongside list endpoints.
 */
export interface PageMeta {
  total: number;
  page: number;
  limit: number;
  pages: number;
}

/**
 * Shape of the error object inside the envelope.
 */
export interface ApiErrorShape {
  message: string;
  details?: unknown;
}

/**
 * Envelope wrapping every backend response.
 */
export interface ApiEnvelope<T> {
  success: boolean;
  data: T | null;
  error: ApiErrorShape | null;
  message?: string;
  meta?: PageMeta;
}

/**
 * Authenticated user returned by /auth/login and stored in the session.
 */
export interface AuthUser {
  userId: string;
  fullName: string;
  email: string;
  role: Role;
}

/** Lifecycle states for a resource booking. */
export type BookingStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED' | 'REJECTED' | 'DELAYED';

/** Minimal populated resource reference attached to a booking. */
export interface ResourceRef {
  _id: string;
  name: string;
  type: string;
  location?: string;
  capacity?: number;
}

/**
 * Error thrown by the API client for any non-success envelope or network failure.
 * Carries the backend message plus optional details for debugging.
 */
export class ApiError extends Error {
  details?: unknown;
  status?: number;
  /** The envelope's top-level `data` field, if the backend attached extra payload to an error (e.g. 409 conflicts). */
  data?: unknown;

  constructor(message: string, status?: number, details?: unknown, data?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
    this.data = data;
  }
}
