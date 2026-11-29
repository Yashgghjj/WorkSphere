const express = require('express');
const router = express.Router();
const projectController = require('../controllers/project.controller');
const validate = require('../middleware/validate');
const { createProjectSchema, updateProjectSchema } = require('../validators/project.validator');
const { authenticateToken } = require('../middleware/auth');
const { requirePermission, enforceTenantIsolation } = require('../middleware/rbac');

router.use(authenticateToken);
router.use(enforceTenantIsolation);

router.get('/', projectController.getProjects);
router.get('/workload/team', projectController.getTeamWorkload);
router.get('/:id', projectController.getProjectById);
router.post('/', requirePermission('create'), validate(createProjectSchema), projectController.createProject);
router.put('/:id', requirePermission('edit'), validate(updateProjectSchema), projectController.updateProject);
router.delete('/:id', requirePermission('delete'), projectController.deleteProject);

// Milestones
router.get('/:id/milestones', projectController.getMilestones);
router.post('/:id/milestones', requirePermission('create'), projectController.createMilestone);

module.exports = router;
