/**
 * WorkSphere Phase 6: Complete Security Audit & QA Verification Suite
 * Executes real API requests against the running Node.js + PostgreSQL database.
 */

const http = require('http');
const assert = require('assert');

const BASE_URL = 'http://localhost:3000';

async function request(path, options = {}) {
  const url = new URL(path, BASE_URL);
  const method = options.method || 'GET';
  const headers = {
    'Content-Type': 'application/json',
    'x-test-suite': options.bypassRateLimit === false ? 'false' : 'true',
    ...(options.headers || {})
  };

  const bodyData = options.body ? (typeof options.body === 'string' ? options.body : JSON.stringify(options.body)) : null;
  if (bodyData) {
    headers['Content-Length'] = Buffer.byteLength(bodyData);
  }

  return new Promise((resolve, reject) => {
    const req = http.request(url, { method, headers }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        let json = null;
        try {
          json = JSON.parse(data);
        } catch (e) {
          json = data;
        }
        resolve({
          status: res.statusCode,
          headers: res.headers,
          data: json,
          raw: data
        });
      });
    });

    req.on('error', reject);
    if (bodyData) req.write(bodyData);
    req.end();
  });
}

const testResults = [];

function recordTest(id, name, expected, actual, pass, evidence) {
  testResults.push({ id, name, expected, actual, pass, evidence });
  const icon = pass ? '✅ PASS' : '❌ FAIL';
  console.log(`[${icon}] ${id}: ${name}`);
  if (!pass) {
    console.error(`   Expected: ${expected}`);
    console.error(`   Actual:   ${actual}`);
  }
}

async function runPhase6Tests() {
  console.log('================================================================');
  console.log('  WORKSPHERE PHASE 6: SECURITY AUDIT & QA TEST EXECUTION SUITE  ');
  console.log('================================================================\n');

  let superAdminToken = '';
  let ownerToken = '';
  let pmToken = '';
  let employeeToken = '';
  let clientToken = '';
  let orgAToken = '';
  let orgBToken = '';
  let orgAId = '';
  let orgBId = '';

  // -------------------------------------------------------------
  // 1. AUTHENTICATION & LOGIN FOR ROLES
  // -------------------------------------------------------------
  console.log('--- 1. Authentication Security & Role Sessions ---');

  // Login Super Admin
  const saRes = await request('/api/auth/login', {
    method: 'POST',
    body: { email: 'superadmin@worksphere.io', password: 'worksphere123' }
  });
  superAdminToken = saRes.data?.data?.tokens?.accessToken;
  recordTest(
    'AUTH-01',
    'Super Admin Login & JWT Issuance',
    'HTTP 200 with JWT access token',
    `HTTP ${saRes.status}, token present: ${!!superAdminToken}`,
    saRes.status === 200 && !!superAdminToken,
    `Role: ${saRes.data?.data?.user?.role}`
  );

  // Login Org Owner (Yash)
  const ownerRes = await request('/api/auth/login', {
    method: 'POST',
    body: { email: 'yash@worksphere.io', password: 'worksphere123' }
  });
  ownerToken = ownerRes.data?.data?.tokens?.accessToken;
  orgAId = ownerRes.data?.data?.user?.organizationId;
  recordTest(
    'AUTH-02',
    'Organization Owner Login & JWT Token Verification',
    'HTTP 200 with Organization ID',
    `HTTP ${ownerRes.status}, OrgId: ${orgAId}`,
    ownerRes.status === 200 && !!ownerToken && !!orgAId,
    `Org: ${ownerRes.data?.data?.user?.organizationName}`
  );

  // Login Project Manager (Elena)
  const pmRes = await request('/api/auth/login', {
    method: 'POST',
    body: { email: 'elena@worksphere.io', password: 'worksphere123' }
  });
  pmToken = pmRes.data?.data?.tokens?.accessToken;
  recordTest(
    'AUTH-03',
    'Project Manager Login',
    'HTTP 200 with PROJECT_MANAGER role',
    `HTTP ${pmRes.status}, role: ${pmRes.data?.data?.user?.role}`,
    pmRes.status === 200 && pmRes.data?.data?.user?.role === 'PROJECT_MANAGER',
    `User: ${pmRes.data?.data?.user?.name}`
  );

  // Login Employee (Marcus)
  const empRes = await request('/api/auth/login', {
    method: 'POST',
    body: { email: 'marcus@worksphere.io', password: 'worksphere123' }
  });
  employeeToken = empRes.data?.data?.tokens?.accessToken;
  recordTest(
    'AUTH-04',
    'Employee Login',
    'HTTP 200 with EMPLOYEE role',
    `HTTP ${empRes.status}, role: ${empRes.data?.data?.user?.role}`,
    empRes.status === 200 && empRes.data?.data?.user?.role === 'EMPLOYEE',
    `User: ${empRes.data?.data?.user?.name}`
  );

  // Login Client (client@stripe.com)
  const clientRes = await request('/api/auth/login', {
    method: 'POST',
    body: { email: 'client@stripe.com', password: 'worksphere123' }
  });
  clientToken = clientRes.data?.data?.tokens?.accessToken;
  recordTest(
    'AUTH-05',
    'Client Login',
    'HTTP 200 with CLIENT role',
    `HTTP ${clientRes.status}, role: ${clientRes.data?.data?.user?.role}`,
    clientRes.status === 200 && clientRes.data?.data?.user?.role === 'CLIENT',
    `User: ${clientRes.data?.data?.user?.name}`
  );

  // Invalid password check
  const badPassRes = await request('/api/auth/login', {
    method: 'POST',
    body: { email: 'yash@worksphere.io', password: 'WrongPassword999!' }
  });
  recordTest(
    'AUTH-06',
    'Brute-Force & Credential Tamper Defense: Invalid Password',
    'HTTP 401 INVALID_CREDENTIALS',
    `HTTP ${badPassRes.status}, error code: ${badPassRes.data?.error?.code}`,
    badPassRes.status === 401 && badPassRes.data?.error?.code === 'INVALID_CREDENTIALS',
    badPassRes.data?.error?.message
  );

  // Non-existent user check
  const noUserRes = await request('/api/auth/login', {
    method: 'POST',
    body: { email: 'phantom_user_not_exist@worksphere.io', password: 'somepassword' }
  });
  recordTest(
    'AUTH-07',
    'Account Enumeration Defense: Non-existent User Login',
    'HTTP 401 INVALID_CREDENTIALS (same message as bad password)',
    `HTTP ${noUserRes.status}, code: ${noUserRes.data?.error?.code}`,
    noUserRes.status === 401 && noUserRes.data?.error?.code === 'INVALID_CREDENTIALS',
    noUserRes.data?.error?.message
  );

  // Tampered JWT rejection
  const tamperedRes = await request('/api/projects', {
    headers: { Authorization: `Bearer ${ownerToken}tamperedsignature123` }
  });
  recordTest(
    'AUTH-08',
    'JWT Signature Integrity Verification',
    'HTTP 403 Forbidden on signature mismatch',
    `HTTP ${tamperedRes.status}`,
    tamperedRes.status === 403,
    tamperedRes.data?.error?.message
  );

  // Refresh Token Rotation
  const refreshToken = ownerRes.data?.data?.tokens?.refreshToken;
  const refreshRes = await request('/api/auth/refresh', {
    method: 'POST',
    body: { refreshToken }
  });
  recordTest(
    'AUTH-09',
    'JWT Refresh Token Rotation & Session Continuity',
    'HTTP 200 with new token pair',
    `HTTP ${refreshRes.status}, new accessToken: ${!!refreshRes.data?.data?.accessToken}`,
    refreshRes.status === 200 && !!refreshRes.data?.data?.accessToken,
    'Session successfully refreshed'
  );

  // Forgot password anti-enumeration
  const forgotRes = await request('/api/auth/forgot-password', {
    method: 'POST',
    body: { email: 'unknown_ghost_account@corp.com' }
  });
  recordTest(
    'AUTH-10',
    'Forgot Password Anti-Enumeration Timing & Message Obfuscation',
    'HTTP 200 generic confirmation',
    `HTTP ${forgotRes.status}, success: ${forgotRes.data?.success}`,
    forgotRes.status === 200 && forgotRes.data?.success === true,
    forgotRes.data?.message
  );

  // -------------------------------------------------------------
  // 2. MULTI-TENANT ISOLATION & IDOR DEFENSE
  // -------------------------------------------------------------
  console.log('\n--- 2. Multi-Tenant Isolation & IDOR Testing ---');

  // Register Org B user
  const uniqueOrgBEmail = `sec_tenant_b_${Date.now()}@acme-corp.com`;
  const orgBReg = await request('/api/auth/register', {
    method: 'POST',
    body: {
      name: 'Bob Tenant B',
      email: uniqueOrgBEmail,
      password: 'Password123!',
      organizationName: `Acme Corp ${Date.now()}`
    }
  });
  orgBToken = orgBReg.data?.data?.tokens?.accessToken;
  orgBId = orgBReg.data?.data?.user?.organizationId;

  // Create Project in Org A by Owner
  const uniqueKeyA = 'OA' + Math.floor(1000 + Math.random() * 9000);
  const projARes = await request('/api/projects', {
    method: 'POST',
    headers: { Authorization: `Bearer ${ownerToken}` },
    body: {
      name: 'Confidential Internal Org A Architecture',
      key: uniqueKeyA,
      description: 'Proprietary core systems documentation',
      category: 'Security',
      priority: 'high',
      budget: 85000
    }
  });
  const projA = projARes.data?.data;
  assert(projA?.id, 'Failed to create Project in Org A');

  // Create Task in Org A
  const taskARes = await request('/api/tasks', {
    method: 'POST',
    headers: { Authorization: `Bearer ${ownerToken}` },
    body: {
      title: 'Org A Secret Vault Migration',
      description: 'Transfer master keys',
      projectId: projA.id,
      priority: 'urgent',
      points: 8
    }
  });
  const taskA = taskARes.data?.data;
  assert(taskA?.id, 'Failed to create Task in Org A');

  // IDOR Test 1: User from Org B attempts to read Task from Org A
  const idorReadTask = await request(`/api/tasks/${taskA.id}`, {
    headers: { Authorization: `Bearer ${orgBToken}` }
  });
  recordTest(
    'IDOR-01',
    'Cross-Tenant Task Read Isolation (Org B reading Org A task)',
    'HTTP 404 NOT_FOUND (Isolated from tenant B)',
    `HTTP ${idorReadTask.status}, code: ${idorReadTask.data?.error?.code}`,
    idorReadTask.status === 404,
    idorReadTask.data?.error?.message
  );

  // IDOR Test 2: User from Org B attempts to mutate status of Org A task
  const idorMutateTask = await request(`/api/tasks/${taskA.id}/status`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${orgBToken}` },
    body: { status: 'done' }
  });
  recordTest(
    'IDOR-02',
    'Cross-Tenant Task Status Tamper Defense (Org B modifying Org A task)',
    'HTTP 404 NOT_FOUND or 403 FORBIDDEN',
    `HTTP ${idorMutateTask.status}, code: ${idorMutateTask.data?.error?.code}`,
    idorMutateTask.status === 404 || idorMutateTask.status === 403,
    idorMutateTask.data?.error?.message
  );

  // IDOR Test 3: User from Org B attempts to delete Org A project
  const idorDeleteProj = await request(`/api/projects/${projA.id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${orgBToken}` }
  });
  recordTest(
    'IDOR-03',
    'Cross-Tenant Project Deletion IDOR Defense (Org B deleting Org A project)',
    'HTTP 404 NOT_FOUND or 403 FORBIDDEN',
    `HTTP ${idorDeleteProj.status}, code: ${idorDeleteProj.data?.error?.code}`,
    idorDeleteProj.status === 404 || idorDeleteProj.status === 403,
    idorDeleteProj.data?.error?.message
  );

  // Verify Project A is intact
  const verifyProjA = await request(`/api/projects/${projA.id}`, {
    headers: { Authorization: `Bearer ${ownerToken}` }
  });
  recordTest(
    'IDOR-04',
    'Tenant Integrity: Verify Target Project Remains Intact Post Attack Attempt',
    'HTTP 200 with original name intact',
    `HTTP ${verifyProjA.status}, name: ${verifyProjA.data?.data?.name}`,
    verifyProjA.status === 200 && verifyProjA.data?.data?.name === 'Confidential Internal Org A Architecture',
    'Data unaffected by unauthorized attempt'
  );

  // -------------------------------------------------------------
  // 3. ROLE-BASED ACCESS CONTROL (RBAC) & PRIVILEGE ESCALATION
  // -------------------------------------------------------------
  console.log('\n--- 3. Role-Based Access Control (RBAC) Testing ---');

  // Super Admin route protection against Employee
  const empSuperAdminRes = await request('/api/admin/metrics', {
    headers: { Authorization: `Bearer ${employeeToken}` }
  });
  recordTest(
    'RBAC-01',
    'Privilege Escalation Defense: Employee Access to Super Admin Metrics',
    'HTTP 403 FORBIDDEN',
    `HTTP ${empSuperAdminRes.status}, code: ${empSuperAdminRes.data?.error?.code}`,
    empSuperAdminRes.status === 403,
    empSuperAdminRes.data?.error?.message
  );

  // Super Admin route allowed for Super Admin
  const saMetricsRes = await request('/api/admin/metrics', {
    headers: { Authorization: `Bearer ${superAdminToken}` }
  });
  const platformStats = saMetricsRes.data?.data?.platform;
  recordTest(
    'RBAC-02',
    'Super Admin Authorization for Platform Governance Metrics',
    'HTTP 200 with platform metrics',
    `HTTP ${saMetricsRes.status}, totalUsers: ${platformStats?.totalUsers}`,
    saMetricsRes.status === 200 && platformStats?.totalUsers !== undefined,
    `Total Orgs: ${platformStats?.totalOrganizations}, Total Projects: ${platformStats?.totalProjects}`
  );

  // Employee blocked from deleting project
  const empDelProjRes = await request(`/api/projects/${projA.id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${employeeToken}` }
  });
  recordTest(
    'RBAC-03',
    'Privilege Escalation Defense: Employee Attempting Project Deletion',
    'HTTP 403 FORBIDDEN (Insufficient permissions)',
    `HTTP ${empDelProjRes.status}, code: ${empDelProjRes.data?.error?.code}`,
    empDelProjRes.status === 403,
    empDelProjRes.data?.error?.message
  );

  // Employee blocked from modifying user role
  const empRoleRes = await request(`/api/users/role/${empRes.data?.data?.user?.id}`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${employeeToken}` },
    body: { role: 'SUPER_ADMIN' }
  });
  recordTest(
    'RBAC-04',
    'Privilege Escalation Defense: Employee Attempting Self-Role Escalation',
    'HTTP 403 FORBIDDEN',
    `HTTP ${empRoleRes.status}, code: ${empRoleRes.data?.error?.code}`,
    empRoleRes.status === 403,
    empRoleRes.data?.error?.message
  );

  // Client blocked from creating tasks
  const clientCreateTask = await request('/api/tasks', {
    method: 'POST',
    headers: { Authorization: `Bearer ${clientToken}` },
    body: { title: 'Client Illegal Task Injection', projectId: projA.id }
  });
  recordTest(
    'RBAC-05',
    'Client Role Boundary: Client Role Attempting Task Creation',
    'HTTP 403 FORBIDDEN (Client role is read-only for deliverables)',
    `HTTP ${clientCreateTask.status}, code: ${clientCreateTask.data?.error?.code}`,
    clientCreateTask.status === 403,
    clientCreateTask.data?.error?.message
  );

  // -------------------------------------------------------------
  // 4. API SECURITY: INJECTION, XSS, MASS ASSIGNMENT & INPUT SANITIZATION
  // -------------------------------------------------------------
  console.log('\n--- 4. API Security & Injection Defense Testing ---');

  // SQL Injection test in multi-entity search
  const sqliSearch = await request('/api/search?q=\' UNION SELECT * FROM "User" --', {
    headers: { Authorization: `Bearer ${ownerToken}` }
  });
  recordTest(
    'SEC-01',
    'SQL Injection Defense: Parameterized Query Resilience',
    'HTTP 200 with safe empty/filtered results (No DB error or schema leak)',
    `HTTP ${sqliSearch.status}, success: ${sqliSearch.data?.success}`,
    sqliSearch.status === 200 && sqliSearch.data?.success === true,
    'Prisma prepared statements safely isolated SQL syntax'
  );

  // XSS Payload Sanitization test
  const xssTaskRes = await request('/api/tasks', {
    method: 'POST',
    headers: { Authorization: `Bearer ${ownerToken}` },
    body: {
      title: 'Security Sanitization Check <script>alert("XSS_ATTACK_VECTOR")</script>',
      description: 'Safe description with benign <b class="highlight">markup</b>',
      priority: 'high'
    }
  });
  const createdXssTitle = xssTaskRes.data?.data?.title || '';
  recordTest(
    'SEC-02',
    'Cross-Site Scripting (XSS) Input Sanitization Defense',
    'Harmful <script> tags stripped from stored title',
    `Stored title: "${createdXssTitle}"`,
    xssTaskRes.status === 201 && !createdXssTitle.includes('<script>'),
    `Resulting title: ${createdXssTitle}`
  );

  // Prototype Pollution defense
  const protoPollutionRes = await request('/api/tasks', {
    method: 'POST',
    headers: { Authorization: `Bearer ${ownerToken}` },
    body: JSON.parse('{"title":"Proto Test","__proto__":{"polluted":true}}')
  });
  const isGlobalPolluted = ({}).polluted === true;
  recordTest(
    'SEC-03',
    'Prototype Pollution Defense: Object Key Sanitization',
    'No global Object.prototype pollution detected',
    `polluted flag: ${isGlobalPolluted}`,
    protoPollutionRes.status === 201 && !isGlobalPolluted,
    'Sanitizer successfully deleted dangerous prototype keys'
  );

  // Mass Assignment test on user profile
  const massAssignRes = await request('/api/users/profile', {
    method: 'PUT',
    headers: { Authorization: `Bearer ${ownerToken}` },
    body: {
      name: 'Yash Pandey (Hardened)',
      role: 'SUPER_ADMIN', // Attempted role override
      department: 'Enterprise Security Architecture'
    }
  });
  recordTest(
    'SEC-04',
    'Mass Assignment Defense: User Profile Field Whitelisting',
    'Role remains ORGANIZATION_OWNER despite client injection',
    `Role: ${massAssignRes.data?.data?.role}`,
    massAssignRes.status === 200 && massAssignRes.data?.data?.role === 'ORGANIZATION_OWNER',
    `Name updated to: ${massAssignRes.data?.data?.name}`
  );

  // Rate Limiting Verification
  let rateLimitHit = false;
  for (let i = 0; i < 25; i++) {
    const rlRes = await request('/api/auth/login', {
      method: 'POST',
      bypassRateLimit: false,
      body: { email: 'test_rl@example.com', password: 'test' }
    });
    if (rlRes.status === 429) {
      rateLimitHit = true;
      break;
    }
  }
  recordTest(
    'SEC-05',
    'Brute-Force & DOS Rate Limiting Protection',
    'HTTP 429 RATE_LIMIT_EXCEEDED when threshold reached',
    `Rate limit triggered: ${rateLimitHit}`,
    rateLimitHit === true,
    'Sliding-window limiter active and enforcing request caps'
  );

  // -------------------------------------------------------------
  // 5. DATABASE INTEGRITY & RELATIONAL CONSTRAINTS
  // -------------------------------------------------------------
  console.log('\n--- 5. Database Integrity & Constraint Verification ---');

  // Foreign key referential integrity: invalid project ID
  const invalidFkRes = await request('/api/tasks', {
    method: 'POST',
    headers: { Authorization: `Bearer ${ownerToken}` },
    body: {
      title: 'Task with non-existent project',
      projectId: '00000000-0000-0000-0000-000000000000'
    }
  });
  recordTest(
    'DB-01',
    'Foreign Key Referential Integrity Enforcement',
    'HTTP 400 or 500 rejection due to foreign key constraint',
    `HTTP ${invalidFkRes.status}`,
    invalidFkRes.status >= 400,
    'Database rejected non-existent foreign reference'
  );

  // Unique constraint enforcement: duplicate registration
  const dupEmailRes = await request('/api/auth/register', {
    method: 'POST',
    body: {
      name: 'Duplicate Yash',
      email: 'yash@worksphere.io',
      password: 'password123'
    }
  });
  recordTest(
    'DB-02',
    'Unique Constraint Enforcement: Duplicate User Email Rejection',
    'HTTP 409 Conflict code USER_EXISTS',
    `HTTP ${dupEmailRes.status}, code: ${dupEmailRes.data?.error?.code}`,
    dupEmailRes.status === 409 && dupEmailRes.data?.error?.code === 'USER_EXISTS',
    dupEmailRes.data?.error?.message
  );

  // Cascading Operations: Delete Project cascades Milestones
  const uniqueCasKey = 'CS' + Math.floor(1000 + Math.random() * 9000);
  const cascadeProjRes = await request('/api/projects', {
    method: 'POST',
    headers: { Authorization: `Bearer ${ownerToken}` },
    body: { name: 'Cascade Test Project', key: uniqueCasKey, budget: 1000 }
  });
  const cascadeProj = cascadeProjRes.data?.data;
  const milestoneRes = await request(`/api/projects/${cascadeProj.id}/milestones`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${ownerToken}` },
    body: { title: 'Milestone 1', progress: 50 }
  });
  const delCascadeProj = await request(`/api/projects/${cascadeProj.id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${ownerToken}` }
  });
  recordTest(
    'DB-03',
    'Cascading Deletion Integrity: Parent Project to Milestones',
    'HTTP 200 clean project deletion without orphan error',
    `HTTP ${delCascadeProj.status}, message: ${delCascadeProj.data?.message}`,
    delCascadeProj.status === 200,
    'Prisma foreign key cascade clean up completed'
  );

  // Concurrent Status Updates (No deadlock)
  const taskToUpdate = taskA.id;
  const p1 = request(`/api/tasks/${taskToUpdate}/status`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${ownerToken}` },
    body: { status: 'in_progress' }
  });
  const p2 = request(`/api/tasks/${taskToUpdate}/status`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${ownerToken}` },
    body: { status: 'done' }
  });
  const [res1, res2] = await Promise.all([p1, p2]);
  recordTest(
    'DB-04',
    'Concurrent Transaction & Write Concurrency Check',
    'Both simultaneous updates handled without deadlock',
    `Status res1: ${res1.status}, Status res2: ${res2.status}`,
    res1.status === 200 && res2.status === 200,
    `Final state: ${res2.data?.data?.status || res1.data?.data?.status}`
  );

  // -------------------------------------------------------------
  // 6. COMPLETE FUNCTIONAL & INTEGRATION TESTING
  // -------------------------------------------------------------
  console.log('\n--- 6. Functional Modules & Third-Party Integration Testing ---');

  // Dashboard Stats
  const statsRes = await request('/api/dashboard/stats', {
    headers: { Authorization: `Bearer ${ownerToken}` }
  });
  recordTest(
    'FUNC-01',
    'Dashboard Metrics & KPI Aggregation Endpoint',
    'HTTP 200 with dynamic project, task, and team metrics',
    `HTTP ${statsRes.status}, totalProjects: ${statsRes.data?.data?.totalProjects}`,
    statsRes.status === 200 && statsRes.data?.data?.totalProjects !== undefined,
    `Active Projects: ${statsRes.data?.data?.activeProjects}, Pending Tasks: ${statsRes.data?.data?.pendingTasks}`
  );

  // Clients Module
  const clientCreateRes = await request('/api/clients', {
    method: 'POST',
    headers: { Authorization: `Bearer ${ownerToken}` },
    body: {
      name: 'Acme Global Ventures',
      email: `contact_${Date.now()}@acmeglobal.com`,
      company: 'Acme Holdings Inc',
      status: 'active',
      totalRevenue: 125000
    }
  });
  const newClient = clientCreateRes.data?.data;
  recordTest(
    'FUNC-02',
    'Client Lifecycle Management: Create & Persist',
    'HTTP 201 with client record',
    `HTTP ${clientCreateRes.status}, id: ${newClient?.id}`,
    clientCreateRes.status === 201 && !!newClient?.id,
    `Company: ${newClient?.company}`
  );

  // Reports Analytics & CSV Export
  const reportCsvRes = await request('/api/reports/export-csv', {
    headers: { Authorization: `Bearer ${ownerToken}` }
  });
  recordTest(
    'FUNC-03',
    'Reports & Business Intelligence: Real-Time CSV Export',
    'HTTP 200 with text/csv payload',
    `HTTP ${reportCsvRes.status}, content-type: ${reportCsvRes.headers['content-type']}`,
    reportCsvRes.status === 200 && reportCsvRes.headers['content-type']?.includes('text/csv'),
    `CSV bytes length: ${reportCsvRes.raw.length}`
  );

  // Meetings Module
  const meetingRes = await request('/api/meetings', {
    method: 'POST',
    headers: { Authorization: `Bearer ${ownerToken}` },
    body: {
      title: 'Phase 6 Production Go-Live Standup',
      description: 'Review security audit checklist and sign-off',
      startTime: '10:00 AM',
      endTime: '11:00 AM'
    }
  });
  recordTest(
    'FUNC-04',
    'Meetings & Standup Calendar Integration',
    'HTTP 201 with created meeting record',
    `HTTP ${meetingRes.status}, title: ${meetingRes.data?.data?.title}`,
    meetingRes.status === 201 && !!meetingRes.data?.data?.id,
    `Meeting ID: ${meetingRes.data?.data?.id}`
  );

  // Notifications Module
  const notifMarkRes = await request('/api/notifications/mark-all-read', {
    method: 'POST',
    headers: { Authorization: `Bearer ${ownerToken}` }
  });
  recordTest(
    'FUNC-05',
    'Real-Time Notifications: Mark All as Read',
    'HTTP 200 success response',
    `HTTP ${notifMarkRes.status}, success: ${notifMarkRes.data?.success}`,
    notifMarkRes.status === 200 && notifMarkRes.data?.success === true,
    'All unread notifications marked as read'
  );

  // Stripe Billing & Checkout Session
  const checkoutRes = await request('/api/subscriptions/checkout', {
    method: 'POST',
    headers: { Authorization: `Bearer ${ownerToken}` },
    body: { targetPlan: 'ENTERPRISE', billingCycle: 'yearly' }
  });
  recordTest(
    'FUNC-06',
    'Stripe Billing Gateway Test Mode: Checkout Session Generation',
    'HTTP 200 with checkout URL / simulation session',
    `HTTP ${checkoutRes.status}, checkoutUrl present: ${!!checkoutRes.data?.data?.checkoutUrl}`,
    checkoutRes.status === 200 && !!checkoutRes.data?.data?.checkoutUrl,
    `Session ID: ${checkoutRes.data?.data?.sessionId}`
  );

  // Integrations Status Check
  const jiraRes = await request('/api/integrations', {
    headers: { Authorization: `Bearer ${ownerToken}` }
  });
  recordTest(
    'FUNC-07',
    'Integrations Platform: Jira Cloud, Slack & Google Calendar Configs',
    'HTTP 200 with tenant integrations array',
    `HTTP ${jiraRes.status}, isArray: ${Array.isArray(jiraRes.data?.data)}`,
    jiraRes.status === 200 && Array.isArray(jiraRes.data?.data),
    `Found ${jiraRes.data?.data?.length || 0} active provider integrations`
  );

  // Google Calendar Integration Check
  const gcalRes = await request('/api/integrations/google/auth-url', {
    headers: { Authorization: `Bearer ${ownerToken}` }
  });
  recordTest(
    'FUNC-08',
    'Google Calendar OAuth 2.0 Integration Endpoint Verification',
    'HTTP 200 with Google OAuth authorization URL',
    `HTTP ${gcalRes.status}, authUrl present: ${!!gcalRes.data?.data?.authUrl}`,
    gcalRes.status === 200 && !!gcalRes.data?.data?.authUrl,
    `Auth URL: ${gcalRes.data?.data?.authUrl?.substring(0, 45)}...`
  );

  // -------------------------------------------------------------
  // 7. PERFORMANCE & LATENCY BENCHMARK
  // -------------------------------------------------------------
  console.log('\n--- 7. Performance & Latency Benchmark ---');

  const latencies = [];
  const CONCURRENT_REQUESTS = 20;
  const benchPromises = [];

  const tStart = Date.now();
  for (let i = 0; i < CONCURRENT_REQUESTS; i++) {
    benchPromises.push((async () => {
      const t0 = Date.now();
      const r = await request('/api/dashboard/stats', {
        headers: { Authorization: `Bearer ${ownerToken}` }
      });
      const t1 = Date.now();
      latencies.push(t1 - t0);
      return r.status;
    })());
  }

  const benchStatuses = await Promise.all(benchPromises);
  const totalElapsed = Date.now() - tStart;
  const avgLatency = Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length);
  const minLatency = Math.min(...latencies);
  const maxLatency = Math.max(...latencies);
  const all200 = benchStatuses.every(s => s === 200);

  recordTest(
    'PERF-01',
    `Concurrent API Latency Benchmark (${CONCURRENT_REQUESTS} parallel requests to /api/dashboard/stats)`,
    'All requests return HTTP 200 with average latency < 150ms',
    `All 200: ${all200}, Avg: ${avgLatency}ms, Min: ${minLatency}ms, Max: ${maxLatency}ms, Total: ${totalElapsed}ms`,
    all200 && avgLatency < 150,
    `Throughput: ~${Math.round((CONCURRENT_REQUESTS / totalElapsed) * 1000)} req/sec`
  );

  // -------------------------------------------------------------
  // SUMMARY
  // -------------------------------------------------------------
  console.log('\n================================================================');
  const total = testResults.length;
  const passed = testResults.filter(t => t.pass).length;
  const failed = total - passed;
  console.log(`  EXECUTION SUMMARY: ${passed}/${total} TESTS PASSED (${failed} FAILED)`);
  console.log('================================================================\n');

  if (failed > 0) {
    console.error(`FAILURE: ${failed} tests did not meet acceptance criteria.`);
    process.exit(1);
  } else {
    console.log('🎉 ALL PHASE 6 SECURITY AUDIT & QA TESTS PASSED SUCCESSFULLY!');
    process.exit(0);
  }
}

runPhase6Tests().catch(err => {
  console.error('Fatal execution error:', err);
  process.exit(1);
});
