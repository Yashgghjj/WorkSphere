const express = require('express');
const router = express.Router();
const orgController = require('../controllers/organization.controller');
const { authenticateToken } = require('../middleware/auth');
const { requireOrgAdminOrOwner, enforceTenantIsolation } = require('../middleware/rbac');

router.use(authenticateToken);
router.use(enforceTenantIsolation);

// Read-only or member views
router.get('/current', orgController.getCurrentOrganization);
router.get('/current/members', orgController.getMembers);

// Administrative operations (Owner / Admin only)
router.patch('/current', requireOrgAdminOrOwner, orgController.updateCurrentOrganization);
router.post('/current/invitations', requireOrgAdminOrOwner, orgController.inviteMember);
router.delete('/current/members/:userId', requireOrgAdminOrOwner, orgController.removeMember);
router.patch('/current/members/:userId/role', requireOrgAdminOrOwner, orgController.updateMemberRole);

module.exports = router;

