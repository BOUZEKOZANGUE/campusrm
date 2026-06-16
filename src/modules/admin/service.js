'use strict';

const User = require('../../models/User');

function httpError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

/**
 * Lists users for the admin "Manage Users" screen.
 * @param {object} opts
 * @param {string} [opts.status] - 'PENDING' | 'ACTIVE' | 'ALL' (default 'ALL')
 * @param {string} [opts.role] - filter by role
 * @param {number|string} [opts.page]
 * @param {number|string} [opts.limit]
 */
async function listUsers({ status, role, page = 1, limit = 20 } = {}) {
  const query = {};

  const normalizedStatus = (status || 'ALL').toUpperCase();
  if (normalizedStatus === 'PENDING') query.isActive = false;
  else if (normalizedStatus === 'ACTIVE') query.isActive = true;

  if (role) query.role = role;

  const pageNum = Math.max(parseInt(page, 10) || 1, 1);
  const limitNum = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);

  const [users, total] = await Promise.all([
    User.find(query)
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    User.countDocuments(query),
  ]);

  return {
    users,
    pagination: { total, page: pageNum, limit: limitNum, pages: Math.max(Math.ceil(total / limitNum), 1) },
  };
}

/** Activates a pending account. */
async function approveUser(userId) {
  const user = await User.findById(userId);
  if (!user) throw httpError('User not found', 404);
  if (user.isActive) throw httpError('User is already active', 409);

  user.isActive = true;
  await user.save();
  return user;
}

/** Removes a pending account that should not be granted access. */
async function rejectUser(userId) {
  const user = await User.findById(userId);
  if (!user) throw httpError('User not found', 404);
  if (user.isActive) throw httpError('Cannot reject an already-approved account', 409);

  await User.deleteOne({ _id: userId });
  return user;
}

/** Counts active users grouped by role, for the admin dashboard. */
async function getUsersByRole() {
  const counts = await User.aggregate([
    { $match: { isActive: true } },
    { $group: { _id: '$role', count: { $sum: 1 } } },
  ]);

  return counts.map((c) => ({ role: c._id, count: c.count }));
}

module.exports = { listUsers, approveUser, rejectUser, getUsersByRole };
