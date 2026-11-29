const express = require('express');
const router = express.Router();
const adminController = require('../controllers/admin.controller');
const { authenticateToken } = require('../middleware/auth');
const { requireSuperAdmin } = require('../middleware/rbac');

// Super Admin Protected Area
router.use(authenticateToken);
router.use(requireSuperAdmin);

// Analytics & Metrics
router.get('/metrics', adminController.getPlatformMetrics);
router.get('/health', adminController.getSystemHealth);

// Organizations Management
router.get('/organizations', adminController.getOrganizations);
router.patch('/organizations/:id/status', adminController.toggleOrganizationStatus);

// Users Management
router.get('/users', adminController.getUsers);
router.patch('/users/:id/status', adminController.toggleUserStatus);

// Global Audit Logs
router.get('/audit-logs', adminController.getAuditLogs);

module.exports = router;

