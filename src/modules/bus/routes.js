'use strict';

const express = require('express');
const router = express.Router();

const {
  addBusEntry,
  getBuses,
  updateBusEntry,
  removeBusEntry,
  createRouteEntry,
  getRoutes,
  updateRouteEntry,
  removeRouteEntry,
  scheduleTripEntry,
  getTrips,
  getAvailabilityStats,
  reserveSeatEntry,
  cancelReservationEntry,
  getUserBookingHistoryEntry,
  updateTripStatusEntry,
  logTripEntry,
  scheduleMaintenanceEntry,
  completeMaintenanceEntry,
  getOccupancyStats,
} = require('./controller');

const { authenticate, authorize } = require('../shared');

/* ── Utilisation reporting (UC-22/23, BUS-05, Resource Manager/Admin) ────── */
router.get('/reports/occupancy', authenticate, authorize('BUS_MANAGER', 'ADMIN'), getOccupancyStats);

/* ── Seat availability & reservations (UC-16/17/18/19/20) ────────────────── */
router.get('/availability', authenticate, getAvailabilityStats);
router.post('/bookings', authenticate, reserveSeatEntry);
router.delete('/bookings/:id', authenticate, cancelReservationEntry);
router.get('/bookings/user/:id', authenticate, getUserBookingHistoryEntry);

/* ── Fleet management (Resource Manager/Admin) ───────────────────────────── */
router.post('/buses', authenticate, authorize('BUS_MANAGER', 'ADMIN'), addBusEntry);
router.get('/buses', authenticate, getBuses);
router.put('/buses/:id', authenticate, authorize('BUS_MANAGER', 'ADMIN'), updateBusEntry);
router.delete('/buses/:id', authenticate, authorize('BUS_MANAGER', 'ADMIN'), removeBusEntry);

/* ── Maintenance scheduling (BUS-04) ─────────────────────────────────────── */
router.post('/buses/:id/maintenance', authenticate, authorize('BUS_MANAGER', 'ADMIN'), scheduleMaintenanceEntry);
router.put('/maintenance/:id/complete', authenticate, authorize('BUS_MANAGER', 'ADMIN'), completeMaintenanceEntry);

/* ── Route management (UC-21) ────────────────────────────────────────────── */
router.post('/routes', authenticate, authorize('BUS_MANAGER', 'ADMIN'), createRouteEntry);
router.get('/routes', authenticate, getRoutes);
router.put('/routes/:id', authenticate, authorize('BUS_MANAGER', 'ADMIN'), updateRouteEntry);
router.delete('/routes/:id', authenticate, authorize('BUS_MANAGER', 'ADMIN'), removeRouteEntry);

/* ── Trip scheduling & conflict detection (BUS-01, BUS-02, RM-05) ────────── */
router.post('/trips', authenticate, authorize('BUS_MANAGER', 'ADMIN'), scheduleTripEntry);
router.get('/trips', authenticate, getTrips);

/* ── Delay / cancellation (UC-24) ────────────────────────────────────────── */
router.put('/trips/:id/status', authenticate, authorize('BUS_MANAGER', 'ADMIN'), updateTripStatusEntry);

/* ── Trip logging (BUS-03) ───────────────────────────────────────────────── */
router.post('/trips/:id/log', authenticate, authorize('BUS_MANAGER', 'ADMIN'), logTripEntry);

module.exports = router;
