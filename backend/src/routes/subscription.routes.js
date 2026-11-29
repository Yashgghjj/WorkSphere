const express = require('express');
const router = express.Router();
const subController = require('../controllers/subscription.controller');
const { authenticateToken } = require('../middleware/auth');
const { requireOrgAdminOrOwner, enforceTenantIsolation } = require('../middleware/rbac');

router.use(authenticateToken);
router.use(enforceTenantIsolation);

router.get('/plans', subController.getPlans);
router.get('/current', subController.getCurrentSubscription);
router.get('/invoices', subController.getInvoices);
router.post('/checkout', requireOrgAdminOrOwner, subController.createCheckoutSession);

module.exports = router;

