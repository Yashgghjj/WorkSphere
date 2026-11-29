const prisma = require('../config/prisma');

async function getClients(req, res, next) {
  try {
    const orgId = req.user.organizationId;
    const { region } = req.query;

    const where = { organizationId: orgId };
    if (region && region !== 'all') {
      where.region = region;
    }

    const clients = await prisma.client.findMany({
      where,
      include: {
        projects: { select: { id: true, name: true, key: true, status: true } }
      },
      orderBy: { createdAt: 'desc' }
    });

    return res.json({
      success: true,
      data: clients
    });
  } catch (error) {
    next(error);
  }
}

async function getClientById(req, res, next) {
  try {
    const { id } = req.params;
    const client = await prisma.client.findFirst({
      where: { id, organizationId: req.user.organizationId },
      include: { projects: true }
    });

    if (!client) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Client not found.' }
      });
    }

    return res.json({
      success: true,
      data: client
    });
  } catch (error) {
    next(error);
  }
}

async function createClient(req, res, next) {
  try {
    const orgId = req.user.organizationId;
    const client = await prisma.client.create({
      data: {
        ...req.body,
        organizationId: orgId
      }
    });

    return res.status(201).json({
      success: true,
      data: client
    });
  } catch (error) {
    next(error);
  }
}

async function updateClient(req, res, next) {
  try {
    const { id } = req.params;
    const orgId = req.user.organizationId;
    const isSuperAdmin = req.user.role === 'SUPER_ADMIN';

    const existing = await prisma.client.findFirst({
      where: { id, ...(isSuperAdmin ? {} : { organizationId: orgId }) }
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Client not found or belongs to another organization.' }
      });
    }

    const client = await prisma.client.update({
      where: { id },
      data: req.body
    });

    return res.json({
      success: true,
      data: client
    });
  } catch (error) {
    next(error);
  }
}

async function deleteClient(req, res, next) {
  try {
    const { id } = req.params;
    const orgId = req.user.organizationId;
    const isSuperAdmin = req.user.role === 'SUPER_ADMIN';

    const existing = await prisma.client.findFirst({
      where: { id, ...(isSuperAdmin ? {} : { organizationId: orgId }) }
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Client not found or belongs to another organization.' }
      });
    }

    await prisma.client.delete({ where: { id } });

    return res.json({
      success: true,
      message: 'Client removed successfully.'
    });
  } catch (error) {
    next(error);
  }
}

async function getRegionalAnalytics(req, res, next) {
  try {
    const orgId = req.user.organizationId;
    const clients = await prisma.client.findMany({
      where: { organizationId: orgId },
      include: {
        projects: { select: { id: true, name: true, key: true, status: true } }
      },
      orderBy: { createdAt: 'desc' }
    });

    const totalClients = clients.length;
    if (totalClients === 0) {
      return res.json({
        success: true,
        data: {
          totalClients: 0,
          regions: [],
          topRegion: null
        }
      });
    }

    const flagMap = {
      'North America': '🇺🇸',
      'United States': '🇺🇸',
      'USA': '🇺🇸',
      'EMEA': '🇪🇺',
      'Europe': '🇪🇺',
      'APAC': '🌏',
      'Asia Pacific': '🌏',
      'LATAM': '🌎',
      'Latin America': '🌎'
    };

    const regionGroups = {};
    for (const c of clients) {
      const reg = c.region || 'Other';
      if (!regionGroups[reg]) {
        regionGroups[reg] = {
          name: reg,
          region: reg,
          flag: flagMap[reg] || '🌐',
          count: 0,
          percentage: 0,
          clients: [],
          totalDealValue: 0
        };
      }
      regionGroups[reg].count++;
      regionGroups[reg].clients.push({
        id: c.id,
        name: c.name,
        company: c.company,
        email: c.email,
        tier: c.tier,
        dealValue: c.dealValue || '$0',
        healthScore: c.healthScore
      });

      // Parse dealValue (e.g. "$420,000" -> 420000)
      const numericVal = parseFloat(String(c.dealValue || '0').replace(/[^0-9.]/g, '')) || 0;
      regionGroups[reg].totalDealValue += numericVal;
    }

    const regionsList = Object.values(regionGroups).map(r => {
      r.percentage = Math.round((r.count / totalClients) * 100);
      r.formattedDealValue = '$' + r.totalDealValue.toLocaleString();
      return r;
    });

    // Sort descending by count
    regionsList.sort((a, b) => b.count - a.count);

    const topRegion = regionsList[0] || null;

    return res.json({
      success: true,
      data: {
        totalClients,
        regions: regionsList,
        topRegion
      }
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getClients,
  getClientById,
  createClient,
  updateClient,
  deleteClient,
  getRegionalAnalytics
};

