const express = require('express');
const router = express.Router();
const sprintController = require('../controllers/sprint.controller');
const { authenticateToken } = require('../middleware/auth');
const { enforceTenantIsolation } = require('../middleware/rbac');

router.use(authenticateToken);
router.use(enforceTenantIsolation);

router.get('/', sprintController.getSprints);
router.get('/active', sprintController.getActiveSprint);
router.post('/', sprintController.createSprint);
router.put('/:id', sprintController.updateSprint);
router.delete('/:id', sprintController.deleteSprint);

module.exports = router;

