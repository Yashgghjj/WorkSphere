const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboard.controller');
const { authenticateToken } = require('../middleware/auth');

router.use(authenticateToken);

router.get('/stats', dashboardController.getStats);
router.get('/analytics', dashboardController.getAnalytics);
router.get('/activities', dashboardController.getActivities);
router.get('/recent-activity', dashboardController.getActivities);

module.exports = router;

