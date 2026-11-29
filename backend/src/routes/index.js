const express = require('express');
const router = express.Router();

const authRoutes = require('./auth.routes');
const projectRoutes = require('./project.routes');
const taskRoutes = require('./task.routes');
const clientRoutes = require('./client.routes');
const dashboardRoutes = require('./dashboard.routes');
const userRoutes = require('./user.routes');
const meetingRoutes = require('./meeting.routes');
const notificationRoutes = require('./notification.routes');
const integrationRoutes = require('./integration.routes');
const reportRoutes = require('./report.routes');
const searchRoutes = require('./search.routes');
const adminRoutes = require('./admin.routes');
const organizationRoutes = require('./organization.routes');
const subscriptionRoutes = require('./subscription.routes');
const activityRoutes = require('./activity.routes');
const sprintRoutes = require('./sprint.routes');

router.use('/auth', authRoutes);
router.use('/projects', projectRoutes);
router.use('/tasks', taskRoutes);
router.use('/clients', clientRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/users', userRoutes);
router.use('/meetings', meetingRoutes);
router.use('/notifications', notificationRoutes);
router.use('/integrations', integrationRoutes);
router.use('/reports', reportRoutes);
router.use('/search', searchRoutes);
router.use('/admin', adminRoutes);
router.use('/organizations', organizationRoutes);
router.use('/subscriptions', subscriptionRoutes);
router.use('/activity-logs', activityRoutes);
router.use('/sprints', sprintRoutes);

module.exports = router;
