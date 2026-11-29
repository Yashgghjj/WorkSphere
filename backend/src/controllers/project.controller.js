const prisma = require('../config/prisma');
const { emitOrgEvent } = require('../socket');
const { logActivity } = require('../services/activityLogger');

/**
 * Get All Projects (Filtered by Organization)
 */
async function getProjects(req, res, next) {
  try {
    const { status, search } = req.query;
    const orgId = req.user.organizationId;

    const where = { organizationId: orgId };
    if (status && status !== 'all') {
      where.status = status;
    }
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { key: { contains: search, mode: 'insensitive' } },
        { category: { contains: search, mode: 'insensitive' } }
      ];
    }

    const projects = await prisma.project.findMany({
      where,
      include: {
        manager: {
          select: { id: true, name: true, initials: true, avatarColor: true }
        },
        client: {
          select: { id: true, name: true, company: true }
        },
        tasks: {
          select: { id: true, status: true, points: true }
        },
        milestones: true
      },
      orderBy: { createdAt: 'desc' }
    });

    const formatted = projects.map(p => {
      const totalTasks = p.tasks.length;
      const doneTasks = p.tasks.filter(t => t.status === 'done').length;
      const dynamicProgress = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : (p.status === 'completed' ? 100 : p.progress);

      return {
        id: p.id,
        key: p.key,
        name: p.name,
        category: p.category,
        description: p.description,
        status: p.status,
        dealsValue: p.dealsValue,
        budget: p.budget || 0,
        spent: p.spent || 0,
        healthIndicator: p.healthIndicator || 'on_track',
        deadline: p.deadline ? p.deadline.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Nov 08, 2026',
        progress: dynamicProgress,
        color: p.color,
        client: p.client ? p.client.name : 'Enterprise SRE Guild',
        manager: p.manager,
        totalTasks,
        doneTasks,
        milestonesCount: p.milestones.length
      };
    });

    return res.json({
      success: true,
      data: formatted
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get Project by ID with Milestones & Detailed Telemetry
 */
async function getProjectById(req, res, next) {
  try {
    const { id } = req.params;
    const orgId = req.user.organizationId;

    const project = await prisma.project.findFirst({
      where: { id, organizationId: orgId },
      include: {
        manager: true,
        client: true,
        milestones: { orderBy: { createdAt: 'asc' } },
        tasks: {
          include: {
            assignee: { select: { id: true, name: true, initials: true, avatarColor: true } },
            dependencies: { include: { dependsOnTask: true } }
          },
          orderBy: { createdAt: 'desc' }
        }
      }
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Project not found.' }
      });
    }

    return res.json({
      success: true,
      data: project
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Create New Project
 */
async function createProject(req, res, next) {
  try {
    const orgId = req.user.organizationId;
    const { key, name, category, description, dealsValue, deadline, color, clientId, managerId, budget } = req.body;

    const project = await prisma.project.create({
      data: {
        key: key.toUpperCase(),
        name,
        category: category || 'Software & DevOps',
        description,
        dealsValue: dealsValue || '$250,000',
        budget: budget ? parseFloat(budget) : 50000,
        spent: 0,
        healthIndicator: 'on_track',
        deadline: deadline ? new Date(deadline) : null,
        color: color || '#FA6400',
        clientId,
        managerId: managerId || req.user.id,
        organizationId: orgId
      }
    });

    await logActivity({
      organizationId: orgId,
      userId: req.user.id,
      action: `Created new project ${project.name} (${project.key})`,
      entityType: 'project',
      entityId: project.id,
      icon: '📁'
    });

    emitOrgEvent(orgId, 'project:created', project);

    return res.status(201).json({
      success: true,
      data: project
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Update Project
 */
async function updateProject(req, res, next) {
  try {
    const { id } = req.params;
    const orgId = req.user.organizationId;
    const isSuperAdmin = req.user.role === 'SUPER_ADMIN';

    const existing = await prisma.project.findFirst({
      where: { id, ...(isSuperAdmin ? {} : { organizationId: orgId }) }
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Project not found or belongs to another organization.' }
      });
    }

    const data = req.body;
    if (data.deadline) {
      data.deadline = new Date(data.deadline);
    }
    if (data.budget) data.budget = parseFloat(data.budget);
    if (data.spent) data.spent = parseFloat(data.spent);

    const project = await prisma.project.update({
      where: { id },
      data
    });

    emitOrgEvent(orgId, 'project:updated', project);

    return res.json({
      success: true,
      data: project
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Delete Project
 */
async function deleteProject(req, res, next) {
  try {
    const { id } = req.params;
    const orgId = req.user.organizationId;
    const isSuperAdmin = req.user.role === 'SUPER_ADMIN';

    const existing = await prisma.project.findFirst({
      where: { id, ...(isSuperAdmin ? {} : { organizationId: orgId }) }
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Project not found or belongs to another organization.' }
      });
    }

    await prisma.project.delete({
      where: { id }
    });

    emitOrgEvent(orgId, 'project:deleted', { id });

    return res.json({
      success: true,
      message: 'Project deleted successfully.'
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Project Milestones Management
 */
async function getMilestones(req, res, next) {
  try {
    const { id } = req.params;
    const orgId = req.user.organizationId;
    const isSuperAdmin = req.user.role === 'SUPER_ADMIN';

    const project = await prisma.project.findFirst({
      where: { id, ...(isSuperAdmin ? {} : { organizationId: orgId }) }
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Project not found.' }
      });
    }

    const milestones = await prisma.milestone.findMany({
      where: { projectId: id },
      orderBy: { createdAt: 'asc' }
    });

    res.json({ success: true, data: milestones });
  } catch (error) {
    next(error);
  }
}

async function createMilestone(req, res, next) {
  try {
    const { id } = req.params;
    const orgId = req.user.organizationId;
    const isSuperAdmin = req.user.role === 'SUPER_ADMIN';

    const project = await prisma.project.findFirst({
      where: { id, ...(isSuperAdmin ? {} : { organizationId: orgId }) }
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Project not found.' }
      });
    }

    const { title, description, dueDate, progress, status } = req.body;

    const milestone = await prisma.milestone.create({
      data: {
        projectId: id,
        title,
        description,
        dueDate: dueDate ? new Date(dueDate) : null,
        progress: progress ? parseInt(progress, 10) : 0,
        status: status || 'pending'
      }
    });

    res.status(201).json({ success: true, data: milestone });
  } catch (error) {
    next(error);
  }
}

/**
 * Team Workload Analytics
 */
async function getTeamWorkload(req, res, next) {
  try {
    const orgId = req.user.organizationId;

    const members = await prisma.organizationMember.findMany({
      where: { organizationId: orgId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            initials: true,
            avatarColor: true,
            jobTitle: true,
            assignedTasks: {
              where: { organizationId: orgId },
              select: { id: true, points: true, status: true }
            }
          }
        }
      }
    });

    const workload = members.map(m => {
      const u = m.user;
      const totalPoints = u.assignedTasks.reduce((sum, t) => sum + (t.points || 0), 0);
      const inProgressPoints = u.assignedTasks
        .filter(t => t.status === 'in_progress')
        .reduce((sum, t) => sum + (t.points || 0), 0);
      const openCount = u.assignedTasks.filter(t => t.status !== 'done').length;

      return {
        userId: u.id,
        name: u.name,
        initials: u.initials,
        avatarColor: u.avatarColor,
        jobTitle: u.jobTitle,
        totalPoints,
        inProgressPoints,
        openTasksCount: openCount,
        loadStatus: totalPoints > 30 ? 'overloaded' : (totalPoints > 15 ? 'optimal' : 'available')
      };
    });

    res.json({ success: true, data: workload });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
  getMilestones,
  createMilestone,
  getTeamWorkload
};
