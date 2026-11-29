const prisma = require('../config/prisma');

/**
 * Activity Logs & Audit Trail Controller
 */
async function getActivityLogs(req, res, next) {
  try {
    const orgId = req.user.organizationId;
    const { page = 1, limit = 20, entityType, userId, search, startDate, endDate } = req.query;
    const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);
    const take = parseInt(limit, 10);

    const where = { organizationId: orgId };

    if (entityType) where.entityType = entityType;
    if (userId) where.userId = userId;
    if (search) {
      where.OR = [
        { action: { contains: search, mode: 'insensitive' } },
        { details: { contains: search, mode: 'insensitive' } }
      ];
    }
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) where.createdAt.lte = new Date(endDate);
    }

    const [total, logs] = await Promise.all([
      prisma.activityLog.count({ where }),
      prisma.activityLog.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: { id: true, name: true, initials: true, email: true, avatarColor: true }
          }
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
}

module.exports = {
  getActivityLogs
};

