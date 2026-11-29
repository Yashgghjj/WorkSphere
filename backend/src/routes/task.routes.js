const express = require('express');
const router = express.Router();
const taskController = require('../controllers/task.controller');
const validate = require('../middleware/validate');
const { createTaskSchema, updateTaskSchema, addCommentSchema } = require('../validators/task.validator');
const { authenticateToken } = require('../middleware/auth');
const { requirePermission, enforceTenantIsolation } = require('../middleware/rbac');

router.use(authenticateToken);
router.use(enforceTenantIsolation);

router.get('/', taskController.getTasks);
router.get('/:id', taskController.getTaskById);
router.post('/', requirePermission('create'), validate(createTaskSchema), taskController.createTask);
router.put('/:id', requirePermission('edit'), validate(updateTaskSchema), taskController.updateTask);
router.patch('/:id/status', requirePermission('edit'), taskController.updateTaskStatus);
router.patch('/:id/assignee', requirePermission('edit'), taskController.updateTaskAssignee);
router.delete('/:id', requirePermission('delete'), taskController.deleteTask);
router.post('/:id/comments', validate(addCommentSchema), taskController.addComment);

// Task Dependencies
router.get('/:id/dependencies', taskController.getTaskDependencies);
router.post('/:id/dependencies', requirePermission('edit'), taskController.addTaskDependency);

module.exports = router;
