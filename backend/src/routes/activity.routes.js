const express = require('express');
const router = express.Router();
const activityController = require('../controllers/activity.controller');
const { authenticateToken } = require('../middleware/auth');
const { enforceTenantIsolation } = require('../middleware/rbac');

router.use(authenticateToken);
router.use(enforceTenantIsolation);

router.get('/', activityController.getActivityLogs);

module.exports = router;

