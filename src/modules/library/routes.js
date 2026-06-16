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
  returnBookController,
  getMyBooks,
  getCirculationStats,
} = require('./controller');

const { authenticate, authorize } = require('../shared');

/* ── Book catalogue (librarian only) ────────────────────────────────────────── */
router.post('/books', authenticate, authorize('LIBRARIAN', 'ADMIN'), createBook);
router.put('/books/:id', authenticate, authorize('LIBRARIAN', 'ADMIN'), updateBookEntry);
router.delete('/books/:id', authenticate, authorize('LIBRARIAN', 'ADMIN'), deleteBook);

/* ── Search & availability (all authenticated users) ────────────────────────── */
router.get('/books', authenticate, searchBooksList);
router.get('/books/:id', authenticate, getBookDetails);

/* ── Borrowing & returns ────────────────────────────────────────────────────── */
router.post('/borrow', authenticate, borrowBookController);
router.put('/return/:transactionId', authenticate, authorize('LIBRARIAN', 'ADMIN'), returnBookController);

/* ── User's borrowed books ────────────────────────────────────────────────────── */
router.get('/my-books', authenticate, getMyBooks);

/* ── Reporting ──────────────────────────────────────────────────────────────── */
router.get('/reports/circulation', authenticate, authorize('LIBRARIAN', 'ADMIN'), getCirculationStats);

module.exports = router;