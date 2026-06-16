import { request } from '@/api/client';
import type { BookingStatus, ResourceRef } from '@/types/api';
import type { UserRef } from '@/api/equipment';

/** A pending booking awaiting a resource manager's approval. */
export interface PendingApproval {
  _id: string;
  resource: ResourceRef | null;
  createdBy: UserRef | null;
  startTime: string;
  endTime: string;
  status: BookingStatus;
  purpose?: string;
}

/** TODO: backend endpoint not implemented yet. Intended path: GET /manager/approvals/pending */
export function getPendingApprovals() {
  return request<PendingApproval[]>({ method: 'GET', url: '/manager/approvals/pending' });
}
