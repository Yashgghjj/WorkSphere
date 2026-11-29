const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
const { authenticateToken } = require('../middleware/auth');
const { requireOrgAdminOrOwner } = require('../middleware/rbac');

router.use(authenticateToken);

router.get('/', userController.getTeamDirectory);
router.get('/leaderboard', userController.getLeaderboard);
router.put('/profile', userController.updateProfile);
router.put('/role/:userId', requireOrgAdminOrOwner, userController.updateUserRole);
router.get('/organization', userController.getOrganizationSettings);
router.put('/organization', requireOrgAdminOrOwner, userController.updateOrganizationSettings);

module.exports = router;
