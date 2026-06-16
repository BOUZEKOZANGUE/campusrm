import type { Role } from '@/types/api';

/** Maps each role to the path of its dashboard/home screen. STAFF shares the faculty home. */
export const ROLE_HOME: Record<Role, string> = {
  STUDENT: '/dashboard/student',
  FACULTY: '/dashboard/faculty',
  STAFF: '/dashboard/faculty',
  ADMIN: '/dashboard/admin',
  LIBRARIAN: '/dashboard/library',
  LAB_MANAGER: '/dashboard/lab-manager',
  EQUIPMENT_MANAGER: '/dashboard/equipment-manager',
  BUS_MANAGER: '/dashboard/bus-manager',
};

/** Human-readable labels for role badges. */
export const ROLE_LABELS: Record<Role, string> = {
  STUDENT: 'Student',
  FACULTY: 'Faculty',
  STAFF: 'Staff',
  ADMIN: 'Administrator',
  LIBRARIAN: 'Librarian',
  LAB_MANAGER: 'Lab Manager',
  EQUIPMENT_MANAGER: 'Equipment Manager',
  BUS_MANAGER: 'Bus Manager',
};
