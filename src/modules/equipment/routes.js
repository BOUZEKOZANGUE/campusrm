'use strict';

const express = require('express');
const router = express.Router();

const {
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
} = require('./controller');

const { authenticate, authorize } = require('../shared');

/* ── Usage reporting (UC-32, Resource Manager/Admin) ─────────────────────── */
router.get('/reports/usage', authenticate, authorize('EQUIPMENT_MANAGER', 'ADMIN'), getUsageStats);

/* ── Status & approval workflow (UC-27, UC-29) ───────────────────────────── */
router.get('/bookings/me', authenticate, getMyEquipmentBookings);
router.put('/bookings/:id/approve', authenticate, authorize('EQUIPMENT_MANAGER', 'ADMIN'), approveEquipmentBooking);
router.put('/bookings/:id/reject', authenticate, authorize('EQUIPMENT_MANAGER', 'ADMIN'), rejectEquipmentBooking);

/* ── Checkout & check-in (UC-03/UC-04, IT-02/IT-03) ──────────────────────── */
router.post('/checkout', authenticate, authorize('EQUIPMENT_MANAGER', 'ADMIN'), checkoutEquipmentItem);
router.put('/checkin/:checkoutId', authenticate, authorize('EQUIPMENT_MANAGER', 'ADMIN'), checkinEquipmentItem);
router.get('/checkout/overdue', authenticate, authorize('EQUIPMENT_MANAGER', 'ADMIN'), getOverdueEquipmentCheckouts);

/* ── Maintenance logging (UC-30) ─────────────────────────────────────────── */
router.put('/maintenance/:id/complete', authenticate, authorize('EQUIPMENT_MANAGER', 'ADMIN'), completeEquipmentMaintenance);

/* ── Inventory & real-time availability (UC-25, IT-01) ───────────────────── */
router.get('/', authenticate, getEquipmentList);
router.get('/:id', authenticate, getEquipmentItem);

/* ── Checkout request flow (UC-26) ───────────────────────────────────────── */
router.post('/:id/request', authenticate, requestEquipmentCheckout);

/* ── Maintenance logging (UC-30) ─────────────────────────────────────────── */
router.post('/:id/maintenance', authenticate, authorize('EQUIPMENT_MANAGER', 'ADMIN'), logEquipmentMaintenance);
router.get('/:id/maintenance', authenticate, authorize('EQUIPMENT_MANAGER', 'ADMIN'), getEquipmentMaintenanceHistory);

module.exports = router;
