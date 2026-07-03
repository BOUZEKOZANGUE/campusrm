'use strict';

const express = require('express');
const router = express.Router();

const {
  createBook,
  updateBookEntry,
  deleteBook,
  searchBooksList,
  getBookDetails,
  borrowBookController,
  requestBorrowController,
  approveBorrowController,
  rejectBorrowController,
  getMyBookRequestsController,
  returnBookController,
  getMyBooks,
  getCirculationStats,
} = require('./controller');

const { authenticate, authorize } = require('../shared');

/* ── Book catalogue (librarian only — ADMIN has view-only access to the library) ── */
router.post('/books', authenticate, authorize('LIBRARIAN'), createBook);
router.put('/books/:id', authenticate, authorize('LIBRARIAN'), updateBookEntry);
router.delete('/books/:id', authenticate, authorize('LIBRARIAN'), deleteBook);

/* ── Search & availability (all authenticated users) ────────────────────────── */
router.get('/books', authenticate, searchBooksList);
router.get('/books/:id', authenticate, getBookDetails);

/* ── Borrow request & approval flow (librarian reviews before handover) ─────── */
router.post('/books/:id/request', authenticate, (req, res, next) => {
  req.body.bookId = req.params.id;
  return requestBorrowController(req, res, next);
});
router.get('/requests/me', authenticate, getMyBookRequestsController);
router.put('/requests/:id/approve', authenticate, authorize('LIBRARIAN'), approveBorrowController);
router.put('/requests/:id/reject', authenticate, authorize('LIBRARIAN'), rejectBorrowController);

/* ── Borrowing & returns (staff-assisted immediate walk-in checkout) ─────────── */
router.post('/borrow', authenticate, authorize('LIBRARIAN'), borrowBookController);
router.put('/return/:transactionId', authenticate, authorize('LIBRARIAN'), returnBookController);

/* ── User's borrowed books ────────────────────────────────────────────────────── */
router.get('/my-books', authenticate, getMyBooks);

/* ── Reporting (view-only — ADMIN keeps read access) ─────────────────────────── */
router.get('/reports/circulation', authenticate, authorize('LIBRARIAN', 'ADMIN'), getCirculationStats);

module.exports = router;