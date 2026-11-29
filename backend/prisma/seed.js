const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting WorkSphere database seeding...');

  // 1. Create Organization
  const org = await prisma.organization.upsert({
    where: { slug: 'worksphere-guild' },
    update: {},
    create: {
      name: 'WorkSphere Engineering Guild',
      slug: 'worksphere-guild',
      domain: 'worksphere.io',
      plan: 'ENTERPRISE'
    }
  });

  console.log(`✅ Organization created: ${org.name} (${org.id})`);

  // Default password for demo squad accounts
  const passwordHash = await bcrypt.hash('worksphere123', 10);

  // 2. Create Users - Only genuine platform administrator & organization owner
  const usersData = [
    {
      id: 'usr_superadmin',
      email: 'superadmin@worksphere.io',
      name: 'WorkSphere SuperAdmin',
      initials: 'SA',
      avatarColor: '#DC2626',
      role: 'SUPER_ADMIN',
      jobTitle: '🛡️ Platform Super Administrator',
      department: 'Executive SRE',
      bio: 'Global platform governance, multi-tenant operations, compliance auditing, and security oversight.',
      status: 'online',
      isOrgMember: false
    },
    {
      id: 'usr_yash',
      email: 'yash@worksphere.io',
      name: 'Yash Pandey',
      initials: 'YP',
      avatarColor: '#FA6400',
      role: 'ORGANIZATION_OWNER',
      jobTitle: '👑 Lead System Architect & Owner',
      department: 'Core Platform',
      bio: 'Leading WorkSphere core platform architecture, distributed systems, and enterprise AI integrations.',
      status: 'online',
      isOrgMember: true
    }
  ];

  const usersMap = {};
  for (const u of usersData) {
    const { isOrgMember, ...userData } = u;
    const user = await prisma.user.upsert({
      where: { email: userData.email },
      update: { ...userData, passwordHash },
      create: { ...userData, passwordHash }
    });
    usersMap[userData.id] = user;

    if (isOrgMember) {
      // Add to Org Members
      await prisma.organizationMember.upsert({
        where: {
          organizationId_userId: {
            organizationId: org.id,
            userId: user.id
          }
        },
        update: { role: userData.role },
        create: {
          organizationId: org.id,
          userId: user.id,
          role: userData.role
        }
      });
    }
  }

  console.log(`✅ Seeded ${Object.keys(usersMap).length} verified accounts`);

  // 3. Create Sprints
  const sprint42 = await prisma.sprint.upsert({
    where: { id: 'sprint_42' },
    update: {},
    create: {
      id: 'sprint_42',
      name: 'Sprint 42',
      goal: 'Deploy stripe billing multi-currency gateway and automate AI ticket resolution.',
      status: 'active',
      startDate: new Date('2026-10-18'),
      endDate: new Date('2026-11-04'),
      targetPoints: 127,
      completedPoints: 85,
      organizationId: org.id
    }
  });

  // 4. Create Clients
  const clientsData = [
    { id: 'cli_stripe', name: 'Stripe Billing Global', company: 'Stripe, Inc.', email: 'billing@stripe.com', region: 'North America', dealValue: '$420,000', tier: 'Enterprise', status: 'Active', healthScore: 98 },
    { id: 'cli_spotify', name: 'Spotify Media AB', company: 'Spotify AB', email: 'eng@spotify.com', region: 'EMEA', dealValue: '$380,000', tier: 'Enterprise', status: 'Active', healthScore: 96 },
    { id: 'cli_dominos', name: "Domino's Digital Tech", company: "Domino's Pizza, Inc.", email: 'digital@dominos.com', region: 'EMEA', dealValue: '$290,000', tier: 'Scale', status: 'Active', healthScore: 94 },
    { id: 'cli_nasa', name: 'NASA Jet Propulsion Lab', company: 'NASA JPL', email: 'ops@jpl.nasa.gov', region: 'North America', dealValue: '$680,000', tier: 'Enterprise', status: 'Active', healthScore: 99 },
    { id: 'cli_airbnb', name: 'Airbnb Platform Core', company: 'Airbnb, Inc.', email: 'platform@airbnb.com', region: 'North America', dealValue: '$310,000', tier: 'Scale', status: 'Active', healthScore: 95 },
    { id: 'cli_canva', name: 'Canva Design Systems', company: 'Canva Pty Ltd', email: 'cloud@canva.com', region: 'APAC', dealValue: '$210,000', tier: 'Enterprise', status: 'Active', healthScore: 97 }
  ];

  const clientsMap = {};
  for (const c of clientsData) {
    const client = await prisma.client.upsert({
      where: { id: c.id },
      update: c,
      create: { ...c, organizationId: org.id }
    });
    clientsMap[c.id] = client;
  }
  console.log(`✅ Seeded ${clientsData.length} enterprise clients`);

  // 5. Create Projects
  const projectsData = [
    {
      id: 'prj_billing',
      key: 'SAM1',
      name: 'Billing System Integration',
      category: 'Software & Fintech',
      description: 'Stripe billing multi-currency webhook gateway and invoice reconciliation system.',
      status: 'active',
      dealsValue: '$420,000',
      deadline: new Date('2026-10-29'),
      progress: 75,
      color: '#FA6400',
      clientId: 'cli_stripe',
      managerId: usersMap['usr_yash'].id
    },
    {
      id: 'prj_software',
      key: 'MST',
      name: 'My Software Team',
      category: 'Cloud Infrastructure',
      description: 'Multi-cluster service mesh, automated canary pipelines, and distributed tracing.',
      status: 'active',
      dealsValue: '$280,000',
      deadline: new Date('2026-10-31'),
      progress: 60,
      color: '#2563EB',
      clientId: 'cli_spotify',
      managerId: usersMap['usr_yash'].id
    },
    {
      id: 'prj_docs',
      key: 'DOCS',
      name: 'WorkSphere Docs',
      category: 'Knowledge Management',
      description: 'Connected markdown specifications, Loom video embeds, and architectural RFCs.',
      status: 'completed',
      dealsValue: '$150,000',
      deadline: new Date('2026-10-21'),
      progress: 100,
      color: '#10B981',
      clientId: 'cli_dominos',
      managerId: usersMap['usr_yash'].id
    },
    {
      id: 'prj_ai',
      key: 'SPHERE',
      name: 'Autonomous Sphere AI',
      category: 'AI Agents & Automation',
      description: 'Enterprise AI teammate connecting Jira epics, Confluence specs, and automated verification.',
      status: 'active',
      dealsValue: '$680,000',
      deadline: new Date('2026-11-04'),
      progress: 45,
      color: '#8B5CF6',
      clientId: 'cli_nasa',
      managerId: usersMap['usr_yash'].id
    },
    {
      id: 'prj_itsm',
      key: 'ITSM',
      name: 'Enterprise IT Service Desk',
      category: 'IT Service Delivery',
      description: 'SLA countdown queues, automated ticket routing, and incident triage runbooks.',
      status: 'active',
      dealsValue: '$310,000',
      deadline: new Date('2026-11-08'),
      progress: 85,
      color: '#0D9488',
      clientId: 'cli_airbnb',
      managerId: usersMap['usr_yash'].id
    }
  ];

  for (const p of projectsData) {
    await prisma.project.upsert({
      where: {
        organizationId_key: {
          organizationId: org.id,
          key: p.key
        }
      },
      update: p,
      create: { ...p, organizationId: org.id }
    });
  }
  console.log(`✅ Seeded ${projectsData.length} core projects`);

  // 6. Create Tasks
  const tasksData = [
    {
      key: 'SAM1-10',
      title: 'Finalize Documentation for the Project',
      description: 'Complete the project architecture runbook, API documentation, and developer setup guides.',
      status: 'done',
      priority: 'high',
      points: 5,
      projectId: 'prj_billing',
      assigneeId: usersMap['usr_yash'].id,
      reporterId: usersMap['usr_yash'].id,
      sprintId: sprint42.id,
      type: 'Task'
    },
    {
      key: 'SAM1-9',
      title: 'Optimize Performance of the Application',
      description: 'Profile Redis cache hit rates, minify bundle chunks, and optimize database indexing.',
      status: 'todo',
      priority: 'high',
      points: 5,
      projectId: 'prj_billing',
      assigneeId: usersMap['usr_yash'].id,
      reporterId: usersMap['usr_yash'].id,
      sprintId: sprint42.id,
      type: 'Task'
    },
    {
      key: 'SAM1-8',
      title: 'Develop Transaction History Feature',
      description: 'Build paginated transaction ledger with filters for pending, cleared, and refunded transactions.',
      status: 'in_progress',
      priority: 'high',
      points: 8,
      projectId: 'prj_billing',
      assigneeId: usersMap['usr_yash'].id,
      reporterId: usersMap['usr_yash'].id,
      sprintId: sprint42.id,
      type: 'Task'
    },
    {
      key: 'SAM1-7',
      title: 'Create Wallet Integration',
      description: 'Integrate Apple Pay, Google Pay, and bank debit rails into the checkout pipeline.',
      status: 'in_progress',
      priority: 'urgent',
      points: 8,
      projectId: 'prj_billing',
      assigneeId: usersMap['usr_yash'].id,
      reporterId: usersMap['usr_yash'].id,
      sprintId: sprint42.id,
      type: 'Task'
    },
    {
      key: 'SAM1-6',
      title: 'Set Up Notifications for Users',
      description: 'Configure transactional email webhooks and SMS alerts for billing receipts.',
      status: 'done',
      priority: 'medium',
      points: 3,
      projectId: 'prj_billing',
      assigneeId: usersMap['usr_yash'].id,
      reporterId: usersMap['usr_yash'].id,
      sprintId: sprint42.id,
      type: 'Task'
    },
    {
      key: 'MST-1',
      title: 'Setup Kubernetes Ingress Controller',
      description: 'Deploy ingress-nginx with cert-manager automated Let\'s Encrypt SSL rotation.',
      status: 'done',
      priority: 'high',
      points: 8,
      projectId: 'prj_software',
      assigneeId: usersMap['usr_yash'].id,
      reporterId: usersMap['usr_yash'].id,
      sprintId: sprint42.id,
      type: 'Task'
    },
    {
      key: 'MST-2',
      title: 'Multi-cluster Canary Deployments',
      description: 'Configure Argo Rollouts with Prometheus metric analysis for automated rollbacks.',
      status: 'in_progress',
      priority: 'high',
      points: 5,
      projectId: 'prj_software',
      assigneeId: usersMap['usr_yash'].id,
      reporterId: usersMap['usr_yash'].id,
      sprintId: sprint42.id,
      type: 'Task'
    },
    {
      key: 'SPHERE-1',
      title: 'Sphere AI Vector Embeddings Pipeline',
      description: 'Index Confluence documents and Jira epics into pgvector database for RAG retrieval.',
      status: 'in_progress',
      priority: 'high',
      points: 8,
      projectId: 'prj_ai',
      assigneeId: usersMap['usr_yash'].id,
      reporterId: usersMap['usr_yash'].id,
      sprintId: sprint42.id,
      type: 'Story'
    }
  ];

  for (const t of tasksData) {
    await prisma.task.upsert({
      where: {
        organizationId_key: {
          organizationId: org.id,
          key: t.key
        }
      },
      update: t,
      create: { ...t, organizationId: org.id }
    });
  }
  console.log(`✅ Seeded ${tasksData.length} sprint tasks`);

  // 7. Seed Meeting Notes
  const notesData = [
    {
      title: 'Brainstorming for Product Development',
      content: 'Key takeaways: 1. Finalize multi-currency payment intents. 2. Implement automated idempotency keys on retry. 3. Target <250ms p99 latency in production.',
      spaceTag: 'Billing System Dev',
      category: 'Standup',
      isPinned: true,
      authorId: usersMap['usr_yash'].id,
      organizationId: org.id
    },
    {
      title: 'Sprint 42 Architecture Review',
      content: 'Reviewed ingress routing & zero-trust service mesh. All microservices now enforce mTLS token verification and circuit breakers.',
      spaceTag: 'My Software Team',
      category: 'Architecture',
      isPinned: false,
      authorId: usersMap['usr_yash'].id,
      organizationId: org.id
    },
    {
      title: 'Sphere AI Autonomy Guardrails',
      content: 'Rovo agent safe-actions policy defined. Write actions require explicit human confirmation prompt in chat.',
      spaceTag: 'Autonomous Sphere AI',
      category: 'RFC',
      isPinned: false,
      authorId: usersMap['usr_yash'].id,
      organizationId: org.id
    }
  ];

  for (const n of notesData) {
    await prisma.meetingNotes.create({
      data: n
    });
  }
  console.log(`✅ Seeded ${notesData.length} meeting notes`);

  // 8. Seed Integrations
  const integrationsData = [
    { provider: 'slack', name: 'Slack Enterprise Grid', status: 'connected', organizationId: org.id },
    { provider: 'github', name: 'GitHub Enterprise', status: 'connected', organizationId: org.id },
    { provider: 'jira', name: 'Jira Software Cloud', status: 'connected', organizationId: org.id },
    { provider: 'discord', name: 'Discord Alerts Bot', status: 'connected', organizationId: org.id },
    { provider: 'google_calendar', name: 'Google Workspace Calendar', status: 'connected', organizationId: org.id }
  ];

  for (const i of integrationsData) {
    await prisma.integration.upsert({
      where: {
        organizationId_provider: {
          organizationId: org.id,
          provider: i.provider
        }
      },
      update: i,
      create: i
    });
  }
  console.log(`✅ Seeded ${integrationsData.length} integrations`);

  // 9. Seed Activities
  const activitiesData = [
    { icon: '🚀', bg: '#EFF6FF', action: 'deployed Billing System Dev v2.4 to staging sandbox', entityType: 'project', userId: usersMap['usr_yash'].id },
    { icon: '✅', bg: '#ECFDF5', action: 'completed checkout wireframes & responsive tokens', entityType: 'task', userId: usersMap['usr_yash'].id },
    { icon: '🐙', bg: '#F5F3FF', action: 'merged pull request #42 in worksphere-api repo', entityType: 'integration', userId: usersMap['usr_yash'].id },
    { icon: '⚡', bg: '#FFFBEB', action: 'optimized multi-cluster ingress routing latency to 368ms', entityType: 'project', userId: usersMap['usr_yash'].id }
  ];

  for (const a of activitiesData) {
    await prisma.activityLog.create({
      data: {
        ...a,
        organizationId: org.id
      }
    });
  }
  console.log(`✅ Seeded ${activitiesData.length} activity stream logs`);

  // 10. Seed Subscription
  const sub = await prisma.subscription.upsert({
    where: { organizationId: org.id },
    update: {},
    create: {
      organizationId: org.id,
      plan: 'ENTERPRISE',
      status: 'ACTIVE',
      maxProjects: 100,
      maxUsers: 50,
      maxStorageMb: 25000,
      currentPeriodStart: new Date(),
      currentPeriodEnd: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)
    }
  });
  console.log(`✅ Seeded Subscription: ${sub.plan} (${sub.status})`);

  // 11. Seed Invoices
  await prisma.invoice.createMany({
    data: [
      {
        organizationId: org.id,
        amount: 29900,
        currency: 'usd',
        status: 'paid',
        stripeInvoiceId: 'in_1P99xK2eZvKYlo2CLiveTest',
        description: 'WorkSphere Enterprise Annual Plan (50 Seats)',
        paidAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
      },
      {
        organizationId: org.id,
        amount: 4900,
        currency: 'usd',
        status: 'paid',
        stripeInvoiceId: 'in_1P88wM2eZvKYlo2CAddon',
        description: 'AI Autonomous Agent Add-on (10,000 credits)',
        paidAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000)
      }
    ],
    skipDuplicates: true
  });
  console.log('✅ Seeded Billing Invoices');

  // 12. Seed Milestones on Billing Project
  const billingProject = await prisma.project.findFirst({
    where: { key: 'SAM1', organizationId: org.id }
  });

  if (billingProject) {
    await prisma.milestone.createMany({
      data: [
        {
          projectId: billingProject.id,
          title: 'Multi-Currency Checkout Engine',
          description: 'Support USD, EUR, GBP and real-time FX hedging on checkout',
          status: 'in_progress',
          progress: 85,
          dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000)
        },
        {
          projectId: billingProject.id,
          title: 'PCI-DSS Level 1 Audit & Vaulting',
          description: 'Zero plaintext credit card storage verification with automated quarterly scan',
          status: 'completed',
          progress: 100,
          dueDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000)
        }
      ],
      skipDuplicates: true
    });
    console.log('✅ Seeded Project Milestones');
  }

  console.log('🎉 Seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

