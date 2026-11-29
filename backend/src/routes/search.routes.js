const express = require('express');
const router = express.Router();
const searchController = require('../controllers/search.controller');
const { authenticateToken } = require('../middleware/auth');
const { enforceTenantIsolation } = require('../middleware/rbac');

router.use(authenticateToken);
router.use(enforceTenantIsolation);

router.get('/', searchController.globalSearch);
router.get('/advanced', searchController.advancedSearch);

module.exports = router;
