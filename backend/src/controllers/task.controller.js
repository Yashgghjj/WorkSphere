const prisma = require('../config/prisma');
const { emitOrgEvent, emitUserEvent } = require('../socket');

/**
 * Get Tasks with Multi-filter
 */
async function getTasks(req, res, next) {
  try {
    const { status, priority, projectId, assigneeId, sprintId, search } = req.query;
    const orgId = req.user.organizationId;

    const where = { organizationId: orgId };
    if (status && status !== 'all') {
      where.status = status;
    }
    if (priority) {
      where.priority = priority;
    }
    if (projectId) {
      where.projectId = projectId;
    }
    if (assigneeId) {
      where.assigneeId = assigneeId;
    }
    if (sprintId) {
      where.sprintId = sprintId;
    }
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { key: { contains: search, mode: 'insensitive' } }
      ];
    }

    const tasks = await prisma.task.findMany({
      where,
      include: {
        project: { select: { id: true, key: true, name: true, color: true } },
        assignee: { select: { id: true, name: true, initials: true, avatarColor: true, email: true } },
        reporter: { select: { id: true, name: true, initials: true } },
        sprint: { select: { id: true, name: true } },
        _count: { select: { comments: true } }
      },
      orderBy: { createdAt: 'desc' }
    });

    return res.json({
      success: true,
      data: tasks
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get Task Details
 */
async function getTaskById(req, res, next) {
  try {
    const { id } = req.params;
    const orgId = req.user.organizationId;

    const task = await prisma.task.findFirst({
      where: {
        OR: [{ id }, { key: id }],
        organizationId: orgId
      },
      include: {
        project: true,
        assignee: true,
        reporter: true,
        sprint: true,
        comments: {
          include: {
            author: { select: { id: true, name: true, initials: true, avatarColor: true } }
          },
          orderBy: { createdAt: 'asc' }
        }
      }
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Task not found.' }
      });
    }

    return res.json({
      success: true,
      data: task
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Create Task
 */

/**
 * Helper to resolve Assignee ID from raw inputs (clean id 'yash', full 'usr_yash', email, or name)
 */
async function resolveAssigneeId(assigneeInput, organizationId, fallbackUserId) {
  if (!assigneeInput) return fallbackUserId;

  const raw = String(assigneeInput).trim();
  if (raw === '__add_new__' || raw === '__invite_new__') return fallbackUserId;

  // 1. Direct ID match
  const userById = await prisma.user.findUnique({ where: { id: raw } });
  if (userById) return userById.id;

  // 2. Try prefix 'usr_'
  const userWithPrefix = await prisma.user.findUnique({ where: { id: 'usr_' + raw } });
  if (userWithPrefix) return userWithPrefix.id;

  // 3. Try removing 'usr_' prefix if passed
  if (raw.startsWith('usr_')) {
    const userClean = await prisma.user.findUnique({ where: { id: raw.replace('usr_', '') } });
    if (userClean) return userClean.id;
  }

  // 4. Try email match
  if (raw.includes('@')) {
    const userByEmail = await prisma.user.findUnique({ where: { email: raw.toLowerCase() } });
    if (userByEmail) return userByEmail.id;
  }

  // 5. Try matching name in organization members
  const memberByName = await prisma.organizationMember.findFirst({
    where: {
      organizationId,
      user: { name: { contains: raw, mode: 'insensitive' } }
    },
    include: { user: true }
  });
  if (memberByName) return memberByName.userId;

  return fallbackUserId;
}

async function createTask(req, res, next) {
  try {
    const orgId = req.user.organizationId;
    const { title, description, status, priority, points, type, projectId, sprintId, assigneeId, dueDate } = req.body;
    const resolvedAssigneeId = await resolveAssigneeId(assigneeId, orgId, req.user.id);

    // Resolve or find project key for numbering
    let keyPrefix = 'WS';
    if (projectId) {
      const proj = await prisma.project.findUnique({ where: { id: projectId } });
      if (proj) keyPrefix = proj.key;
    }

    const taskCount = await prisma.task.count({ where: { organizationId: orgId } });
    const key = `${keyPrefix}-${taskCount + 1}`;

    const task = await prisma.task.create({
      data: {
        key,
        title,
        description,
        status: status || 'todo',
        priority: priority || 'medium',
        points: points || 5,
        type: type || 'Task',
        projectId,
        sprintId,
        assigneeId: resolvedAssigneeId,
        reporterId: req.user.id,
        organizationId: orgId,
        dueDate: dueDate ? new Date(dueDate) : null
      },
      include: {
        project: true,
        assignee: true
      }
    });

    // Notify assignee if different from creator
    if (task.assigneeId && task.assigneeId !== req.user.id) {
      const notif = await prisma.notification.create({
        data: {
          title: 'New Task Assigned 📋',
          message: `${req.user.name || 'Your team'} assigned you ${task.key}: ${task.title}`,
          type: 'task_assigned',
          userId: task.assigneeId,
          organizationId: orgId,
          link: `jira.html?issue=${task.key}`
        }
      });
      emitUserEvent(task.assigneeId, 'notification:new', notif);
    }

    // Log Activity
    const act = await prisma.activityLog.create({
      data: {
        icon: '📋',
        bg: '#EFF6FF',
        action: `created task ${task.key}: ${task.title}`,
        entityType: 'task',
        entityId: task.id,
        userId: req.user.id,
        organizationId: orgId
      }
    });

    emitOrgEvent(orgId, 'task:created', task);
    emitOrgEvent(orgId, 'activity:new', act);

    return res.status(201).json({
      success: true,
      data: task
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Update Task Status (Quick Checkbox / Kanban drop)
 */
async function updateTaskStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const orgId = req.user.organizationId;
    const isSuperAdmin = req.user.role === 'SUPER_ADMIN';

    const existing = await prisma.task.findFirst({
      where: { id, ...(isSuperAdmin ? {} : { organizationId: orgId }) }
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Task not found or belongs to another organization.' }
      });
    }

    const task = await prisma.task.update({
      where: { id: existing.id },
      data: { status },
      include: { project: true, assignee: true }
    });

    const isDone = status === 'done';
    const act = await prisma.activityLog.create({
      data: {
        icon: isDone ? '✅' : '🔄',
        bg: isDone ? '#ECFDF5' : '#FFFBEB',
        action: `${isDone ? 'completed deliverable' : 'moved deliverable to ' + status} ${task.key}: ${task.title}`,
        entityType: 'task',
        entityId: task.id,
        userId: req.user.id,
        organizationId: orgId
      }
    });

    emitOrgEvent(orgId, 'task:updated', task);
    emitOrgEvent(orgId, 'activity:new', act);

    return res.json({
      success: true,
      data: task
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Update Task
 */
async function updateTask(req, res, next) {
  try {
    const { id } = req.params;
    const orgId = req.user.organizationId;
    const isSuperAdmin = req.user.role === 'SUPER_ADMIN';

    const existing = await prisma.task.findFirst({
      where: {
        OR: [{ id }, { key: id }],
        ...(isSuperAdmin ? {} : { organizationId: orgId })
      }
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Task not found or belongs to another organization.' }
      });
    }

    const data = { ...req.body };
    if (data.dueDate) {
      data.dueDate = new Date(data.dueDate);
    }
    if (data.assigneeId !== undefined) {
      data.assigneeId = await resolveAssigneeId(data.assigneeId, orgId, existing.assigneeId);
    }

    const task = await prisma.task.update({
      where: { id },
      data,
      include: { project: true, assignee: true }
    });

    emitOrgEvent(orgId, 'task:updated', task);

    return res.json({
      success: true,
      data: task
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Delete Task
 */
async function deleteTask(req, res, next) {
  try {
    const { id } = req.params;
    const orgId = req.user.organizationId;
    const isSuperAdmin = req.user.role === 'SUPER_ADMIN';

    const existing = await prisma.task.findFirst({
      where: { id, ...(isSuperAdmin ? {} : { organizationId: orgId }) }
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Task not found or belongs to another organization.' }
      });
    }

    await prisma.task.delete({
      where: { id }
    });

    emitOrgEvent(orgId, 'task:deleted', { id });

    return res.json({
      success: true,
      message: 'Task deleted successfully.'
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Add Comment
 */
async function addComment(req, res, next) {
  try {
    const { id } = req.params;
    const { content } = req.body;
    const orgId = req.user.organizationId;
    const isSuperAdmin = req.user.role === 'SUPER_ADMIN';

    const task = await prisma.task.findFirst({
      where: { id, ...(isSuperAdmin ? {} : { organizationId: orgId }) }
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Task not found or belongs to another organization.' }
      });
    }

    const comment = await prisma.comment.create({
      data: {
        content,
        taskId: id,
        authorId: req.user.id
      },
      include: {
        author: { select: { id: true, name: true, initials: true, avatarColor: true } }
      }
    });

    emitOrgEvent(orgId, 'comment:created', { taskId: id, comment });

    return res.status(201).json({
      success: true,
      data: comment
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Task Dependencies Management
 */
async function addTaskDependency(req, res, next) {
  try {
    const { id } = req.params;
    const { dependsOnTaskId, type = 'finish_to_start' } = req.body;
    const orgId = req.user.organizationId;
    const isSuperAdmin = req.user.role === 'SUPER_ADMIN';

    const task = await prisma.task.findFirst({
      where: { id, ...(isSuperAdmin ? {} : { organizationId: orgId }) }
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Task not found or belongs to another organization.' }
      });
    }

    const dependency = await prisma.taskDependency.upsert({
      where: {
        taskId_dependsOnTaskId: {
          taskId: id,
          dependsOnTaskId
        }
      },
      update: { type },
      create: {
        taskId: id,
        dependsOnTaskId,
        type
      },
      include: {
        dependsOnTask: { select: { id: true, key: true, title: true, status: true } }
      }
    });

    res.status(201).json({ success: true, data: dependency });
  } catch (error) {
    next(error);
  }
}

async function getTaskDependencies(req, res, next) {
  try {
    const { id } = req.params;
    const deps = await prisma.taskDependency.findMany({
      where: { taskId: id },
      include: {
        dependsOnTask: { select: { id: true, key: true, title: true, status: true, priority: true } }
      }
    });

    res.json({ success: true, data: deps });
  } catch (error) {
    next(error);
  }
}


/**
 * Quick Reassign Task Endpoint
 */
async function updateTaskAssignee(req, res, next) {
  try {
    const { id } = req.params;
    const { assigneeId } = req.body;
    const orgId = req.user.organizationId;
    const isSuperAdmin = req.user.role === 'SUPER_ADMIN';

    const existing = await prisma.task.findFirst({
      where: {
        OR: [{ id }, { key: id }],
        ...(isSuperAdmin ? {} : { organizationId: orgId })
      }
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Task not found.' }
      });
    }

    const resolvedAssigneeId = await resolveAssigneeId(assigneeId, orgId, req.user.id);

    const task = await prisma.task.update({
      where: { id: existing.id },
      data: { assigneeId: resolvedAssigneeId },
      include: { project: true, assignee: true, reporter: true }
    });

    if (task.assigneeId && task.assigneeId !== req.user.id) {
      const notif = await prisma.notification.create({
        data: {
          title: 'Work Assigned to You 📋',
          message: `${req.user.name || 'Your team'} assigned you ${task.key}: ${task.title}`,
          type: 'task_assigned',
          userId: task.assigneeId,
          organizationId: orgId,
          link: `jira.html?issue=${task.key}`
        }
      });
      emitUserEvent(task.assigneeId, 'notification:new', notif);
    }

    const act = await prisma.activityLog.create({
      data: {
        icon: '👤',
        bg: '#F0FDF4',
        action: `assigned ${task.key} (${task.title}) to ${task.assignee?.name || 'teammate'}`,
        entityType: 'task',
        entityId: task.id,
        userId: req.user.id,
        organizationId: orgId
      }
    });

    emitOrgEvent(orgId, 'task:updated', task);
    emitOrgEvent(orgId, 'activity:new', act);

    return res.json({
      success: true,
      data: task
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  updateTaskStatus,
  deleteTask,
  updateTaskAssignee,
  addComment,
  addTaskDependency,
  getTaskDependencies
};

