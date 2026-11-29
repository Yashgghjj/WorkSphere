/**
 * WorkSphere Advanced Role-Based Access Control (RBAC) Engine
 * Granular permissions system enforced on backend APIs.
 */

const ROLE_PERMISSIONS = {
  SUPER_ADMIN: [
    'view',
    'create',
    'edit',
    'delete',
    'assign',
    'manage_users',
    'manage_organization',
    'access_reports',
    'manage_integrations',
    'manage_subscriptions',
    'super_admin_access',
    'suspend_accounts',
    'audit_platform'
  ],
  ORGANIZATION_OWNER: [
    'view',
    'create',
    'edit',
    'delete',
    'assign',
    'manage_users',
    'manage_organization',
    'access_reports',
    'manage_integrations',
    'manage_subscriptions'
  ],
  ORG_ADMIN: [
    'view',
    'create',
    'edit',
    'delete',
    'assign',
    'manage_users',
    'manage_organization',
    'access_reports',
    'manage_integrations',
    'manage_subscriptions'
  ],
  PROJECT_MANAGER: [
    'view',
    'create',
    'edit',
    'delete',
    'assign',
    'access_reports'
  ],
  TEAM_LEAD: [
    'view',
    'create',
    'edit',
    'assign',
    'access_reports'
  ],
  EMPLOYEE: [
    'view',
    'create',
    'edit'
  ],
  CLIENT: [
    'view',
    'access_reports'
  ]
};

function hasPermission(role, permission) {
  if (!role) return false;
  if (role === 'SUPER_ADMIN') return true;
  const permissions = ROLE_PERMISSIONS[role] || [];
  return permissions.includes(permission);
}

function requirePermission(permission) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'Authentication required' }
      });
    }

    if (!hasPermission(req.user.role, permission)) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: `Insufficient permissions. Permission '${permission}' is required for this action.`
        }
      });
    }

    next();
  };
}

function requireSuperAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'SUPER_ADMIN') {
    return res.status(403).json({
      success: false,
      error: {
        code: 'FORBIDDEN',
        message: 'Platform Super Administrator privilege required'
      }
    });
  }
  next();
}

function requireOrgAdminOrOwner(req, res, next) {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'Authentication required' }
    });
  }

  const allowed = ['SUPER_ADMIN', 'ORGANIZATION_OWNER', 'ORG_ADMIN'];
  if (!allowed.includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      error: {
        code: 'FORBIDDEN',
        message: 'Organization administrative privilege required'
      }
    });
  }
  next();
}

/**
 * Ensures strict multi-tenant isolation.
 * Non-super-admins cannot read or write data belonging to another organization.
 */
function enforceTenantIsolation(req, res, next) {
  if (!req.user) return next();
  if (req.user.role === 'SUPER_ADMIN') return next(); // Super admin has cross-tenant oversight

  const requestedOrgId = req.params?.organizationId || req.query?.organizationId || req.body?.organizationId;
  if (requestedOrgId && requestedOrgId !== req.user.organizationId) {
    return res.status(403).json({
      success: false,
      error: {
        code: 'TENANT_VIOLATION',
        message: 'Access denied: Cannot access or mutate records outside your organization'
      }
    });
  }
  next();
}

module.exports = {
  ROLE_PERMISSIONS,
  hasPermission,
  requirePermission,
  requireSuperAdmin,
  requireOrgAdminOrOwner,
  enforceTenantIsolation
};
