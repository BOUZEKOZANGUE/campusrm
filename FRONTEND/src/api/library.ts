import { request } from '@/api/client';
import type { BookingStatus, ResourceRef } from '@/types/api';

/** Resource.status values applicable to library books. */
export type BookStatus = 'AVAILABLE' | 'BOOKED' | 'CHECKED_OUT' | 'MAINTENANCE' | 'RETIRED';

export interface BookMetadata {
  author?: string;
  isbn?: string;
  category?: string;
}

/** A library book (stored as a Resource with type 'OTHER'). */
export interface Book {
  _id: string;
  name: string;
  location?: string;
  description?: string;
  status: BookStatus;
  totalCopies?: number;
  availableCopies?: number;
  tags?: string[];
  metadata?: BookMetadata;
  createdAt?: string;
  updatedAt?: string;
}

/** Book detail, including the count of currently active/overdue borrows. */
export interface BookDetail extends Book {
  activeBorrows: number;
}

export interface BookSearchParams {
  page?: number;
  limit?: number;
  search?: string;
  category?: string;
  status?: string;
}

/** Payload for creating/updating a book via the catalogue management screens. */
export interface BookPayload {
  title: string;
  author?: string;
  isbn?: string;
  category?: string;
  totalCopies?: number;
  availableCopies?: number;
  location?: string;
  description?: string;
}

export type LoanStatus = 'ACTIVE' | 'OVERDUE' | 'RETURN_PENDING' | 'RETURNED';

export interface BorrowedBook {
  transactionId: string;
  book: { _id: string; name: string; location?: string; metadata?: Record<string, unknown> } | null;
  checkoutDate: string;
  dueDate: string;
  status: LoanStatus;
  isOverdue: boolean;
}

/** A return the borrower has marked as done, awaiting librarian confirmation. */
export interface PendingReturn {
  transactionId: string;
  book: { _id: string; name: string; location?: string } | null;
  user: { _id: string; fullName: string; email: string } | null;
  dueDate: string;
  returnRequestedAt: string;
}

export interface CirculationTransaction {
  _id: string;
  book: { name: string; metadata?: BookMetadata } | null;
  user: { fullName: string; email: string; role: string } | null;
  checkoutDate: string;
  dueDate: string;
  returnDate?: string;
  status: string;
}

export interface CirculationSummary {
  totalBorrows: number;
  returns: number;
  overdue: number;
  active: number;
}

export interface CirculationReport {
  summary: CirculationSummary;
  transactions: CirculationTransaction[];
}

/** GET /library/books — search + paginate the catalogue. */
export function getBooks(params: BookSearchParams) {
  return request<Book[]>({ method: 'GET', url: '/library/books', params });
}

/** GET /library/books/:id — book detail with availability. */
export function getBook(id: string) {
  return request<BookDetail>({ method: 'GET', url: `/library/books/${id}` });
}

/** POST /library/books — add a book to the catalogue (LIBRARIAN/ADMIN). */
export function createBook(payload: BookPayload) {
  return request<Book>({ method: 'POST', url: '/library/books', data: payload });
}

/** PUT /library/books/:id — update a book's catalogue entry (LIBRARIAN/ADMIN). */
export function updateBook(id: string, payload: Partial<BookPayload>) {
  return request<Book>({ method: 'PUT', url: `/library/books/${id}`, data: payload });
}

/** DELETE /library/books/:id — soft-delete (retire) a book (LIBRARIAN/ADMIN). */
export function deleteBook(id: string) {
  return request<null>({ method: 'DELETE', url: `/library/books/${id}` });
}

/** POST /library/borrow — immediate walk-in checkout (LIBRARIAN/ADMIN only). */
export function borrowBook(bookId: string, conditionAtCheckout?: string, dueDate?: string) {
  return request<{ _id: string }>({
    method: 'POST',
    url: '/library/borrow',
    data: { bookId, conditionAtCheckout, dueDate },
  });
}

/** A book borrow request awaiting (or having received) librarian review. */
export interface BookRequest {
  _id: string;
  resource: ResourceRef | null;
  createdBy?: { _id: string; fullName: string; email: string; role?: string } | null;
  startTime: string;
  endTime: string;
  status: BookingStatus;
  purpose?: string;
  notes?: string;
}

/** Payload for requesting to borrow a book — the essential questions the librarian reviews. */
export interface RequestBorrowPayload {
  /** The date the requester plans to come collect the book. */
  pickupDate: string;
  /** The last date the requester can still come collect it before the request lapses. */
  pickupDeadline: string;
  /** Why the requester needs this book. */
  purpose: string;
}

/** POST /library/books/:id/request — submit a borrow request for librarian review. */
export function requestBorrowBook(bookId: string, payload: RequestBorrowPayload) {
  return request<BookRequest>({ method: 'POST', url: `/library/books/${bookId}/request`, data: payload });
}

/** GET /library/requests/me — the current user's book borrow requests. */
export function getMyBookRequests() {
  return request<BookRequest[]>({ method: 'GET', url: '/library/requests/me' });
}

/** PUT /library/requests/:id/approve — approve a pending borrow request and check the book out (LIBRARIAN/ADMIN). */
export function approveBorrowRequest(id: string, dueDate?: string) {
  return request<{ booking: BookRequest; transaction: { _id: string } }>({
    method: 'PUT',
    url: `/library/requests/${id}/approve`,
    data: { dueDate },
  });
}

/** PUT /library/requests/:id/reject — reject a pending borrow request with a reason (LIBRARIAN/ADMIN). */
export function rejectBorrowRequest(id: string, reason: string) {
  return request<BookRequest>({ method: 'PUT', url: `/library/requests/${id}/reject`, data: { reason } });
}

/** PUT /library/return/:transactionId — process a return (LIBRARIAN/ADMIN). */
export function returnBook(transactionId: string, conditionAtReturn?: string) {
  return request<{ _id: string }>({
    method: 'PUT',
    url: `/library/return/${transactionId}`,
    data: { conditionAtReturn },
  });
}

/** GET /library/my-books — books currently borrowed by the current user. */
export function getMyBorrowedBooks() {
  return request<BorrowedBook[]>({ method: 'GET', url: '/library/my-books' });
}

/** GET /library/reports/circulation?from=&to=&format=json — circulation report preview. */
export function getCirculationReport(from: string, to: string) {
  return request<CirculationReport>({
    method: 'GET',
    url: '/library/reports/circulation',
    params: { from, to, format: 'json' },
  });
}

/** POST /library/my-books/:transactionId/return-request — borrower marks a book as returned. */
export function requestReturn(transactionId: string) {
  return request<BorrowedBook>({
    method: 'POST',
    url: `/library/my-books/${transactionId}/return-request`,
  });
}

/** GET /library/returns/pending — return requests awaiting librarian confirmation (LIBRARIAN/ADMIN). */
export function getPendingReturns() {
  return request<PendingReturn[]>({ method: 'GET', url: '/library/returns/pending' });
}

/** PUT /library/returns/:transactionId/deny — reject a return request with a reason (LIBRARIAN/ADMIN). */
export function denyReturn(transactionId: string, reason: string) {
  return request<BorrowedBook>({
    method: 'PUT',
    url: `/library/returns/${transactionId}/deny`,
    data: { reason },
  });
}
