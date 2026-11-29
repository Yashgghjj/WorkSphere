const prisma = require('../config/prisma');

/**
 * Global Multi-Entity Search across PostgreSQL
 */
async function globalSearch(req, res, next) {
  try {
    const { q } = req.query;
    const orgId = req.user.organizationId;

    if (!q || q.trim().length === 0) {
      return res.json({
        success: true,
        data: {
          projects: [],
          tasks: [],
          clients: [],
          users: [],
          meetings: [],
          notes: []
        }
      });
    }

    const query = q.trim();

    const [projects, tasks, clients, users, meetings, notes] = await Promise.all([
      prisma.project.findMany({
        where: {
          organizationId: orgId,
          OR: [
            { name: { contains: query, mode: 'insensitive' } },
            { key: { contains: query, mode: 'insensitive' } },
            { category: { contains: query, mode: 'insensitive' } }
          ]
        },
        select: { id: true, key: true, name: true, category: true, status: true },
        take: 5
      }),
      prisma.task.findMany({
        where: {
          organizationId: orgId,
          OR: [
            { title: { contains: query, mode: 'insensitive' } },
            { key: { contains: query, mode: 'insensitive' } },
            { description: { contains: query, mode: 'insensitive' } }
          ]
        },
        select: { id: true, key: true, title: true, status: true, priority: true, points: true },
        take: 5
      }),
      prisma.client.findMany({
        where: {
          organizationId: orgId,
          OR: [
            { name: { contains: query, mode: 'insensitive' } },
            { company: { contains: query, mode: 'insensitive' } },
            { email: { contains: query, mode: 'insensitive' } }
          ]
        },
        select: { id: true, name: true, company: true, region: true, status: true },
        take: 5
      }),
      prisma.user.findMany({
        where: {
          organizations: { some: { organizationId: orgId } },
          OR: [
            { name: { contains: query, mode: 'insensitive' } },
            { email: { contains: query, mode: 'insensitive' } },
            { jobTitle: { contains: query, mode: 'insensitive' } }
          ]
        },
        select: { id: true, name: true, email: true, jobTitle: true, initials: true, avatarColor: true },
        take: 5
      }),
      prisma.meeting.findMany({
        where: {
          organizationId: orgId,
          OR: [
            { title: { contains: query, mode: 'insensitive' } },
            { description: { contains: query, mode: 'insensitive' } }
          ]
        },
        select: { id: true, title: true, date: true, startTime: true, endTime: true },
        take: 5
      }),
      prisma.meetingNotes.findMany({
        where: {
          organizationId: orgId,
          OR: [
            { title: { contains: query, mode: 'insensitive' } },
            { content: { contains: query, mode: 'insensitive' } },
            { spaceTag: { contains: query, mode: 'insensitive' } }
          ]
        },
        select: { id: true, title: true, spaceTag: true, category: true, isPinned: true },
        take: 5
      })
    ]);

    return res.json({
      success: true,
      data: {
        projects,
        tasks,
        clients,
        users,
        meetings,
        notes
      }
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Advanced Multi-Filter Search with Pagination & Date Ranges
 */
async function advancedSearch(req, res, next) {
  try {
    const {
      entity = 'tasks',
      query = '',
      status,
      priority,
      startDate,
      endDate,
      page = 1,
      limit = 20
    } = req.query;

    const orgId = req.user.organizationId;
    const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);
    const take = parseInt(limit, 10);

    let results = [];
    let total = 0;

    if (entity === 'tasks') {
      const where = { organizationId: orgId };
      if (query) {
        where.OR = [
          { title: { contains: query, mode: 'insensitive' } },
          { key: { contains: query, mode: 'insensitive' } },
          { description: { contains: query, mode: 'insensitive' } }
        ];
      }
      if (status && status !== 'all') where.status = status;
      if (priority && priority !== 'all') where.priority = priority;
      if (startDate || endDate) {
        where.createdAt = {};
        if (startDate) where.createdAt.gte = new Date(startDate);
        if (endDate) where.createdAt.lte = new Date(endDate);
      }

      [total, results] = await Promise.all([
        prisma.task.count({ where }),
        prisma.task.findMany({
          where,
          skip,
          take,
          include: {
            project: { select: { id: true, name: true, key: true } },
            assignee: { select: { id: true, name: true, initials: true } }
          },
          orderBy: { createdAt: 'desc' }
        })
      ]);
    } else if (entity === 'projects') {
      const where = { organizationId: orgId };
      if (query) {
        where.OR = [
          { name: { contains: query, mode: 'insensitive' } },
          { key: { contains: query, mode: 'insensitive' } }
        ];
      }
      if (status && status !== 'all') where.status = status;

      [total, results] = await Promise.all([
        prisma.project.count({ where }),
        prisma.project.findMany({
          where,
          skip,
          take,
          include: {
            client: { select: { id: true, name: true } },
            manager: { select: { id: true, name: true } }
          },
          orderBy: { createdAt: 'desc' }
        })
      ]);
    }

    res.json({
      success: true,
      data: results,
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
  globalSearch,
  advancedSearch
};

