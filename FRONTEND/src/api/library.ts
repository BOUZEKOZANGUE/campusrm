import { request } from '@/api/client';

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

export interface BorrowedBook {
  transactionId: string;
  book: { _id: string; name: string; location?: string; metadata?: Record<string, unknown> } | null;
  checkoutDate: string;
  dueDate: string;
  status: string;
  isOverdue: boolean;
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

/** POST /library/borrow — borrow a book (STUDENT/FACULTY/STAFF). */
export function borrowBook(bookId: string, conditionAtCheckout?: string) {
  return request<{ _id: string }>({ method: 'POST', url: '/library/borrow', data: { bookId, conditionAtCheckout } });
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
