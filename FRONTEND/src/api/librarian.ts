import { request } from '@/api/client';

export interface LibrarianStats {
  totalBooks: number;
  borrowedBooks: number;
  overdueBooks: number;
  newRequests: number;
}

export interface OverdueLoan {
  transactionId: string;
  book: { _id: string; name: string } | null;
  borrower: { _id: string; fullName: string; email: string } | null;
  dueDate: string;
}

/** TODO: backend endpoint not implemented yet. Intended path: GET /library/reports/summary */
export function getLibrarianStats() {
  return request<LibrarianStats>({ method: 'GET', url: '/library/reports/summary' });
}

/** TODO: backend endpoint not implemented yet. Intended path: GET /library/loans/overdue */
export function getOverdueLoans() {
  return request<OverdueLoan[]>({ method: 'GET', url: '/library/loans/overdue' });
}
