const express = require('express');
const router = express.Router();
const reportController = require('../controllers/report.controller');
const { authenticateToken } = require('../middleware/auth');

router.use(authenticateToken);

router.get('/projects', reportController.getProjectReports);
router.get('/export-csv', reportController.exportCSV);

module.exports = router;

