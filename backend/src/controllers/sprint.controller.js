const prisma = require('../config/prisma');
const { logActivity } = require('../services/activityLogger');

/**
 * 1. Get All Sprints for Organization
 * Includes real task counts, points, and completion percentage
 */
async function getSprints(req, res, next) {
  try {
    const orgId = req.user.organizationId;
    const sprints = await prisma.sprint.findMany({
      where: { organizationId: orgId },
      include: {
        tasks: {
          select: { id: true, key: true, title: true, status: true, points: true, priority: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    const enriched = sprints.map(s => {
      const totalTasks = s.tasks.length;
      const completedTasks = s.tasks.filter(t => t.status === 'done').length;
      const inProgressTasks = s.tasks.filter(t => t.status === 'in_progress').length;
      const todoTasks = s.tasks.filter(t => t.status === 'todo' || t.status === 'in_review').length;

      const taskPointsSum = s.tasks.reduce((sum, t) => sum + (t.points || 0), 0);
      const completedPoints = s.tasks.filter(t => t.status === 'done').reduce((sum, t) => sum + (t.points || 0), 0);
      const targetPoints = s.targetPoints || (taskPointsSum > 0 ? taskPointsSum : 100);

      const progressPercentage = totalTasks > 0
        ? Math.round((completedTasks / totalTasks) * 100)
        : (targetPoints > 0 ? Math.min(100, Math.round((completedPoints / targetPoints) * 100)) : 0);

      return {
        id: s.id,
        name: s.name,
        goal: s.goal,
        status: s.status,
        startDate: s.startDate,
        endDate: s.endDate,
        targetPoints,
        completedPoints,
        totalTasks,
        completedTasks,
        inProgressTasks,
        todoTasks,
        progressPercentage,
        tasks: s.tasks,
        createdAt: s.createdAt,
        updatedAt: s.updatedAt
      };
    });

    return res.json({ success: true, data: enriched });
  } catch (error) {
    next(error);
  }
}

/**
 * 2. Get Active Sprint for Organization
 */
async function getActiveSprint(req, res, next) {
  try {
    const orgId = req.user.organizationId;
    let sprint = await prisma.sprint.findFirst({
      where: { organizationId: orgId, status: 'active' },
      include: {
        tasks: {
          select: { id: true, key: true, title: true, status: true, points: true, priority: true }
        }
      },
      orderBy: { updatedAt: 'desc' }
    });

    if (!sprint) {
      // Fallback to latest sprint if none is explicitly active
      sprint = await prisma.sprint.findFirst({
        where: { organizationId: orgId },
        include: {
          tasks: {
            select: { id: true, key: true, title: true, status: true, points: true, priority: true }
          }
        },
        orderBy: { createdAt: 'desc' }
      });
    }

    if (!sprint) {
      return res.json({ success: true, data: null });
    }

    const totalTasks = sprint.tasks.length;
    const completedTasks = sprint.tasks.filter(t => t.status === 'done').length;
    const inProgressTasks = sprint.tasks.filter(t => t.status === 'in_progress').length;
    const taskPointsSum = sprint.tasks.reduce((sum, t) => sum + (t.points || 0), 0);
    const completedPoints = sprint.tasks.filter(t => t.status === 'done').reduce((sum, t) => sum + (t.points || 0), 0);
    const targetPoints = sprint.targetPoints || (taskPointsSum > 0 ? taskPointsSum : 127);
    const progressPercentage = totalTasks > 0
      ? Math.round((completedTasks / totalTasks) * 100)
      : (targetPoints > 0 ? Math.min(100, Math.round((completedPoints / targetPoints) * 100)) : 0);

    return res.json({
      success: true,
      data: {
        id: sprint.id,
        name: sprint.name,
        goal: sprint.goal,
        status: sprint.status,
        startDate: sprint.startDate,
        endDate: sprint.endDate,
        targetPoints,
        completedPoints,
        totalTasks,
        completedTasks,
        inProgressTasks,
        progressPercentage,
        tasks: sprint.tasks
      }
    });
  } catch (error) {
    next(error);
  }
}

/**
 * 3. Create New Sprint
 */
async function createSprint(req, res, next) {
  try {
    const orgId = req.user.organizationId;
    const { name, goal, startDate, endDate, targetPoints, status = 'active', projectId } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Sprint name is required.' }
      });
    }

    // If setting to active, optionally mark existing active sprints as completed
    if (status === 'active') {
      await prisma.sprint.updateMany({
        where: { organizationId: orgId, status: 'active' },
        data: { status: 'completed' }
      });
    }

    const sprint = await prisma.sprint.create({
      data: {
        name: name.trim(),
        goal: goal ? goal.trim() : null,
        startDate: startDate ? new Date(startDate) : new Date(),
        endDate: endDate ? new Date(endDate) : new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // default 2 weeks
        targetPoints: parseInt(targetPoints, 10) || 100,
        status: status || 'active',
        organizationId: orgId
      }
    });

    // If projectId provided, link any unassigned tasks of that project to this new sprint
    if (projectId) {
      await prisma.task.updateMany({
        where: { organizationId: orgId, projectId, sprintId: null },
        data: { sprintId: sprint.id }
      });
    }

    await logActivity({
      organizationId: orgId,
      userId: req.user.id,
      action: `Created new sprint ${sprint.name}`,
      entityType: 'sprint',
      icon: '🏃'
    });

    return res.status(201).json({
      success: true,
      message: `Sprint "${sprint.name}" created successfully.`,
      data: sprint
    });
  } catch (error) {
    next(error);
  }
}

/**
 * 4. Update Sprint
 */
async function updateSprint(req, res, next) {
  try {
    const { id } = req.params;
    const orgId = req.user.organizationId;
    const isSuperAdmin = req.user.role === 'SUPER_ADMIN';

    const existing = await prisma.sprint.findFirst({
      where: { id, ...(isSuperAdmin ? {} : { organizationId: orgId }) }
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Sprint not found or belongs to another organization.' }
      });
    }

    const { name, goal, startDate, endDate, targetPoints, status } = req.body;

    const data = {};
    if (name !== undefined) data.name = name.trim();
    if (goal !== undefined) data.goal = goal ? goal.trim() : null;
    if (startDate !== undefined) data.startDate = startDate ? new Date(startDate) : null;
    if (endDate !== undefined) data.endDate = endDate ? new Date(endDate) : null;
    if (targetPoints !== undefined) data.targetPoints = parseInt(targetPoints, 10) || 0;
    if (status !== undefined) {
      data.status = status;
      if (status === 'active') {
        // Demote other active sprints
        await prisma.sprint.updateMany({
          where: { organizationId: orgId, status: 'active', id: { not: id } },
          data: { status: 'completed' }
        });
      }
    }

    const updated = await prisma.sprint.update({
      where: { id },
      data
    });

    await logActivity({
      organizationId: orgId,
      userId: req.user.id,
      action: `Updated sprint ${updated.name}`,
      entityType: 'sprint',
      icon: '📝'
    });

    return res.json({
      success: true,
      message: `Sprint "${updated.name}" updated successfully.`,
      data: updated
    });
  } catch (error) {
    next(error);
  }
}

/**
 * 5. Delete Sprint
 */
async function deleteSprint(req, res, next) {
  try {
    const { id } = req.params;
    const orgId = req.user.organizationId;
    const isSuperAdmin = req.user.role === 'SUPER_ADMIN';

    const existing = await prisma.sprint.findFirst({
      where: { id, ...(isSuperAdmin ? {} : { organizationId: orgId }) }
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Sprint not found or belongs to another organization.' }
      });
    }

    // Unlink tasks before deleting sprint
    await prisma.task.updateMany({
      where: { sprintId: id },
      data: { sprintId: null }
    });

    await prisma.sprint.delete({ where: { id } });

    await logActivity({
      organizationId: orgId,
      userId: req.user.id,
      action: `Deleted sprint ${existing.name}`,
      entityType: 'sprint',
      icon: '🗑️'
    });

    return res.json({
      success: true,
      message: `Sprint "${existing.name}" deleted successfully.`
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getSprints,
  getActiveSprint,
  createSprint,
  updateSprint,
  deleteSprint
};

