const prisma = require('../config/prisma');
const { logActivity } = require('../services/activityLogger');

/**
 * Super Admin Dashboard Controller
 * Governs platform-wide metrics, tenant accounts, and health diagnostics.
 */

// 1. Platform-wide Metrics & Analytics
exports.getPlatformMetrics = async (req, res, next) => {
  try {
    const [
      totalUsers,
      activeUsers,
      totalOrgs,
      activeOrgs,
      totalProjects,
      totalTasks,
      subscriptions,
      recentActivities
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { isActive: true } }),
      prisma.organization.count(),
      prisma.organization.count({ where: { isActive: true } }),
      prisma.project.count(),
      prisma.task.count(),
      prisma.subscription.groupBy({
        by: ['plan'],
        _count: { id: true }
      }),
      prisma.activityLog.findMany({
        take: 15,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, name: true, email: true, initials: true } },
          organization: { select: { id: true, name: true, slug: true } }
        }
      })
    ]);

    const planBreakdown = {};
    subscriptions.forEach(s => {
      planBreakdown[s.plan] = s._count.id;
    });

    res.json({
      success: true,
      data: {
        platform: {
          totalUsers,
          activeUsers,
          suspendedUsers: totalUsers - activeUsers,
          totalOrganizations: totalOrgs,
          activeOrganizations: activeOrgs,
          suspendedOrganizations: totalOrgs - activeOrgs,
          totalProjects,
          totalTasks
        },
        subscriptions: {
          plans: planBreakdown,
          mrrEst: (planBreakdown['PRO'] || 0) * 49 + (planBreakdown['BUSINESS'] || 0) * 99 + (planBreakdown['ENTERPRISE'] || 0) * 299
        },
        recentActivities
      }
    });
  } catch (error) {
    next(error);
  }
};

// 2. Organization Management
exports.getOrganizations = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, search } = req.query;
    const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);
    const take = parseInt(limit, 10);

    const where = search ? {
      OR: [
        { name: { contains: search, mode: 'insensitive' } },
        { slug: { contains: search, mode: 'insensitive' } },
        { domain: { contains: search, mode: 'insensitive' } }
      ]
    } : {};

    const [total, orgs] = await Promise.all([
      prisma.organization.count({ where }),
      prisma.organization.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          subscription: true,
          _count: {
            select: { members: true, projects: true, tasks: true }
          }
        }
      })
    ]);

    res.json({
      success: true,
      data: orgs,
      pagination: {
        total,
        page: parseInt(page, 10),
        pages: Math.ceil(total / take)
      }
    });
  } catch (error) {
    next(error);
  }
};

// 3. Suspend / Reactivate Organization
exports.toggleOrganizationStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    const org = await prisma.organization.update({
      where: { id },
      data: { isActive: Boolean(isActive) }
    });

    await logActivity({
      organizationId: org.id,
      userId: req.user.id,
      action: `${isActive ? 'Reactivated' : 'Suspended'} organization '${org.name}' by SuperAdmin`,
      entityType: 'organization',
      entityId: org.id,
      icon: isActive ? '🟢' : '🔴',
      bg: isActive ? '#ECFDF5' : '#FEF2F2'
    });

    res.json({
      success: true,
      data: org,
      message: `Organization successfully ${isActive ? 'reactivated' : 'suspended'}.`
    });
  } catch (error) {
    next(error);
  }
};

// 4. User Management
exports.getUsers = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, search, role } = req.query;
    const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);
    const take = parseInt(limit, 10);

    const where = {};
    if (role) where.role = role;
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } }
      ];
    }

    const [total, users] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          name: true,
          initials: true,
          avatarColor: true,
          role: true,
          jobTitle: true,
          department: true,
          status: true,
          isActive: true,
          createdAt: true,
          organizations: {
            include: {
              organization: {
                select: { id: true, name: true, slug: true, plan: true }
              }
            }
          }
        }
      })
    ]);

    res.json({
      success: true,
      data: users,
      pagination: {
        total,
        page: parseInt(page, 10),
        pages: Math.ceil(total / take)
      }
    });
  } catch (error) {
    next(error);
  }
};

// 5. Suspend / Reactivate User
exports.toggleUserStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    const user = await prisma.user.update({
      where: { id },
      data: { isActive: Boolean(isActive) },
      select: { id: true, name: true, email: true, role: true, isActive: true }
    });

    res.json({
      success: true,
      data: user,
      message: `User ${user.email} successfully ${isActive ? 'reactivated' : 'suspended'}.`
    });
  } catch (error) {
    next(error);
  }
};

// 6. Global Audit Logs
exports.getAuditLogs = async (req, res, next) => {
  try {
    const { page = 1, limit = 50, entityType, action } = req.query;
    const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);
    const take = parseInt(limit, 10);

    const where = {};
    if (entityType) where.entityType = entityType;
    if (action) where.action = { contains: action, mode: 'insensitive' };

    const [total, logs] = await Promise.all([
      prisma.activityLog.count({ where }),
      prisma.activityLog.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, name: true, email: true } },
          organization: { select: { id: true, name: true, slug: true } }
        }
      })
    ]);

    res.json({
      success: true,
      data: logs,
      pagination: {
        total,
        page: parseInt(page, 10),
        pages: Math.ceil(total / take)
      }
    });
  } catch (error) {
    next(error);
  }
};

// 7. System Health Diagnostics
exports.getSystemHealth = async (req, res, next) => {
  try {
    const mem = process.memoryUsage();
    const dbCheckStart = Date.now();
    await prisma.$queryRaw`SELECT 1`;
    const dbLatencyMs = Date.now() - dbCheckStart;

    res.json({
      success: true,
      data: {
        status: 'HEALTHY',
        timestamp: new Date().toISOString(),
        uptimeSeconds: Math.floor(process.uptime()),
        database: {
          engine: 'PostgreSQL 16.1',
          status: 'CONNECTED',
          latencyMs: dbLatencyMs
        },
        memory: {
          heapUsedMb: Math.round(mem.heapUsed / 1024 / 1024),
          heapTotalMb: Math.round(mem.heapTotal / 1024 / 1024),
          rssMb: Math.round(mem.rss / 1024 / 1024)
        },
        nodeVersion: process.version,
        environment: process.env.NODE_ENV || 'production'
      }
    });
  } catch (error) {
    next(error);
  }
};

