const jwt = require('jsonwebtoken');
const config = require('../config');
const prisma = require('../config/prisma');

/**
 * Middleware: Verify Bearer JWT Access Token or HTTP-only Cookie
 */
async function authenticateToken(req, res, next) {
  try {
    const authHeader = req.headers['authorization'];
    let token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;

    if (!token && req.cookies) {
      token = req.cookies.accessToken || req.cookies.worksphere_access_token;
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'Authentication required. Please sign in.' }
      });
    }

    jwt.verify(token, config.jwt.accessSecret, async (err, decoded) => {
      if (err) {
        return res.status(403).json({
          success: false,
          error: { code: 'TOKEN_EXPIRED', message: 'Session is invalid or has expired.' }
        });
      }

      // Attach user & organization context
      req.user = {
        id: decoded.id,
        email: decoded.email,
        name: decoded.name,
        role: decoded.role,
        organizationId: decoded.organizationId
      };

      next();
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Middleware: Role-Based Access Control (RBAC)
 */
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: `Insufficient permissions. Required one of: ${allowedRoles.join(', ')}`
        }
      });
    }
    next();
  };
}

module.exports = {
  authenticateToken,
  requireRole
};
