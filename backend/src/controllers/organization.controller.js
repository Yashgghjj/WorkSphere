const crypto = require('crypto');
const prisma = require('../config/prisma');
const { logActivity } = require('../services/activityLogger');
const { dispatchNotification } = require('../services/notificationService');

// 1. Get Current Organization Profile & Telemetry
exports.getCurrentOrganization = async (req, res, next) => {
  try {
    const org = await prisma.organization.findUnique({
      where: { id: req.user.organizationId },
      include: {
        subscription: true,
        _count: {
          select: { members: true, projects: true, tasks: true, clients: true }
        }
      }
    });

    if (!org) {
      return res.status(404).json({
        success: false,
        error: { code: 'ORG_NOT_FOUND', message: 'Organization not found' }
      });
    }

    res.json({
      success: true,
      data: org
    });
  } catch (error) {
    next(error);
  }
};

// 2. Update Organization Profile & Settings
exports.updateCurrentOrganization = async (req, res, next) => {
  try {
    const { name, domain, logoUrl, settings } = req.body;

    const updated = await prisma.organization.update({
      where: { id: req.user.organizationId },
      data: {
        ...(name && { name }),
        ...(domain !== undefined && { domain }),
        ...(logoUrl !== undefined && { logoUrl }),
        ...(settings && { settings: typeof settings === 'object' ? JSON.stringify(settings) : settings })
      }
    });

    await logActivity({
      organizationId: updated.id,
      userId: req.user.id,
      action: `Updated organization settings and profile details`,
      entityType: 'organization',
      entityId: updated.id,
      icon: '🏢'
    });

    res.json({
      success: true,
      data: updated,
      message: 'Organization profile updated successfully'
    });
  } catch (error) {
    next(error);
  }
};

// 3. List Organization Team Members
exports.getMembers = async (req, res, next) => {
  try {
    const members = await prisma.organizationMember.findMany({
      where: { organizationId: req.user.organizationId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            initials: true,
            avatarColor: true,
            jobTitle: true,
            department: true,
            status: true,
            isActive: true,
            role: true
          }
        }
      },
      orderBy: { joinedAt: 'asc' }
    });

    res.json({
      success: true,
      data: members.map(m => ({
        membershipId: m.id,
        role: m.role,
        joinedAt: m.joinedAt,
        ...m.user
      }))
    });
  } catch (error) {
    next(error);
  }
};

// 4. Invite Team Member
exports.inviteMember = async (req, res, next) => {
  try {
    const { email, role = 'EMPLOYEE', name, jobTitle, department, autoJoin = true } = req.body;
    if (!email) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Email address is required' }
      });
    }

    const orgId = req.user.organizationId;

    // Check organization subscription member limit
    const sub = await prisma.subscription.findUnique({
      where: { organizationId: orgId }
    });
    const currentMemberCount = await prisma.organizationMember.count({
      where: { organizationId: orgId }
    });

    const maxUsers = sub ? sub.maxUsers : 5;
    if (currentMemberCount >= maxUsers) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'PLAN_LIMIT_REACHED',
          message: `Your current plan allows up to ${maxUsers} team members. Please upgrade your plan in Billing.`
        }
      });
    }

    // Check if user is already a member
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      const isMember = await prisma.organizationMember.findUnique({
        where: {
          organizationId_userId: {
            organizationId: orgId,
            userId: existingUser.id
          }
        }
      });
      if (isMember) {
        return res.status(409).json({
          success: false,
          error: { code: 'ALREADY_MEMBER', message: 'User is already a member of this organization' }
        });
      }
    }

    // Create or enroll user in organization so they can be immediately assigned work
    let enrolledUser = existingUser;
    const bcrypt = require('bcryptjs');

    if (!enrolledUser) {
      const cleanEmail = email.toLowerCase().trim();
      const rawName = name && name.trim() ? name.trim() : cleanEmail.split('@')[0].replace(/[._-]/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
      const initials = rawName.split(' ').map(n => n.charAt(0).toUpperCase()).join('').slice(0, 2) || 'TM';
      const colors = ['#0C66E4', '#00B8D9', '#6554C0', '#36B37E', '#FF5630', '#FFAB00', '#FA6400'];
      const avatarColor = colors[Math.floor(Math.random() * colors.length)];
      const passwordHash = await bcrypt.hash('worksphere123', 10);

      enrolledUser = await prisma.user.create({
        data: {
          email: cleanEmail,
          name: rawName,
          passwordHash,
          role: role || 'EMPLOYEE',
          initials,
          avatarColor,
          jobTitle: jobTitle || `${role.charAt(0) + role.slice(1).toLowerCase()} Specialist`,
          department: department || 'Engineering',
          status: 'online'
        }
      });
    }

    // Add to OrganizationMember
    const newMembership = await prisma.organizationMember.create({
      data: {
        organizationId: orgId,
        userId: enrolledUser.id,
        role: role || 'EMPLOYEE'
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
            status: true
          }
        }
      }
    });

    // Create Invitation Token
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    const invitation = await prisma.invitation.create({
      data: {
        email: enrolledUser.email,
        role,
        organizationId: orgId,
        invitedById: req.user.id,
        token,
        expiresAt
      }
    });

    await logActivity({
      organizationId: orgId,
      userId: req.user.id,
      action: `Added ${enrolledUser.name} (${enrolledUser.email}) as ${role} to the organization`,
      entityType: 'user',
      details: { email: enrolledUser.email, role, token },
      icon: '👥'
    });

    res.status(201).json({
      success: true,
      data: {
        member: newMembership.user,
        invitationId: invitation.id,
        email: invitation.email,
        role: invitation.role,
        token: invitation.token,
        inviteUrl: `${req.protocol}://${req.get('host')}/login.html?invite=${invitation.token}`,
        expiresAt: invitation.expiresAt
      },
      message: `${enrolledUser.name} added to your team and ready for task assignments.`
    });
  } catch (error) {
    next(error);
  }
};

// 5. Remove Team Member
exports.removeMember = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const orgId = req.user.organizationId;

    const membership = await prisma.organizationMember.findUnique({
      where: {
        organizationId_userId: {
          organizationId: orgId,
          userId
        }
      }
    });

    if (!membership) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'User is not a member of this organization' }
      });
    }

    if (membership.role === 'ORGANIZATION_OWNER') {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Cannot remove organization owner.' }
      });
    }

    await prisma.organizationMember.delete({
      where: { id: membership.id }
    });

    await logActivity({
      organizationId: orgId,
      userId: req.user.id,
      action: `Removed member ${userId} from the organization`,
      entityType: 'user',
      entityId: userId,
      icon: '🚪'
    });

    res.json({
      success: true,
      message: 'Member removed successfully from organization.'
    });
  } catch (error) {
    next(error);
  }
};

// 6. Update Member Role
exports.updateMemberRole = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { role } = req.body;
    const orgId = req.user.organizationId;

    const validRoles = ['ORGANIZATION_OWNER', 'ORG_ADMIN', 'PROJECT_MANAGER', 'TEAM_LEAD', 'EMPLOYEE', 'CLIENT'];
    if (!validRoles.includes(role)) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: `Invalid role. Allowed: ${validRoles.join(', ')}` }
      });
    }

    const updated = await prisma.organizationMember.update({
      where: {
        organizationId_userId: {
          organizationId: orgId,
          userId
        }
      },
      data: { role }
    });

    // Also update User default role
    await prisma.user.update({
      where: { id: userId },
      data: { role }
    });

    await logActivity({
      organizationId: orgId,
      userId: req.user.id,
      action: `Changed role of user ${userId} to ${role}`,
      entityType: 'user',
      entityId: userId,
      icon: '🛡️'
    });

    res.json({
      success: true,
      data: updated,
      message: `Role updated to ${role} successfully.`
    });
  } catch (error) {
    next(error);
  }
};

