const express = require('express');
const router = express.Router();
const integrationController = require('../controllers/integration.controller');
const { authenticateToken } = require('../middleware/auth');
const { requirePermission, enforceTenantIsolation } = require('../middleware/rbac');

router.use(authenticateToken);
router.use(enforceTenantIsolation);

// Read integrations
router.get('/', integrationController.getIntegrations);

// Jira Cloud Endpoints
router.post('/jira/connect', requirePermission('manage_integrations'), integrationController.connectJira);
router.post('/jira/sync', requirePermission('manage_integrations'), integrationController.syncJira);

// Slack Endpoints
router.post('/slack/connect', requirePermission('manage_integrations'), integrationController.connectSlack);
router.post('/slack/notify', integrationController.sendSlackNotification);

// Google Calendar Endpoints
router.get('/google/auth-url', integrationController.getGoogleAuthUrl);
router.post('/google/sync-deadlines', requirePermission('manage_integrations'), integrationController.syncGoogleCalendar);

// GitHub Endpoints
router.post('/github/connect', requirePermission('manage_integrations'), integrationController.connectGithub);
router.post('/github/sync', requirePermission('manage_integrations'), integrationController.syncGithub);

// Test Integration Status
router.post('/:provider/test', requirePermission('manage_integrations'), integrationController.testIntegration);

// Generic / Disconnect
router.delete('/:provider', requirePermission('manage_integrations'), integrationController.disconnectIntegration);

module.exports = router;
