'use strict';

const {
  addBook,
  updateBook,
  softDeleteBook,
  searchBooks,
  getBookById,
  borrowBook,
  returnBook,
  getUserBooks,
  getCirculationReport,
} = require('./service');
const { sendSuccess, sendError } = require('../../utils/response');
const { logAction } = require('../../utils/auditLogger');
const { toCSV } = require('../../utils/csv');

async function createBook(req, res, next) {
  try {
    const book = await addBook(req.body);
    await logAction(req.user._id, 'BOOK_CREATED', 'Resource', book._id, { name: book.name }, req.ip);
    return sendSuccess(res, book, 'Book added to catalogue', 201);
  } catch (err) {
    return next(err);
  }
}

async function updateBookEntry(req, res, next) {
  try {
    const book = await updateBook(req.params.id, req.body);
    if (!book) return sendError(res, 'Book not found', 404);

    await logAction(req.user._id, 'BOOK_UPDATED', 'Resource', book._id, { changes: req.body }, req.ip);
    return sendSuccess(res, book, 'Book updated');
  } catch (err) {
    return next(err);
  }
}

async function deleteBook(req, res, next) {
  try {
    const book = await softDeleteBook(req.params.id);
    if (!book) return sendError(res, 'Book not found', 404);

    await logAction(req.user._id, 'BOOK_RETIRED', 'Resource', book._id, { name: book.name }, req.ip);
    return sendSuccess(res, null, 'Book removed from catalogue');
  } catch (err) {
    return next(err);
  }
}

async function searchBooksList(req, res, next) {
  try {
    const { search, category, status, page, limit } = req.query;
    const result = await searchBooks({ search, category, status, page, limit });
    return sendSuccess(res, result.books, 'Books found', 200, result.pagination);
  } catch (err) {
    return next(err);
  }
}

async function getBookDetails(req, res, next) {
  try {
    const book = await getBookById(req.params.id);
    if (!book) return sendError(res, 'Book not found', 404);
    return sendSuccess(res, book);
  } catch (err) {
    return next(err);
  }
}

async function borrowBookController(req, res, next) {
  try {
    const { bookId, conditionAtCheckout } = req.body;
    if (!bookId) return sendError(res, 'bookId is required', 400);

    const transaction = await borrowBook(req.user._id, bookId, null);

    if (conditionAtCheckout) {
      transaction.conditionAtCheckout = conditionAtCheckout;
      await transaction.save();
    }

    await logAction(req.user._id, 'BOOK_BORROWED', 'LibraryTransaction', transaction._id, { bookId }, req.ip);
    return sendSuccess(res, transaction, 'Book borrowed successfully', 201);
  } catch (err) {
    return next(err);
  }
}

async function returnBookController(req, res, next) {
  try {
    const transaction = await returnBook(
      req.params.transactionId,
      req.body.conditionAtReturn,
      req.user._id
    );

    await logAction(req.user._id, 'BOOK_RETURNED', 'LibraryTransaction', transaction._id, { conditionAtReturn: req.body.conditionAtReturn }, req.ip);
    return sendSuccess(res, transaction, 'Book returned successfully');
  } catch (err) {
    return next(err);
  }
}

async function getMyBooks(req, res, next) {
  try {
    const books = await getUserBooks(req.user._id);
    return sendSuccess(res, books, 'Your borrowed books');
  } catch (err) {
    return next(err);
  }
}

async function getCirculationStats(req, res, next) {
  try {
    const { from, to } = req.query;
    const format = (req.query.format || 'json').toLowerCase();

    if (!from || !to) {
      return sendError(res, 'from and to query parameters required', 400);
    }

    if (!['json', 'csv', 'pdf', 'excel'].includes(format)) {
      return sendError(res, 'format must be one of: json, csv, pdf, excel', 400);
    }

    if (format === 'pdf' || format === 'excel') {
      return sendError(res, `Report format '${format}' is not yet implemented`, 501);
    }

    const { summary, transactions } = await getCirculationReport({ from, to });

    if (format === 'csv') {
      const csv = toCSV(transactions, [
        { label: 'Transaction ID', value: (t) => t._id },
        { label: 'Book', value: (t) => t.book?.name || '' },
        { label: 'Borrower', value: (t) => t.user?.fullName || '' },
        { label: 'Borrower Email', value: (t) => t.user?.email || '' },
        { label: 'Checkout Date', value: (t) => t.checkoutDate?.toISOString() || '' },
        { label: 'Due Date', value: (t) => t.dueDate?.toISOString() || '' },
        { label: 'Return Date', value: (t) => t.returnDate?.toISOString() || '' },
        { label: 'Status', value: (t) => t.status },
      ]);

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="circulation-report-${from}-to-${to}.csv"`);
      return res.status(200).send(csv);
    }

    return sendSuccess(res, { summary, transactions }, 'Circulation report generated');
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createBook,
  updateBookEntry,
  deleteBook,
  searchBooksList,
  getBookDetails,
  borrowBookController,
  returnBookController,
  getMyBooks,
  getCirculationStats,
};