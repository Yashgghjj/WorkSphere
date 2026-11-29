const prisma = require('../src/config/prisma');

async function cleanDummyMembers() {
  console.log('--- Cleaning Dummy Organization Members & Users ---');

  // 1. Restore Yash Pandey user record
  const yash = await prisma.user.findFirst({
    where: { email: 'yash@worksphere.io' }
  });

  if (!yash) {
    console.error('Real user yash@worksphere.io not found!');
    return;
  }

  await prisma.user.update({
    where: { id: yash.id },
    data: {
      name: 'Yash Pandey',
      jobTitle: '👑 Lead System Architect & Owner',
      department: 'Core Platform',
      role: 'ORGANIZATION_OWNER'
    }
  });
  console.log(`✅ Yash Pandey restored as primary Organization Owner (ID: ${yash.id})`);

  // 2. Find worksphere-guild organization
  const org = await prisma.organization.findFirst({
    where: { slug: 'worksphere-guild' }
  });

  if (!org) {
    console.error('Organization worksphere-guild not found!');
    return;
  }

  // Ensure Yash is the OrganizationMember
  await prisma.organizationMember.upsert({
    where: {
      organizationId_userId: {
        organizationId: org.id,
        userId: yash.id
      }
    },
    update: { role: 'ORGANIZATION_OWNER' },
    create: {
      organizationId: org.id,
      userId: yash.id,
      role: 'ORGANIZATION_OWNER'
    }
  });

  // 3. Reassign tasks in org to Yash if assigned to dummy members
  await prisma.task.updateMany({
    where: {
      organizationId: org.id,
      assigneeId: { not: yash.id }
    },
    data: {
      assigneeId: yash.id
    }
  });

  await prisma.task.updateMany({
    where: {
      organizationId: org.id,
      reporterId: { not: yash.id }
    },
    data: {
      reporterId: yash.id
    }
  });

  // Reassign project managers in org to Yash
  await prisma.project.updateMany({
    where: {
      organizationId: org.id,
      managerId: { not: yash.id }
    },
    data: {
      managerId: yash.id
    }
  });

  // Reassign activity logs to Yash
  await prisma.activityLog.updateMany({
    where: {
      organizationId: org.id,
      userId: { not: yash.id }
    },
    data: {
      userId: yash.id
    }
  });

  // 4. Delete OrganizationMember records for everyone except Yash in worksphere-guild
  const deletedMembers = await prisma.organizationMember.deleteMany({
    where: {
      organizationId: org.id,
      userId: { not: yash.id }
    }
  });
  console.log(`✅ Removed ${deletedMembers.count} dummy organization memberships from ${org.name}`);

  // 5. Delete dummy users (Elena, Sarah, Marcus, and DevOps engineers)
  const dummyEmails = [
    'elena@worksphere.io',
    'sarah@worksphere.io',
    'marcus@worksphere.io',
    'client@stripe.com'
  ];

  // Also match any engineer_*@worksphere.io
  const devopsUsers = await prisma.user.findMany({
    where: {
      OR: [
        { email: { in: dummyEmails } },
        { email: { startsWith: 'engineer_' } },
        { email: { startsWith: 'sec_tenant_b_' } }
      ]
    }
  });

  for (const dUser of devopsUsers) {
    // Delete any memberships first
    await prisma.organizationMember.deleteMany({ where: { userId: dUser.id } }).catch(() => {});
    await prisma.notification.deleteMany({ where: { userId: dUser.id } }).catch(() => {});
    await prisma.activityLog.deleteMany({ where: { userId: dUser.id } }).catch(() => {});
    await prisma.user.delete({ where: { id: dUser.id } }).catch(e => console.warn(`Could not delete user ${dUser.email}:`, e.message));
  }
  console.log(`✅ Cleaned ${devopsUsers.length} dummy user accounts from PostgreSQL`);

  // Verify remaining members
  const finalMembers = await prisma.organizationMember.findMany({
    where: { organizationId: org.id },
    include: { user: true }
  });
  console.log('--- Final Organization Members in PostgreSQL: ---');
  finalMembers.forEach(m => console.log(`• ${m.user.name} (${m.user.email}) - Role: ${m.role}`));

  process.exit(0);
}

cleanDummyMembers().catch(err => {
  console.error('Error cleaning dummy members:', err);
  process.exit(1);
});

