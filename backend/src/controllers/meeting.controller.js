const prisma = require('../config/prisma');

async function getMeetings(req, res, next) {
  try {
    const orgId = req.user.organizationId;
    const meetings = await prisma.meeting.findMany({
      where: { organizationId: orgId },
      include: {
        project: { select: { id: true, name: true, key: true } },
        creator: { select: { id: true, name: true, initials: true, avatarColor: true } }
      },
      orderBy: { date: 'asc' }
    });

    return res.json({ success: true, data: meetings });
  } catch (error) {
    next(error);
  }
}

async function getNotes(req, res, next) {
  try {
    const orgId = req.user.organizationId;
    const notes = await prisma.meetingNotes.findMany({
      where: { organizationId: orgId },
      include: {
        author: { select: { id: true, name: true, initials: true } }
      },
      orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }]
    });

    return res.json({ success: true, data: notes });
  } catch (error) {
    next(error);
  }
}

async function createNote(req, res, next) {
  try {
    const orgId = req.user.organizationId;
    const { title, content, spaceTag, category, isPinned } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Meeting note title is required.' }
      });
    }

    const note = await prisma.meetingNotes.create({
      data: {
        title: title.trim(),
        content: content || '',
        spaceTag: spaceTag ? spaceTag.trim() : 'Billing System Integration',
        category: category || 'Standup',
        isPinned: isPinned || false,
        authorId: req.user.id,
        organizationId: orgId
      },
      include: {
        author: { select: { id: true, name: true, initials: true } }
      }
    });

    return res.status(201).json({ success: true, data: note, message: 'Meeting note saved successfully.' });
  } catch (error) {
    next(error);
  }
}

async function updateNote(req, res, next) {
  try {
    const { id } = req.params;
    const orgId = req.user.organizationId;
    const isSuperAdmin = req.user.role === 'SUPER_ADMIN';

    const existing = await prisma.meetingNotes.findFirst({
      where: { id, ...(isSuperAdmin ? {} : { organizationId: orgId }) }
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Note not found or belongs to another organization.' }
      });
    }

    const { title, content, spaceTag, category, isPinned } = req.body;
    const data = {};
    if (title !== undefined) data.title = title.trim();
    if (content !== undefined) data.content = content;
    if (spaceTag !== undefined) data.spaceTag = spaceTag.trim();
    if (category !== undefined) data.category = category.trim();
    if (isPinned !== undefined) data.isPinned = Boolean(isPinned);

    const note = await prisma.meetingNotes.update({
      where: { id },
      data,
      include: {
        author: { select: { id: true, name: true, initials: true } }
      }
    });

    return res.json({ success: true, data: note, message: 'Meeting note updated successfully.' });
  } catch (error) {
    next(error);
  }
}

async function createMeeting(req, res, next) {
  try {
    const orgId = req.user.organizationId;
    const { title, description, date, startTime, endTime, projectId, roomUrl, attendees } = req.body;

    const meeting = await prisma.meeting.create({
      data: {
        title,
        description,
        date: date ? new Date(date) : new Date(),
        startTime: startTime || '10:00 AM',
        endTime: endTime || '11:00 AM',
        roomUrl: roomUrl || `https://meet.worksphere.io/guild-${Math.random().toString(36).substring(2, 8)}`,
        attendees: Array.isArray(attendees) ? JSON.stringify(attendees) : (typeof attendees === 'string' ? attendees : '[]'),
        projectId: projectId || null,
        organizationId: orgId,
        createdById: req.user.id
      },
      include: {
        project: { select: { id: true, name: true, key: true } },
        creator: { select: { id: true, name: true, initials: true, avatarColor: true } }
      }
    });

    return res.status(201).json({ success: true, data: meeting });
  } catch (error) {
    next(error);
  }
}

async function deleteMeeting(req, res, next) {
  try {
    const { id } = req.params;
    const orgId = req.user.organizationId;
    const isSuperAdmin = req.user.role === 'SUPER_ADMIN';

    const existing = await prisma.meeting.findFirst({
      where: { id, ...(isSuperAdmin ? {} : { organizationId: orgId }) }
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Meeting not found or belongs to another organization.' }
      });
    }

    await prisma.meeting.delete({ where: { id } });
    return res.json({ success: true, message: 'Meeting deleted.' });
  } catch (error) {
    next(error);
  }
}

async function deleteNote(req, res, next) {
  try {
    const { id } = req.params;
    const orgId = req.user.organizationId;
    const isSuperAdmin = req.user.role === 'SUPER_ADMIN';

    const existing = await prisma.meetingNotes.findFirst({
      where: { id, ...(isSuperAdmin ? {} : { organizationId: orgId }) }
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Note not found or belongs to another organization.' }
      });
    }

    await prisma.meetingNotes.delete({ where: { id } });
    return res.json({ success: true, message: 'Note deleted.' });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getMeetings,
  createMeeting,
  deleteMeeting,
  getNotes,
  createNote,
  updateNote,
  deleteNote
};

