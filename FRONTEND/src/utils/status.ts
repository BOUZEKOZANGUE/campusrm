import type { BadgeColor } from '@/components/ui/Badge';

/** Badge color for a Booking.status value. */
export const BOOKING_STATUS_COLOR: Record<string, BadgeColor> = {
  PENDING: 'yellow',
  CONFIRMED: 'green',
  COMPLETED: 'blue',
  CANCELLED: 'gray',
  REJECTED: 'red',
  DELAYED: 'yellow',
};

/** Badge color for a Resource.status value. */
export const RESOURCE_STATUS_COLOR: Record<string, BadgeColor> = {
  AVAILABLE: 'green',
  BOOKED: 'yellow',
  CHECKED_OUT: 'blue',
  MAINTENANCE: 'red',
  RETIRED: 'gray',
};

/** Badge color for a LibraryTransaction.status value. */
export const LIBRARY_TRANSACTION_STATUS_COLOR: Record<string, BadgeColor> = {
  ACTIVE: 'blue',
  RETURNED: 'green',
  OVERDUE: 'red',
};

/** Human-readable labels for a library book's Resource.status value. */
export const BOOK_STATUS_LABEL: Record<string, string> = {
  AVAILABLE: 'Available',
  BOOKED: 'Borrowed',
  CHECKED_OUT: 'Checked out',
  MAINTENANCE: 'Under repair',
  RETIRED: 'Lost',
};

/** Badge color for a MaintenanceLog.status value. */
export const MAINTENANCE_STATUS_COLOR: Record<string, BadgeColor> = {
  REPORTED: 'yellow',
  SCHEDULED: 'blue',
  IN_PROGRESS: 'blue',
  RESOLVED: 'green',
  CANCELLED: 'gray',
};

/** Badge color for a MaintenanceLog.priority value. */
export const MAINTENANCE_PRIORITY_COLOR: Record<string, BadgeColor> = {
  LOW: 'gray',
  MEDIUM: 'blue',
  HIGH: 'yellow',
  CRITICAL: 'red',
};

/** Returns whether an ISO timestamp falls on today's date (local time). */
export function isToday(iso: string): boolean {
  const date = new Date(iso);
  const now = new Date();
  return date.toDateString() === now.toDateString();
}
