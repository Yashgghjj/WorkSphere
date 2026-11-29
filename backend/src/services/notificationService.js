const prisma = require('../config/prisma');
const { emitUserEvent, emitOrgEvent } = require('../socket');

/**
 * Enterprise Notification Dispatcher
 * Persists to PostgreSQL and emits real-time event to connected Socket.IO clients.
 */
async function dispatchNotification({
  userId,
  organizationId,
  title,
  message,
  type = 'system',
  link = null
}) {
  try {
    if (!userId || !organizationId) return null;

    const notif = await prisma.notification.create({
      data: {
        userId,
        organizationId,
        title,
        message,
        type,
        link,
        isRead: false
      }
    });

    // Real-time Socket.IO push
    emitUserEvent(userId, 'notification:new', notif);

    return notif;
  } catch (err) {
    console.warn('Notification dispatch error:', err.message);
    return null;
  }
}

module.exports = {
  dispatchNotification
};

