'use strict';

const Resource = require('../../models/Resource');
const LibraryTransaction = require('../../models/LibraryTransaction');
const User = require('../../models/User');

const BORROW_LIMITS = {
  STUDENT: 5,
  FACULTY: 10,
  STAFF: 5,
  LIBRARIAN: 0,
  LAB_MANAGER: 0,
  EQUIPMENT_MANAGER: 0,
  BUS_MANAGER: 0,
  ADMIN: 0,
};

const ACTIVE_STATUSES = ['ACTIVE', 'OVERDUE'];

function httpError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

async function addBook(data) {
  const { title, author, isbn, category, totalCopies, availableCopies, location, description } = data;

  if (!title) {
    throw httpError('title is required', 400);
  }

  const total = totalCopies !== undefined ? parseInt(totalCopies, 10) : 1;
  const available = availableCopies !== undefined ? parseInt(availableCopies, 10) : total;

  const book = await Resource.create({
    name: title,
    type: 'OTHER',
    location,
    description,
    status: available > 0 ? 'AVAILABLE' : 'BOOKED',
    totalCopies: total,
    availableCopies: Math.min(available, total),
    tags: [category, author, isbn].filter(Boolean),
    metadata: { author, isbn, category },
  });
  return book;
}

async function updateBook(bookId, data) {
  const book = await Resource.findOne({ _id: bookId, type: 'OTHER' });
  if (!book) return null;

  const { title, author, isbn, category, totalCopies, availableCopies, location, description } = data;

  const meta = book.metadata || {};
  const newMeta = {
    author: author !== undefined ? author : meta.author,
    isbn: isbn !== undefined ? isbn : meta.isbn,
    category: category !== undefined ? category : meta.category,
  };

  if (title !== undefined) book.name = title;
  if (location !== undefined) book.location = location;
  if (description !== undefined) book.description = description;
  if (totalCopies !== undefined) book.totalCopies = parseInt(totalCopies, 10);
  if (availableCopies !== undefined) book.availableCopies = parseInt(availableCopies, 10);

  book.metadata = newMeta;
  book.tags = [newMeta.category, newMeta.author, newMeta.isbn].filter(Boolean);

  await book.validate();
  await book.save();
  return book;
}

async function softDeleteBook(bookId) {
  const book = await Resource.findOneAndUpdate(
    { _id: bookId, type: 'OTHER' },
    { status: 'RETIRED' },
    { new: true }
  );
  return book;
}

async function searchBooks({ search, category, status, page = 1, limit = 20 }) {
  const query = { type: 'OTHER' };

  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { 'metadata.author': { $regex: search, $options: 'i' } },
      { 'metadata.isbn': { $regex: search, $options: 'i' } },
    ];
  }

  if (category) {
    query['metadata.category'] = category;
  }

  if (status) {
    query.status = status;
  } else {
    /* Hide soft-deleted books from default search results */
    query.status = { $ne: 'RETIRED' };
  }

  const pageNum = parseInt(page, 10) || 1;
  const limitNum = parseInt(limit, 10) || 20;
  const skip = (pageNum - 1) * limitNum;

  const [books, total] = await Promise.all([
    Resource.find(query).skip(skip).limit(limitNum).lean(),
    Resource.countDocuments(query),
  ]);

  return {
    books,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      pages: Math.ceil(total / limitNum),
    },
  };
}

async function getBookById(bookId) {
  const book = await Resource.findOne({ _id: bookId, type: 'OTHER' }).lean();
  if (!book) return null;

  const activeBorrows = await LibraryTransaction.countDocuments({
    book: bookId,
    status: { $in: ACTIVE_STATUSES },
  });

  return {
    ...book,
    activeBorrows,
  };
}

async function borrowBook(userId, bookId, processedBy = null) {
  const book = await Resource.findOne({ _id: bookId, type: 'OTHER' });
  if (!book) throw httpError('Book not found', 404);
  if (book.status === 'RETIRED') throw httpError('Book is retired', 400);
  if ((book.availableCopies || 0) <= 0) throw httpError('No copies available', 409);

  const borrower = await User.findById(userId);
  if (!borrower) throw httpError('User not found', 404);

  const limit = BORROW_LIMITS[borrower.role] || 0;
  if (limit > 0) {
    const userActiveBorrows = await LibraryTransaction.countDocuments({
      user: userId,
      status: { $in: ACTIVE_STATUSES },
    });
    if (userActiveBorrows >= limit) {
      throw httpError(`Borrow limit reached (${limit} items)`, 400);
    }
  }

  const dueDate = new Date();
  dueDate.setDate(dueDate.getDate() + 14); // 14-day default loan period

  const transaction = await LibraryTransaction.create({
    user: userId,
    book: bookId,
    dueDate,
    processedBy,
  });

  book.availableCopies = Math.max(0, (book.availableCopies || 0) - 1);
  if (book.availableCopies === 0 && book.status === 'AVAILABLE') {
    book.status = 'BOOKED';
  }
  await book.save();

  return transaction;
}

async function returnBook(transactionId, conditionAtReturn, processedBy) {
  const transaction = await LibraryTransaction.findById(transactionId);
  if (!transaction) throw httpError('Transaction not found', 404);
  if (transaction.status === 'RETURNED') throw httpError('Book already returned', 400);

  transaction.status = 'RETURNED';
  transaction.returnDate = new Date();
  transaction.conditionAtReturn = conditionAtReturn;
  if (processedBy) transaction.processedBy = processedBy;
  await transaction.save();

  const book = await Resource.findById(transaction.book);
  if (book) {
    const total = book.totalCopies || 1;
    book.availableCopies = Math.min(total, (book.availableCopies || 0) + 1);
    if (book.status === 'BOOKED' && book.availableCopies > 0) {
      book.status = 'AVAILABLE';
    }
    await book.save();
  }

  return transaction;
}

async function getUserBooks(userId) {
  const transactions = await LibraryTransaction.find({
    user: userId,
    status: { $in: ACTIVE_STATUSES },
  })
    .populate('book', 'name location metadata')
    .sort({ dueDate: 1 });

  return transactions.map((t) => ({
    transactionId: t._id,
    book: t.book,
    checkoutDate: t.checkoutDate,
    dueDate: t.dueDate,
    status: t.status,
    isOverdue: t.isOverdue(),
  }));
}

/**
 * Marks ACTIVE transactions past their dueDate as OVERDUE, then suspends
 * (isActive = false) any user whose total OVERDUE count meets/exceeds threshold.
 */
async function processOverdueTransactions(threshold = 3) {
  const newlyOverdue = await LibraryTransaction.find({
    status: 'ACTIVE',
    dueDate: { $lt: new Date() },
  });

  const affectedUserIds = new Set();
  for (const tx of newlyOverdue) {
    tx.status = 'OVERDUE';
    await tx.save();
    affectedUserIds.add(tx.user.toString());
  }

  const suspendedUsers = [];
  for (const userId of affectedUserIds) {
    const totalOverdue = await LibraryTransaction.countDocuments({
      user: userId,
      status: 'OVERDUE',
    });

    if (totalOverdue >= threshold) {
      const user = await User.findById(userId);
      if (user && user.isActive) {
        user.isActive = false;
        await user.save();
        suspendedUsers.push(userId);
      }
    }
  }

  return {
    overdueCount: newlyOverdue.length,
    suspendedUsers,
  };
}

async function getBorrowTransaction(transactionId) {
  return LibraryTransaction.findById(transactionId)
    .populate('user', 'fullName email')
    .populate('book', 'name metadata')
    .populate('processedBy', 'fullName');
}

async function getCirculationReport({ from, to }) {
  const match = {
    checkoutDate: {
      $gte: new Date(from),
      $lte: new Date(to),
    },
  };

  const transactions = await LibraryTransaction.find(match)
    .populate('user', 'fullName email role')
    .populate('book', 'name metadata')
    .sort({ checkoutDate: 1 })
    .lean();

  const summary = transactions.reduce(
    (acc, t) => {
      acc.totalBorrows += 1;
      if (t.status === 'RETURNED') acc.returns += 1;
      if (t.status === 'OVERDUE') acc.overdue += 1;
      if (t.status === 'ACTIVE') acc.active += 1;
      return acc;
    },
    { totalBorrows: 0, returns: 0, overdue: 0, active: 0 }
  );

  return { summary, transactions };
}

module.exports = {
  addBook,
  updateBook,
  softDeleteBook,
  searchBooks,
  getBookById,
  borrowBook,
  returnBook,
  getUserBooks,
  processOverdueTransactions,
  getBorrowTransaction,
  getCirculationReport,
};
