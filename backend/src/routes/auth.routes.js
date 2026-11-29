const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const validate = require('../middleware/validate');
const {
  registerSchema,
  loginSchema,
  refreshTokenSchema,
  changePasswordSchema,
  forgotPasswordSchema,
  resetPasswordSchema
} = require('../validators/auth.validator');
const { authenticateToken } = require('../middleware/auth');

// 1. Core Auth Endpoints
router.post('/register', validate(registerSchema), authController.register);
router.post('/login', validate(loginSchema), authController.login);
router.post('/logout', authController.logout);
router.post('/refresh', validate(refreshTokenSchema), authController.refreshToken);
router.get('/me', authenticateToken, authController.getMe);
router.post('/change-password', authenticateToken, validate(changePasswordSchema), authController.changePassword);

// 2. Password Reset & Verification Endpoints
router.post('/forgot-password', validate(forgotPasswordSchema), authController.forgotPassword);
router.post('/reset-password', validate(resetPasswordSchema), authController.resetPassword);
router.get('/verify-email', authController.verifyEmail);
router.post('/verify-email', authController.verifyEmail);

// 3. Organization Members & Provider Status
router.get('/providers', authController.getProviders);
router.get('/organization-members', authController.getOrganizationMembers);

// 4. OAuth Routes
router.get('/github', authController.githubAuth);
router.get('/github/callback', authController.githubCallback);
router.get('/google', authController.googleAuth);
router.get('/google/callback', authController.googleCallback);
router.get('/microsoft', authController.microsoftAuth);
router.get('/microsoft/callback', authController.microsoftCallback);
router.get('/slack', authController.slackAuth);
router.get('/slack/callback', authController.slackCallback);

// 5. Programmatic SSO
router.post('/sso', authController.ssoLogin);

module.exports = router;
