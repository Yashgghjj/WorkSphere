const prisma = require('../config/prisma');

async function getTeamDirectory(req, res, next) {
  try {
    const orgId = req.user.organizationId;
    const members = await prisma.organizationMember.findMany({
      where: {
        organizationId: orgId,
        user: { isActive: true }
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            initials: true,
            avatarColor: true,
            jobTitle: true,
            department: true,
            bio: true,
            status: true,
            _count: {
              select: {
                assignedTasks: { where: { organizationId: orgId } }
              }
            }
          }
        }
      },
      orderBy: { joinedAt: 'asc' }
    });

    const formatted = members.map(m => ({
      ...m.user,
      orgRole: m.role
    }));
    return res.json({ success: true, data: formatted });
  } catch (error) {
    next(error);
  }
}

async function getLeaderboard(req, res, next) {
  try {
    const orgId = req.user.organizationId;
    const members = await prisma.organizationMember.findMany({
      where: {
        organizationId: orgId,
        user: { isActive: true }
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            role: true,
            jobTitle: true,
            initials: true,
            avatarColor: true,
            assignedTasks: {
              where: { organizationId: orgId },
              select: { status: true, points: true }
            }
          }
        }
      }
    });

    const leaderboard = members.map(m => {
      const u = m.user;
      const completedTasks = u.assignedTasks.filter(t => t.status === 'done').length;
      const completedPoints = u.assignedTasks
        .filter(t => t.status === 'done')
        .reduce((s, t) => s + (t.points || 0), 0);
      const totalTasks = u.assignedTasks.length;
      // Real performance score based on actual completed tasks & points
      const score = completedPoints > 0 ? completedPoints : (completedTasks * 5);

      return {
        id: u.id,
        name: u.name,
        role: u.jobTitle || m.role || u.role,
        initials: u.initials,
        avatarColor: u.avatarColor,
        score,
        completedTasks,
        completedPoints,
        totalTasks
      };
    });

    leaderboard.sort((a, b) => b.score - a.score);

    return res.json({ success: true, data: leaderboard });
  } catch (error) {
    next(error);
  }
}

async function updateProfile(req, res, next) {
  try {
    const { name, jobTitle, department, bio, timezone, avatarColor } = req.body;
    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        name,
        jobTitle,
        department,
        bio,
        timezone,
        avatarColor
      },
      select: {
        id: true,
        name: true,
        email: true,
        jobTitle: true,
        department: true,
        bio: true,
        timezone: true,
        avatarColor: true,
        role: true
      }
    });

    return res.json({ success: true, data: user, message: 'Profile updated successfully.' });
  } catch (error) {
    next(error);
  }
}

async function updateUserRole(req, res, next) {
  try {
    const { userId } = req.params;
    const { role } = req.body;
    const orgId = req.user.organizationId;

    await prisma.organizationMember.update({
      where: {
        organizationId_userId: { organizationId: orgId, userId }
      },
      data: { role }
    });

    await prisma.user.update({
      where: { id: userId },
      data: { role }
    });

    return res.json({ success: true, message: `User role updated to ${role}.` });
  } catch (error) {
    next(error);
  }
}

async function getOrganizationSettings(req, res, next) {
  try {
    const orgId = req.user.organizationId;
    const org = await prisma.organization.findUnique({
      where: { id: orgId },
      include: {
        members: {
          include: {
            user: { select: { id: true, name: true, email: true, role: true, initials: true, avatarColor: true } }
          }
        }
      }
    });

    return res.json({ success: true, data: org });
  } catch (error) {
    next(error);
  }
}

async function updateOrganizationSettings(req, res, next) {
  try {
    const orgId = req.user.organizationId;
    const { name, domain } = req.body;
    const org = await prisma.organization.update({
      where: { id: orgId },
      data: { name, domain }
    });

    return res.json({ success: true, data: org, message: 'Organization settings updated.' });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getTeamDirectory,
  getLeaderboard,
  updateProfile,
  updateUserRole,
  getOrganizationSettings,
  updateOrganizationSettings
};

