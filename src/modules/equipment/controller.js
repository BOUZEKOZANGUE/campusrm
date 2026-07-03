'use strict';

const {
  listEquipment,
  getEquipmentDetail,
  notifyResourceManager,
  requestCheckout,
  approveBooking,
  rejectBooking,
  getMyBookings,
  checkoutEquipment,
  checkinEquipment,
  getOverdueCheckouts,
  logMaintenance,
  completeMaintenance,
  getMaintenanceHistory,
  getUsageReport,
} = require('./service');
const { sendSuccess, sendError } = require('../../utils/response');
const { logAction } = require('../../utils/auditLogger');
const { sendCsv } = require('../../utils/csv');
const { streamTablePdf } = require('../../utils/pdf');

/* ── Inventory & real-time availability (UC-25, IT-01) ───────────────────── */

async function getEquipmentList(req, res, next) {
  try {
    const items = await listEquipment();
    return sendSuccess(res, items, 'Equipment retrieved');
  } catch (err) {
    return next(err);
  }
}

async function getEquipmentItem(req, res, next) {
  try {
    const item = await getEquipmentDetail(req.params.id);
    return sendSuccess(res, item, 'Equipment item retrieved');
  } catch (err) {
    return next(err);
  }
}

/* ── Checkout request & approval flow (UC-26, UC-29, IT-02) ──────────────── */

async function requestEquipmentCheckout(req, res, next) {
  try {
    const booking = await requestCheckout(req.params.id, req.user._id, req.body);

    await logAction(
      req.user._id,
      'EQUIPMENT_BOOKING_REQUESTED',
      'Booking',
      booking._id,
      { resource: req.params.id, startTime: booking.startTime, endTime: booking.endTime, purpose: booking.purpose },
      req.ip
    );

    await notifyResourceManager(booking);

    return sendSuccess(res, booking, 'Checkout request submitted and pending approval', 201);
  } catch (err) {
    if (err.statusCode === 409 && err.suggestedAlternatives) {
      return sendError(res, err.message, 409, null, {
        data: {
          conflicts: err.conflicts,
          suggestedAlternatives: err.suggestedAlternatives,
        },
      });
    }
    return next(err);
  }
}

async function approveEquipmentBooking(req, res, next) {
  try {
    const booking = await approveBooking(req.params.id, req.user._id);
    await logAction(req.user._id, 'EQUIPMENT_BOOKING_APPROVED', 'Booking', booking._id, {}, req.ip);
    return sendSuccess(res, booking, 'Booking approved');
  } catch (err) {
    return next(err);
  }
}

async function rejectEquipmentBooking(req, res, next) {
  try {
    const { reason } = req.body;
    if (!reason) return sendError(res, 'reason is required', 400);

    const booking = await rejectBooking(req.params.id, req.user._id, reason);
    await logAction(req.user._id, 'EQUIPMENT_BOOKING_REJECTED', 'Booking', booking._id, { reason }, req.ip);
    return sendSuccess(res, booking, 'Booking rejected');
  } catch (err) {
    return next(err);
  }
}

async function getMyEquipmentBookings(req, res, next) {
  try {
    const bookings = await getMyBookings(req.user._id);
    return sendSuccess(res, bookings, 'Your equipment requests');
  } catch (err) {
    return next(err);
  }
}

/* ── Checkout & check-in (UC-03/UC-04, IT-02/IT-03) ───────────────────────── */

async function checkoutEquipmentItem(req, res, next) {
  try {
    const { bookingId, dueTime, conditionAtCheckout, notes } = req.body;
    const checkout = await checkoutEquipment(bookingId, req.user._id, { dueTime, conditionAtCheckout, notes });

    await logAction(
      req.user._id,
      'EQUIPMENT_CHECKED_OUT',
      'Checkout',
      checkout._id,
      { booking: bookingId, resource: checkout.resource, dueTime: checkout.dueTime },
      req.ip
    );

    return sendSuccess(res, checkout, 'Equipment checked out', 201);
  } catch (err) {
    return next(err);
  }
}

async function checkinEquipmentItem(req, res, next) {
  try {
    const { conditionAtReturn, notes } = req.body;
    const checkout = await checkinEquipment(req.params.checkoutId, { conditionAtReturn, notes });

    await logAction(
      req.user._id,
      'EQUIPMENT_CHECKED_IN',
      'Checkout',
      checkout._id,
      { resource: checkout.resource, conditionAtReturn },
      req.ip
    );

    return sendSuccess(res, checkout, 'Equipment checked in');
  } catch (err) {
    return next(err);
  }
}

async function getOverdueEquipmentCheckouts(req, res, next) {
  try {
    const checkouts = await getOverdueCheckouts();
    return sendSuccess(res, checkouts, 'Overdue equipment checkouts');
  } catch (err) {
    return next(err);
  }
}

/* ── Maintenance logging (UC-30) ──────────────────────────────────────────── */

async function logEquipmentMaintenance(req, res, next) {
  try {
    const log = await logMaintenance(req.params.id, req.user._id, req.body);
    await logAction(
      req.user._id,
      'EQUIPMENT_MAINTENANCE_LOGGED',
      'MaintenanceLog',
      log._id,
      { resource: req.params.id, description: log.description, priority: log.priority },
      req.ip
    );
    return sendSuccess(res, log, 'Maintenance issue logged', 201);
  } catch (err) {
    return next(err);
  }
}

async function completeEquipmentMaintenance(req, res, next) {
  try {
    const { resolutionNotes } = req.body;
    const log = await completeMaintenance(req.params.id, resolutionNotes);
    await logAction(req.user._id, 'EQUIPMENT_MAINTENANCE_RESOLVED', 'MaintenanceLog', log._id, { resolutionNotes }, req.ip);
    return sendSuccess(res, log, 'Maintenance marked resolved');
  } catch (err) {
    return next(err);
  }
}

async function getEquipmentMaintenanceHistory(req, res, next) {
  try {
    const history = await getMaintenanceHistory(req.params.id);
    return sendSuccess(res, history, 'Maintenance history retrieved');
  } catch (err) {
    return next(err);
  }
}

/* ── Usage reporting (UC-32) ──────────────────────────────────────────────── */

async function getUsageStats(req, res, next) {
  try {
    const { from, to } = req.query;
    const format = (req.query.format || 'json').toLowerCase();

    if (!from || !to) {
      return sendError(res, 'from and to query parameters are required', 400);
    }
    if (!['json', 'csv', 'pdf'].includes(format)) {
      return sendError(res, 'format must be one of: json, csv, pdf', 400);
    }

    const report = await getUsageReport(from, to);

    const columns = [
      { label: 'Equipment ID', value: (e) => e.equipmentId },
      { label: 'Name', value: (e) => e.name },
      { label: 'Location', value: (e) => e.location || '' },
      { label: 'Total Checkouts', value: (e) => e.totalCheckouts },
      { label: 'Avg Duration (hrs)', value: (e) => e.avgDurationHours },
      { label: 'Overdue Count', value: (e) => e.overdueCount },
      { label: 'Overdue Rate %', value: (e) => e.overdueRate },
    ];

    if (format === 'csv') {
      return sendCsv(res, `equipment-usage-${from}-to-${to}.csv`, report.equipment, columns);
    }

    if (format === 'pdf') {
      return streamTablePdf(res, {
        title: 'Equipment Usage Report',
        subtitle: `Period: ${from} to ${to}`,
        filename: `equipment-usage-${from}-to-${to}.pdf`,
        columns,
        rows: report.equipment,
      });
    }

    return sendSuccess(res, report, 'Equipment usage report generated');
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getEquipmentList,
  getEquipmentItem,
  requestEquipmentCheckout,
  approveEquipmentBooking,
  rejectEquipmentBooking,
  getMyEquipmentBookings,
  checkoutEquipmentItem,
  checkinEquipmentItem,
  getOverdueEquipmentCheckouts,
  logEquipmentMaintenance,
  completeEquipmentMaintenance,
  getEquipmentMaintenanceHistory,
  getUsageStats,
};
