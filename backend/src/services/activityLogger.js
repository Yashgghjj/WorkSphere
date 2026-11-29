const prisma = require('../config/prisma');

/**
 * Universal Activity & Audit Logger for WorkSphere
 * Persists structured events to PostgreSQL and streams real-time notifications if socket is available.
 */
async function logActivity({
  organizationId,
  userId = null,
  action,
  entityType,
  entityId = null,
  details = null,
  icon = '⚡',
  bg = '#EFF6FF'
}) {
  try {
    if (!organizationId) return null;

    const record = await prisma.activityLog.create({
      data: {
        organizationId,
        userId,
        action,
        entityType,
        entityId: entityId ? String(entityId) : null,
        details: typeof details === 'object' ? JSON.stringify(details) : details,
        icon,
        bg
      }
    });

    // Attempt to broadcast via Socket.IO if available
    try {
      const { emitOrgEvent } = require('../socket');
      emitOrgEvent(organizationId, 'activity:new', record);
    } catch (e) {
      // socket broadcast is best effort
    }

    return record;
  } catch (error) {
    console.warn('Activity logging notice:', error.message);
    return null;
  }
}

module.exports = {
  logActivity
};

