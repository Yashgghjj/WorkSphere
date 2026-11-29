const prisma = require('../config/prisma');

async function getProjectReports(req, res, next) {
  try {
    const orgId = req.user.organizationId;
    const projects = await prisma.project.findMany({
      where: { organizationId: orgId },
      include: {
        tasks: true,
        client: true,
        manager: true
      }
    });

    const report = projects.map(p => {
      const total = p.tasks.length;
      const completed = p.tasks.filter(t => t.status === 'done').length;
      const totalPoints = p.tasks.reduce((s, t) => s + t.points, 0);
      const completedPoints = p.tasks.filter(t => t.status === 'done').reduce((s, t) => s + t.points, 0);

      return {
        key: p.key,
        name: p.name,
        client: p.client?.name || 'Enterprise',
        manager: p.manager?.name || 'Unassigned',
        status: p.status,
        dealsValue: p.dealsValue,
        progress: total > 0 ? Math.round((completed / total) * 100) : 0,
        totalTasks: total,
        completedTasks: completed,
        totalPoints,
        completedPoints
      };
    });

    return res.json({ success: true, data: report });
  } catch (error) {
    next(error);
  }
}

async function exportCSV(req, res, next) {
  try {
    const orgId = req.user.organizationId;
    const tasks = await prisma.task.findMany({
      where: { organizationId: orgId },
      include: { project: true, assignee: true }
    });

    let csv = 'Key,Title,Status,Priority,Points,Project,Assignee,Created\n';
    tasks.forEach(t => {
      const title = `"${t.title.replace(/"/g, '""')}"`;
      const proj = t.project ? t.project.name : 'None';
      const user = t.assignee ? t.assignee.name : 'Unassigned';
      csv += `${t.key},${title},${t.status},${t.priority},${t.points},"${proj}","${user}",${t.createdAt.toISOString().slice(0, 10)}\n`;
    });

    res.header('Content-Type', 'text/csv');
    res.attachment('worksphere_sprint_report.csv');
    return res.send(csv);
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getProjectReports,
  exportCSV
};

