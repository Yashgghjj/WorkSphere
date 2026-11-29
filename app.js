/* ==========================================================================
   WORKSPHERE - ENTERPRISE APPLICATION & INTERACTIVE TASK SYSTEM
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {

  /* ------------------------------------------------------------------------
     1. Announcement Bar
  ------------------------------------------------------------------------ */
  const announcementBar = document.getElementById('announcementBar');
  const closeAnnouncement = document.getElementById('closeAnnouncement');

  if (closeAnnouncement && announcementBar) {
    closeAnnouncement.addEventListener('click', () => {
      announcementBar.style.display = 'none';
      showToast('Announcement dismissed', 'You can explore Sphere AI anytime from the navigation.');
    });
  }

  /* ------------------------------------------------------------------------
     2. Mega Menus (Desktop Navigation)
  ------------------------------------------------------------------------ */
  const dropdownNavItems = document.querySelectorAll('.has-dropdown');

  dropdownNavItems.forEach(item => {
    const btn = item.querySelector('.nav-link-btn');
    if (!btn) return;

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const isActive = item.classList.contains('active');
      
      dropdownNavItems.forEach(other => {
        if (other !== item) other.classList.remove('active');
      });

      item.classList.toggle('active', !isActive);
      btn.setAttribute('aria-expanded', !isActive);
    });

    item.addEventListener('mouseenter', () => {
      dropdownNavItems.forEach(other => other.classList.remove('active'));
      item.classList.add('active');
      btn.setAttribute('aria-expanded', 'true');
    });

    item.addEventListener('mouseleave', () => {
      item.classList.remove('active');
      btn.setAttribute('aria-expanded', 'false');
    });
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.has-dropdown')) {
      dropdownNavItems.forEach(item => item.classList.remove('active'));
    }
  });

  /* ------------------------------------------------------------------------
     3. Mobile Navigation Drawer
  ------------------------------------------------------------------------ */
  const mobileMenuToggle = document.getElementById('mobileMenuToggle');
  const mobileDrawer = document.getElementById('mobileDrawer');

  if (mobileMenuToggle && mobileDrawer) {
    mobileMenuToggle.addEventListener('click', () => {
      mobileDrawer.classList.toggle('open');
    });

    mobileDrawer.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        mobileDrawer.classList.remove('open');
      });
    });
  }

  /* ------------------------------------------------------------------------
     4. Dark Mode / Light Mode Theme Toggle
  ------------------------------------------------------------------------ */
  const themeToggleBtn = document.getElementById('themeToggleBtn');
  const htmlRoot = document.documentElement;

  const savedTheme = localStorage.getItem('ws-theme') || 'light';
  htmlRoot.setAttribute('data-theme', savedTheme);

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', () => {
      const current = htmlRoot.getAttribute('data-theme');
      const target = current === 'dark' ? 'light' : 'dark';
      htmlRoot.setAttribute('data-theme', target);
      localStorage.setItem('ws-theme', target);

      if (window.update3DThemeColors) {
        window.update3DThemeColors(target);
      }
      showToast('Theme Changed', `Switched to ${target === 'dark' ? 'Dark Mode' : 'Light Mode'} appearance.`);
    });
  }

  /* ------------------------------------------------------------------------
     5. Three.js 3D Dynamic Interactive Hero Network Canvas
  ------------------------------------------------------------------------ */
  function initHero3D() {
    const canvas = document.getElementById('hero3dCanvas');
    if (!canvas || typeof THREE === 'undefined') return;

    const heroSection = document.querySelector('.hero-section');
    if (!heroSection) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(55, heroSection.clientWidth / heroSection.clientHeight, 0.1, 1000);
    camera.position.z = 45;

    const renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance'
    });
    renderer.setSize(heroSection.clientWidth, heroSection.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    const isDark = htmlRoot.getAttribute('data-theme') === 'dark';
    let outerColor = 0xFA6400;
    let innerColor = isDark ? 0x2563EB : 0x3B82F6;

    const outerGeo = new THREE.IcosahedronGeometry(19, 2);
    const outerMat = new THREE.MeshBasicMaterial({
      color: outerColor,
      wireframe: true,
      transparent: true,
      opacity: isDark ? 0.32 : 0.22
    });
    const outerMesh = new THREE.Mesh(outerGeo, outerMat);
    scene.add(outerMesh);

    const innerGeo = new THREE.OctahedronGeometry(11, 2);
    const innerMat = new THREE.MeshBasicMaterial({
      color: innerColor,
      wireframe: true,
      transparent: true,
      opacity: isDark ? 0.40 : 0.25
    });
    const innerMesh = new THREE.Mesh(innerGeo, innerMat);
    scene.add(innerMesh);

    const particleCount = 70;
    const particleGeo = new THREE.BufferGeometry();
    const posArray = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount * 3; i += 3) {
      const radius = 17 + Math.random() * 5;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos((Math.random() * 2) - 1);

      posArray[i] = radius * Math.sin(phi) * Math.cos(theta);
      posArray[i + 1] = radius * Math.sin(phi) * Math.sin(theta);
      posArray[i + 2] = radius * Math.cos(phi);
    }

    particleGeo.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
    const particleMat = new THREE.PointsMaterial({
      size: 1.2,
      color: 0xFA6400,
      transparent: true,
      opacity: 0.85
    });
    const particleSystem = new THREE.Points(particleGeo, particleMat);
    scene.add(particleSystem);

    let mouseX = 0;
    let mouseY = 0;
    let targetX = 0;
    let targetY = 0;

    window.addEventListener('mousemove', (e) => {
      const windowHalfX = window.innerWidth / 2;
      const windowHalfY = window.innerHeight / 2;
      mouseX = (e.clientX - windowHalfX) * 0.0006;
      mouseY = (e.clientY - windowHalfY) * 0.0006;
    });

    let animationFrameId;
    function animate() {
      animationFrameId = requestAnimationFrame(animate);

      targetX += (mouseX - targetX) * 0.05;
      targetY += (mouseY - targetY) * 0.05;

      outerMesh.rotation.y += 0.0022;
      outerMesh.rotation.x += 0.0012;
      outerMesh.rotation.y += targetX * 0.5;
      outerMesh.rotation.x += targetY * 0.5;

      innerMesh.rotation.y -= 0.0035;
      innerMesh.rotation.z += 0.0018;

      particleSystem.rotation.y += 0.0015;
      particleSystem.rotation.x -= 0.001;

      renderer.render(scene, camera);
    }
    animate();

    function handleResize() {
      if (!heroSection) return;
      camera.aspect = heroSection.clientWidth / heroSection.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(heroSection.clientWidth, heroSection.clientHeight);
    }
    window.addEventListener('resize', handleResize);

    window.update3DThemeColors = function(theme) {
      const dark = theme === 'dark';
      outerMat.opacity = dark ? 0.32 : 0.22;
      innerMat.opacity = dark ? 0.40 : 0.25;
      innerMat.color.setHex(dark ? 0x2563EB : 0x3B82F6);
    };
  }

  initHero3D();

  /* ------------------------------------------------------------------------
     6. Animated Numeric Counters (IntersectionObserver)
  ------------------------------------------------------------------------ */
  function initCounters() {
    const counterElements = document.querySelectorAll('.stat-number');
    if (!counterElements.length) return;

    const counterObserver = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const targetVal = parseFloat(el.getAttribute('data-target'));
        if (isNaN(targetVal)) return;

        const prefix = el.getAttribute('data-prefix') || '';
        const suffix = el.getAttribute('data-suffix') || '';
        const decimals = parseInt(el.getAttribute('data-decimals') || '0', 10);

        let startTime = null;
        const duration = 1600;

        function step(timestamp) {
          if (!startTime) startTime = timestamp;
          const progress = Math.min((timestamp - startTime) / duration, 1);
          const easeOut = 1 - Math.pow(1 - progress, 3);
          const current = (targetVal * easeOut);

          if (decimals > 0) {
            el.textContent = `${prefix}${current.toFixed(decimals)}${suffix}`;
          } else {
            el.textContent = `${prefix}${Math.floor(current).toLocaleString()}${suffix}`;
          }

          if (progress < 1) {
            requestAnimationFrame(step);
          } else {
            if (decimals > 0) {
              el.textContent = `${prefix}${targetVal.toFixed(decimals)}${suffix}`;
            } else {
              el.textContent = `${prefix}${targetVal.toLocaleString()}${suffix}`;
            }
          }
        }

        requestAnimationFrame(step);
        obs.unobserve(el);
      });
    }, { threshold: 0.4 });

    counterElements.forEach(el => counterObserver.observe(el));
  }

  initCounters();

  /* ------------------------------------------------------------------------
     7. Scroll Reveal Observer
  ------------------------------------------------------------------------ */
  function initScrollReveal() {
    const revealElements = document.querySelectorAll('.reveal-on-scroll');
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
        }
      });
    }, { threshold: 0.12 });

    revealElements.forEach(el => revealObserver.observe(el));
  }

  initScrollReveal();

  /* ------------------------------------------------------------------------
     8. Hero Interactive Showcase Tabs
  ------------------------------------------------------------------------ */
  const showcaseTabs = document.querySelectorAll('.showcase-tab');
  const tabPanes = document.querySelectorAll('.tab-pane');
  const chromeUrlText = document.getElementById('chromeUrlText');

  const tabUrls = {
    software: 'worksphere.cloud/projects/sprint-42',
    itsm: 'worksphere.cloud/servicedesk/incidents',
    collab: 'worksphere.cloud/docs/spec-roadmap',
    rovo: 'worksphere.cloud/sphere-ai/agent-graph'
  };

  showcaseTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const targetKey = tab.getAttribute('data-tab');

      showcaseTabs.forEach(t => {
        t.classList.remove('active');
        t.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('active');
      tab.setAttribute('aria-selected', 'true');

      tabPanes.forEach(pane => {
        pane.classList.remove('active');
      });
      const targetPane = document.getElementById(`pane-${targetKey}`);
      if (targetPane) targetPane.classList.add('active');

      if (chromeUrlText && tabUrls[targetKey]) {
        chromeUrlText.textContent = tabUrls[targetKey];
      }
    });
  });

  /* ------------------------------------------------------------------------
     9. Enterprise User Profiles & Tasks Database (State Management)
  ------------------------------------------------------------------------ */
  const defaultTeamMembers = {
    'shashank': {
      id: 'shashank',
      name: 'shashank',
      email: 'admin@chickmakers.com',
      role: 'UI Lead & Enterprise Contributor',
      dept: 'Product & Design Squad',
      initials: 'S',
      avatarColor: '#FA6400',
      bio: 'Leading UI architecture, enterprise workflows, and collaborative delivery at WorkSphere.',
      location: 'San Francisco • IST / PST',
      status: 'online'
    },
    'yash': {
      id: 'yash',
      name: 'Yash Pandey',
      email: 'yash@worksphere.io',
      role: '👑 Lead System Architect & Admin',
      dept: 'Engineering Guild • Core Platform',
      initials: 'YP',
      avatarColor: '#0C66E4',
      bio: 'Leading WorkSphere core platform architecture, distributed systems, and enterprise AI integrations.',
      location: 'San Francisco & Remote • PST / IST',
      status: 'online'
    }
  };

  const defaultTasks = [
    {
      id: 'SAM1-10',
      title: 'Finalize Documentation for the Project',
      desc: 'Complete the project architecture runbook, API documentation, and developer setup guides for developer onboarding.',
      assigneeId: 'yash',
      assignedById: 'yash',
      priority: 'high',
      status: 'done',
      points: 5,
      project: 'Billing System Integration',
      dueDate: 'October 21',
      sprint: 'Sprint 42',
      type: 'Task'
    },
    {
      id: 'SAM1-9',
      title: 'Optimize Performance of the Application',
      desc: 'Profile Redis cache hit rates, minify bundle chunks, and optimize database indexing on billing queries.',
      assigneeId: 'yash',
      assignedById: 'yash',
      priority: 'high',
      status: 'done',
      points: 5,
      project: 'Billing System Integration',
      dueDate: 'October 21',
      sprint: 'Sprint 42',
      type: 'Task'
    },
    {
      id: 'SAM1-8',
      title: 'Develop Transaction History Feature',
      desc: 'Build paginated transaction ledger with filters for pending, cleared, and refunded transactions.',
      assigneeId: 'yash',
      assignedById: 'yash',
      priority: 'high',
      status: 'done',
      points: 8,
      project: 'Billing System Integration',
      dueDate: 'October 21',
      sprint: 'Sprint 42',
      type: 'Task'
    },
    {
      id: 'SAM1-7',
      title: 'Create Wallet Integration',
      desc: 'Integrate Apple Pay, Google Pay, and bank debit rails into the checkout processing pipeline.',
      assigneeId: 'yash',
      assignedById: 'yash',
      priority: 'high',
      status: 'done',
      points: 8,
      project: 'Billing System Integration',
      dueDate: 'October 21',
      sprint: 'Sprint 42',
      type: 'Task'
    },
    {
      id: 'SAM1-6',
      title: 'Set Up Notifications for Users',
      desc: 'Configure transactional email webhooks and SMS alerts for billing receipts and payment failures.',
      assigneeId: 'yash',
      assignedById: 'yash',
      priority: 'medium',
      status: 'done',
      points: 3,
      project: 'Billing System Integration',
      dueDate: 'October 21',
      sprint: 'Sprint 42',
      type: 'Task'
    },
    {
      id: 'SAM1-11',
      title: 'Setup Automated Webhook Regression Tests',
      desc: 'Run daily canary tests against Stripe mock webhook endpoints in staging sandbox.',
      assigneeId: 'yash',
      assignedById: 'yash',
      priority: 'high',
      status: 'in_progress',
      points: 3,
      project: 'My Software Team',
      dueDate: 'October 25',
      sprint: 'Sprint 42',
      type: 'Task'
    },
    {
      id: 'SAM1-12',
      title: 'Review Sprint Velocity Burndown Charts',
      desc: 'Analyze story point throughput and adjust sprint backlog allocations with engineering managers.',
      assigneeId: 'yash',
      assignedById: 'yash',
      priority: 'medium',
      status: 'todo',
      points: 2,
      project: 'My Software Team',
      dueDate: 'October 26',
      sprint: 'Sprint 42',
      type: 'Task'
    },
    {
      id: 'SAM1-13',
      title: 'Design Checkout Flow UI and Mobile Frames in Figma',
      desc: 'Deliver high-fidelity prototypes for billing checkout, card tokenization, and error states.',
      assigneeId: 'yash',
      assignedById: 'yash',
      priority: 'high',
      status: 'in_progress',
      points: 5,
      project: 'Billing System Integration',
      dueDate: 'October 27',
      sprint: 'Sprint 42',
      type: 'Story'
    },
    {
      id: 'SAM1-14',
      title: 'Implement Stripe Payment Intent API and Webhooks',
      desc: 'Code backend controller for PaymentIntents API with idempotency keys and error handling.',
      assigneeId: 'yash',
      assignedById: 'yash',
      priority: 'urgent',
      status: 'in_progress',
      points: 5,
      project: 'Billing System Integration',
      dueDate: 'October 28',
      sprint: 'Sprint 42',
      type: 'Task'
    },
    {
      id: 'SAM1-15',
      title: 'Configure Multi-Region Kubernetes Cluster for Billing',
      desc: 'Deploy redundant billing microservices across Frankfurt and N. Virginia clusters with Istio mesh.',
      assigneeId: 'yash',
      assignedById: 'yash',
      priority: 'urgent',
      status: 'todo',
      points: 8,
      project: 'My Software Team',
      dueDate: 'October 29',
      sprint: 'Sprint 42',
      type: 'Task'
    },
    {
      id: 'WS-101',
      title: 'Architect multi-region database failover for APAC & EMEA',
      desc: 'Set up cross-region active-passive PostgreSQL replication with sub-30s automated health probes.',
      assigneeId: 'yash',
      assignedById: 'yash',
      priority: 'urgent',
      status: 'in_progress',
      points: 8,
      project: 'Projects',
      dueDate: '2026-11-04',
      sprint: 'Sprint 42'
    },
    {
      id: 'WS-102',
      title: 'Review security audit reports for SOC 2 Type II compliance',
      desc: 'Verify encryption-at-rest keys, TLS 1.3 enforcement, and automated session invalidation.',
      assigneeId: 'yash',
      assignedById: 'yash',
      priority: 'high',
      status: 'todo',
      points: 5,
      project: 'Docs',
      dueDate: '2026-11-08',
      sprint: 'Sprint 42'
    },
    {
      id: 'WS-103',
      title: 'Finalize Q4 Enterprise AI Teammate roadmap with executive team',
      desc: 'Approved spec for Sphere AI multi-agent orchestration across Jira, Confluence, and GitHub.',
      assigneeId: 'yash',
      assignedById: 'yash',
      priority: 'medium',
      status: 'done',
      points: 3,
      project: 'SphereAI',
      dueDate: '2026-10-28',
      sprint: 'Sprint 41'
    },
    {
      id: 'WS-104',
      title: 'Deploy Sphere AI Autonomous Agent for Dev pull requests',
      desc: 'Integrate automated static analysis and AI-generated unit test recommendations on code reviews.',
      assigneeId: 'yash',
      assignedById: 'yash',
      priority: 'high',
      status: 'in_progress',
      points: 5,
      project: 'Projects',
      dueDate: '2026-11-02',
      sprint: 'Sprint 42'
    },
    {
      id: 'WS-201',
      title: 'Implement Three.js 3D network visualization with interactive mouse tilt',
      desc: 'Render interactive geodesic sphere wireframe with dynamic particle field responsive to cursor coordinates.',
      assigneeId: 'yash',
      assignedById: 'yash',
      priority: 'high',
      status: 'done',
      points: 5,
      project: 'Projects',
      dueDate: '2026-10-25',
      sprint: 'Sprint 41'
    },
    {
      id: 'WS-202',
      title: 'Polish Dark Mode contrast tokens for WCAG AAA accessibility compliance',
      desc: 'Ensure all card backgrounds, borders, and button gradients exceed 7:1 contrast ratios in midnight navy mode.',
      assigneeId: 'yash',
      assignedById: 'yash',
      priority: 'high',
      status: 'in_progress',
      points: 3,
      project: 'Projects',
      dueDate: '2026-11-03',
      sprint: 'Sprint 42'
    },
    {
      id: 'WS-203',
      title: 'Build interactive Kanban card drag-and-drop animations',
      desc: 'Implement fluid CSS transitions when cards are moved across TO DO, IN PROGRESS, and DONE columns.',
      assigneeId: 'yash',
      assignedById: 'yash',
      priority: 'medium',
      status: 'todo',
      points: 3,
      project: 'Projects',
      dueDate: '2026-11-06',
      sprint: 'Sprint 42'
    },
    {
      id: 'WS-301',
      title: 'Update Apple App Store privacy manifest and biometric auth SDK',
      desc: 'Required compliance update for iOS 2026 app release with FaceID / TouchID biometric keys.',
      assigneeId: 'yash',
      assignedById: 'yash',
      priority: 'urgent',
      status: 'in_progress',
      points: 5,
      project: 'Vision',
      dueDate: '2026-11-01',
      sprint: 'Sprint 42'
    },
    {
      id: 'WS-302',
      title: 'Conduct customer interviews with 15 Fortune 500 design directors',
      desc: 'Gather UX feedback on WorkSphere Vision async video playback and team annotations.',
      assigneeId: 'yash',
      assignedById: 'yash',
      priority: 'high',
      status: 'todo',
      points: 3,
      project: 'Docs',
      dueDate: '2026-11-07',
      sprint: 'Sprint 42'
    },
    {
      id: 'WS-303',
      title: 'Publish Sprint 42 release notes to WorkSphere Vision and Docs',
      desc: 'Record a 90-second async video walkthrough highlighting Sphere AI features and agile boards.',
      assigneeId: 'yash',
      assignedById: 'yash',
      priority: 'medium',
      status: 'done',
      points: 2,
      project: 'Vision',
      dueDate: '2026-10-26',
      sprint: 'Sprint 42'
    },
    {
      id: 'WS-401',
      title: 'Configure Prometheus metrics and Grafana alerts for GraphQL gateway',
      desc: 'Track p99 latency spikes and configure PagerDuty alerts for API gateway error rates > 0.1%.',
      assigneeId: 'yash',
      assignedById: 'yash',
      priority: 'urgent',
      status: 'in_progress',
      points: 5,
      project: 'ServiceDesk',
      dueDate: '2026-11-02',
      sprint: 'Sprint 42'
    },
    {
      id: 'WS-402',
      title: 'Upgrade PostgreSQL 16 read replicas with automated backup verification',
      desc: 'Automate daily point-in-time recovery verification tests in isolated staging VPC.',
      assigneeId: 'yash',
      assignedById: 'yash',
      priority: 'high',
      status: 'todo',
      points: 5,
      project: 'ServiceDesk',
      dueDate: '2026-11-05',
      sprint: 'Sprint 42'
    },
    {
      id: 'WS-403',
      title: 'Implement Cloudflare Zero Trust tunnels for internal developer staging',
      desc: 'Secure preview branches with YubiKey hardware-backed WebAuthn authentication.',
      assigneeId: 'yash',
      assignedById: 'yash',
      priority: 'medium',
      status: 'done',
      points: 3,
      project: 'ServiceDesk',
      dueDate: '2026-10-24',
      sprint: 'Sprint 41'
    }
  ];

  // Load from LocalStorage or initialize
  function getStoredTeamMembers() {
    try {
      const base = { ...defaultTeamMembers };
      const saved = localStorage.getItem('worksphere_team_members');
      if (saved) {
        const parsed = JSON.parse(saved);
        const dummyList = [
          'elena', 'sarah', 'marcus', 'usr_elena', 'usr_sarah', 'usr_marcus',
          'usr_superadmin', 'usr_client', 'superadmin', 'rohan', 'priya',
          'alex', 'ananya', 'dev_tester', 'dev tester', 'shashank google',
          '019a0e87-3d21-45d9-9a4c-0af40ac64d78', '623c6596-fce6-4dd3-b90b-f8e7f2ec3940',
          'c9b17c0e-f054-4745-8c6e-c92aea2d22ce', '45667960-bcff-45d4-a472-d46974559947',
          '616119f7-3c03-43cf-8cfa-59e0270292b3'
        ];
        dummyList.forEach(k => delete parsed[k]);
        // Also strip any email containing qa.test or dev.tester
        Object.keys(parsed).forEach(k => {
          const em = String(parsed[k]?.email || '').toLowerCase();
          if (em.includes('qa.test') || em.includes('dev.tester') || em.includes('superadmin@') || em.includes('alex.rivera') || em.includes('rohan.') || em.includes('priya.') || em.includes('ananya.')) {
            delete parsed[k];
          }
        });
        Object.assign(base, parsed);
      }
      return base;
    } catch (e) {
      return { ...defaultTeamMembers };
    }
  }

  function saveTeamMembers(members) {
    localStorage.setItem('worksphere_team_members', JSON.stringify(members));
  }

  function getStoredTasks() {
    try {
      const saved = localStorage.getItem('worksphere_tasks');
      if (!saved) return defaultTasks;
      const parsed = JSON.parse(saved);
      const hasSam = parsed.some(t => t.id === 'SAM1-10');
      if (!hasSam) {
        return [...defaultTasks, ...parsed];
      }
      return parsed;
    } catch (e) {
      return defaultTasks;
    }
  }

  function saveTasks(tasks) {
    localStorage.setItem('worksphere_tasks', JSON.stringify(tasks));
  }

  // PostgreSQL Backend Synchronization Helpers
  function getAuthToken() {
    return localStorage.getItem('worksphere_access_token');
  }

  async function syncTaskWithBackend(task) {
    const token = getAuthToken();
    try {
      const headers = {
        'Content-Type': 'application/json'
      };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      let parsedDueDate = null;
      if (task.dueDate) {
        const d = new Date(task.dueDate);
        if (!isNaN(d.getTime())) {
          parsedDueDate = d.toISOString();
        }
      }

      const res = await fetch('/api/tasks', {
        method: 'POST',
        credentials: 'include',
        headers,
        body: JSON.stringify({
          title: task.title,
          description: task.desc || task.description || '',
          priority: (task.priority || 'high').toLowerCase(),
          points: parseInt(task.points, 10) || 5,
          status: task.status || 'todo',
          assigneeId: task.assigneeId || 'yash',
          dueDate: parsedDueDate,
          type: task.type || 'Task'
        })
      });
      const data = await res.json();
      if (data.success && data.data) {
        task.id = data.data.key || data.data.id;
        task.dbId = data.data.id;
        saveTasks(tasks);
        return data.data;
      }
    } catch (e) {
      console.warn('PostgreSQL task sync warning:', e.message);
    }
    return null;
  }

  function syncTaskStatusWithBackend(task) {
    if (!task) return;
    const token = getAuthToken();
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    fetch(`/api/tasks/${task.id}/status`, {
      method: 'PATCH',
      credentials: 'include',
      headers,
      body: JSON.stringify({ status: task.status })
    }).catch(e => console.warn('PostgreSQL status sync warning:', e.message));
  }

  function syncTaskDeleteWithBackend(taskId) {
    if (!taskId) return;
    const token = getAuthToken();
    const headers = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;
    fetch(`/api/tasks/${taskId}`, {
      method: 'DELETE',
      credentials: 'include',
      headers
    }).catch(e => console.warn('PostgreSQL delete sync warning:', e.message));
  }

  // Initial Sync from PostgreSQL on page load if logged in
  async function loadTasksFromPostgres() {
    const token = getAuthToken();
    if (!token) return;
    try {
      const res = await fetch('/api/tasks', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.data) && data.data.length > 0) {
        const pgTasks = data.data.map(t => ({
          id: t.key || t.id,
          title: t.title,
          desc: t.description || '',
          assigneeId: t.assigneeId ? t.assigneeId.replace('usr_', '') : 'yash',
          assignedById: t.reporterId ? t.reporterId.replace('usr_', '') : 'yash',
          priority: t.priority || 'medium',
          status: t.status || 'todo',
          points: t.points || 5,
          project: t.project ? t.project.name : 'Billing System Integration',
          dueDate: t.dueDate ? new Date(t.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'Oct 28',
          sprint: t.sprint ? t.sprint.name : 'Sprint 42'
        }));
        tasks = pgTasks;
        saveTasks(tasks);
        if (typeof renderAssignedTasksTab === 'function') renderAssignedTasksTab();
        if (typeof renderDelegatedTasksTab === 'function') renderDelegatedTasksTab();
        if (typeof updateNavbarAuthUI === 'function') updateNavbarAuthUI();
        if (typeof renderJiraTasksList === 'function') renderJiraTasksList();
        if (typeof renderJiraUserProfileHeader === 'function') renderJiraUserProfileHeader();
      }
    } catch (e) {
      console.warn('Initial PostgreSQL fetch notice:', e.message);
    }
  }

  loadTasksFromPostgres();

  // Universal Genuine Organization Members Synchronization from PostgreSQL
  async function syncOrganizationMembersFromDatabase() {
    try {
      const token = getAuthToken();
      const headers = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;
      const res = await fetch('/api/users', {
        credentials: 'include',
        headers
      });
      const data = await res.json();
      if (data && data.success && Array.isArray(data.data) && data.data.length > 0) {
        const freshMembers = {};
        data.data.forEach(u => {
          const cleanId = u.id ? u.id.replace('usr_', '') : 'yash';
          freshMembers[cleanId] = {
            id: cleanId,
            dbId: u.id,
            name: u.name,
            email: u.email,
            role: u.jobTitle || u.orgRole || u.role || 'Member',
            dept: u.department || 'Engineering',
            initials: u.initials || 'YP',
            avatarColor: u.avatarColor || '#FA6400',
            bio: u.bio || '',
            status: u.status || 'online'
          };
        });
        if (Object.keys(freshMembers).length > 0) {
          teamMembers = freshMembers;
          saveTeamMembers(teamMembers);
          if (typeof renderSaasTeamLeaderboard === 'function') renderSaasTeamLeaderboard();
          if (typeof renderDirectoryTab === 'function') renderDirectoryTab();
          if (typeof populateAssigneeSelect === 'function') populateAssigneeSelect();
          if (typeof renderJiraUserProfileHeader === 'function') renderJiraUserProfileHeader();
          if (typeof updateNavbarAuthUI === 'function') updateNavbarAuthUI();
        }
      }
    } catch (e) {
      console.warn('Initial members fetch notice:', e.message);
    }
  }

  syncOrganizationMembersFromDatabase();

  let teamMembers = getStoredTeamMembers();
  let tasks = getStoredTasks();

  // Active Logged-in User (default 'yash' so user immediately sees live data)
  const storedAuthUser = localStorage.getItem('worksphere_active_user_id');
  let activeUserId = (storedAuthUser === 'logged_out' || storedAuthUser === 'guest') ? null : (storedAuthUser || 'yash');
  try {
    const rawU = localStorage.getItem('worksphere_user');
    if (rawU) {
      const u = JSON.parse(rawU);
      if (u && u.id) activeUserId = u.id.replace('usr_', '');
    }
  } catch (_) {}

  function getActiveUser() {
    if (!activeUserId) return null;
    return teamMembers[activeUserId] || teamMembers['yash'];
  }

  /* ------------------------------------------------------------------------
     10. Authentication & Navbar UI Synchronization
  ------------------------------------------------------------------------ */
  const authLoggedOut = document.getElementById('authLoggedOut');
  const authLoggedIn = document.getElementById('authLoggedIn');
  const mobileAuthLoggedOut = document.getElementById('mobileAuthLoggedOut');
  const mobileAuthLoggedIn = document.getElementById('mobileAuthLoggedIn');

  const capsuleAvatar = document.getElementById('capsuleAvatar');
  const capsuleName = document.getElementById('capsuleName');
  const capsuleRole = document.getElementById('capsuleRole');
  const userCapsuleBtn = document.getElementById('userCapsuleBtn');
  const userProfileDropdown = document.getElementById('userDropdownMenu');

  const dropdownAvatar = document.getElementById('dropdownAvatar');
  const dropdownName = document.getElementById('dropdownName');
  const dropdownEmail = document.getElementById('dropdownEmail');
  const dropdownRole = document.getElementById('dropdownRole');
  const dropCountAssigned = document.getElementById('dropCountAssigned');
  const dropCountDelegated = document.getElementById('dropCountDelegated');
  const dropCountDone = document.getElementById('dropCountDone');
  const dropBadgeTaskCount = document.getElementById('dropBadgeTaskCount');

  const dropdownBtnProfile = document.getElementById('dropdownBtnProfile');
  const dropdownBtnAssignTask = document.getElementById('dropdownBtnAssignTask');
  const dropdownBtnTeamDirectory = document.getElementById('dropdownBtnTeamDirectory');
  const dropdownBtnSwitchUser = document.getElementById('dropdownBtnSwitchUser');
  const dropdownBtnSignOut = document.getElementById('dropdownBtnSignOut');

  function updateNavbarAuthUI() {
    const user = getActiveUser();

    if (activeUserId && user) {
      if (authLoggedOut) authLoggedOut.style.display = 'none';
      if (authLoggedIn) authLoggedIn.style.display = 'inline-flex';
      if (mobileAuthLoggedOut) mobileAuthLoggedOut.style.display = 'none';
      if (mobileAuthLoggedIn) mobileAuthLoggedIn.style.display = 'block';

      // Update Capsule
      if (capsuleAvatar) {
        capsuleAvatar.textContent = user.initials;
        capsuleAvatar.style.background = user.avatarColor || '#FA6400';
      }
      if (capsuleName) capsuleName.textContent = user.name;
      if (capsuleRole) capsuleRole.textContent = user.role.split('&')[0].replace(/[^a-zA-Z ]/g, '').trim();

      // Update Dropdown Details
      if (dropdownAvatar) {
        dropdownAvatar.textContent = user.initials;
        dropdownAvatar.style.background = user.avatarColor || '#FA6400';
      }
      if (dropdownName) dropdownName.textContent = user.name;
      if (dropdownEmail) dropdownEmail.textContent = user.email;
      if (dropdownRole) dropdownRole.textContent = user.role;

      // Calculate counts
      const userTasks = tasks.filter(t => t.assigneeId === user.id);
      const delegatedTasks = tasks.filter(t => t.assignedById === user.id);
      const doneTasks = userTasks.filter(t => t.status === 'done');

      if (dropCountAssigned) dropCountAssigned.textContent = userTasks.length;
      if (dropCountDelegated) dropCountDelegated.textContent = delegatedTasks.length;
      if (dropCountDone) dropCountDone.textContent = doneTasks.length;
      if (dropBadgeTaskCount) dropBadgeTaskCount.textContent = userTasks.length;
    } else {
      if (authLoggedOut) authLoggedOut.style.display = 'flex';
      if (authLoggedIn) authLoggedIn.style.display = 'none';
      if (mobileAuthLoggedOut) mobileAuthLoggedOut.style.display = 'block';
      if (mobileAuthLoggedIn) mobileAuthLoggedIn.style.display = 'none';
    }
  }

  // Toggle user dropdown
  if (userCapsuleBtn) {
    userCapsuleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (userProfileDropdown) {
        userProfileDropdown.classList.toggle('show');
      } else {
        openProfileModal(activeUserId, 'assigned');
      }
    });

    if (userProfileDropdown) {
      document.addEventListener('click', (e) => {
        if (!userProfileDropdown.contains(e.target) && !userCapsuleBtn.contains(e.target)) {
          userProfileDropdown.classList.remove('show');
        }
      });
    }
  }

  // Dropdown action triggers
  if (dropdownBtnProfile) {
    dropdownBtnProfile.addEventListener('click', () => {
      userProfileDropdown.classList.remove('show');
      openProfileModal(activeUserId, 'assigned');
    });
  }

  if (dropdownBtnAssignTask) {
    dropdownBtnAssignTask.addEventListener('click', () => {
      userProfileDropdown.classList.remove('show');
      openProfileModal(activeUserId, 'create');
    });
  }

  if (dropdownBtnTeamDirectory) {
    dropdownBtnTeamDirectory.addEventListener('click', () => {
      userProfileDropdown.classList.remove('show');
      openProfileModal(activeUserId, 'directory');
    });
  }

  if (dropdownBtnSwitchUser) {
    dropdownBtnSwitchUser.addEventListener('click', () => {
      userProfileDropdown.classList.remove('show');
      openSignIn();
    });
  }

  if (dropdownBtnSignOut) {
    dropdownBtnSignOut.addEventListener('click', () => {
      if (userProfileDropdown) userProfileDropdown.classList.remove('show');
      signOut();
    });
  }

  const profileBtnSignOut = document.getElementById('profileBtnSignOut');
  if (profileBtnSignOut) {
    profileBtnSignOut.addEventListener('click', () => {
      closeProfileModalFunc();
      signOut();
    });
  }

  const navDirectSignOutBtn = document.getElementById('navDirectSignOutBtn');
  if (navDirectSignOutBtn) {
    navDirectSignOutBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      signOut();
    });
  }

  const jiraNavDirectSignOutBtn = document.getElementById('jiraNavDirectSignOutBtn');
  if (jiraNavDirectSignOutBtn) {
    jiraNavDirectSignOutBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      signOut();
    });
  }

  // Mobile drawer profile button
  const mobileProfileBtn = document.getElementById('mobileProfileBtn');
  const mobileSignOutBtn = document.getElementById('mobileSignOutBtn');

  if (mobileProfileBtn) {
    mobileProfileBtn.addEventListener('click', () => {
      if (mobileDrawer) mobileDrawer.classList.remove('open');
      openProfileModal(activeUserId, 'assigned');
    });
  }

  if (mobileSignOutBtn) {
    mobileSignOutBtn.addEventListener('click', () => {
      if (mobileDrawer) mobileDrawer.classList.remove('open');
      signOut();
    });
  }

  function loginAs(userId) {
    if (!teamMembers[userId]) {
      // Find by email
      const found = Object.values(teamMembers).find(m => m.email.toLowerCase() === userId.toLowerCase());
      if (found) {
        userId = found.id;
      } else {
        // Create dynamic user
        const newId = 'user_' + Date.now();
        const nameParts = userId.split('@')[0].split('.');
        const cleanName = nameParts.map(p => p.charAt(0).toUpperCase() + p.slice(1)).join(' ');
        const inits = nameParts.map(p => p.charAt(0).toUpperCase()).join('').slice(0, 2) || 'US';
        
        teamMembers[newId] = {
          id: newId,
          name: cleanName,
          email: userId,
          role: '🚀 Team Contributor',
          dept: 'Product & Engineering Squad',
          initials: inits,
          avatarColor: '#FA6400',
          bio: 'Collaborating on agile sprints, documentation, and enterprise delivery with WorkSphere.',
          location: 'Global Remote',
          status: 'online'
        };

        // Add 2 initial welcome tasks for this new user
        tasks.unshift({
          id: `WS-${Math.floor(500 + Math.random() * 400)}`,
          title: `Welcome to WorkSphere! Complete your profile setup`,
          desc: 'Verify notifications, customize dark/light theme, and connect your GitHub/Slack accounts.',
          assigneeId: newId,
          assignedById: 'yash',
          priority: 'high',
          status: 'in_progress',
          points: 3,
          project: 'Docs',
          dueDate: new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10),
          sprint: 'Sprint 42'
        });

        saveTeamMembers(teamMembers);
        saveTasks(tasks);
        userId = newId;
      }
    }

    activeUserId = userId;
    localStorage.setItem('worksphere_active_user_id', activeUserId);

    const memberEmail = teamMembers[userId]?.email || `${userId}@worksphere.io`;
    const memberName = teamMembers[userId]?.name || userId;
    fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: memberEmail, password: 'worksphere123' })
    }).then(r => r.json()).then(res => {
      if (res.success && res.data && res.data.tokens) {
        localStorage.setItem('worksphere_access_token', res.data.tokens.accessToken);
        localStorage.setItem('worksphere_refresh_token', res.data.tokens.refreshToken);
        localStorage.setItem('worksphere_user', JSON.stringify(res.data.user));
      } else {
        fetch('/api/auth/sso', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: memberEmail, provider: 'google', name: memberName })
        }).then(r => r.json()).then(ssoRes => {
          if (ssoRes.success && ssoRes.data && ssoRes.data.tokens) {
            localStorage.setItem('worksphere_access_token', ssoRes.data.tokens.accessToken);
            localStorage.setItem('worksphere_refresh_token', ssoRes.data.tokens.refreshToken);
            localStorage.setItem('worksphere_user', JSON.stringify(ssoRes.data.user));
          }
        }).catch(() => {});
      }
    }).catch(e => console.warn('Login token sync notice:', e.message));

    updateNavbarAuthUI();
    closeSignIn();
    const user = getActiveUser();
    showToast('Signed In Successfully 🎉', `Welcome back, ${user.name}!`);
    
    // Update active user in dashboard or Jira view
    const isJiraPage = window.location.pathname.toLowerCase().endsWith('jira.html') || Boolean(jiraAppView && !marketingSiteView && !document.getElementById('saasDashboardView'));
    if (isJiraPage) {
      if (typeof showJiraView === 'function') {
        showJiraView('workedon');
      }
    } else {
      if (typeof updateSaasDashboardMetrics === 'function') updateSaasDashboardMetrics();
      if (typeof renderSaasProjectsTable === 'function') renderSaasProjectsTable();
      if (typeof renderSaasActionItems === 'function') renderSaasActionItems();
      if (typeof renderSaasTeamLeaderboard === 'function') renderSaasTeamLeaderboard();
    }
  }

  function signOut() {
    activeUserId = null;
    localStorage.setItem('worksphere_active_user_id', 'logged_out');
    localStorage.removeItem('worksphere_access_token');
    localStorage.removeItem('worksphere_refresh_token');
    localStorage.removeItem('worksphere_user');
    try {
      fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    } catch (_) {}
    updateNavbarAuthUI();
    showToast('Signed Out 👋', 'You have been safely signed out of WorkSphere.');
    setTimeout(() => {
      window.location.href = 'login.html';
    }, 450);
  }

  /* ------------------------------------------------------------------------
     11. Sign In & Registration Modal
  ------------------------------------------------------------------------ */
  const signInModal = document.getElementById('signInModal');
  const openSignInBtn = document.getElementById('openSignInBtn');
  const mobileSignInBtn = document.getElementById('mobileSignInBtn');
  const openRegisterBtn = document.getElementById('openRegisterBtn');
  const closeSignInModal = document.getElementById('closeSignInModal');

  const tabSignInBtn = document.getElementById('tabSignInBtn');
  const tabRegisterBtn = document.getElementById('tabRegisterBtn');
  const emailSignInForm = document.getElementById('emailSignInForm');
  const registrationForm = document.getElementById('registrationForm');
  const authModalTitle = document.getElementById('authModalTitle');
  const authModalSubtitle = document.getElementById('authModalSubtitle');
  const authFooterSwitch = document.getElementById('authFooterSwitch');
  const switchToSignup = document.getElementById('switchToSignup');
  const togglePasswordBtn = document.getElementById('togglePasswordBtn');
  const signinPassword = document.getElementById('signinPassword');

  function openSignIn(isRegister = false) {
    if (!signInModal) return;
    signInModal.classList.add('open');
    if (isRegister) {
      setAuthTab('register');
    } else {
      setAuthTab('signin');
    }
  }

  function closeSignIn() {
    if (signInModal) signInModal.classList.remove('open');
  }

  function setAuthTab(tab) {
    if (tab === 'register') {
      if (tabRegisterBtn) tabRegisterBtn.classList.add('active');
      if (tabSignInBtn) tabSignInBtn.classList.remove('active');
      if (emailSignInForm) emailSignInForm.style.display = 'none';
      if (registrationForm) registrationForm.style.display = 'flex';
      const demoSec = document.getElementById('demoAccountsSection');
      if (demoSec) demoSec.style.display = 'none';
      if (authModalTitle) authModalTitle.textContent = 'Create your WorkSphere Account';
      if (authModalSubtitle) authModalSubtitle.textContent = 'Start collaborating across agile projects, docs, and AI in seconds.';
      if (authFooterSwitch) authFooterSwitch.innerHTML = 'Already have an account? <a href="#" id="switchToSignin">Sign in here</a>';
      
      const toSignin = document.getElementById('switchToSignin');
      if (toSignin) {
        toSignin.addEventListener('click', (e) => {
          e.preventDefault();
          setAuthTab('signin');
        });
      }
    } else {
      if (tabSignInBtn) tabSignInBtn.classList.add('active');
      if (tabRegisterBtn) tabRegisterBtn.classList.remove('active');
      if (emailSignInForm) emailSignInForm.style.display = 'flex';
      if (registrationForm) registrationForm.style.display = 'none';
      const demoSec = document.getElementById('demoAccountsSection');
      if (demoSec) demoSec.style.display = 'block';
      if (authModalTitle) authModalTitle.textContent = 'Sign in to WorkSphere';
      if (authModalSubtitle) authModalSubtitle.textContent = 'One unified account for Projects, Docs, Service Desk, and Sphere AI Cloud.';
      if (authFooterSwitch) authFooterSwitch.innerHTML = 'Don\'t have a WorkSphere account? <a href="#" id="switchToSignup">Sign up for free</a>';

      const toSignup = document.getElementById('switchToSignup');
      if (toSignup) {
        toSignup.addEventListener('click', (e) => {
          e.preventDefault();
          setAuthTab('register');
        });
      }
    }
  }

  if (openSignInBtn) openSignInBtn.addEventListener('click', () => openSignIn(false));
  if (mobileSignInBtn) mobileSignInBtn.addEventListener('click', () => openSignIn(false));
  if (openRegisterBtn) {
    openRegisterBtn.addEventListener('click', (e) => {
      e.preventDefault();
      openSignIn(true);
    });
  }
  if (closeSignInModal) closeSignInModal.addEventListener('click', closeSignIn);

  if (tabSignInBtn) tabSignInBtn.addEventListener('click', () => setAuthTab('signin'));
  if (tabRegisterBtn) tabRegisterBtn.addEventListener('click', () => setAuthTab('register'));

  if (switchToSignup) {
    switchToSignup.addEventListener('click', (e) => {
      e.preventDefault();
      setAuthTab('register');
    });
  }

  // 1-Click Member Cards in modal (Fills email, prompts for password)
  document.querySelectorAll('.demo-pill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const email = btn.getAttribute('data-email');
      const emailInput = document.getElementById('signinEmail');
      const passInput = document.getElementById('signinPassword');
      if (emailInput && email) emailInput.value = email;
      if (passInput) {
        passInput.value = '';
        passInput.focus();
      }
      showToast('Account Selected', 'Please enter your password to sign in securely.');
    });
  });

  // Password Visibility Toggle
  if (togglePasswordBtn && signinPassword) {
    togglePasswordBtn.addEventListener('click', () => {
      const isPass = signinPassword.type === 'password';
      signinPassword.type = isPass ? 'text' : 'password';
      togglePasswordBtn.textContent = isPass ? '🙈' : '👁';
    });
  }

  // Sign In Form Submit (Real Backend Authentication)
  if (emailSignInForm) {
    emailSignInForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('signinEmail').value.trim();
      const password = document.getElementById('signinPassword') ? document.getElementById('signinPassword').value : '';

      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ email, password, rememberMe: true })
        });
        const result = await res.json();
        if (result.success && result.data && result.data.tokens) {
          localStorage.setItem('worksphere_access_token', result.data.tokens.accessToken);
          localStorage.setItem('worksphere_refresh_token', result.data.tokens.refreshToken);
          localStorage.setItem('worksphere_user', JSON.stringify(result.data.user));
          localStorage.setItem('worksphere_active_user_id', result.data.user.id.replace('usr_', ''));
          closeSignIn();
          updateNavbarAuthUI();
          showToast('Signed In Successfully 🎉', `Welcome back, ${result.data.user.name}!`);
        } else {
          showToast('Authentication Failed', (result.error && result.error.message) || 'Invalid credentials.', true);
        }
      } catch (err) {
        showToast('Connection Notice', 'Unable to reach authentication server.', true);
      }
    });
  }

  // Registration Form Submit
  if (registrationForm) {
    registrationForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const fullName = document.getElementById('regFullName').value.trim();
      const email = document.getElementById('regEmail').value.trim();
      const role = document.getElementById('regRole').value.trim() || 'Software Engineer';

      const newId = 'user_' + Date.now();
      const initials = fullName.split(' ').map(n => n.charAt(0).toUpperCase()).join('').slice(0, 2) || 'WS';

      teamMembers[newId] = {
        id: newId,
        name: fullName,
        email: email,
        role: role,
        dept: 'Engineering & Product',
        initials: initials,
        avatarColor: '#FA6400',
        bio: `${role} at WorkSphere. Scaling collaborative agile teams and continuous delivery.`,
        location: 'Global Workspace',
        status: 'online'
      };

      // Add starter task
      tasks.unshift({
        id: `WS-${Math.floor(700 + Math.random() * 200)}`,
        title: `Explore WorkSphere Kanban and Docs templates`,
        desc: `Welcome to WorkSphere! Check your assigned sprint tasks, try Sphere AI, and invite teammates.`,
        assigneeId: newId,
        assignedById: 'yash',
        priority: 'high',
        status: 'in_progress',
        points: 3,
        project: 'Projects',
        dueDate: new Date(Date.now() + 86400000 * 5).toISOString().slice(0, 10),
        sprint: 'Sprint 42'
      });

      saveTeamMembers(teamMembers);
      saveTasks(tasks);

      loginAs(newId);
      showToast('Account Created! 🚀', `Welcome to WorkSphere, ${fullName}! Your personalized workspace is ready.`);
    });
  }

  if (signInModal) {
    signInModal.addEventListener('click', (e) => {
      if (e.target === signInModal) closeSignIn();
    });
  }

  /* ------------------------------------------------------------------------
     12. User Profile & Task Center Portal Modal
  ------------------------------------------------------------------------ */
  const userProfileModal = document.getElementById('userProfileModal');
  const closeProfileModal = document.getElementById('closeProfileModal');
  const profileAvatar = document.getElementById('profileAvatar');
  const profileStatusDot = document.getElementById('profileStatusDot');
  const profileName = document.getElementById('profileName');
  const profileRoleBadge = document.getElementById('profileRoleBadge');
  const profileHandle = document.getElementById('profileHandle');
  const profileBio = document.getElementById('profileBio');
  const profileEmail = document.getElementById('profileEmail');
  const profileOrgBadge = document.getElementById('profileOrgBadge');

  const pstatAssigned = document.getElementById('pstatAssigned');
  const pstatInProg = document.getElementById('pstatInProg');
  const pstatDone = document.getElementById('pstatDone');
  const pstatVelocity = document.getElementById('pstatVelocity');
  const pstatRate = document.getElementById('pstatRate');

  const profileBtnNewTask = document.getElementById('profileBtnNewTask');
  const profileBtnSwitchUser = document.getElementById('profileBtnSwitchUser');

  const ptabButtons = document.querySelectorAll('.ptab-btn');
  const ptabPanes = document.querySelectorAll('.ptab-pane');
  const ptabBadgeAssigned = document.getElementById('ptabBadgeAssigned');
  const ptabBadgeDelegated = document.getElementById('ptabBadgeDelegated');

  const tasksListContainer = document.getElementById('tasksListContainer');
  const taskSearchInput = document.getElementById('taskSearchInput');
  const taskFilterPills = document.querySelectorAll('.task-filter-pill');

  const delegatedListContainer = document.getElementById('delegatedListContainer');
  const delegatedAssignBtn = document.getElementById('delegatedAssignBtn');
  const directoryGrid = document.getElementById('directoryGrid');
  const assignTaskForm = document.getElementById('assignTaskForm');
  const cancelTaskCreate = document.getElementById('cancelTaskCreate');

  let currentInspectedUserId = activeUserId;
  let currentTaskStatusFilter = 'all';
  let currentTaskSearchQuery = '';

  function populateAssigneeSelect() {
    const selectors = ['taskAssignee', 'jiraIssueAssignee', 'meetingSelectAttendee'];
    selectors.forEach(selId => {
      const sel = document.getElementById(selId);
      if (!sel) return;
      const members = Object.values(teamMembers);

      let optionsHtml = '';
      // 1. All Team Members option
      optionsHtml += '<option value="ALL" style="font-weight: 800; color: #FA6400;">👥 All Team Members (Entire Squad)</option>';

      // 2. Individual members
      members.forEach(m => {
        optionsHtml += `<option value="${m.id}">${escapeHtml(m.name)} (${escapeHtml(m.role || 'Member')})</option>`;
      });

      // 3. Invite / Add Teammate
      optionsHtml += '<option value="__invite_new__" style="color: #0C66E4; font-weight: 700;">➕ Invite / Add New Teammate...</option>';

      sel.innerHTML = optionsHtml;

      if (!sel.dataset.hasInviteListener) {
        sel.dataset.hasInviteListener = 'true';
        sel.addEventListener('change', () => {
          if (sel.value === '__invite_new__') {
            openInviteMemberModal();
          }
        });
      }
    });
  }

  function openProfileModal(targetUserId = null, defaultTab = 'assigned') {
    if (!userProfileModal) return;
    currentInspectedUserId = targetUserId || activeUserId || 'yash';

    populateAssigneeSelect();
    renderUserProfileHeader(currentInspectedUserId);
    renderAssignedTasksTab();
    renderDelegatedTasksTab();
    renderDirectoryTab();
    switchProfileTab(defaultTab);

    userProfileModal.classList.add('open');
  }

  function closeProfileModalFunc() {
    if (userProfileModal) userProfileModal.classList.remove('open');
  }

  if (closeProfileModal) closeProfileModal.addEventListener('click', closeProfileModalFunc);
  if (userProfileModal) {
    userProfileModal.addEventListener('click', (e) => {
      if (e.target === userProfileModal) closeProfileModalFunc();
    });
  }

  function switchProfileTab(tabName) {
    ptabButtons.forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-ptab') === tabName);
    });

    ptabPanes.forEach(pane => {
      pane.classList.remove('active');
    });

    const targetPane = document.getElementById(`pane-ptab-${tabName}`);
    if (targetPane) targetPane.classList.add('active');

    if (tabName === 'billing') {
      loadBillingData();
    } else if (tabName === 'superadmin') {
      loadSuperAdminData();
    }
  }

  // SuperAdmin Tab Visibility Check
  const ptabBtnSuperAdmin = document.getElementById('ptabBtnSuperAdmin');
  try {
    const rawUser = localStorage.getItem('worksphere_user');
    if (rawUser) {
      const u = JSON.parse(rawUser);
      if (ptabBtnSuperAdmin && (u.role === 'SUPER_ADMIN' || u.email === 'superadmin@worksphere.io')) {
        ptabBtnSuperAdmin.style.display = 'inline-block';
      }
    }
  } catch (e) {}

  // Load Billing Data
  async function loadBillingData() {
    if (!window.WorkSphereAPI || !window.WorkSphereAPI.subscriptions) return;
    try {
      const res = await window.WorkSphereAPI.subscriptions.getCurrent();
      if (res.success && res.data) {
        const d = res.data;
        const sub = d.subscription;
        const usage = d.usage;

        const badge = document.getElementById('billingActivePlanBadge');
        const name = document.getElementById('billingActivePlanName');
        const status = document.getElementById('billingPlanStatus');
        const price = document.getElementById('billingPlanPrice');

        if (badge) badge.textContent = sub.plan;
        if (name) name.textContent = d.planDetails.name;
        if (status) status.textContent = sub.status;
        if (price) price.innerHTML = `$${d.planDetails.priceMonthly}<span style="font-size:0.85rem; font-weight:500; color:#6B7280;">/month</span>`;

        if (usage) {
          const pUsage = document.getElementById('billingProjectsUsage');
          const pBar = document.getElementById('billingProjectsBar');
          if (pUsage) pUsage.textContent = `${usage.projects.used} / ${usage.projects.limit}`;
          if (pBar) pBar.style.width = `${usage.projects.percentage}%`;

          const mUsage = document.getElementById('billingMembersUsage');
          const mBar = document.getElementById('billingMembersBar');
          if (mUsage) mUsage.textContent = `${usage.members.used} / ${usage.members.limit}`;
          if (mBar) mBar.style.width = `${usage.members.percentage}%`;

          const sUsage = document.getElementById('billingStorageUsage');
          const sBar = document.getElementById('billingStorageBar');
          if (sUsage) sUsage.textContent = `${usage.storageMb.used} MB / ${Math.round(usage.storageMb.limit / 1000)} GB`;
          if (sBar) sBar.style.width = `${usage.storageMb.percentage}%`;
        }
      }

      const invRes = await window.WorkSphereAPI.subscriptions.getInvoices();
      if (invRes.success && Array.isArray(invRes.data)) {
        const body = document.getElementById('billingInvoicesBody');
        if (body) {
          body.innerHTML = invRes.data.map(inv => `
            <tr style="border-bottom: 1px solid var(--saas-card-border, #E5E7EB);">
              <td style="padding: 10px 14px;">${new Date(inv.createdAt).toLocaleDateString()}</td>
              <td style="padding: 10px 14px; font-weight: 600;">${inv.description || 'Enterprise Tier'}</td>
              <td style="padding: 10px 14px; font-weight: 700; color: #10B981;">$${(inv.amount / 100).toFixed(2)}</td>
              <td style="padding: 10px 14px;"><span class="badge" style="background: rgba(16, 185, 129, 0.1); color: #10B981; padding: 2px 8px; border-radius: 9999px; font-size: 0.72rem; font-weight: 700;">PAID</span></td>
            </tr>
          `).join('');
        }
      }
    } catch (e) {
      console.warn('Billing loader notice:', e.message);
    }
  }

  // Upgrade Plan Buttons
  document.querySelectorAll('[data-plan-target]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const target = btn.getAttribute('data-plan-target');
      if (!window.WorkSphereAPI || !window.WorkSphereAPI.subscriptions) return;
      btn.disabled = true;
      btn.textContent = 'Processing...';
      try {
        const res = await window.WorkSphereAPI.subscriptions.createCheckout(target);
        if (res.success) {
          showToast('Plan Upgraded 🎉', `Upgraded to ${target} successfully.`);
          loadBillingData();
        }
      } catch (err) {
        showToast('Billing Notice', err.message);
      } finally {
        btn.disabled = false;
        btn.textContent = target === 'FREE' ? 'Downgrade' : 'Upgrade';
      }
    });
  });

  // Load Super Admin Data
  async function loadSuperAdminData() {
    if (!window.WorkSphereAPI || !window.WorkSphereAPI.admin) return;
    try {
      const res = await window.WorkSphereAPI.admin.getMetrics();
      if (res.success && res.data) {
        const p = res.data.platform;
        const totalUsersEl = document.getElementById('adminTotalUsers');
        const totalOrgsEl = document.getElementById('adminTotalOrgs');
        const totalProjectsEl = document.getElementById('adminTotalProjects');
        if (totalUsersEl) totalUsersEl.textContent = p.totalUsers;
        if (totalOrgsEl) totalOrgsEl.textContent = p.totalOrganizations;
        if (totalProjectsEl) totalProjectsEl.textContent = p.totalProjects;
      }

      const orgsRes = await window.WorkSphereAPI.admin.getOrganizations();
      if (orgsRes.success && Array.isArray(orgsRes.data)) {
        const tbody = document.getElementById('adminOrgsTableBody');
        if (tbody) {
          tbody.innerHTML = orgsRes.data.map(o => `
            <tr style="border-bottom: 1px solid var(--saas-card-border, #E5E7EB);">
              <td style="padding: 10px 14px; font-weight: 700;">${o.name}</td>
              <td style="padding: 10px 14px; color: #6B7280;">${o.slug}</td>
              <td style="padding: 10px 14px;"><span class="badge" style="background:#FA6400; color:white; padding:2px 8px; border-radius:9999px; font-size:0.7rem; font-weight:700;">${o.plan}</span></td>
              <td style="padding: 10px 14px;">
                <span style="display:inline-flex; align-items:center; gap:4px; color:${o.isActive ? '#10B981' : '#EF4444'}; font-weight:700;">
                  <span style="width:6px; height:6px; border-radius:50%; background:currentColor;"></span>
                  ${o.isActive ? 'Active' : 'Suspended'}
                </span>
              </td>
              <td style="padding: 10px 14px; text-align: right;">
                <button class="btn btn-outline btn-sm btn-toggle-org-status" data-org-id="${o.id}" data-active="${o.isActive}" style="font-size:0.75rem; padding: 3px 10px; border-radius: 9999px;">
                  ${o.isActive ? 'Suspend' : 'Reactivate'}
                </button>
              </td>
            </tr>
          `).join('');

          document.querySelectorAll('.btn-toggle-org-status').forEach(b => {
            b.addEventListener('click', async () => {
              const orgId = b.getAttribute('data-org-id');
              const currentActive = b.getAttribute('data-active') === 'true';
              await window.WorkSphereAPI.admin.toggleOrganizationStatus(orgId, !currentActive);
              showToast('Organization Status Updated', `Organization was ${!currentActive ? 'reactivated' : 'suspended'}.`);
              loadSuperAdminData();
            });
          });
        }
      }

      const logsRes = await window.WorkSphereAPI.admin.getAuditLogs({ limit: 10 });
      if (logsRes.success && Array.isArray(logsRes.data)) {
        const stream = document.getElementById('adminAuditStream');
        if (stream) {
          stream.innerHTML = logsRes.data.map(l => `
            <div style="display: flex; gap: 8px; align-items: center; padding: 6px 0; border-bottom: 1px solid rgba(0,0,0,0.04);">
              <span>${l.icon || '⚡'}</span>
              <strong style="color: var(--saas-primary, #FA6400);">${l.user ? l.user.name : 'System'}:</strong>
              <span>${l.action}</span>
              <span style="margin-left: auto; color: #9CA3AF; font-size: 0.75rem;">${new Date(l.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            </div>
          `).join('');
        }
      }
    } catch (e) {
      console.warn('Super Admin telemetry notice:', e.message);
    }
  }

  // Connect Socket.IO Real-time Events
  if (typeof io !== 'undefined') {
    try {
      const socket = io({
        auth: { token: localStorage.getItem('worksphere_access_token') }
      });

      socket.on('notification:new', (notif) => {
        showToast(notif.title || 'New Notification 🔔', notif.message);
      });

      socket.on('activity:new', (act) => {
        const feed = document.getElementById('recentActivityFeed');
        if (feed) {
          const item = document.createElement('div');
          item.className = 'saas-activity-feed-item';
          item.innerHTML = `
            <div class="saas-activity-icon" style="background:${act.bg || '#EFF6FF'};">${act.icon || '⚡'}</div>
            <div class="saas-activity-content">
              <span class="saas-activity-text"><strong>${act.user ? act.user.name : 'Teammate'}</strong> ${escapeHtml(act.action)}</span>
              <span class="saas-activity-time">Just now</span>
            </div>
          `;
          feed.prepend(item);
        }
      });

      socket.on('project:updated', () => {
        if (typeof syncFullDashboardFromDatabase === 'function') {
          syncFullDashboardFromDatabase();
        }
      });
    } catch (e) {
      console.warn('Socket client init notice:', e.message);
    }
  }

  // Invite Member Button in Team Directory
  const btnOpenInviteModal = document.getElementById('btnOpenInviteModal');
  if (btnOpenInviteModal) {
    btnOpenInviteModal.addEventListener('click', () => {
      openInviteMemberModal();
    });
  }

  ptabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const tab = btn.getAttribute('data-ptab');
      switchProfileTab(tab);
    });
  });

  if (profileBtnNewTask) {
    profileBtnNewTask.addEventListener('click', () => {
      switchProfileTab('create');
    });
  }

  if (delegatedAssignBtn) {
    delegatedAssignBtn.addEventListener('click', () => {
      switchProfileTab('create');
    });
  }

  if (cancelTaskCreate) {
    cancelTaskCreate.addEventListener('click', () => {
      switchProfileTab('assigned');
    });
  }

  if (profileBtnSwitchUser) {
    profileBtnSwitchUser.addEventListener('click', () => {
      switchProfileTab('directory');
    });
  }

  function renderUserProfileHeader(userId) {
    const user = teamMembers[userId] || teamMembers['yash'];
    if (!user) return;

    if (profileAvatar) {
      profileAvatar.textContent = user.initials;
      profileAvatar.style.background = user.avatarColor || '#FA6400';
    }
    if (profileStatusDot) {
      profileStatusDot.className = `avatar-status-badge ${user.status || 'online'}`;
    }
    if (profileName) profileName.textContent = user.name;
    if (profileRoleBadge) profileRoleBadge.textContent = user.role;
    if (profileHandle) profileHandle.textContent = `@${user.id}`;
    if (profileBio) profileBio.textContent = user.bio || 'Enterprise Contributor at WorkSphere.';
    if (profileEmail) profileEmail.textContent = user.email;
    if (profileOrgBadge) profileOrgBadge.textContent = user.dept;

    // Calculate metrics
    const userTasks = tasks.filter(t => t.assigneeId === user.id);
    const delegatedTasks = tasks.filter(t => t.assignedById === user.id);
    const inProgTasks = userTasks.filter(t => t.status === 'in_progress');
    const doneTasks = userTasks.filter(t => t.status === 'done');
    const totalPoints = userTasks.reduce((acc, t) => acc + (t.points || 3), 0);

    const compRate = userTasks.length ? Math.round((doneTasks.length / userTasks.length) * 100) : 100;

    if (pstatAssigned) pstatAssigned.textContent = userTasks.length;
    if (pstatInProg) pstatInProg.textContent = inProgTasks.length;
    if (pstatDone) pstatDone.textContent = doneTasks.length;
    if (pstatVelocity) pstatVelocity.textContent = `${totalPoints} pts`;
    if (pstatRate) pstatRate.textContent = `${compRate}%`;

    if (ptabBadgeAssigned) ptabBadgeAssigned.textContent = userTasks.length;
    if (ptabBadgeDelegated) ptabBadgeDelegated.textContent = delegatedTasks.length;
  }

  // 1. Render Assigned Tasks Tab
  function renderAssignedTasksTab() {
    if (!tasksListContainer) return;
    const user = teamMembers[currentInspectedUserId] || teamMembers['yash'];

    let userTasks = tasks.filter(t => t.assigneeId === user.id);

    // Update Counts
    const cAll = userTasks.length;
    const cTodo = userTasks.filter(t => t.status === 'todo').length;
    const cInProg = userTasks.filter(t => t.status === 'in_progress').length;
    const cReview = userTasks.filter(t => t.status === 'in_review').length;
    const cDone = userTasks.filter(t => t.status === 'done').length;

    const elAll = document.getElementById('countAll');
    const elTodo = document.getElementById('countTodo');
    const elInProg = document.getElementById('countInProg');
    const elReview = document.getElementById('countReview');
    const elDone = document.getElementById('countDone');

    if (elAll) elAll.textContent = cAll;
    if (elTodo) elTodo.textContent = cTodo;
    if (elInProg) elInProg.textContent = cInProg;
    if (elReview) elReview.textContent = cReview;
    if (elDone) elDone.textContent = cDone;

    // Apply Filter & Search
    if (currentTaskStatusFilter !== 'all') {
      userTasks = userTasks.filter(t => t.status === currentTaskStatusFilter);
    }
    if (currentTaskSearchQuery.trim()) {
      const q = currentTaskSearchQuery.toLowerCase();
      userTasks = userTasks.filter(t => 
        t.title.toLowerCase().includes(q) || 
        t.id.toLowerCase().includes(q) || 
        (t.desc && t.desc.toLowerCase().includes(q))
      );
    }

    if (userTasks.length === 0) {
      tasksListContainer.innerHTML = `
        <div style="text-align:center; padding: 48px 20px; background: var(--bg-surface); border-radius: var(--radius-md); border: 1px dashed var(--atl-border);">
          <div style="font-size: 2.2rem; margin-bottom: 8px;">🎉</div>
          <h4 style="font-size: 1.1rem; color: var(--atl-navy); margin-bottom: 4px;">No tasks found</h4>
          <p style="font-size: 0.82rem; color: var(--atl-muted); max-width: 380px; margin: 0 auto 16px;">
            ${currentTaskStatusFilter === 'all' ? 'All tasks are cleared for this team member!' : 'No tasks in this status filter.'}
          </p>
          <button class="btn btn-primary btn-sm" id="emptyStateAssignBtn">+ Assign a New Task</button>
        </div>
      `;

      const emptyBtn = document.getElementById('emptyStateAssignBtn');
      if (emptyBtn) {
        emptyBtn.addEventListener('click', () => switchProfileTab('create'));
      }
      return;
    }

    tasksListContainer.innerHTML = '';

    userTasks.forEach(task => {
      const card = document.createElement('div');
      card.className = `task-item-card ${task.status === 'done' ? 'is-done' : ''}`;
      
      const assigner = teamMembers[task.assignedById] || { name: 'WorkSphere Team' };
      const isChecked = task.status === 'done';

      card.innerHTML = `
        <div class="task-check-circle ${isChecked ? 'checked' : ''}" data-task-id="${task.id}" title="${isChecked ? 'Mark as Incomplete' : 'Mark as Complete'}">
          ${isChecked ? '✓' : ''}
        </div>
        <div class="task-card-content">
          <div class="task-header-row">
            <div class="task-key-title">
              <span class="task-key">${task.id}</span>
              <h4 class="task-title">${escapeHtml(task.title)}</h4>
            </div>
            <div style="display:flex; align-items:center; gap:8px;">
              <span class="priority-pill ${task.priority}">${task.priority.toUpperCase()}</span>
              <select class="task-status-select" data-task-id="${task.id}">
                <option value="todo" ${task.status === 'todo' ? 'selected' : ''}>To Do</option>
                <option value="in_progress" ${task.status === 'in_progress' ? 'selected' : ''}>In Progress</option>
                <option value="in_review" ${task.status === 'in_review' ? 'selected' : ''}>In Review</option>
                <option value="done" ${task.status === 'done' ? 'selected' : ''}>Completed ✓</option>
              </select>
              <button class="task-delete-btn" data-delete-id="${task.id}" title="Delete Task">🗑</button>
            </div>
          </div>
          <p class="task-desc">${escapeHtml(task.desc || 'No description provided.')}</p>
          <div class="task-meta-row">
            <span class="task-assigner-badge">👤 Assigned by <strong>${assigner.name}</strong></span>
            <span>📅 Due: <strong>${task.dueDate || 'Sprint 42'}</strong></span>
            <span>⚡ <strong>${task.points || 3} pts</strong></span>
            <span>🏷️ <strong>${task.project || 'Projects'}</strong></span>
          </div>
        </div>
      `;

      tasksListContainer.appendChild(card);
    });

    // Checkbox Click Handler
    tasksListContainer.querySelectorAll('.task-check-circle').forEach(circle => {
      circle.addEventListener('click', () => {
        const tId = circle.getAttribute('data-task-id');
        const targetTask = tasks.find(t => t.id === tId);
        if (targetTask) {
          targetTask.status = targetTask.status === 'done' ? 'in_progress' : 'done';
          saveTasks(tasks);
          syncTaskStatusWithBackend(targetTask);
          renderUserProfileHeader(currentInspectedUserId);
          renderAssignedTasksTab();
          renderDelegatedTasksTab();
          updateNavbarAuthUI();
          showToast(targetTask.status === 'done' ? 'Task Completed! 🎯' : 'Task Reopened', `${targetTask.id} is now ${targetTask.status === 'done' ? 'marked as Completed' : 'In Progress'}.`);
        }
      });
    });

    // Status Dropdown Change Handler
    tasksListContainer.querySelectorAll('.task-status-select').forEach(sel => {
      sel.addEventListener('change', (e) => {
        const tId = sel.getAttribute('data-task-id');
        const targetTask = tasks.find(t => t.id === tId);
        if (targetTask) {
          targetTask.status = e.target.value;
          saveTasks(tasks);
          syncTaskStatusWithBackend(targetTask);
          renderUserProfileHeader(currentInspectedUserId);
          renderAssignedTasksTab();
          renderDelegatedTasksTab();
          updateNavbarAuthUI();
          showToast('Status Updated', `${targetTask.id} moved to "${targetTask.status}".`);
        }
      });
    });

    // Delete Task Handler
    tasksListContainer.querySelectorAll('.task-delete-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const tId = btn.getAttribute('data-delete-id');
        tasks = tasks.filter(t => t.id !== tId);
        saveTasks(tasks);
        syncTaskDeleteWithBackend(tId);
        renderUserProfileHeader(currentInspectedUserId);
        renderAssignedTasksTab();
        renderDelegatedTasksTab();
        updateNavbarAuthUI();
        showToast('Task Deleted', `Removed ${tId} from task list.`);
      });
    });
  }

  // Filter Pills Event
  taskFilterPills.forEach(pill => {
    pill.addEventListener('click', () => {
      taskFilterPills.forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      currentTaskStatusFilter = pill.getAttribute('data-status');
      renderAssignedTasksTab();
    });
  });

  // Task Search Event
  if (taskSearchInput) {
    taskSearchInput.addEventListener('input', (e) => {
      currentTaskSearchQuery = e.target.value;
      renderAssignedTasksTab();
    });
  }

  // 2. Render Delegated Tasks Tab (Tasks assigned by this user to team members)
  function renderDelegatedTasksTab() {
    if (!delegatedListContainer) return;
    const user = teamMembers[currentInspectedUserId] || teamMembers['yash'];

    // Find all tasks assigned BY this user to ANY team member
    const delegated = tasks.filter(t => t.assignedById === user.id);

    if (delegated.length === 0) {
      delegatedListContainer.innerHTML = `
        <div style="text-align:center; padding: 48px 20px; background: var(--bg-surface); border-radius: var(--radius-md); border: 1px dashed var(--atl-border);">
          <div style="font-size: 2.2rem; margin-bottom: 8px;">🤝</div>
          <h4 style="font-size: 1.1rem; color: var(--atl-navy); margin-bottom: 4px;">No Delegated Tasks Yet</h4>
          <p style="font-size: 0.82rem; color: var(--atl-muted); max-width: 380px; margin: 0 auto 16px;">
            You have not assigned any tasks to teammates yet. Create and delegate tasks to track work across your squads.
          </p>
          <button class="btn btn-primary btn-sm" id="delegatedEmptyBtn">+ Assign a Task to Teammate</button>
        </div>
      `;
      const btn = document.getElementById('delegatedEmptyBtn');
      if (btn) btn.addEventListener('click', () => switchProfileTab('create'));
      return;
    }

    // Group tasks by assignee
    const grouped = {};
    delegated.forEach(t => {
      if (!grouped[t.assigneeId]) grouped[t.assigneeId] = [];
      grouped[t.assigneeId].push(t);
    });

    delegatedListContainer.innerHTML = '';

    Object.keys(grouped).forEach(mId => {
      const member = teamMembers[mId] || { name: 'Teammate', initials: 'TM', role: 'Engineer', avatarColor: '#FA6400' };
      const mTasks = grouped[mId];
      const mDone = mTasks.filter(t => t.status === 'done').length;
      const pct = Math.round((mDone / mTasks.length) * 100);

      const section = document.createElement('div');
      section.className = 'delegated-member-card';
      section.innerHTML = `
        <div class="delegated-member-header">
          <div class="delegated-member-info">
            <div class="delegated-avatar" style="background:${member.avatarColor || '#FA6400'};">
              ${member.initials}
            </div>
            <div>
              <div class="delegated-member-name">${member.name}</div>
              <div class="delegated-member-role">${member.role}</div>
            </div>
          </div>
          <div style="display:flex; align-items:center; gap:12px;">
            <span style="font-size:0.8rem; font-weight:700; color:var(--atl-muted);">
              ${mDone} / ${mTasks.length} Completed (${pct}%)
            </span>
            <button class="btn btn-outline btn-sm quick-delegate-btn" data-assignee="${member.id}">+ Assign Another</button>
          </div>
        </div>

        <div style="height:5px; background:var(--bg-surface); border-radius:4px; overflow:hidden; margin-bottom:14px;">
          <div style="height:100%; width:${pct}%; background:#10B981; border-radius:4px; transition:width 0.4s;"></div>
        </div>

        <div style="display:flex; flex-direction:column; gap:8px;">
          ${mTasks.map(t => `
            <div style="display:flex; justify-content:space-between; align-items:center; padding:10px 14px; background:var(--bg-surface); border-radius:var(--radius-sm); border:1px solid var(--atl-border-subtle);">
              <div style="display:flex; align-items:center; gap:10px;">
                <span class="task-key">${t.id}</span>
                <span style="font-size:0.85rem; font-weight:600; color:var(--atl-navy); ${t.status === 'done' ? 'text-decoration:line-through; opacity:0.6;' : ''}">
                  ${escapeHtml(t.title)}
                </span>
              </div>
              <div style="display:flex; align-items:center; gap:10px;">
                <span class="priority-pill ${t.priority}">${t.priority.toUpperCase()}</span>
                <span class="status-pill ${t.status === 'done' ? 'done' : 'in-prog'}" style="font-size:0.72rem; padding:2px 8px;">
                  ${t.status === 'done' ? 'Completed ✓' : t.status.replace('_', ' ')}
                </span>
              </div>
            </div>
          `).join('')}
        </div>
      `;

      delegatedListContainer.appendChild(section);
    });

    // Quick delegate click handler
    delegatedListContainer.querySelectorAll('.quick-delegate-btn').forEach(b => {
      b.addEventListener('click', () => {
        const targetId = b.getAttribute('data-assignee');
        const sel = document.getElementById('taskAssignee');
        if (sel) sel.value = targetId;
        switchProfileTab('create');
      });
    });
  }

  // 3. Render Team Directory Tab
  function renderDirectoryTab() {
    if (!directoryGrid) return;
    directoryGrid.innerHTML = '';

    Object.values(teamMembers).forEach(member => {
      const card = document.createElement('div');
      card.className = 'member-dir-card';

      const mTasks = tasks.filter(t => t.assigneeId === member.id);
      const mDone = mTasks.filter(t => t.status === 'done').length;

      card.innerHTML = `
        <div class="member-dir-top">
          <div class="member-dir-avatar" style="background:${member.avatarColor || '#FA6400'};">
            ${member.initials}
          </div>
          <div class="member-dir-meta">
            <h4>${member.name} ${member.id === activeUserId ? '<span class="badge-mini" style="font-size:0.65rem;">YOU</span>' : ''}</h4>
            <div class="member-dir-role">${member.role}</div>
            <div style="font-size:0.75rem; color:var(--atl-muted); margin-top:2px;">${member.dept}</div>
          </div>
        </div>

        <p style="font-size:0.8rem; color:var(--atl-slate); line-height:1.4;">${escapeHtml(member.bio || '')}</p>

        <div class="member-dir-stats">
          <span>Assigned Tasks: <strong>${mTasks.length}</strong></span>
          <span>Completed: <strong style="color:#10B981;">${mDone}</strong></span>
          <span>Location: <strong>${member.location ? member.location.split('•')[0].trim() : 'Remote'}</strong></span>
        </div>

        <div class="member-dir-actions">
          <button class="btn btn-primary btn-sm view-member-profile-btn" data-id="${member.id}">
            View Profile &amp; Tasks
          </button>
        </div>
      `;

      directoryGrid.appendChild(card);
    });

    const membersList = Object.values(teamMembers);
    if (membersList.length <= 1) {
      const inviteCard = document.createElement('div');
      inviteCard.className = 'member-dir-card';
      inviteCard.style.border = '2px dashed var(--border-light, #E2E8F0)';
      inviteCard.style.background = 'transparent';
      inviteCard.style.display = 'flex';
      inviteCard.style.flexDirection = 'column';
      inviteCard.style.alignItems = 'center';
      inviteCard.style.justifyContent = 'center';
      inviteCard.style.textAlign = 'center';
      inviteCard.style.padding = '32px 20px';
      inviteCard.innerHTML = `
        <div style="font-size: 2.2rem; margin-bottom: 12px;">✉️</div>
        <h4 style="margin: 0 0 6px 0; font-size: 1.1rem; color: var(--saas-navy);">Invite Team Member</h4>
        <p style="font-size: 0.82rem; color: var(--atl-muted); max-width: 240px; margin: 0 0 16px 0;">Add your colleagues to assign sprint tasks and track velocity together.</p>
        <button class="btn btn-primary btn-sm" id="btnDirectoryInvite">
          + Send Work Email Invite
        </button>
      `;
      directoryGrid.appendChild(inviteCard);

      const inviteBtn = inviteCard.querySelector('#btnDirectoryInvite');
      if (inviteBtn) {
        inviteBtn.addEventListener('click', () => {
          const email = prompt('Enter colleague work email address:');
          if (email && email.includes('@')) {
            if (window.WorkSphereAPI && window.WorkSphereAPI.organizations) {
              window.WorkSphereAPI.organizations.inviteMember(email.trim(), 'EMPLOYEE').then(res => {
                if (res.success) {
                  showToast('Invitation Dispatched ✉️', `Invitation token sent to ${email}`);
                } else {
                  showToast('Invite Notice', res.error?.message || 'Could not send invitation.');
                }
              }).catch(e => showToast('Error', e.message));
            } else {
              showToast('Invitation Dispatched ✉️', `Invitation sent to ${email}`);
            }
          }
        });
      }
    }

    // View Profile & Tasks Handler (re-opens modal with inspected member)
    directoryGrid.querySelectorAll('.view-member-profile-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        openProfileModal(id, 'assigned');
      });
    });
  }

  // 4. Assign New Task Form Handler (Universal Safe Handler)
  if (assignTaskForm) {
    assignTaskForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const titleInput = document.getElementById('taskTitle');
      const title = titleInput ? titleInput.value.trim() : '';

      const assigneeEl = document.getElementById('taskAssignee');
      const assigneeId = assigneeEl ? assigneeEl.value : 'ALL';

      const descEl = document.getElementById('taskDesc');
      const desc = descEl ? descEl.value.trim() : '';

      const priorityEl = document.getElementById('taskPriority');
      const priority = priorityEl ? priorityEl.value : 'high';

      const pointsEl = document.getElementById('taskPoints');
      const points = pointsEl ? (parseInt(pointsEl.value, 10) || 5) : 5;

      const projectEl = document.getElementById('taskProject');
      const project = projectEl ? projectEl.value : 'Billing System Integration';

      const dueEl = document.getElementById('taskDueDate');
      const dueDate = (dueEl && dueEl.value) ? dueEl.value : new Date(Date.now() + 86400000 * 7).toISOString().slice(0, 10);

      const sprintEl = document.getElementById('taskSprint');
      const sprint = (sprintEl && sprintEl.value) ? sprintEl.value : 'Sprint 42';

      if (!title) {
        showToast('Missing Title ⚠️', 'Please enter a task summary before assigning.');
        return;
      }

      if (assigneeId === '__invite_new__') {
        openInviteMemberModal();
        return;
      }

      const assignedById = activeUserId || 'yash';

      // CASE A: Assign to Entire Squad ("ALL")
      if (assigneeId === 'ALL') {
        const squadMembers = Object.values(teamMembers).filter(m => m.id !== '__invite_new__' && m.id !== 'ALL');
        const count = squadMembers.length;

        for (const member of squadMembers) {
          const nextNum = Math.floor(100 + Math.random() * 899);
          const t = {
            id: `WS-${nextNum}`,
            title: `${title} - ${member.name}`,
            desc: desc || `Sprint deliverable assigned to ${member.name}.`,
            assigneeId: member.id,
            assignedById: assignedById,
            priority: priority,
            status: 'todo',
            points: points,
            project: project,
            dueDate: dueDate,
            sprint: sprint
          };
          tasks.unshift(t);
          syncTaskWithBackend(t);
        }

        saveTasks(tasks);
        assignTaskForm.reset();
        populateAssigneeSelect();

        renderUserProfileHeader(currentInspectedUserId);
        renderAssignedTasksTab();
        renderDelegatedTasksTab();
        renderDirectoryTab();
        updateNavbarAuthUI();
        if (typeof renderJiraTasksList === 'function') renderJiraTasksList();
        if (typeof renderJiraUserProfileHeader === 'function') renderJiraUserProfileHeader();

        showToast('Assigned to All Team Members! 🚀', `"${title}" has been delegated to all ${count} teammates.`);
        switchProfileTab('delegated');
        return;
      }

      // CASE B: Assign to Single Teammate
      const nextNum = Math.floor(100 + Math.random() * 899);
      const newTask = {
        id: `WS-${nextNum}`,
        title: title,
        desc: desc || 'Sprint deliverable assigned via WorkSphere.',
        assigneeId: assigneeId,
        assignedById: assignedById,
        priority: priority,
        status: 'todo',
        points: points,
        project: project,
        dueDate: dueDate,
        sprint: sprint
      };

      tasks.unshift(newTask);
      saveTasks(tasks);

      syncTaskWithBackend(newTask).then(synced => {
        if (synced && synced.key) {
          newTask.id = synced.key;
          saveTasks(tasks);
        }
      }).catch(() => {});

      assignTaskForm.reset();
      populateAssigneeSelect();

      renderUserProfileHeader(currentInspectedUserId);
      renderAssignedTasksTab();
      renderDelegatedTasksTab();
      renderDirectoryTab();
      updateNavbarAuthUI();
      if (typeof renderJiraTasksList === 'function') renderJiraTasksList();
      if (typeof renderJiraUserProfileHeader === 'function') renderJiraUserProfileHeader();

      const assignedUser = teamMembers[assigneeId] || { name: 'Teammate' };
      showToast('Work Assigned! 🎯', `Task ${newTask.id} assigned to ${assignedUser.name}.`);

      if (assigneeId === activeUserId) {
        switchProfileTab('assigned');
      } else {
        switchProfileTab('delegated');
      }
    });
  }

  /* ------------------------------------------------------------------------
     13. Interactive Kanban Board (+ Create Issue)
  ------------------------------------------------------------------------ */
  const addTicketBtn = document.getElementById('addTicketBtn');
  const todoColCards = document.querySelector('#pane-software .kanban-col:nth-child(1) .col-cards');
  const todoCount = document.querySelector('#pane-software .kanban-col:nth-child(1) .col-count');

  if (addTicketBtn && todoColCards) {
    let issueCounter = 905;
    addTicketBtn.addEventListener('click', () => {
      const sampleTitles = [
        'Add Prometheus metrics to GraphQL gateway',
        'Configure automated canary deployments in WorkSphere Pipelines',
        'Implement biometric authentication for iOS client',
        'Upgrade React 19 server components with Sphere AI review',
        'Audit zero-trust IAM roles for Kubernetes microservices'
      ];
      const randomTitle = sampleTitles[Math.floor(Math.random() * sampleTitles.length)];
      const activeUser = getActiveUser();
      
      const newCard = document.createElement('div');
      newCard.className = 'kanban-card';
      newCard.draggable = true;
      newCard.style.animation = 'fadeInUp 0.35s ease';
      const ticketKey = `WS-${issueCounter++}`;

      newCard.innerHTML = `
        <div class="card-tags">
          <span class="tag-story">STORY</span>
          <span class="tag-points">3 pts</span>
        </div>
        <p class="card-title">${randomTitle}</p>
        <div class="card-footer">
          <span class="ticket-id">${ticketKey}</span>
          <span class="user-avatar" style="background:${activeUser.avatarColor || '#FA6400'};">${activeUser.initials}</span>
        </div>
      `;

      // Cycle card across columns on click
      newCard.addEventListener('click', () => {
        cycleKanbanCard(newCard);
      });

      todoColCards.prepend(newCard);
      
      if (todoCount) {
        todoCount.textContent = todoColCards.children.length;
      }

      // Add to tasks store as well
      tasks.unshift({
        id: ticketKey,
        title: randomTitle,
        desc: 'Created directly from live interactive Kanban board.',
        assigneeId: activeUserId,
        assignedById: activeUserId,
        priority: 'high',
        status: 'todo',
        points: 3,
        project: 'Projects',
        dueDate: 'Sprint 42',
        sprint: 'Sprint 42'
      });
      saveTasks(tasks);
      updateNavbarAuthUI();

      showToast('Issue Created!', `${ticketKey} added to Kanban TO DO column and your task profile.`);
    });
  }

  // Interactive Card Movement
  function cycleKanbanCard(card) {
    const parentCol = card.closest('.kanban-col');
    if (!parentCol) return;

    const allCols = Array.from(document.querySelectorAll('#pane-software .kanban-col'));
    const currentIndex = allCols.indexOf(parentCol);
    const nextIndex = (currentIndex + 1) % allCols.length;
    const nextColCards = allCols[nextIndex].querySelector('.col-cards');

    if (nextColCards) {
      nextColCards.prepend(card);
      allCols.forEach(c => {
        const cnt = c.querySelector('.col-count');
        const crds = c.querySelector('.col-cards');
        if (cnt && crds) cnt.textContent = crds.children.length;
      });

      const colNames = ['TO DO', 'IN PROGRESS', 'IN REVIEW', 'DONE'];
      showToast('Board Updated', `Ticket moved to ${colNames[nextIndex]} column.`);
    }
  }

  document.querySelectorAll('#pane-software .kanban-card').forEach(card => {
    card.addEventListener('click', () => cycleKanbanCard(card));
  });

  /* ------------------------------------------------------------------------
     14. IT Service Desk Interactive Actions & Real-Time Countdown
  ------------------------------------------------------------------------ */
  const resolveBtn = document.querySelector('.btn-incident-action.resolve-btn');
  const approveBtn = document.querySelector('.btn-incident-action.approve-btn');

  if (resolveBtn) {
    resolveBtn.addEventListener('click', () => {
      const statusCell = document.getElementById('status-ITSM-1042');
      const slaCell = document.getElementById('sla-ITSM-1042');
      if (statusCell) {
        statusCell.textContent = 'Resolved ✓';
        statusCell.className = 'status-pill done';
      }
      if (slaCell) {
        slaCell.textContent = 'Met ✓';
        slaCell.className = 'sla-counter done';
      }
      resolveBtn.style.display = 'none';

      // Update deflection metric
      const deflectBox = document.querySelector('.metric-box:nth-child(4) .metric-val');
      if (deflectBox) deflectBox.textContent = '44%';

      showToast('Incident Resolved! 🛠️', 'PostgreSQL storage upgrade marked as completed without incident.');
    });
  }

  if (approveBtn) {
    approveBtn.addEventListener('click', () => {
      const statusCell = document.getElementById('status-ITSM-1039');
      if (statusCell) {
        statusCell.textContent = 'Approved ✓';
        statusCell.className = 'status-pill in-prog';
      }
      approveBtn.style.display = 'none';
      showToast('SSO Request Approved! 🔐', 'Design guild SSO permissions provisioned in Okta.');
    });
  }

  // Live ticking SLA counter
  let slaMinutes = 165;
  setInterval(() => {
    slaMinutes--;
    if (slaMinutes < 1) slaMinutes = 180;
    const h = Math.floor(slaMinutes / 60);
    const m = slaMinutes % 60;
    const counterEl = document.getElementById('sla-ITSM-1042');
    if (counterEl && counterEl.className.includes('ok')) {
      counterEl.textContent = `${h}h ${m}m`;
    }
  }, 3000);

  /* ------------------------------------------------------------------------
     15. Hero Sphere AI Quick Prompts
  ------------------------------------------------------------------------ */
  const rovoPromptPills = document.querySelectorAll('.rovo-prompt-pill');
  const heroRovoDialogue = document.getElementById('heroRovoDialogue');

  const heroSphereAnswers = {
    "Draft a release note for Jira v10.2": {
      summary: "I analyzed 14 merged pull requests and 8 closed epics for Sprint 42:",
      points: [
        "<strong>Sphere AI Agents:</strong> Automated pull request review with intelligent inline diff remarks.",
        "<strong>Sprint Velocity Analytics:</strong> Real-time burndown chart forecasts powered by machine learning.",
        "<strong>Performance:</strong> 40% reduction in initial board load time for enterprise backlogs with 10k+ issues."
      ],
      sources: ["WorkSphere Pipelines: repo/core PR #4102", "WorkSphere Docs: v4.2 Release Plan"]
    },
    "Summarize customer feedback on new onboarding flow": {
      summary: "Aggregated feedback from 340 customer responses in WorkSphere Vision and Service Desk:",
      points: [
        "<strong>89% Satisfaction:</strong> Users praised the 1-click workspace template generator.",
        "<strong>Friction point:</strong> 12% requested SSO auto-provisioning directly from Okta during signup."
      ],
      sources: ["WorkSphere Vision: Customer Highlights", "Service Desk: Survey-Q3"]
    },
    "Find the latest Figma component specs for buttons": {
      summary: "Found design system tokens in Figma & WorkSphere Docs Design Space:",
      points: [
        "<strong>WorkSphere Electric Palette v5:</strong> Primary brand orange updated to #FA6400 with 6px border-radius.",
        "<strong>States:</strong> Hover, Active, Disabled, Loading with animated 3D particle spinner defined."
      ],
      sources: ["Figma: WorkSphere Core UI Kit", "Docs: Design Token Reference"]
    }
  };

  rovoPromptPills.forEach(pill => {
    pill.addEventListener('click', () => {
      const prompt = pill.getAttribute('data-prompt');
      if (!prompt || !heroRovoDialogue) return;

      const userMsg = document.createElement('div');
      userMsg.className = 'rovo-msg user-msg';
      userMsg.innerHTML = `<div class="msg-bubble">"${prompt}"</div>`;
      heroRovoDialogue.appendChild(userMsg);

      setTimeout(() => {
        const responseData = heroSphereAnswers[prompt] || {
          summary: "I cross-referenced your enterprise tools and indexed relevant documents:",
          points: ["Found 12 matching artifacts across WorkSphere Projects and Docs."],
          sources: ["Docs: Enterprise Space", "Projects: Software Core"]
        };

        const aiMsg = document.createElement('div');
        aiMsg.className = 'rovo-msg ai-msg';
        aiMsg.innerHTML = `
          <div class="msg-avatar">🤖</div>
          <div class="msg-bubble">
            <p>${responseData.summary}</p>
            <ul class="rovo-point-list">
              ${responseData.points.map(pt => `<li>${pt}</li>`).join('')}
            </ul>
            <div class="rovo-sources">
              ${responseData.sources.map(s => `<span class="src-tag">&bull; ${s}</span>`).join('')}
            </div>
          </div>
        `;
        heroRovoDialogue.appendChild(aiMsg);
      }, 350);
    });
  });

  /* ------------------------------------------------------------------------
     16. Product Catalog Filter Chips
  ------------------------------------------------------------------------ */
  const filterChips = document.querySelectorAll('.filter-chip');
  const productCards = document.querySelectorAll('.product-card');

  filterChips.forEach(chip => {
    chip.addEventListener('click', () => {
      filterChips.forEach(c => c.classList.remove('active'));
      chip.classList.add('active');

      const filterValue = chip.getAttribute('data-filter');

      productCards.forEach(card => {
        const cardCategory = card.getAttribute('data-category');
        if (filterValue === 'all' || cardCategory === filterValue) {
          card.style.display = 'flex';
        } else {
          card.style.display = 'none';
        }
      });
    });
  });

  /* ------------------------------------------------------------------------
     17. Sphere AI Interactive Sandbox
  ------------------------------------------------------------------------ */
  const sandboxForm = document.getElementById('sandboxForm');
  const sandboxInput = document.getElementById('sandboxInput');
  const sandboxChatArea = document.getElementById('sandboxChatArea');
  const suggestionChips = document.querySelectorAll('.suggestion-chip');

  const knowledgeAnswers = {
    "access": {
      text: "To request production Kubernetes access: 1) Submit ticket in WorkSphere Service Desk (Key: <strong>ITSM-ACCESS</strong>). 2) Ensure your YubiKey MFA is enrolled. 3) Approval from Platform Lead (Alex Kim) required. Average SLA is <strong>45 minutes</strong>.",
      sources: ["Docs: Production Infra Runbook", "Service Desk: Service Catalog"]
    },
    "blocker": {
      text: "Current Mobile App Launch blockers: 1) Apple App Store review requires privacy manifest update (<span class='badge-jira'>WS-892</span>). 2) Payment gateway webhook test pending in sandbox. The release engineering team is handling resolution.",
      sources: ["Projects: Mobile Squad Board", "Slack: #mobile-release"]
    },
    "sprint": {
      text: "<strong>Sprint 42 Release Highlights:</strong><br>&bull; Enabled Sphere AI pull request review automation.<br>&bull; Fixed race condition in OAuth callback endpoint.<br>&bull; Upgraded database replication in Frankfurt datacenter with 0s downtime.",
      sources: ["Projects: Sprint 42", "Pipelines: Release Tag v4.2.0"]
    }
  };

  function sendSandboxMessage(query) {
    if (!query.trim()) return;

    const userMsg = document.createElement('div');
    userMsg.className = 'chat-msg user-chat';
    userMsg.innerHTML = `<div class="chat-bubble">${escapeHtml(query)}</div>`;
    sandboxChatArea.appendChild(userMsg);
    sandboxChatArea.scrollTop = sandboxChatArea.scrollHeight;

    setTimeout(() => {
      const qLower = query.toLowerCase();
      let matched = null;

      if (qLower.includes('access') || qLower.includes('kubernetes') || qLower.includes('cluster')) {
        matched = knowledgeAnswers["access"];
      } else if (qLower.includes('block') || qLower.includes('launch') || qLower.includes('mobile')) {
        matched = knowledgeAnswers["blocker"];
      } else if (qLower.includes('sprint') || qLower.includes('release') || qLower.includes('note')) {
        matched = knowledgeAnswers["sprint"];
      } else {
        matched = {
          text: `I cross-referenced 1,200+ WorkSphere Docs and Project tickets for <em>"${escapeHtml(query)}"</em>. Relevant team artifacts have been synthesized. Would you like me to draft an executive brief for your squad?`,
          sources: ["Docs: Enterprise Knowledge Base", "Projects: Software Board"]
        };
      }

      const aiMsg = document.createElement('div');
      aiMsg.className = 'chat-msg ai-chat';
      aiMsg.innerHTML = `
        <div class="chat-avatar">🤖</div>
        <div class="chat-bubble">
          ${matched.text}
          <div style="margin-top:8px; display:flex; gap:6px; flex-wrap:wrap;">
            ${matched.sources.map(s => `<span class="src-tag">&bull; ${s}</span>`).join('')}
          </div>
        </div>
      `;
      sandboxChatArea.appendChild(aiMsg);
      sandboxChatArea.scrollTop = sandboxChatArea.scrollHeight;
    }, 400);
  }

  if (sandboxForm && sandboxInput) {
    sandboxForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = sandboxInput.value;
      sandboxInput.value = '';
      sendSandboxMessage(val);
    });
  }

  suggestionChips.forEach(chip => {
    chip.addEventListener('click', () => {
      const query = chip.getAttribute('data-query');
      if (query) sendSandboxMessage(query);
    });
  });

  /* ------------------------------------------------------------------------
     18. Customer Testimonials Slider
  ------------------------------------------------------------------------ */
  const testimonials = [
    {
      quote: '"WorkSphere transformed how our 5,000+ engineers build music experiences. WorkSphere Projects and Docs gave our distributed squads the transparency to align quickly and ship continuously."',
      name: 'Tyson Singer',
      role: 'Head of Technology & Platform Infrastructure at Spotify'
    },
    {
      quote: '"We reduced major incident resolution time by 50% using WorkSphere Service Desk. Connecting dev and operations on a single unified platform eliminated painful handoffs."',
      name: 'Terry Breen',
      role: 'Global VP of Infrastructure & Enterprise Systems at Domino\'s'
    },
    {
      quote: '"With WorkSphere Team Anywhere and Docs, our distributed teams operate as one brain. WorkSphere Vision videos replace endless meetings, saving over 20,000 engineering hours a month."',
      name: 'Claire Dupont',
      role: 'VP of Product Operations at Reddit'
    },
    {
      quote: '"WorkSphere Sphere AI has changed how we discover company knowledge. New engineers ramp up in days instead of weeks by getting instant answers to architecture questions."',
      name: 'David Zhao',
      role: 'Chief Information Officer at Airbnb'
    }
  ];

  let currentTestimonialIndex = 0;
  const testimonialText = document.getElementById('testimonialText');
  const testimonialName = document.getElementById('testimonialName');
  const testimonialRole = document.getElementById('testimonialRole');
  const prevTestimonial = document.getElementById('prevTestimonial');
  const nextTestimonial = document.getElementById('nextTestimonial');

  function renderTestimonial(idx) {
    if (!testimonialText) return;
    const item = testimonials[idx];
    testimonialText.style.opacity = '0';
    setTimeout(() => {
      testimonialText.textContent = item.quote;
      testimonialName.textContent = item.name;
      testimonialRole.textContent = item.role;
      testimonialText.style.opacity = '1';
    }, 150);
  }

  if (nextTestimonial && prevTestimonial) {
    nextTestimonial.addEventListener('click', () => {
      currentTestimonialIndex = (currentTestimonialIndex + 1) % testimonials.length;
      renderTestimonial(currentTestimonialIndex);
    });

    prevTestimonial.addEventListener('click', () => {
      currentTestimonialIndex = (currentTestimonialIndex - 1 + testimonials.length) % testimonials.length;
      renderTestimonial(currentTestimonialIndex);
    });
  }

  /* ------------------------------------------------------------------------
     19. Global Search Modal (Ctrl + K)
  ------------------------------------------------------------------------ */
  const searchModal = document.getElementById('searchModal');
  const openSearchBtn = document.getElementById('openSearchBtn');
  const closeSearchModal = document.getElementById('closeSearchModal');
  const modalSearchInput = document.getElementById('modalSearchInput');
  const searchResultsList = document.getElementById('searchResultsList');

  function openSearch() {
    if (!searchModal) return;
    searchModal.classList.add('open');
    if (modalSearchInput) {
      modalSearchInput.value = '';
      setTimeout(() => modalSearchInput.focus(), 60);
    }
  }

  function closeSearch() {
    if (searchModal) searchModal.classList.remove('open');
  }

  if (openSearchBtn) openSearchBtn.addEventListener('click', openSearch);
  if (closeSearchModal) closeSearchModal.addEventListener('click', closeSearch);

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openSearch();
    }
    if (e.key === 'Escape') {
      closeSearch();
      closeVideo();
      closeSignIn();
      closeProfileModalFunc();
      if (userProfileDropdown) userProfileDropdown.classList.remove('show');
    }
  });

  // Backend-Powered Dynamic Search Filtering across projects, tasks, clients, team members, and notes
  if (modalSearchInput && searchResultsList) {
    let searchDebounceTimeout = null;
    modalSearchInput.addEventListener('input', () => {
      const query = modalSearchInput.value.trim();
      if (searchDebounceTimeout) clearTimeout(searchDebounceTimeout);

      if (!query) {
        searchResultsList.innerHTML = `
          <div class="search-group-title">QUICK LINKS</div>
          <a href="jira.html?tab=workedon" target="_blank" class="search-res-item">
            <span class="res-icon">🎯</span>
            <div><strong>Jira Cloud Workspace (For you)</strong><span>Open agile sprint tracker on next page</span></div>
          </a>
          <a href="#cardRecentProjects" class="search-res-item" data-action="billing-project">
            <span class="res-icon">💳</span>
            <div><strong>Billing System Integration</strong><span>Stripe billing &amp; payment integration</span></div>
          </a>
          <a href="#cardActionItems" class="search-res-item" data-action="software-project">
            <span class="res-icon">⚡</span>
            <div><strong>My Software Team</strong><span>Microservices &amp; DevOps infrastructure</span></div>
          </a>
        `;
        return;
      }

      searchDebounceTimeout = setTimeout(async () => {
        try {
          if (window.WorkSphereAPI && window.WorkSphereAPI.search) {
            searchResultsList.innerHTML = `<div style="padding:16px; text-align:center; color:var(--saas-text-muted);">Searching PostgreSQL for "${escapeHtml(query)}"...</div>`;
            const res = await window.WorkSphereAPI.search.query(query);
            if (res.success && res.data) {
              const d = res.data;
              let html = '';

              if (d.projects && d.projects.length > 0) {
                html += `<div class="search-group-title">PROJECTS (${d.projects.length})</div>`;
                d.projects.forEach(p => {
                  html += `
                    <div class="search-res-item" data-jump-project="${p.id}" style="cursor:pointer;">
                      <span class="res-icon">📁</span>
                      <div><strong>${p.key}: ${escapeHtml(p.name)}</strong><span>${escapeHtml(p.category || 'Engineering')} &bull; Status: ${p.status}</span></div>
                    </div>
                  `;
                });
              }

              if (d.tasks && d.tasks.length > 0) {
                html += `<div class="search-group-title">TASKS (${d.tasks.length})</div>`;
                d.tasks.forEach(t => {
                  html += `
                    <div class="search-res-item" data-jump-task="${t.id}" style="cursor:pointer;">
                      <span class="res-icon">📋</span>
                      <div><strong>${t.key}: ${escapeHtml(t.title)}</strong><span>Status: ${t.status} &bull; Priority: ${t.priority} (${t.points} pts)</span></div>
                    </div>
                  `;
                });
              }

              if (d.clients && d.clients.length > 0) {
                html += `<div class="search-group-title">CLIENTS (${d.clients.length})</div>`;
                d.clients.forEach(c => {
                  html += `
                    <div class="search-res-item" data-jump-client="${c.id}" style="cursor:pointer;">
                      <span class="res-icon">🏢</span>
                      <div><strong>${escapeHtml(c.name)}</strong><span>${escapeHtml(c.company)} &bull; Region: ${escapeHtml(c.region)}</span></div>
                    </div>
                  `;
                });
              }

              if (d.users && d.users.length > 0) {
                html += `<div class="search-group-title">TEAM MEMBERS (${d.users.length})</div>`;
                d.users.forEach(u => {
                  html += `
                    <div class="search-res-item" data-jump-member="${u.id}" style="cursor:pointer;">
                      <span class="res-icon">👤</span>
                      <div><strong>${escapeHtml(u.name)} (${escapeHtml(u.jobTitle || 'Engineer')})</strong><span>${escapeHtml(u.email)}</span></div>
                    </div>
                  `;
                });
              }

              if (d.notes && d.notes.length > 0) {
                html += `<div class="search-group-title">MEETING NOTES (${d.notes.length})</div>`;
                d.notes.forEach(n => {
                  html += `
                    <div class="search-res-item" style="cursor:pointer;">
                      <span class="res-icon">📝</span>
                      <div><strong>${escapeHtml(n.title)}</strong><span>Space: ${escapeHtml(n.spaceTag || 'General')}</span></div>
                    </div>
                  `;
                });
              }

              if (!html) {
                html = `<div style="padding:24px; text-align:center; color:var(--saas-text-muted);">No matching database records found for "${escapeHtml(query)}"</div>`;
              }

              searchResultsList.innerHTML = html;

              searchResultsList.querySelectorAll('[data-jump-task]').forEach(item => {
                item.addEventListener('click', () => {
                  closeSearch();
                  openProfileModal(activeUserId, 'assigned');
                });
              });
              searchResultsList.querySelectorAll('[data-jump-member]').forEach(item => {
                item.addEventListener('click', () => {
                  closeSearch();
                  openProfileModal(activeUserId, 'directory');
                });
              });
              searchResultsList.querySelectorAll('[data-jump-project]').forEach(item => {
                item.addEventListener('click', () => {
                  closeSearch();
                  const el = document.getElementById('cardRecentProjects');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                });
              });
              searchResultsList.querySelectorAll('[data-jump-client]').forEach(item => {
                item.addEventListener('click', () => {
                  closeSearch();
                  const el = document.getElementById('cardClientsCountry');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                });
              });
              return;
            }
          }
        } catch (err) {
          console.warn('Search query error:', err.message);
        }
      }, 250);
    });
  }

  if (searchModal) {
    searchModal.addEventListener('click', (e) => {
      if (e.target === searchModal) closeSearch();
    });
  }

  /* ------------------------------------------------------------------------
     20. Video Tour Modal
  ------------------------------------------------------------------------ */
  const videoModal = document.getElementById('videoModal');
  const watchTourBtn = document.getElementById('watchTourBtn');
  const closeVideoModal = document.getElementById('closeVideoModal');
  const togglePlayState = document.getElementById('togglePlayState');
  const simPlayBtn = document.getElementById('simPlayBtn');
  const videoProgressBar = document.getElementById('videoProgressBar');

  let isPlaying = false;
  let playInterval = null;

  function openVideo() {
    if (videoModal) videoModal.classList.add('open');
  }

  function closeVideo() {
    if (videoModal) {
      videoModal.classList.remove('open');
      clearInterval(playInterval);
      isPlaying = false;
      if (togglePlayState) togglePlayState.textContent = '▶ Play';
    }
  }

  if (watchTourBtn) watchTourBtn.addEventListener('click', openVideo);
  if (closeVideoModal) closeVideoModal.addEventListener('click', closeVideo);

  function togglePlay() {
    isPlaying = !isPlaying;
    if (togglePlayState) {
      togglePlayState.textContent = isPlaying ? '⏸ Pause' : '▶ Play';
    }
    if (isPlaying) {
      let progress = 35;
      playInterval = setInterval(() => {
        progress += 1;
        if (progress > 100) progress = 0;
        if (videoProgressBar) videoProgressBar.style.width = `${progress}%`;
      }, 250);
    } else {
      clearInterval(playInterval);
    }
  }

  if (togglePlayState) togglePlayState.addEventListener('click', togglePlay);
  if (simPlayBtn) simPlayBtn.addEventListener('click', togglePlay);

  if (videoModal) {
    videoModal.addEventListener('click', (e) => {
      if (e.target === videoModal) closeVideo();
    });
  }

  /* ------------------------------------------------------------------------
     21. Toast Notification System
  ------------------------------------------------------------------------ */
  function showToast(title, message, type = 'info', duration = 3400) {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast-item ${type}`;

    let icon = '🔔';
    if (type === 'success' || title.toLowerCase().includes('success') || title.toLowerCase().includes('complete')) icon = '✅';
    if (type === 'danger' || title.toLowerCase().includes('error')) icon = '⚠️';

    toast.innerHTML = `
      <div class="toast-icon">${icon}</div>
      <div class="toast-content">
        <div class="toast-title">${escapeHtml(title)}</div>
        <div class="toast-desc">${escapeHtml(message)}</div>
      </div>
    `;

    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(40px)';
      setTimeout(() => toast.remove(), 300);
    }, duration);
  }

  window.showToast = showToast;

  /* ------------------------------------------------------------------------
     22. HTML Escape Helper
  ------------------------------------------------------------------------ */
  function escapeHtml(string) {
    if (!string) return '';
    const div = document.createElement('div');
    div.innerText = string;
    return div.innerHTML;
  }

  /* ------------------------------------------------------------------------
     23. JIRA CLOUD FOR-YOU PORTAL CONTROLLER (https://yashji162005.atlassian.net/jira/for-you)
  ------------------------------------------------------------------------ */
  const marketingSiteView = document.getElementById('marketingSiteView');
  const jiraAppView = document.getElementById('jiraAppView');

  // Top Nav & Controls
  const navBtnQuickJira = document.getElementById('navBtnQuickJira');
  const dropdownBtnGoToJira = document.getElementById('dropdownBtnGoToJira');
  const jiraReturnToMarketingBtn = document.getElementById('jiraReturnToMarketingBtn');
  const jiraBrandHomeBtn = document.getElementById('jiraBrandHomeBtn');

  const jiraAppSwitcherBtn = document.getElementById('jiraAppSwitcherBtn');
  const jiraAppSwitcherMenu = document.getElementById('jiraAppSwitcherMenu');
  const switcherItemHome = document.getElementById('switcherItemHome');
  const switcherItemJira = document.getElementById('switcherItemJira');
  const switcherItemDocs = document.getElementById('switcherItemDocs');

  const jiraUserAvatarBtn = document.getElementById('jiraUserAvatarBtn');
  const jiraUserAvatarInitials = document.getElementById('jiraUserAvatarInitials');
  const jiraUserMenuDropdown = document.getElementById('jiraUserMenuDropdown');
  const jiraMenuAvatar = document.getElementById('jiraMenuAvatar');
  const jiraMenuName = document.getElementById('jiraMenuName');
  const jiraMenuEmail = document.getElementById('jiraMenuEmail');
  const jiraMenuRole = document.getElementById('jiraMenuRole');
  const jiraBtnOpenModalProfile = document.getElementById('jiraBtnOpenModalProfile');
  const jiraBtnReturnHome = document.getElementById('jiraBtnReturnHome');
  const jiraBtnSignOut = document.getElementById('jiraBtnSignOut');
  const jiraPlansBtn = document.getElementById('jiraPlansBtn');
  const jiraNotificationsBtn = document.getElementById('jiraNotificationsBtn');

  // Sidebar Controls
  const jiraSidebar = document.getElementById('jiraSidebar');
  const jiraSidebarToggle = document.getElementById('jiraSidebarToggle');
  const sideNavForYou = document.getElementById('sideNavForYou');
  const sideNavTeamsBtn = document.getElementById('sideNavTeamsBtn');
  const jiraSideCreateSpace = document.getElementById('jiraSideCreateSpace');

  // Cookie Banner
  const jiraCookieBanner = document.getElementById('jiraCookieBanner');
  const jiraCookieAcceptBtn = document.getElementById('jiraCookieAcceptBtn');
  const jiraCookieNecessaryBtn = document.getElementById('jiraCookieNecessaryBtn');
  const jiraCookiePrefBtn = document.getElementById('jiraCookiePrefBtn');

  // For You Section Controls
  const jiraTabPills = document.querySelectorAll('.jira-tab-pill');
  const jiraAssignedMeCount = document.getElementById('jiraAssignedMeCount');
  const jiraTeammateSelect = document.getElementById('jiraTeammateSelect');
  const jiraActiveSpaceFilterWrap = document.getElementById('jiraActiveSpaceFilterWrap');
  const jiraActiveSpaceFilterText = document.getElementById('jiraActiveSpaceFilterText');
  const jiraClearSpaceFilter = document.getElementById('jiraClearSpaceFilter');
  const jiraFilteredCount = document.getElementById('jiraFilteredCount');
  const jiraTasksList = document.getElementById('jiraTasksList');
  const jiraSearchInput = document.getElementById('jiraSearchInput');
  const jiraViewAllSpacesBtn = document.getElementById('jiraViewAllSpacesBtn');
  const jiraTimeHeading = document.getElementById('jiraTimeHeading');

  // Create Issue Modal
  const jiraCreateBtn = document.getElementById('jiraCreateBtn');
  const jiraCreateModal = document.getElementById('jiraCreateModal');
  const closeJiraCreateModal = document.getElementById('closeJiraCreateModal');
  const cancelJiraCreate = document.getElementById('cancelJiraCreate');
  const jiraCreateForm = document.getElementById('jiraCreateForm');

  // Issue Detail Modal
  const jiraDetailModal = document.getElementById('jiraDetailModal');
  const closeJiraDetailModal = document.getElementById('closeJiraDetailModal');
  const jiraDetailBreadcrumbs = document.getElementById('jiraDetailBreadcrumbs');
  const jiraDetailKey = document.getElementById('jiraDetailKey');
  const jiraDetailTitle = document.getElementById('jiraDetailTitle');
  const jiraDetailDesc = document.getElementById('jiraDetailDesc');
  const jiraDetailStatus = document.getElementById('jiraDetailStatus');
  const jiraDetailAssigneeAvatar = document.getElementById('jiraDetailAssigneeAvatar');
  const jiraDetailAssigneeName = document.getElementById('jiraDetailAssigneeName');
  const jiraDetailReporterAvatar = document.getElementById('jiraDetailReporterAvatar');
  const jiraDetailReporterName = document.getElementById('jiraDetailReporterName');
  const jiraDetailProject = document.getElementById('jiraDetailProject');
  const jiraDetailDate = document.getElementById('jiraDetailDate');
  const jiraCommentInput = document.getElementById('jiraCommentInput');
  const jiraAddCommentBtn = document.getElementById('jiraAddCommentBtn');
  const jiraCommentsFeed = document.getElementById('jiraCommentsFeed');

  let activeJiraTab = 'workedon'; // matching screenshot
  let activeSpaceFilter = null;
  let activeJiraTeammate = 'current';
  let activeJiraSearchQuery = '';
  let activeInspectedIssueId = null;

  // View Switchers
  function showJiraView(tab = 'workedon', forceInPage = false) {
    const isJiraPage = window.location.pathname.toLowerCase().endsWith('jira.html') || Boolean(jiraAppView && !marketingSiteView);

    if (!isJiraPage && !forceInPage) {
      // Opens Jira workspace on next page / new tab
      window.open(`jira.html?tab=${tab}`, '_blank');
      return;
    }

    if (marketingSiteView) marketingSiteView.style.display = 'none';
    if (jiraAppView) jiraAppView.style.display = 'flex';
    document.title = 'For you - Worked on - Jira';
    activeJiraTab = tab;

    try {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', tab);
      window.history.replaceState({}, '', url.toString());
    } catch (e) {
      window.location.hash = `#jira/for-you?tab=${tab}`;
    }

    updateJiraTabsUI(tab);
    renderJiraUserProfileHeader();
    renderJiraTasksList();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function showMarketingView() {
    const isJiraPage = window.location.pathname.toLowerCase().endsWith('jira.html') || Boolean(jiraAppView && !marketingSiteView);
    if (isJiraPage) {
      window.location.href = 'index.html';
      return;
    }
    if (jiraAppView) jiraAppView.style.display = 'none';
    if (marketingSiteView) marketingSiteView.style.display = 'block';
    document.title = 'WorkSphere | Enterprise Work Platform, Agile Delivery & Autonomous AI';
    window.location.hash = '';
    updateNavbarAuthUI();
  }

  window.showJiraView = showJiraView;
  window.showMarketingView = showMarketingView;

  // Cookie banner handlers
  if (jiraCookieBanner) {
    const isDismissed = localStorage.getItem('jira_cookie_dismissed');
    if (isDismissed) jiraCookieBanner.style.display = 'none';

    const dismissCookie = () => {
      jiraCookieBanner.style.display = 'none';
      localStorage.setItem('jira_cookie_dismissed', 'true');
    };

    if (jiraCookieAcceptBtn) jiraCookieAcceptBtn.addEventListener('click', () => {
      dismissCookie();
      showToast('Cookies Accepted', 'Preferences saved for Jira Cloud.');
    });
    if (jiraCookieNecessaryBtn) jiraCookieNecessaryBtn.addEventListener('click', dismissCookie);
    if (jiraCookiePrefBtn) jiraCookiePrefBtn.addEventListener('click', dismissCookie);
  }

  // App Switcher Dropdown
  if (jiraAppSwitcherBtn && jiraAppSwitcherMenu) {
    jiraAppSwitcherBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      jiraAppSwitcherMenu.classList.toggle('show');
      if (jiraUserMenuDropdown) jiraUserMenuDropdown.classList.remove('show');
    });

    if (switcherItemHome) {
      switcherItemHome.addEventListener('click', (e) => {
        jiraAppSwitcherMenu.classList.remove('show');
        if (switcherItemHome.getAttribute('href') && switcherItemHome.getAttribute('href') !== '#') {
          return;
        }
        e.preventDefault();
        showMarketingView();
      });
    }

    if (switcherItemJira) {
      switcherItemJira.addEventListener('click', (e) => {
        jiraAppSwitcherMenu.classList.remove('show');
        if (switcherItemJira.getAttribute('href') && switcherItemJira.getAttribute('href') !== '#') {
          return;
        }
        e.preventDefault();
        showJiraView('workedon');
      });
    }

    if (switcherItemDocs) {
      switcherItemDocs.addEventListener('click', (e) => {
        jiraAppSwitcherMenu.classList.remove('show');
        if (switcherItemDocs.getAttribute('href') && switcherItemDocs.getAttribute('href') !== '#') {
          return;
        }
        e.preventDefault();
        showMarketingView();
        const docsCard = document.getElementById('confluence-card');
        if (docsCard) docsCard.scrollIntoView({ behavior: 'smooth' });
      });
    }
  }

  // User Menu Dropdown
  if (jiraUserAvatarBtn && jiraUserMenuDropdown) {
    jiraUserAvatarBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      jiraUserMenuDropdown.classList.toggle('show');
      if (jiraAppSwitcherMenu) jiraAppSwitcherMenu.classList.remove('show');
    });

    if (jiraBtnOpenModalProfile) {
      jiraBtnOpenModalProfile.addEventListener('click', () => {
        jiraUserMenuDropdown.classList.remove('show');
        openProfileModal(activeUserId, 'assigned');
      });
    }

    if (jiraBtnReturnHome) {
      jiraBtnReturnHome.addEventListener('click', (e) => {
        jiraUserMenuDropdown.classList.remove('show');
        if (jiraBtnReturnHome.getAttribute('href') && jiraBtnReturnHome.getAttribute('href') !== '#') {
          return;
        }
        e.preventDefault();
        showMarketingView();
      });
    }

    if (jiraBtnSignOut) {
      jiraBtnSignOut.addEventListener('click', () => {
        jiraUserMenuDropdown.classList.remove('show');
        signOut();
      });
    }
  }

  // Close dropdowns on outside click
  document.addEventListener('click', (e) => {
    if (jiraAppSwitcherMenu && !jiraAppSwitcherMenu.contains(e.target) && !jiraAppSwitcherBtn.contains(e.target)) {
      jiraAppSwitcherMenu.classList.remove('show');
    }
    if (jiraUserMenuDropdown && !jiraUserMenuDropdown.contains(e.target) && !jiraUserAvatarBtn.contains(e.target)) {
      jiraUserMenuDropdown.classList.remove('show');
    }
  });

  // Team Member Switcher in Jira Menu
  document.querySelectorAll('.jira-member-switch-pill').forEach(pill => {
    pill.addEventListener('click', () => {
      const uId = pill.getAttribute('data-uid');
      loginAs(uId);
      document.querySelectorAll('.jira-member-switch-pill').forEach(p => p.classList.toggle('active', p === pill));
      jiraUserMenuDropdown.classList.remove('show');
      renderJiraUserProfileHeader();
      renderJiraTasksList();
    });
  });

  // Sidebar Toggle
  if (jiraSidebarToggle && jiraSidebar) {
    jiraSidebarToggle.addEventListener('click', () => {
      jiraSidebar.classList.toggle('collapsed');
    });
  }

  // Sidebar Item clicks
  if (sideNavForYou) {
    sideNavForYou.addEventListener('click', (e) => {
      e.preventDefault();
      activeSpaceFilter = null;
      activeJiraSearchQuery = '';
      if (jiraSearchInput) jiraSearchInput.value = '';
      if (jiraActiveSpaceFilterWrap) jiraActiveSpaceFilterWrap.style.display = 'none';
      showJiraView('workedon');
    });
  }

  if (sideNavTeamsBtn) {
    sideNavTeamsBtn.addEventListener('click', (e) => {
      e.preventDefault();
      openProfileModal(activeUserId, 'directory');
    });
  }

  if (jiraSideCreateSpace) {
    jiraSideCreateSpace.addEventListener('click', (e) => {
      e.preventDefault();
      showToast('Spaces', 'You are working in Billing System Integration and My Software Team.');
    });
  }

  // Sidebar space items
  document.querySelectorAll('.jira-sub-item[data-space]').forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      const space = item.getAttribute('data-space');
      setSpaceFilter(space);
    });
  });

  // Recommended Spaces Cards
  document.querySelectorAll('.jira-space-card[data-space-filter]').forEach(card => {
    card.addEventListener('click', () => {
      const space = card.getAttribute('data-space-filter');
      setSpaceFilter(space);
    });
  });

  if (jiraViewAllSpacesBtn) {
    jiraViewAllSpacesBtn.addEventListener('click', (e) => {
      e.preventDefault();
      setSpaceFilter(null);
    });
  }

  function setSpaceFilter(space) {
    activeSpaceFilter = space;
    document.querySelectorAll('.jira-space-card').forEach(c => {
      c.classList.toggle('active-space', space && c.getAttribute('data-space-filter') === space);
    });

    if (jiraActiveSpaceFilterWrap && jiraActiveSpaceFilterText) {
      if (space) {
        jiraActiveSpaceFilterWrap.style.display = 'block';
        jiraActiveSpaceFilterText.querySelector('span').textContent = space;
      } else {
        jiraActiveSpaceFilterWrap.style.display = 'none';
      }
    }
    renderJiraTasksList();
  }

  if (jiraClearSpaceFilter) {
    jiraClearSpaceFilter.addEventListener('click', () => setSpaceFilter(null));
  }

  // Tab Pills
  jiraTabPills.forEach(pill => {
    pill.addEventListener('click', () => {
      jiraTabPills.forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      activeJiraTab = pill.getAttribute('data-tab');
      try {
        const url = new URL(window.location.href);
        url.searchParams.set('tab', activeJiraTab);
        window.history.replaceState({}, '', url.toString());
      } catch (e) {}
      renderJiraTasksList();
    });
  });

  function updateJiraTabsUI(tabName) {
    jiraTabPills.forEach(p => {
      p.classList.toggle('active', p.getAttribute('data-tab') === tabName);
    });
  }

  // Teammate select dropdown
  if (jiraTeammateSelect) {
    jiraTeammateSelect.addEventListener('change', (e) => {
      activeJiraTeammate = e.target.value;
      renderJiraTasksList();
    });
  }

  // Real-time Search input
  if (jiraSearchInput) {
    jiraSearchInput.addEventListener('input', (e) => {
      activeJiraSearchQuery = e.target.value.toLowerCase().trim();
      renderJiraTasksList();
    });
  }

  // Return to Marketing Site triggers
  if (jiraReturnToMarketingBtn) {
    jiraReturnToMarketingBtn.addEventListener('click', (e) => {
      if (jiraReturnToMarketingBtn.getAttribute('href') && jiraReturnToMarketingBtn.getAttribute('href') !== '#') {
        return;
      }
      e.preventDefault();
      showMarketingView();
    });
  }

  if (jiraBrandHomeBtn) jiraBrandHomeBtn.addEventListener('click', (e) => {
    e.preventDefault();
    setSpaceFilter(null);
    showJiraView('workedon');
  });

  if (navBtnQuickJira) {
    navBtnQuickJira.addEventListener('click', (e) => {
      if (navBtnQuickJira.tagName.toLowerCase() === 'button') {
        e.preventDefault();
        window.open('jira.html?tab=workedon', '_blank');
      }
    });
  }

  if (dropdownBtnGoToJira) {
    dropdownBtnGoToJira.addEventListener('click', (e) => {
      const drop = document.getElementById('userDropdownMenu');
      if (drop) drop.classList.remove('show');
      if (dropdownBtnGoToJira.tagName.toLowerCase() === 'button') {
        e.preventDefault();
        window.open('jira.html?tab=workedon', '_blank');
      }
    });
  }

  if (jiraPlansBtn) {
    jiraPlansBtn.addEventListener('click', () => {
      showToast('WorkSphere Plans', 'Advanced agile roadmaps and capacity forecasting are enabled.');
    });
  }

  if (jiraNotificationsBtn) {
    jiraNotificationsBtn.addEventListener('click', () => {
      showToast('Notifications', 'You have 3 recent task assignments and sprint updates.');
    });
  }

  // Update User Profile display in Jira Header
  function renderJiraUserProfileHeader() {
    const user = getActiveUser();
    if (!user) {
      if (jiraUserAvatarInitials) {
        jiraUserAvatarInitials.textContent = '??';
        if (jiraUserAvatarBtn) jiraUserAvatarBtn.style.background = '#6B7280';
      }
      if (jiraMenuAvatar) {
        jiraMenuAvatar.textContent = '??';
        jiraMenuAvatar.style.background = '#6B7280';
      }
      if (jiraMenuName) jiraMenuName.textContent = 'Guest / Signed Out';
      if (jiraMenuEmail) jiraMenuEmail.textContent = 'Please sign in to Jira';
      if (jiraMenuRole) jiraMenuRole.textContent = 'Guest';
      return;
    }

    if (jiraUserAvatarInitials) {
      jiraUserAvatarInitials.textContent = user.initials;
      if (jiraUserAvatarBtn) jiraUserAvatarBtn.style.background = user.avatarColor || '#0C66E4';
    }
    if (jiraMenuAvatar) {
      jiraMenuAvatar.textContent = user.initials;
      jiraMenuAvatar.style.background = user.avatarColor || '#0C66E4';
    }
    if (jiraMenuName) jiraMenuName.textContent = user.name;
    if (jiraMenuEmail) jiraMenuEmail.textContent = user.email || `${user.id}@atlassian.net`;
    if (jiraMenuRole) jiraMenuRole.textContent = user.role;

    // Update teammate select current label
    if (jiraTeammateSelect) {
      const optCurrent = jiraTeammateSelect.querySelector('option[value="current"]');
      if (optCurrent) optCurrent.textContent = `Current User (${user.name})`;
    }

    // Update member switch pills
    document.querySelectorAll('.jira-member-switch-pill').forEach(p => {
      p.classList.toggle('active', p.getAttribute('data-uid') === user.id);
    });

    // Update assigned count pill on tab
    const openAssigned = tasks.filter(t => t.assigneeId === user.id && t.status !== 'done').length;
    if (jiraAssignedMeCount) jiraAssignedMeCount.textContent = openAssigned;
  }

  // Render Jira Tasks List (Matching screenshot)
  function renderJiraTasksList() {
    if (!jiraTasksList) return;
    const currentUser = getActiveUser() || teamMembers['yash'] || { id: 'yash', name: 'Yash Pandey' };

    // Determine target member for tasks
    let targetMemberId = currentUser.id;
    if (activeJiraTeammate === 'all') {
      targetMemberId = 'ALL';
    } else if (activeJiraTeammate !== 'current') {
      targetMemberId = activeJiraTeammate;
    }

    let filtered = [...tasks];

    // Filter by tab
    if (activeJiraTab === 'workedon') {
      // In screenshot: shows recent tasks worked on by this user
      if (targetMemberId !== 'ALL') {
        filtered = filtered.filter(t => t.assigneeId === targetMemberId || t.assignedById === targetMemberId);
      }
    } else if (activeJiraTab === 'assigned') {
      // Tasks assigned to this user
      if (targetMemberId !== 'ALL') {
        filtered = filtered.filter(t => t.assigneeId === targetMemberId);
      }
    } else if (activeJiraTab === 'delegated') {
      // Direct user requirement: "see their task what i assigned like whole profile of that user"
      if (targetMemberId !== 'ALL') {
        filtered = filtered.filter(t => t.assignedById === targetMemberId && t.assigneeId !== targetMemberId);
      }
    } else if (activeJiraTab === 'starred') {
      filtered = filtered.filter(t => t.priority === 'urgent' || t.priority === 'highest' || t.id === 'SAM1-10');
    } else if (activeJiraTab === 'recommended') {
      filtered = filtered.filter(t => t.project.includes('Billing') || t.points >= 5);
    }

    // Filter by Space
    if (activeSpaceFilter) {
      filtered = filtered.filter(t => t.project && t.project.includes(activeSpaceFilter));
    }

    // Filter by Search Query
    if (activeJiraSearchQuery) {
      filtered = filtered.filter(t => 
        t.title.toLowerCase().includes(activeJiraSearchQuery) ||
        t.id.toLowerCase().includes(activeJiraSearchQuery) ||
        (t.desc && t.desc.toLowerCase().includes(activeJiraSearchQuery)) ||
        (t.project && t.project.toLowerCase().includes(activeJiraSearchQuery))
      );
    }

    // Update Counter
    if (jiraFilteredCount) {
      jiraFilteredCount.textContent = `${filtered.length} ${filtered.length === 1 ? 'issue' : 'issues'}`;
    }

    if (jiraTimeHeading) {
      if (activeJiraTab === 'delegated') {
        jiraTimeHeading.textContent = `Tasks assigned by ${targetMemberId === 'ALL' ? 'you' : (teamMembers[targetMemberId] ? teamMembers[targetMemberId].name : 'you')} to squad colleagues`;
      } else {
        jiraTimeHeading.textContent = 'In the last month';
      }
    }

    // Empty state
    if (filtered.length === 0) {
      jiraTasksList.innerHTML = `
        <div style="text-align:center; padding: 48px 20px; background: #22272B; border-radius: 8px; border: 1px dashed #333C44; margin-top: 10px;">
          <div style="font-size: 2.2rem; margin-bottom: 8px;">📋</div>
          <h4 style="font-size: 1.1rem; color: #FFF; margin-bottom: 4px;">No issues found</h4>
          <p style="font-size: 0.82rem; color: #8C9BAB; max-width: 380px; margin: 0 auto 16px;">
            ${activeSpaceFilter ? `No issues matching space "${activeSpaceFilter}".` : 'You have no issues in this tab view.'}
          </p>
          <button class="jira-btn-create" style="margin: 0 auto;" id="jiraEmptyCreateBtn">+ Create Issue</button>
        </div>
      `;
      const emptyBtn = document.getElementById('jiraEmptyCreateBtn');
      if (emptyBtn) emptyBtn.addEventListener('click', openJiraCreateModal);
      return;
    }

    // Render task items matching screenshot
    jiraTasksList.innerHTML = '';
    filtered.forEach(task => {
      const assignee = teamMembers[task.assigneeId] || { name: 'Teammate', initials: 'TM', avatarColor: '#0C66E4' };
      const isDone = task.status === 'done';

      const row = document.createElement('div');
      row.className = `jira-task-row ${isDone ? 'is-completed' : ''}`;
      row.setAttribute('data-task-id', task.id);

      row.innerHTML = `
        <div class="jira-task-left-wrap">
          <div class="jira-checkbox-btn ${isDone ? 'checked' : ''}" data-check-id="${task.id}" title="${isDone ? 'Mark as Incomplete' : 'Mark as Complete'}">
            ${isDone ? '✓' : ''}
          </div>
          <div class="jira-task-text-group">
            <div class="jira-task-title">${escapeHtml(task.title)}</div>
            <div class="jira-task-meta">
              <span>${task.type || 'Task'}</span>
              <span class="dot">&bull;</span>
              <span style="font-weight:600; color:#B6C2CF;">${task.id}</span>
              <span class="dot">&bull;</span>
              <span>${escapeHtml(task.project || 'Billing System Integration')}</span>
            </div>
          </div>
        </div>
        <div class="jira-task-right-wrap">
          <div class="jira-assignee-avatar" style="background:${assignee.avatarColor || '#0C66E4'};" title="Assignee: ${assignee.name}">
            ${assignee.initials || 'YP'}
          </div>
          <div class="jira-task-date">${task.dueDate || 'October 21'}</div>
        </div>
      `;

      // Checkbox click toggle
      const checkBtn = row.querySelector('.jira-checkbox-btn');
      if (checkBtn) {
        checkBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          task.status = task.status === 'done' ? 'in_progress' : 'done';
          saveTasks(tasks);
          renderJiraTasksList();
          renderJiraUserProfileHeader();
          updateNavbarAuthUI();
          showToast(task.status === 'done' ? 'Issue Completed ✓' : 'Issue Reopened', `${task.id} status updated to ${task.status === 'done' ? 'DONE' : 'IN PROGRESS'}.`);
        });
      }

      // Row click opens Issue Detail Modal
      row.addEventListener('click', () => {
        openJiraDetailModal(task.id);
      });

      jiraTasksList.appendChild(row);
    });
  }

  // Create Issue Modal Handlers
  function openJiraCreateModal() {
    if (jiraCreateModal) jiraCreateModal.classList.add('open');
    const summaryInput = document.getElementById('jiraIssueSummary');
    if (summaryInput) {
      summaryInput.value = '';
      setTimeout(() => summaryInput.focus(), 60);
    }
  }

  function closeJiraCreateModalFunc() {
    if (jiraCreateModal) jiraCreateModal.classList.remove('open');
  }

  if (jiraCreateBtn) jiraCreateBtn.addEventListener('click', openJiraCreateModal);
  if (closeJiraCreateModal) closeJiraCreateModal.addEventListener('click', closeJiraCreateModalFunc);
  if (cancelJiraCreate) cancelJiraCreate.addEventListener('click', closeJiraCreateModalFunc);

  if (jiraCreateForm) {
    jiraCreateForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const projectEl = document.getElementById('jiraIssueProject');
      const project = projectEl ? projectEl.value : 'Billing System Integration';

      const typeEl = document.getElementById('jiraIssueType');
      const type = typeEl ? typeEl.value : 'Task';

      const summaryEl = document.getElementById('jiraIssueSummary');
      const summary = summaryEl ? summaryEl.value.trim() : '';

      const descEl = document.getElementById('jiraIssueDesc');
      const desc = descEl ? descEl.value.trim() : '';

      const assigneeEl = document.getElementById('jiraIssueAssignee');
      const assigneeId = assigneeEl ? assigneeEl.value : 'ALL';

      const priorityEl = document.getElementById('jiraIssuePriority');
      const priority = priorityEl ? priorityEl.value : 'high';

      if (!summary) {
        showToast('Missing Summary ⚠️', 'Please enter an issue summary.');
        return;
      }

      if (assigneeId === '__invite_new__') {
        closeJiraCreateModalFunc();
        openInviteMemberModal();
        return;
      }

      const prefix = project.includes('Billing') ? 'SAM1' : 'MST';
      const assignedById = activeUserId || 'yash';

      if (assigneeId === 'ALL') {
        const squadMembers = Object.values(teamMembers).filter(m => m.id !== '__invite_new__' && m.id !== 'ALL');
        for (const member of squadMembers) {
          const nextNum = Math.floor(16 + Math.random() * 50);
          const t = {
            id: `${prefix}-${nextNum}`,
            title: `${summary} - ${member.name}`,
            desc: desc || 'Created from Jira Cloud Workspace.',
            assigneeId: member.id,
            assignedById: assignedById,
            priority: priority.toLowerCase(),
            status: 'todo',
            points: 3,
            project: project,
            dueDate: new Date(Date.now() + 86400000 * 7).toISOString(),
            sprint: 'Sprint 42',
            type: type
          };
          tasks.unshift(t);
          syncTaskWithBackend(t);
        }
        saveTasks(tasks);
        closeJiraCreateModalFunc();
        renderJiraTasksList();
        renderJiraUserProfileHeader();
        updateNavbarAuthUI();
        showToast('Issues Created for Squad! 🎯', `Created and assigned to all ${squadMembers.length} teammates.`);
        return;
      }

      const nextNum = Math.floor(16 + Math.random() * 50);
      const newKey = `${prefix}-${nextNum}`;

      const newTask = {
        id: newKey,
        title: summary,
        desc: desc || 'Created from Jira Cloud For-You view.',
        assigneeId: assigneeId,
        assignedById: assignedById,
        priority: priority.toLowerCase(),
        status: 'todo',
        points: 3,
        project: project,
        dueDate: new Date(Date.now() + 86400000 * 7).toISOString(),
        sprint: 'Sprint 42',
        type: type
      };

      tasks.unshift(newTask);
      saveTasks(tasks);
      syncTaskWithBackend(newTask);
      closeJiraCreateModalFunc();

      renderJiraTasksList();
      renderJiraUserProfileHeader();
      updateNavbarAuthUI();

      const member = teamMembers[assigneeId] || { name: 'Teammate' };
      showToast('Issue Created 🎯', `${newKey} created and assigned to ${member.name}.`);
    });
  }

  // Issue Detail Modal Handlers
  function openJiraDetailModal(taskId) {
    const task = tasks.find(t => t.id === taskId);
    if (!task || !jiraDetailModal) return;
    activeInspectedIssueId = taskId;

    const assignee = teamMembers[task.assigneeId] || { name: 'Teammate', initials: 'TM', avatarColor: '#0C66E4' };
    const reporter = teamMembers[task.assignedById] || { name: 'Yash Pandey', initials: 'YP', avatarColor: '#0C66E4' };

    if (jiraDetailKey) jiraDetailKey.textContent = task.id;
    if (jiraDetailBreadcrumbs) {
      jiraDetailBreadcrumbs.innerHTML = `<span>${escapeHtml(task.project || 'Billing System Integration')}</span> / <strong>${task.id}</strong>`;
    }
    if (jiraDetailTitle) jiraDetailTitle.textContent = task.title;
    if (jiraDetailDesc) jiraDetailDesc.textContent = task.desc || 'No description provided.';
    if (jiraDetailStatus) jiraDetailStatus.value = task.status;
    if (jiraDetailAssigneeName) jiraDetailAssigneeName.textContent = assignee.name;
    if (jiraDetailAssigneeAvatar) {
      jiraDetailAssigneeAvatar.textContent = assignee.initials;
      jiraDetailAssigneeAvatar.style.background = assignee.avatarColor || '#0C66E4';
    }

    const jiraDetailAssigneeSelect = document.getElementById('jiraDetailAssigneeSelect');
    if (jiraDetailAssigneeSelect) {
      const members = Object.values(teamMembers);
      jiraDetailAssigneeSelect.innerHTML = members.map(m => `
        <option value="${m.id}" ${m.id === task.assigneeId ? 'selected' : ''}>${escapeHtml(m.name)}</option>
      `).join('') + `
        <option value="__invite_new__" style="color: #0C66E4; font-weight: 700;">+ Invite Teammate...</option>
      `;

      if (!jiraDetailAssigneeSelect.dataset.hasChangeListener) {
        jiraDetailAssigneeSelect.dataset.hasChangeListener = 'true';
        jiraDetailAssigneeSelect.addEventListener('change', async (e) => {
          if (!activeInspectedIssueId) return;
          const newAssigneeId = e.target.value;

          if (newAssigneeId === '__invite_new__') {
            closeJiraDetailModalFunc();
            openInviteMemberModal();
            return;
          }

          const curTask = tasks.find(t => t.id === activeInspectedIssueId);
          if (curTask) {
            curTask.assigneeId = newAssigneeId;
            saveTasks(tasks);

            const newMember = teamMembers[newAssigneeId] || { name: 'Teammate', initials: 'TM', avatarColor: '#0C66E4' };
            if (jiraDetailAssigneeAvatar) {
              jiraDetailAssigneeAvatar.textContent = newMember.initials;
              jiraDetailAssigneeAvatar.style.background = newMember.avatarColor || '#0C66E4';
            }

            renderJiraTasksList();
            renderJiraUserProfileHeader();
            updateNavbarAuthUI();
            showToast('Work Reassigned 👤', `${curTask.id} reassigned to ${newMember.name}.`);

            if (window.WorkSphereAPI && window.WorkSphereAPI.tasks) {
              try {
                await window.WorkSphereAPI.tasks.updateAssignee(activeInspectedIssueId, newAssigneeId);
              } catch (err) {
                console.warn('Reassign PostgreSQL sync warning:', err.message);
              }
            }
          }
        });
      }
    }
    if (jiraDetailReporterName) jiraDetailReporterName.textContent = reporter.name;
    if (jiraDetailReporterAvatar) {
      jiraDetailReporterAvatar.textContent = reporter.initials;
      jiraDetailReporterAvatar.style.background = reporter.avatarColor || '#0C66E4';
    }
    if (jiraDetailProject) jiraDetailProject.textContent = task.project || 'Billing System Integration';
    if (jiraDetailDate) jiraDetailDate.textContent = task.dueDate || 'October 21';

    jiraDetailModal.classList.add('open');
  }

  function closeJiraDetailModalFunc() {
    if (jiraDetailModal) jiraDetailModal.classList.remove('open');
    activeInspectedIssueId = null;
  }

  if (closeJiraDetailModal) closeJiraDetailModal.addEventListener('click', closeJiraDetailModalFunc);

  if (jiraDetailStatus) {
    jiraDetailStatus.addEventListener('change', async (e) => {
      if (!activeInspectedIssueId) return;
      const newStatus = e.target.value;
      const task = tasks.find(t => t.id === activeInspectedIssueId);
      if (task) {
        task.status = newStatus;
        saveTasks(tasks);
        renderJiraTasksList();
        renderJiraUserProfileHeader();
        updateNavbarAuthUI();
        showToast('Status Updated', `${task.id} changed to ${newStatus.toUpperCase()}.`);

        if (window.WorkSphereAPI && window.WorkSphereAPI.tasks) {
          try {
            await window.WorkSphereAPI.tasks.updateStatus(activeInspectedIssueId, newStatus);
          } catch (err) {
            console.warn('Jira PostgreSQL status sync notice:', err.message);
          }
        }
      }
    });
  }

  if (jiraAddCommentBtn && jiraCommentInput && jiraCommentsFeed) {
    jiraAddCommentBtn.addEventListener('click', async () => {
      const commentText = jiraCommentInput.value.trim();
      if (!commentText || !activeInspectedIssueId) return;
      const user = getActiveUser() || { name: 'Yash Pandey' };

      const bubble = document.createElement('div');
      bubble.className = 'jira-comment-bubble';
      bubble.innerHTML = `
        <strong>${user.name}</strong> <span class="comment-time">Just now</span>
        <p>${escapeHtml(commentText)}</p>
      `;
      jiraCommentsFeed.prepend(bubble);
      jiraCommentInput.value = '';
      showToast('Comment Added', 'Your remark was posted to the Jira activity stream.');

      if (window.WorkSphereAPI && window.WorkSphereAPI.tasks) {
        try {
          await window.WorkSphereAPI.tasks.addComment(activeInspectedIssueId, commentText);
        } catch (err) {
          console.warn('Jira PostgreSQL comment sync notice:', err.message);
        }
      }
    });
  }

  // Routing and initialization for standalone Jira page vs Marketing site
  const isJiraPage = window.location.pathname.toLowerCase().includes('jira') || Boolean(jiraAppView && !marketingSiteView);

  if (isJiraPage) {
    if (jiraAppView) jiraAppView.style.display = 'flex';
    document.title = 'For you - Worked on - Jira';
    const urlParams = new URLSearchParams(window.location.search);
    const initialTab = urlParams.get('tab') || 'workedon';
    activeJiraTab = initialTab;
    updateJiraTabsUI(initialTab);
    renderJiraUserProfileHeader();
    renderJiraTasksList();
    initInviteMemberModal();
    populateAssigneeSelect();

    if (typeof loadTasksFromPostgres === 'function') {
      loadTasksFromPostgres();
    }

    // Sync live squad members from PostgreSQL on Jira page
    if (window.WorkSphereAPI && window.WorkSphereAPI.users) {
      window.WorkSphereAPI.users.getTeamDirectory().then(dirRes => {
        if (dirRes && dirRes.success && Array.isArray(dirRes.data) && dirRes.data.length > 0) {
          dirRes.data.forEach(u => {
            const cleanId = u.id ? u.id.replace('usr_', '') : (u.email ? u.email.split('@')[0] : 'member');
            teamMembers[cleanId] = {
              id: cleanId,
              dbId: u.id,
              name: u.name,
              email: u.email,
              role: u.jobTitle || u.orgRole || u.role || 'Member',
              dept: u.department || 'Engineering',
              initials: u.initials || (u.name.charAt(0) + (u.name.split(' ')[1] ? u.name.split(' ')[1].charAt(0) : '')),
              avatarColor: u.avatarColor || '#0C66E4',
              bio: u.bio || '',
              status: u.status || 'online'
            };
          });
          saveTeamMembers(teamMembers);
          populateAssigneeSelect();
          if (typeof renderDirectoryTab === 'function') renderDirectoryTab();
          if (typeof renderJiraUserProfileHeader === 'function') renderJiraUserProfileHeader();
        }
      }).catch(() => {});
    }
  } else {
    // If old hash bookmark was used on index.html, redirect to standalone page
    if (window.location.hash.includes('jira')) {
      window.location.href = 'jira.html?tab=workedon';
      return;
    }
    // Initialize Navbar UI on load
    updateNavbarAuthUI();
  }


  /* ------------------------------------------------------------------------
     24. MODERN SAAS DASHBOARD CONTROLLER (Inspired by % Ember & Bento Grid)
     ------------------------------------------------------------------------ */

  const defaultProjects = [
    {
      id: 'proj_billing',
      name: 'Billing System Integration',
      key: 'SAM1',
      category: 'Software & Fintech',
      client: 'Stripe Billing Global',
      deadline: 'Oct 29, 2026',
      status: 'active',
      color: '#FA6400',
      teamIds: ['yash'],
      dealsValue: '$420,000'
    },
    {
      id: 'proj_software',
      name: 'My Software Team',
      key: 'MST',
      category: 'Cloud Infrastructure',
      client: 'Enterprise SRE Guild',
      deadline: 'Oct 31, 2026',
      status: 'active',
      color: '#2563EB',
      teamIds: ['yash'],
      dealsValue: '$280,000'
    },
    {
      id: 'proj_docs',
      name: 'WorkSphere Docs',
      key: 'DOCS',
      category: 'Knowledge Management',
      client: 'Internal Platform',
      deadline: 'Oct 21, 2026',
      status: 'completed',
      color: '#10B981',
      teamIds: ['yash'],
      dealsValue: '$150,000'
    },
    {
      id: 'proj_ai',
      name: 'Autonomous Sphere AI',
      key: 'SPHERE',
      category: 'AI Agents & Automation',
      client: 'Fortune 500 Enterprise',
      deadline: 'Nov 04, 2026',
      status: 'active',
      color: '#8B5CF6',
      teamIds: ['yash'],
      dealsValue: '$680,000'
    },
    {
      id: 'proj_itsm',
      name: 'Enterprise IT Service Desk',
      key: 'ITSM',
      category: 'IT Service Delivery',
      client: 'Global Operations Group',
      deadline: 'Nov 08, 2026',
      status: 'active',
      color: '#0D9488',
      teamIds: ['yash'],
      dealsValue: '$310,000'
    }
  ];

  function getStoredProjects() {
    try {
      const saved = localStorage.getItem('worksphere_projects');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const deletedProjectIds = new Set([
            'e23cc773-5caf-46b4-a18f-e73718d52a37',
            'eee911a6-d014-42b2-b756-4a80fe081e5d',
            '28e946c3-2704-4cce-a931-d87875cd5284',
            'b99fb116-5fb8-4b27-9418-85dbea90c4e6'
          ]);
          const seenNames = new Set();
          const cleanProjects = [];
          for (const p of parsed) {
            if (p.id && deletedProjectIds.has(p.id)) continue;
            const cleanName = (p.name || '').replace(/^\(Example\)\s*/i, '').trim();
            if (!cleanName || seenNames.has(cleanName.toLowerCase())) continue;
            seenNames.add(cleanName.toLowerCase());
            cleanProjects.push({
              ...p,
              name: cleanName,
              teamIds: Array.isArray(p.teamIds) ? p.teamIds.filter(id => id !== 'elena' && id !== 'sarah' && id !== 'marcus') : ['yash']
            });
          }
          if (cleanProjects.length > 0) {
            saveProjects(cleanProjects);
            return cleanProjects;
          }
        }
      }
      return defaultProjects;
    } catch (e) {
      return defaultProjects;
    }
  }

  function saveProjects(projs) {
    localStorage.setItem('worksphere_projects', JSON.stringify(projs));
  }

  let projects = getStoredProjects();

  function getProjectProgress(proj) {
    const projTasks = tasks.filter(t => t.project === proj.name || t.project === proj.key);
    if (projTasks.length === 0) {
      return proj.status === 'completed' ? 100 : 75;
    }
    const done = projTasks.filter(t => t.status === 'done').length;
    return Math.round((done / projTasks.length) * 100);
  }

  function updateSaasDashboardMetrics() {
    const statTotalProjects = document.getElementById('statTotalProjects');
    const statActiveProjects = document.getElementById('statActiveProjects');
    const statPendingTasks = document.getElementById('statPendingTasks');
    const sprintPointsCount = document.getElementById('sprintPointsCount');

    const totalCount = projects.length;
    const activeCount = projects.filter(p => p.status === 'active').length;
    const pendingCount = tasks.filter(t => t.status !== 'done').length;
    const activePoints = tasks.reduce((sum, t) => sum + (t.status !== 'done' ? (t.points || 5) : 0), 0);

    if (statTotalProjects) statTotalProjects.textContent = totalCount;
    if (statActiveProjects) statActiveProjects.textContent = activeCount;
    if (statPendingTasks) statPendingTasks.textContent = pendingCount;
    if (sprintPointsCount && !sprintPointsCount.dataset.liveSprintSet) {
      sprintPointsCount.textContent = activePoints;
    }
  }

  let activeProjectFilter = 'all';
  let activeProjectSearch = '';

  function renderSaasProjectsTable(filter = activeProjectFilter, searchQuery = activeProjectSearch) {
    const tbody = document.getElementById('saasProjectsTableBody');
    if (!tbody) return;
    activeProjectFilter = filter;
    activeProjectSearch = searchQuery;

    let filtered = [...projects];
    if (filter === 'active') {
      filtered = filtered.filter(p => p.status === 'active');
    } else if (filter === 'completed') {
      filtered = filtered.filter(p => p.status === 'completed');
    }

    if (searchQuery) {
      const q = searchQuery.toLowerCase().trim();
      filtered = filtered.filter(p => p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q) || p.key.toLowerCase().includes(q));
    }

    if (filtered.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; padding:24px; color:var(--saas-text-muted);">No projects found matching filter.</td></tr>';
      return;
    }

    tbody.innerHTML = filtered.map(proj => {
      const progress = getProjectProgress(proj);
      let teamAvatars = '';
      if (proj.manager && typeof proj.manager === 'object') {
        teamAvatars = `<div class="saas-overlap-avatar" style="background:${proj.manager.avatarColor || '#FA6400'};" title="${escapeHtml(proj.manager.name)}">${escapeHtml(proj.manager.initials || 'YP')}</div>`;
      } else {
        const primaryMember = (teamMembers && teamMembers[activeUserId]) || (teamMembers && teamMembers['yash']) || { initials: 'YP', avatarColor: '#FA6400', name: 'Yash Pandey' };
        teamAvatars = `<div class="saas-overlap-avatar" style="background:${primaryMember.avatarColor || '#FA6400'};" title="${escapeHtml(primaryMember.name)}">${escapeHtml(primaryMember.initials || 'YP')}</div>`;
      }

      const isCompleted = proj.status === 'completed' || progress === 100;
      const statusClass = isCompleted ? 'completed' : (progress < 40 ? 'review' : 'active');
      const statusLabel = isCompleted ? 'Completed' : (progress < 40 ? 'In Review' : 'Active');

      return `
        <tr class="saas-project-row">
          <td>
            <div class="saas-project-name-cell">
              <div class="saas-project-icon-box" style="background:${proj.color || '#FA6400'};">
                ${proj.key ? proj.key.slice(0, 3) : 'PRJ'}
              </div>
              <div class="saas-project-info-text">
                <span class="saas-project-main-name">${escapeHtml(proj.name)}</span>
                <span class="saas-project-cat-tag">${escapeHtml(proj.category)} &bull; ${escapeHtml(proj.client || 'Enterprise')}</span>
              </div>
            </div>
          </td>
          <td>
            <div class="saas-avatar-overlap-group">
              ${teamAvatars}
            </div>
          </td>
          <td>
            <div class="saas-table-progress-wrap">
              <div class="saas-progress-bar-bg">
                <div class="saas-progress-bar-fill" style="width: ${progress}%; background: ${isCompleted ? '#10B981' : (progress > 70 ? '#FA6400' : '#3B82F6')};"></div>
              </div>
              <span class="saas-progress-num">${progress}%</span>
            </div>
          </td>
          <td>
            <span style="font-size: 0.8rem; font-weight: 600; color: var(--saas-text-heading);">${proj.deadline}</span>
          </td>
          <td>
            <span class="saas-status-badge ${statusClass}">
              <span style="width:6px; height:6px; border-radius:50%; background:currentColor;"></span>
              ${statusLabel}
            </span>
          </td>
          <td>
            <a href="jira.html?tab=workedon" target="_blank" class="saas-switch-user-btn" style="text-decoration:none; display:inline-flex; align-items:center; gap:4px;" title="Open sprint tasks in Jira">
              <span>Tasks</span>
              <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><path d="M5 13h11.86l-5.43 5.43 1.42 1.42L21.14 12l-8.29-8.29-1.42 1.42L16.86 11H5v2z"/></svg>
            </a>
          </td>
        </tr>
      `;
    }).join('');
  }

  /* ------------------------------------------------------------------------
     16. Project Analytics & Deals Interactive Dual-Mode Chart
  ------------------------------------------------------------------------ */
  let saasCurrentChartType = 'bar';
  let saasCurrentChartPeriod = '7m';
  let saasSelectedDataIndex = 5; // Default: Sep (index 5)
  const saasChartDataCache = {};

  const saasDefaultChartDatasets = {
    '7m': [
      { label: 'Apr', deals: 140, completed: 110, baseline: 120, fullLabel: 'April 2026' },
      { label: 'May', deals: 180, completed: 140, baseline: 135, fullLabel: 'May 2026' },
      { label: 'Jun', deals: 160, completed: 155, baseline: 140, fullLabel: 'June 2026' },
      { label: 'Jul', deals: 220, completed: 190, baseline: 160, fullLabel: 'July 2026' },
      { label: 'Aug', deals: 190, completed: 175, baseline: 170, fullLabel: 'August 2026' },
      { label: 'Sep', deals: 210, completed: 195, baseline: 180, active: true, fullLabel: 'September 2026' },
      { label: 'Oct', deals: 245, completed: 215, baseline: 190, fullLabel: 'October 2026' }
    ],
    'sprint': [
      { label: 'S-38', deals: 110, completed: 85, baseline: 90, fullLabel: 'Sprint 38' },
      { label: 'S-39', deals: 135, completed: 110, baseline: 115, fullLabel: 'Sprint 39' },
      { label: 'S-40', deals: 160, completed: 140, baseline: 130, fullLabel: 'Sprint 40' },
      { label: 'S-41', deals: 185, completed: 165, baseline: 150, fullLabel: 'Sprint 41' },
      { label: 'S-42', deals: 210, completed: 195, baseline: 180, active: true, fullLabel: 'Sprint 42 (Current)' },
      { label: 'S-43', deals: 230, completed: 205, baseline: 200, fullLabel: 'Sprint 43 (Planned)' },
      { label: 'S-44', deals: 250, completed: 225, baseline: 215, fullLabel: 'Sprint 44 (Target)' }
    ],
    'weekly': [
      { label: 'W-38', deals: 45, completed: 35, baseline: 40, fullLabel: 'Week 38 (Sep 14-20)' },
      { label: 'W-39', deals: 52, completed: 42, baseline: 45, fullLabel: 'Week 39 (Sep 21-27)' },
      { label: 'W-40', deals: 64, completed: 58, baseline: 50, fullLabel: 'Week 40 (Sep 28-Oct 4)' },
      { label: 'W-41', deals: 70, completed: 62, baseline: 60, fullLabel: 'Week 41 (Oct 5-11)' },
      { label: 'W-42', deals: 85, completed: 78, baseline: 70, active: true, fullLabel: 'Week 42 (Oct 12-18)' },
      { label: 'W-43', deals: 92, completed: 84, baseline: 80, fullLabel: 'Week 43 (Oct 19-25)' },
      { label: 'W-44', deals: 98, completed: 90, baseline: 88, fullLabel: 'Week 44 (Oct 26-Nov 1)' }
    ],
    'monthly': [
      { label: 'May', deals: 180, completed: 140, baseline: 135, fullLabel: 'May 2026' },
      { label: 'Jun', deals: 160, completed: 155, baseline: 140, fullLabel: 'June 2026' },
      { label: 'Jul', deals: 220, completed: 190, baseline: 160, fullLabel: 'July 2026' },
      { label: 'Aug', deals: 190, completed: 175, baseline: 170, fullLabel: 'August 2026' },
      { label: 'Sep', deals: 210, completed: 195, baseline: 180, active: true, fullLabel: 'September 2026' },
      { label: 'Oct', deals: 245, completed: 215, baseline: 190, fullLabel: 'October 2026' },
      { label: 'Nov', deals: 270, completed: 240, baseline: 210, fullLabel: 'November 2026 (Projected)' }
    ]
  };

  async function renderSaasAnalyticsChart(chartType = saasCurrentChartType, period = saasCurrentChartPeriod) {
    const container = document.getElementById('saasAnalyticsChartContainer');
    if (!container) return;
    saasCurrentChartType = chartType;
    saasCurrentChartPeriod = period;

    // Fetch from backend API if not already cached
    if (!saasChartDataCache[period] && window.WorkSphereAPI && window.WorkSphereAPI.dashboard && typeof window.WorkSphereAPI.dashboard.getAnalytics === 'function') {
      window.WorkSphereAPI.dashboard.getAnalytics(period).then(res => {
        if (res && res.success && res.data && Array.isArray(res.data.bars)) {
          saasChartDataCache[period] = res.data.bars;
          if (saasCurrentChartPeriod === period) {
            renderChartSvg(container, saasCurrentChartType, res.data.bars);
          }
        }
      }).catch(() => {});
    }

    const items = saasChartDataCache[period] || saasDefaultChartDatasets[period] || saasDefaultChartDatasets['7m'];
    renderChartSvg(container, chartType, items);
  }

  function renderChartSvg(container, chartType, items) {
    if (!items || !items.length) return;

    if (saasSelectedDataIndex >= items.length || saasSelectedDataIndex < 0) {
      const defaultActiveIdx = items.findIndex(i => i.active);
      saasSelectedDataIndex = defaultActiveIdx !== -1 ? defaultActiveIdx : items.length - 2;
    }

    const activeItem = items[saasSelectedDataIndex] || items[items.length - 1];
    const maxVal = Math.max(...items.map(i => Math.max(i.deals || 0, i.completed || 0, i.baseline || 0)), 120);
    const topCap = maxVal * 1.18;
    const baseLineY = 170;
    const chartHeight = 135;

    function getY(val) {
      return baseLineY - (val / topCap) * chartHeight;
    }

    function getH(val) {
      return (val / topCap) * chartHeight;
    }

    const slotW = 600 / items.length;

    let innerHtml = '';

    const tooltipBadge = `
      <div class="saas-chart-tooltip-badge" id="chartTooltipBadge">
        <span style="color:#FFFFFF; font-weight:800;">${escapeHtml(activeItem.fullLabel || activeItem.label)}</span>
        <span style="color:#FA6400;">● ${activeItem.deals} Deals</span>
        <span style="color:#3B82F6;">● ${activeItem.completed} Pts</span>
        <span style="color:#A78BFA;">● ${activeItem.baseline} Baseline</span>
      </div>
    `;

    if (chartType === 'bar') {
      const barWidth = Math.min(42, slotW * 0.52);

      const barsGroupSvg = items.map((m, idx) => {
        const slotX = idx * slotW;
        const barX = slotX + (slotW - barWidth) / 2;
        const barHeight = getH(m.deals);
        const barY = baseLineY - barHeight;
        const isAct = (idx === saasSelectedDataIndex);

        const compW = 6;
        const compX = barX + barWidth + 3;
        const compHeight = getH(m.completed);
        const compY = baseLineY - compHeight;
        const baseTickY = getY(m.baseline);

        return `
          <g class="saas-bar-group ${isAct ? 'active' : ''}" data-bar-idx="${idx}" style="cursor: pointer;">
            <line x1="${barX - 4}" y1="${baseTickY}" x2="${barX + barWidth + 12}" y2="${baseTickY}" stroke="#8B5CF6" stroke-width="2" stroke-dasharray="3,2" opacity="${isAct ? '0.95' : '0.45'}" />
            <rect x="${barX}" y="${barY}" width="${barWidth}" height="${barHeight}" rx="10" fill="${isAct ? '#FA6400' : 'rgba(226, 232, 240, 0.85)'}" />
            <rect x="${barX}" y="${barY}" width="${barWidth}" height="${barHeight}" rx="10" fill="url(#${isAct ? 'activeDiagonalHatch' : 'diagonalHatch'})" />
            <rect x="${compX}" y="${compY}" width="${compW}" height="${compHeight}" rx="3" fill="#3B82F6" opacity="${isAct ? '0.95' : '0.5'}" />

            ${isAct ? `
              <g class="bar-value-badge">
                <circle cx="${barX + barWidth / 2}" cy="${barY - 14}" r="13" fill="#181B1F" />
                <text x="${barX + barWidth / 2}" y="${barY - 10}" text-anchor="middle" font-size="9.5" font-weight="800" fill="#FFFFFF">${m.deals}</text>
              </g>
            ` : ''}

            <text x="${barX + barWidth / 2}" y="194" text-anchor="middle" font-size="11" font-weight="${isAct ? '800' : '600'}" fill="${isAct ? 'var(--saas-text-heading, #0F172A)' : 'var(--saas-text-muted, #94A3B8)'}">${m.label}</text>
            <rect x="${slotX}" y="20" width="${slotW}" height="175" fill="transparent" />
          </g>
        `;
      }).join('');

      innerHtml = `
        ${tooltipBadge}
        <svg class="saas-chart-svg" viewBox="0 0 600 205" preserveAspectRatio="none">
          <defs>
            <pattern id="diagonalHatch" width="8" height="8" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
              <line x1="0" y1="0" x2="0" y2="8" stroke="rgba(148, 163, 184, 0.4)" stroke-width="2" />
            </pattern>
            <pattern id="activeDiagonalHatch" width="8" height="8" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
              <line x1="0" y1="0" x2="0" y2="8" stroke="rgba(255, 255, 255, 0.35)" stroke-width="2.5" />
            </pattern>
          </defs>
          <line x1="0" y1="45" x2="600" y2="45" stroke="rgba(226, 232, 240, 0.6)" stroke-dasharray="3,3" />
          <line x1="0" y1="95" x2="600" y2="95" stroke="rgba(226, 232, 240, 0.6)" stroke-dasharray="3,3" />
          <line x1="0" y1="145" x2="600" y2="145" stroke="rgba(226, 232, 240, 0.6)" stroke-dasharray="3,3" />
          ${barsGroupSvg}
        </svg>
      `;
    } else {
      const pointsX = items.map((_, idx) => (idx + 0.5) * slotW);
      const dealsPoints = items.map((m, idx) => ({ x: pointsX[idx], y: getY(m.deals) }));
      const completedPoints = items.map((m, idx) => ({ x: pointsX[idx], y: getY(m.completed) }));
      const baselinePoints = items.map((m, idx) => ({ x: pointsX[idx], y: getY(m.baseline) }));

      function generateSmoothPath(pts) {
        if (!pts.length) return '';
        let d = `M ${pts[0].x} ${pts[0].y}`;
        for (let i = 0; i < pts.length - 1; i++) {
          const p0 = pts[i === 0 ? 0 : i - 1];
          const p1 = pts[i];
          const p2 = pts[i + 1];
          const p3 = pts[i + 2 < pts.length ? i + 2 : i + 1];

          const cp1x = p1.x + (p2.x - p0.x) / 6;
          const cp1y = p1.y + (p2.y - p0.y) / 6;
          const cp2x = p2.x - (p3.x - p1.x) / 6;
          const cp2y = p2.y - (p3.y - p1.y) / 6;

          d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
        }
        return d;
      }

      const dealsPath = generateSmoothPath(dealsPoints);
      const completedPath = generateSmoothPath(completedPoints);
      const baselinePath = generateSmoothPath(baselinePoints);

      const areaPath = `${dealsPath} L ${dealsPoints[dealsPoints.length - 1].x} ${baseLineY} L ${dealsPoints[0].x} ${baseLineY} Z`;

      const pointsSvg = items.map((m, idx) => {
        const pt = dealsPoints[idx];
        const isAct = (idx === saasSelectedDataIndex);
        return `
          <g class="saas-chart-point-group" data-bar-idx="${idx}" style="cursor:pointer;">
            ${isAct ? `
              <line x1="${pt.x}" y1="35" x2="${pt.x}" y2="${baseLineY}" stroke="rgba(250, 100, 0, 0.35)" stroke-width="1.5" stroke-dasharray="3,3" />
              <circle cx="${pt.x}" cy="${pt.y}" r="8" fill="#FA6400" stroke="#FFFFFF" stroke-width="3" style="filter:drop-shadow(0 2px 6px rgba(250, 100, 0, 0.5));" />
            ` : `
              <circle class="point-dot" cx="${pt.x}" cy="${pt.y}" r="4.5" fill="#FA6400" stroke="#FFFFFF" stroke-width="1.5" />
            `}
            <text x="${pt.x}" y="194" text-anchor="middle" font-size="11" font-weight="${isAct ? '800' : '600'}" fill="${isAct ? 'var(--saas-text-heading, #0F172A)' : 'var(--saas-text-muted, #94A3B8)'}">${m.label}</text>
            <rect x="${pt.x - slotW / 2}" y="20" width="${slotW}" height="175" fill="transparent" />
          </g>
        `;
      }).join('');

      innerHtml = `
        ${tooltipBadge}
        <svg class="saas-chart-svg" viewBox="0 0 600 205" preserveAspectRatio="none">
          <defs>
            <linearGradient id="curveGradientOrange" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="rgba(250, 100, 0, 0.30)" />
              <stop offset="100%" stop-color="rgba(250, 100, 0, 0.00)" />
            </linearGradient>
          </defs>
          <line x1="0" y1="45" x2="600" y2="45" stroke="rgba(226, 232, 240, 0.6)" stroke-dasharray="3,3" />
          <line x1="0" y1="95" x2="600" y2="95" stroke="rgba(226, 232, 240, 0.6)" stroke-dasharray="3,3" />
          <line x1="0" y1="145" x2="600" y2="145" stroke="rgba(226, 232, 240, 0.6)" stroke-dasharray="3,3" />

          <!-- Deals Area Fill -->
          <path d="${areaPath}" fill="url(#curveGradientOrange)" />

          <!-- Projected Baseline Curve (Purple Dashed) -->
          <path d="${baselinePath}" fill="none" stroke="#8B5CF6" stroke-width="2" stroke-linecap="round" stroke-dasharray="4,4" />

          <!-- Completed Points Curve (Blue) -->
          <path d="${completedPath}" fill="none" stroke="#3B82F6" stroke-width="2.5" stroke-linecap="round" />

          <!-- Active Sprints Deals Curve (Orange) -->
          <path d="${dealsPath}" fill="none" stroke="#FA6400" stroke-width="3.5" stroke-linecap="round" />

          <!-- Interactive Clickable Points -->
          ${pointsSvg}
        </svg>
      `;
    }

    container.innerHTML = innerHtml;

    // Attach Click Handlers to All Bars / Points for Instant Selection & Interaction
    container.querySelectorAll('[data-bar-idx]').forEach(el => {
      el.addEventListener('click', () => {
        const clickedIdx = parseInt(el.getAttribute('data-bar-idx'), 10);
        if (!isNaN(clickedIdx) && clickedIdx !== saasSelectedDataIndex) {
          saasSelectedDataIndex = clickedIdx;
          renderChartSvg(container, saasCurrentChartType, items);
        }
      });
    });
  }

  function renderSaasActionItems() {
    const list = document.getElementById('saasActionItemsList');
    const sub = document.getElementById('actionItemsCountSubtitle');
    if (!list) return;

    const actionTasks = tasks.slice(0, 5);
    const completedCount = actionTasks.filter(t => t.status === 'done').length;

    if (sub) {
      sub.textContent = `${completedCount} of ${actionTasks.length} sprint deliverables completed today`;
    }

    list.innerHTML = actionTasks.map(task => {
      const isDone = task.status === 'done';
      const pct = isDone ? 100 : (task.status === 'in_progress' ? 50 : 0);

      return `
        <div class="saas-action-item-row" data-task-id="${task.id}">
          <div class="saas-action-item-left">
            <button class="saas-item-checkbox ${isDone ? 'checked' : ''}" data-task-toggle="${task.id}" title="${isDone ? 'Mark to do' : 'Mark done'}">
              ${isDone ? '✓' : ''}
            </button>
            <span class="saas-action-item-title ${isDone ? 'done' : ''}">${escapeHtml(task.title)}</span>
          </div>
          <span class="saas-action-item-pct" style="color: ${isDone ? 'var(--saas-green)' : 'var(--saas-text-muted)'};">${pct}%</span>
        </div>
      `;
    }).join('');

    list.querySelectorAll('[data-task-toggle]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const taskId = btn.getAttribute('data-task-toggle');
        const task = tasks.find(t => t.id === taskId);
        if (task) {
          task.status = task.status === 'done' ? 'in_progress' : 'done';
          saveTasks(tasks);
          renderSaasActionItems();
          renderSaasProjectsTable();
          updateSaasDashboardMetrics();
          renderSaasTeamLeaderboard();
          showToast(task.status === 'done' ? 'Task Completed 🎉' : 'Task Reopened', `${task.id}: ${task.title}`);
        }
      });
    });
  }

  function renderSaasTeamLeaderboard() {
    const list = document.getElementById('saasTeamLeaderboardList');
    if (!list) return;

    const dummyIds = new Set([
      'elena', 'marcus', 'sarah', 'rohan', 'priya', 'alex', 'ananya',
      'dev_tester', 'superadmin', 'usr_superadmin', 'usr_elena', 'usr_marcus',
      'usr_sarah', 'usr_client', 'dev tester', 'shashank google',
      'rohan verma', 'priya sharma', 'ananya patel', 'alex rivera',
      'marcus brody', 'elena rostova', 'sarah lin', '230160223049 yash'
    ]);

    const members = Object.values(teamMembers).filter(m => {
      if (!m || !m.name) return false;
      const cleanId = String(m.id || '').replace('usr_', '').toLowerCase().trim();
      const cleanEmail = String(m.email || '').toLowerCase().trim();
      const cleanName = String(m.name || '').toLowerCase().trim();
      if (dummyIds.has(cleanId) || dummyIds.has(cleanName)) return false;
      if (cleanEmail.includes('qa.test') || cleanEmail.includes('superadmin@') || cleanEmail.includes('dev.tester') || cleanEmail.includes('alex.rivera') || cleanEmail.includes('rohan.') || cleanEmail.includes('priya.') || cleanEmail.includes('ananya.')) return false;
      return true;
    });
    if (members.length === 0) {
      list.innerHTML = `
        <div style="text-align:center; padding:24px 16px;">
          <div style="font-size:1.8rem; margin-bottom:8px;">👥</div>
          <div style="font-weight:700; color:var(--saas-navy); font-size:0.95rem; margin-bottom:4px;">No team members yet</div>
          <div style="font-size:0.82rem; color:var(--saas-text-muted); margin-bottom:12px;">Grow your workspace by inviting your colleagues.</div>
          <button class="saas-filter-pill-btn" id="btnDashboardInviteEmpty" style="cursor:pointer; font-weight:700;">+ Invite Team Member</button>
        </div>
      `;
      const btn = list.querySelector('#btnDashboardInviteEmpty');
      if (btn) btn.addEventListener('click', () => openProfileModal(activeUserId || 'yash', 'directory'));
      return;
    }

    let html = members.map(m => {
      const userTasks = tasks.filter(t => t.assigneeId === m.id || t.assigneeId === ('usr_' + m.id));
      const doneTasks = userTasks.filter(t => t.status === 'done');
      const score = doneTasks.reduce((sum, t) => sum + (t.points || 5), 0);
      const isCurrent = m.id === activeUserId || m.email === 'yash@worksphere.io';

      return `
        <div class="saas-team-member-item">
          <div class="saas-team-member-left">
            <div class="saas-member-avatar-wrap">
              <div class="saas-member-avatar" style="background:${m.avatarColor || '#FA6400'};">${escapeHtml(m.initials || 'YP')}</div>
              <span class="saas-member-online-dot"></span>
            </div>
            <div class="saas-member-meta">
              <span class="saas-member-name">${escapeHtml(m.name)} ${isCurrent ? '<span style="font-size:0.65rem; color:var(--saas-primary); font-weight:800;">(YOU)</span>' : ''}</span>
              <span class="saas-member-role-title">${escapeHtml(m.role || 'Organization Member')}</span>
            </div>
          </div>
          <div class="saas-team-member-right">
            <span class="saas-member-score-badge">${score} pts</span>
          </div>
        </div>
      `;
    }).join('');

    if (members.length === 1) {
      html += `
        <div style="margin-top:12px; padding:12px 14px; border:1.5px dashed var(--border-light, #E2E8F0); border-radius:10px; text-align:center; background:rgba(0,0,0,0.01);">
          <div style="font-size:0.8rem; color:var(--saas-text-muted); margin-bottom:6px;">You are the only member in this organization.</div>
          <button class="saas-filter-pill-btn" id="btnDashboardInviteSingle" style="cursor:pointer; font-weight:700;">+ Invite Team Member</button>
        </div>
      `;
    }

    list.innerHTML = html;
    const singleBtn = list.querySelector('#btnDashboardInviteSingle');
    if (singleBtn) singleBtn.addEventListener('click', () => openProfileModal(activeUserId || 'yash', 'directory'));
  }

  function renderSaasActivitiesFeed() {
    const feed = document.getElementById('saasActivitiesFeed');
    if (!feed) return;

    const events = [
      { icon: '🚀', bg: '#EFF6FF', title: 'Yash Pandey', action: 'deployed Billing System Dev v2.4 to staging sandbox', time: '12m ago' },
      { icon: '✅', bg: '#ECFDF5', title: 'Yash Pandey', action: 'verified production security audit & database integrity', time: '45m ago' }
    ];

    feed.innerHTML = events.map(e => `
      <div class="saas-activity-item">
        <div class="saas-activity-icon-dot" style="background:${e.bg};">${e.icon}</div>
        <div class="saas-activity-content">
          <span class="saas-activity-text"><strong>${escapeHtml(e.title)}</strong> ${escapeHtml(e.action)}</span>
          <span class="saas-activity-time">${e.time}</span>
        </div>
      </div>
    `).join('');
  }

  /* ------------------------------------------------------------------------
     18. Schedule & Deadlines Calendar + Meeting Assignment Engine
  ------------------------------------------------------------------------ */
  let saasMeetings = [];
  let saasSelectedCalendarDate = new Date().toISOString().split('T')[0];

  async function loadMeetingsFromPostgres() {
    try {
      const token = getAuthToken();
      const headers = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;
      const res = await fetch('/api/meetings', {
        credentials: 'include',
        headers
      });
      const data = await res.json();
      if (data && data.success && Array.isArray(data.data)) {
        saasMeetings = data.data;
        renderSaasMeetingCalendar();
      }
    } catch (e) {
      console.warn('PostgreSQL meetings sync notice:', e.message);
    }
  }

  loadMeetingsFromPostgres();

  function renderSaasMeetingCalendar() {
    const strip = document.getElementById('saasCalendarStrip');
    if (!strip) return;

    const subTitle = document.getElementById('meetingCalendarSubTitle');
    const pill = document.getElementById('calendarCurrentMonthPill');
    const now = new Date();
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const shortMonths = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    if (subTitle) subTitle.textContent = `${monthNames[now.getMonth()]} ${now.getFullYear()}`;
    if (pill) pill.textContent = `${shortMonths[now.getMonth()]} ${now.getFullYear()}`;

    // Generate rolling 7 days centered on today (-2 to +4)
    const days = [];
    for (let offset = -2; offset <= 4; offset++) {
      const d = new Date();
      d.setDate(now.getDate() + offset);
      const isoDate = d.toISOString().split('T')[0];
      const hasMeeting = saasMeetings.some(m => {
        if (!m.date) return false;
        const mDate = typeof m.date === 'string' ? m.date.split('T')[0] : new Date(m.date).toISOString().split('T')[0];
        return mDate === isoDate;
      });

      days.push({
        dateStr: isoDate,
        dayName: dayNames[d.getDay()],
        dayNum: d.getDate(),
        isToday: offset === 0,
        hasMeeting
      });
    }

    if (!saasSelectedCalendarDate) {
      saasSelectedCalendarDate = days[2].dateStr;
    }

    strip.innerHTML = days.map(day => {
      const isActive = (day.dateStr === saasSelectedCalendarDate);
      return `
        <div class="saas-calendar-day-box ${isActive ? 'active' : ''}" data-cal-date="${day.dateStr}" style="cursor: pointer;">
          <span class="saas-day-name">${day.dayName}</span>
          <span class="saas-day-num">${day.dayNum}</span>
          ${day.hasMeeting ? '<span class="calendar-day-dot" title="Meeting scheduled"></span>' : '<span style="height:5px; margin-top:4px;"></span>'}
        </div>
      `;
    }).join('');

    strip.querySelectorAll('.saas-calendar-day-box').forEach(box => {
      box.addEventListener('click', () => {
        strip.querySelectorAll('.saas-calendar-day-box').forEach(b => b.classList.remove('active'));
        box.classList.add('active');
        saasSelectedCalendarDate = box.getAttribute('data-cal-date');
        renderSaasDayMeetingCard();
      });
    });

    renderSaasDayMeetingCard();
  }

  function renderSaasDayMeetingCard() {
    const card = document.getElementById('darkMeetingReminder');
    if (!card) return;

    // Find meeting for selected date
    const meeting = saasMeetings.find(m => {
      if (!m.date) return false;
      const mDate = typeof m.date === 'string' ? m.date.split('T')[0] : new Date(m.date).toISOString().split('T')[0];
      return mDate === saasSelectedCalendarDate;
    });

    if (meeting) {
      const projName = meeting.project ? (meeting.project.name || meeting.project) : (meeting.description || 'Sprint & Delivery Session');
      const timeStr = `${meeting.startTime || '10:00 AM'} - ${meeting.endTime || '11:00 AM'}`;
      
      const creator = meeting.creator || { name: 'Organizer', initials: 'WS', avatarColor: '#FA6400' };
      let avatarsHtml = `
        <div class="saas-overlap-avatar" style="background:${creator.avatarColor || '#FA6400'};" title="${escapeHtml(creator.name)} (Organizer)">${creator.initials || 'WS'}</div>
      `;
      if (meeting.attendees) {
        try {
          const atts = Array.isArray(meeting.attendees) ? meeting.attendees : JSON.parse(meeting.attendees);
          if (Array.isArray(atts)) {
            atts.forEach(attId => {
              const cleanAtt = String(attId).replace('usr_', '');
              const member = teamMembers[cleanAtt] || Object.values(teamMembers).find(m => m.dbId === attId || m.id === cleanAtt || m.email === attId);
              if (member && member.name !== creator.name) {
                avatarsHtml += `
                  <div class="saas-overlap-avatar" style="background:${member.avatarColor || '#3B82F6'};" title="${escapeHtml(member.name)}">${member.initials || 'WS'}</div>
                `;
              }
            });
          }
        } catch (_) {}
      }

      card.innerHTML = `
        <div class="saas-meeting-card-top">
          <div>
            <h4 class="saas-meeting-card-title">${escapeHtml(meeting.title || 'Upcoming Team Session')}</h4>
            <span class="saas-meeting-card-sub">${escapeHtml(projName)}</span>
          </div>
          <button class="saas-growth-pill positive" style="border:none; cursor:pointer;" id="btnJoinMeeting">Join</button>
        </div>
        <div class="saas-meeting-bottom-row">
          <div class="saas-avatar-overlap-group">
            ${avatarsHtml}
          </div>
          <span class="saas-meeting-time-pill">⏰ ${escapeHtml(timeStr)}</span>
        </div>
      `;

      const joinBtn = card.querySelector('#btnJoinMeeting');
      if (joinBtn) {
        joinBtn.addEventListener('click', () => {
          openMeetingRoomModal(meeting);
        });
      }
    } else {
      card.innerHTML = `
        <div class="saas-meeting-card-top">
          <div>
            <h4 class="saas-meeting-card-title" style="color:rgba(255,255,255,0.9);">No Meetings Scheduled</h4>
            <span class="saas-meeting-card-sub">You have no upcoming sessions for this date.</span>
          </div>
          <button class="btn btn-primary btn-xs" id="btnScheduleForEmptyDay" style="padding:4px 10px; font-size:0.75rem; border-radius:9999px;">+ Schedule</button>
        </div>
        <div class="saas-meeting-bottom-row">
          <span style="font-size:0.72rem; color:rgba(255,255,255,0.5);">Click + Schedule to assign a session</span>
          <span class="saas-meeting-time-pill" style="background:rgba(255,255,255,0.06); color:rgba(255,255,255,0.6);">Available</span>
        </div>
      `;

      const emptySchedBtn = card.querySelector('#btnScheduleForEmptyDay');
      if (emptySchedBtn) {
        emptySchedBtn.addEventListener('click', () => {
          openScheduleMeetingModal(saasSelectedCalendarDate);
        });
      }
    }
  }

  function openScheduleMeetingModal(prefilledDate = null) {
    const modal = document.getElementById('scheduleMeetingModal');
    if (!modal) return;

    const projSelect = document.getElementById('meetingSelectProject');
    if (projSelect) {
      projSelect.innerHTML = '<option value="">(No specific project)</option>' +
        projects.map(p => `<option value="${p.id}">${escapeHtml(p.name)} (${p.key || 'PRJ'})</option>`).join('');
    }

    const attSelect = document.getElementById('meetingSelectAttendee');
    if (attSelect) {
      const memberList = Object.values(teamMembers);
      attSelect.innerHTML = memberList.map(m => `
        <option value="${m.id}">${escapeHtml(m.name)} &bull; ${escapeHtml(m.role || 'Member')}</option>
      `).join('');
    }

    const dateInput = document.getElementById('meetingInputDate');
    if (dateInput) {
      dateInput.value = prefilledDate || saasSelectedCalendarDate || new Date().toISOString().split('T')[0];
    }

    const roomInput = document.getElementById('meetingInputRoomUrl');
    if (roomInput && (!roomInput.value || roomInput.value.includes('guild-sync'))) {
      roomInput.value = `https://meet.worksphere.io/guild-${Math.random().toString(36).substring(2, 8)}`;
    }

    modal.classList.add('open');
  }

  function closeScheduleMeetingModal() {
    const modal = document.getElementById('scheduleMeetingModal');
    if (modal) modal.classList.remove('open');
  }

  function openMeetingRoomModal(meeting) {
    const modal = document.getElementById('meetingRoomModal');
    if (!modal) return;

    const titleEl = document.getElementById('roomMeetingTitle');
    const subEl = document.getElementById('roomMeetingSubtitle');
    const avatarEl = document.getElementById('roomActiveAvatar');
    const nameEl = document.getElementById('roomActiveName');

    if (titleEl) titleEl.textContent = meeting.title || 'WorkSphere Meeting';
    if (subEl) subEl.textContent = `${meeting.project ? (meeting.project.name || meeting.project) : 'Architecture & Review'} • ${meeting.startTime || '10:00 AM'} - ${meeting.endTime || '11:00 AM'}`;
    
    const curUser = teamMembers['yash'] || Object.values(teamMembers)[0];
    if (avatarEl && curUser) avatarEl.textContent = curUser.initials || 'YP';
    if (nameEl && curUser) nameEl.textContent = curUser.name || 'Yash Pandey';

    modal.classList.add('open');
    showToast('Meeting Room Active 🚀', `Joined ${meeting.title || 'Team Session'} in WorkSphere HD Video.`);
  }

  function closeMeetingRoomModal() {
    const modal = document.getElementById('meetingRoomModal');
    if (modal) modal.classList.remove('open');
    showToast('Call Ended', 'Disconnected from meeting room session.');
  }


  /* ------------------------------------------------------------------------
     19. Invite & Add Team Member Modal Engine
  ------------------------------------------------------------------------ */
  function openInviteMemberModal() {
    const modal = document.getElementById('inviteMemberModal');
    if (modal) {
      modal.classList.add('open');
      const input = document.getElementById('inviteInputName');
      if (input) setTimeout(() => input.focus(), 80);
    }
  }

  function closeInviteMemberModal() {
    const modal = document.getElementById('inviteMemberModal');
    if (modal) modal.classList.remove('open');
  }

  function initInviteMemberModal() {
    const closeBtn = document.getElementById('closeInviteMemberModal');
    if (closeBtn) closeBtn.addEventListener('click', closeInviteMemberModal);

    const cancelBtn = document.getElementById('btnCancelInviteMember');
    if (cancelBtn) cancelBtn.addEventListener('click', closeInviteMemberModal);

    const modal = document.getElementById('inviteMemberModal');
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeInviteMemberModal();
      });
    }

    const form = document.getElementById('formInviteMember');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('inviteInputName').value.trim();
        const email = document.getElementById('inviteInputEmail').value.trim();
        const role = document.getElementById('inviteSelectRole').value;
        const department = document.getElementById('inviteInputDepartment').value.trim() || 'Engineering';
        const jobTitle = document.getElementById('inviteInputJobTitle').value.trim() || `${role} Specialist`;

        if (!name || !email) {
          showToast('Validation Error', 'Please enter a name and work email.');
          return;
        }

        try {
          const res = await window.WorkSphereAPI.organizations.inviteMember({
            name,
            email,
            role,
            department,
            jobTitle,
            autoJoin: true
          });

          if (res && res.success) {
            const addedUser = (res.data && res.data.member) || {
              id: email.split('@')[0],
              name,
              email,
              role: jobTitle || role,
              initials: name.split(' ').map(n => n.charAt(0).toUpperCase()).join('').slice(0, 2),
              avatarColor: '#0C66E4'
            };

            const cleanId = addedUser.id.replace('usr_', '');
            teamMembers[cleanId] = {
              id: cleanId,
              dbId: addedUser.id,
              name: addedUser.name,
              email: addedUser.email,
              role: addedUser.jobTitle || addedUser.role || role,
              dept: addedUser.department || department,
              initials: addedUser.initials || 'TM',
              avatarColor: addedUser.avatarColor || '#0C66E4',
              status: 'online'
            };
            saveTeamMembers(teamMembers);

            populateAssigneeSelect();
            if (typeof renderDirectoryTab === 'function') renderDirectoryTab();
            if (typeof renderSaasTeamLeaderboard === 'function') renderSaasTeamLeaderboard();

            // Auto-select in taskAssignee if present
            const taskAssignee = document.getElementById('taskAssignee');
            if (taskAssignee) taskAssignee.value = cleanId;

            const jiraAssignee = document.getElementById('jiraIssueAssignee');
            if (jiraAssignee) jiraAssignee.value = cleanId;

            closeInviteMemberModal();
            form.reset();
            showToast('Teammate Added! 👥', `${name} is enrolled. You can now assign work directly to them.`);
          } else {
            showToast('Invite Notice', res?.error?.message || 'Failed to add member.');
          }
        } catch (err) {
          showToast('Add Member Error', err.message);
        }
      });
    }
  }

  function initSaasDashboard() {
    const dashboardView = document.getElementById('saasDashboardView');
    if (!dashboardView) return;

    updateSaasDashboardMetrics();
    renderSaasProjectsTable('all');
    renderSaasAnalyticsChart('bar', '7m');
    renderSaasActionItems();
    renderSaasTeamLeaderboard();
    renderSaasActivitiesFeed();
    renderSaasMeetingCalendar();
    initInviteMemberModal();
    populateAssigneeSelect();

    // ------------------------------------------------------------------------
    // SAAS BENTO GRID HUBS (Integrations, Sprints, Meeting Notes, Regional Clients)
    // ------------------------------------------------------------------------
    let syncSaasIntegrations = null;
    let syncSaasActiveSprint = null;
    let syncSaasMeetingNotes = null;
    let syncSaasRegionalClients = null;

    // 1. Integrations Tools Hub Controller
    function initSaasIntegrationsHub() {
      const modal = document.getElementById('modalIntegrations');
      const closeBtn = document.getElementById('closeIntegrationsModal');
      const cardsContainer = document.getElementById('integrationsListCards');
      const configDrawer = document.getElementById('integrationConfigDrawer');

      function openModal(focusProvider = null) {
        if (modal) modal.classList.add('open');
        if (typeof syncSaasIntegrations === 'function') syncSaasIntegrations(focusProvider);
      }

      function closeModal() {
        if (modal) modal.classList.remove('open');
        if (configDrawer) configDrawer.style.display = 'none';
      }

      if (closeBtn) closeBtn.addEventListener('click', closeModal);
      if (modal) {
        modal.addEventListener('click', (e) => {
          if (e.target === modal) closeModal();
        });
      }

      // Plus Button on Card 1
      const btnPlus = document.getElementById('btnRefreshIntegrations');
      if (btnPlus) {
        btnPlus.addEventListener('click', (e) => {
          e.preventDefault();
          openModal();
        });
      }

      // Tool Pills on Card 1
      const pillBindings = [
        { id: 'toolPillSlack', provider: 'slack' },
        { id: 'toolPillGithub', provider: 'github' },
        { id: 'toolPillJira', provider: 'jira' },
        { id: 'toolPillGoogle', provider: 'google_calendar' }
      ];
      pillBindings.forEach(({ id, provider }) => {
        const el = document.getElementById(id);
        if (el) {
          el.addEventListener('click', () => openModal(provider));
        }
      });

      // Launch Jira Button
      const btnLaunchJira = document.getElementById('btnLaunchJira');
      if (btnLaunchJira) {
        btnLaunchJira.addEventListener('click', async (e) => {
          try {
            if (window.WorkSphereAPI) {
              const res = await window.WorkSphereAPI.integrations.getAll();
              if (res && res.success && Array.isArray(res.data)) {
                const jira = res.data.find(i => i.provider === 'jira');
                if (jira && jira.status === 'connected' && jira.config) {
                  const conf = typeof jira.config === 'string' ? JSON.parse(jira.config) : jira.config;
                  if (conf && conf.domain) {
                    e.preventDefault();
                    const targetUrl = conf.domain.startsWith('http') ? conf.domain : `https://${conf.domain}`;
                    window.open(targetUrl, '_blank');
                    return;
                  }
                }
              }
            }
          } catch (_) {}
        });
      }

      syncSaasIntegrations = async function(focusProvider = null) {
        if (!window.WorkSphereAPI) return;
        try {
          const res = await window.WorkSphereAPI.integrations.getAll();
          if (!res || !res.success || !Array.isArray(res.data)) return;
          const integrations = res.data;

          // 1. Update Card 1 pills & badges
          const pillMap = {
            'jira': { pill: document.getElementById('toolPillJira'), badge: document.getElementById('toolBadgeJira') },
            'slack': { pill: document.getElementById('toolPillSlack'), badge: document.getElementById('toolBadgeSlack') },
            'github': { pill: document.getElementById('toolPillGithub'), badge: document.getElementById('toolBadgeGithub') },
            'google_calendar': { pill: document.getElementById('toolPillGoogle'), badge: document.getElementById('toolBadgeGoogle') }
          };

          integrations.forEach(item => {
            const mapping = pillMap[item.provider];
            if (mapping) {
              const isConn = item.status === 'connected';
              if (mapping.pill) {
                if (isConn) {
                  mapping.pill.style.borderColor = '#10B981';
                  mapping.pill.style.boxShadow = '0 0 0 2px rgba(16,185,129,0.25)';
                } else {
                  mapping.pill.style.borderColor = '';
                  mapping.pill.style.boxShadow = '';
                }
              }
              if (mapping.badge) {
                mapping.badge.style.display = isConn ? 'inline-flex' : 'none';
                mapping.badge.textContent = isConn ? '✓' : '';
                mapping.badge.style.background = '#10B981';
              }
            }
          });

          // 2. Render Modal List Cards
          if (cardsContainer) {
            const providerMeta = {
              'jira': { name: 'Jira Cloud', icon: '🎯', desc: 'Sync backlog issues, story points, and sprint velocity with Atlassian Jira Cloud.' },
              'slack': { name: 'Slack Workspace', icon: '💬', desc: 'Real-time sprint alerts, task assignment notifications, and daily standup digests.' },
              'github': { name: 'GitHub Enterprise', icon: '🐙', desc: 'Live commits, pull request status, and branch deployment pipeline synchronization.' },
              'google_calendar': { name: 'Google Workspace', icon: '📅', desc: 'Two-way sync for sprint standups, milestone deadlines, and team video meetings.' }
            };

            cardsContainer.innerHTML = integrations.map(item => {
              const meta = providerMeta[item.provider] || { name: item.name || item.provider, icon: '🔌', desc: item.description || '' };
              const isConnected = item.status === 'connected';
              const statusClass = isConnected ? 'connected' : (item.status === 'error' ? 'error' : 'disconnected');
              const statusText = isConnected ? '● Connected' : (item.status === 'error' ? '⚠ Connection Failed' : '○ Disconnected');

              return `
                <div class="integration-card-row" style="background:#fff; border:1px solid #E2E8F0; border-radius:12px; padding:16px; display:flex; align-items:center; justify-content:space-between; gap:16px;">
                  <div style="display:flex; align-items:center; gap:14px; flex:1;">
                    <div style="width:42px; height:42px; border-radius:10px; background:#F1F5F9; display:flex; align-items:center; justify-content:center; font-size:1.4rem;">
                      ${meta.icon}
                    </div>
                    <div>
                      <div style="display:flex; align-items:center; gap:8px;">
                        <strong style="font-size:0.95rem; color:#0F172A;">${escapeHtml(meta.name)}</strong>
                        <span class="integration-status-pill ${statusClass}" style="font-size:0.72rem; padding:2px 8px; border-radius:9999px; font-weight:700;">${statusText}</span>
                      </div>
                      <p style="margin:4px 0 0; font-size:0.78rem; color:#64748B; line-height:1.4;">${escapeHtml(meta.desc)}</p>
                    </div>
                  </div>
                  <div style="display:flex; align-items:center; gap:8px;">
                    ${isConnected ? `
                      <button class="btn btn-outline btn-xs btn-test-int" data-provider="${item.provider}" style="padding:5px 10px; font-size:0.75rem;">Test</button>
                      <button class="btn btn-outline btn-xs btn-sync-int" data-provider="${item.provider}" style="padding:5px 10px; font-size:0.75rem;">Sync</button>
                      <button class="btn btn-outline btn-xs btn-disconnect-int" data-provider="${item.provider}" style="padding:5px 10px; font-size:0.75rem; color:#EF4444; border-color:#FCA5A5;">Disconnect</button>
                    ` : `
                      <button class="btn btn-primary btn-xs btn-configure-int" data-provider="${item.provider}" style="padding:6px 14px; font-size:0.78rem; font-weight:700;">+ Connect</button>
                    `}
                  </div>
                </div>
              `;
            }).join('');

            // Bind Action Buttons
            cardsContainer.querySelectorAll('.btn-test-int').forEach(b => {
              b.addEventListener('click', async () => {
                const prov = b.getAttribute('data-provider');
                b.textContent = 'Testing...';
                try {
                  const r = await window.WorkSphereAPI.integrations.test(prov);
                  if (r.success) {
                    showToast('Connection Verified ✅', `${prov.toUpperCase()} integration handshake succeeded.`);
                  } else {
                    showToast('Connection Issue ⚠️', r.error?.message || 'Connection test failed.');
                  }
                } catch (e) {
                  showToast('Test Failed ❌', e.message);
                }
                b.textContent = 'Test';
              });
            });

            cardsContainer.querySelectorAll('.btn-sync-int').forEach(b => {
              b.addEventListener('click', async () => {
                const prov = b.getAttribute('data-provider');
                b.textContent = 'Syncing...';
                try {
                  await window.WorkSphereAPI.integrations.sync(prov);
                  showToast('Sync Completed ⚡', `${prov.toUpperCase()} webhooks and events synchronized.`);
                } catch (e) {
                  showToast('Sync Failed', e.message);
                }
                b.textContent = 'Sync';
              });
            });

            cardsContainer.querySelectorAll('.btn-disconnect-int').forEach(b => {
              b.addEventListener('click', async () => {
                const prov = b.getAttribute('data-provider');
                if (!confirm(`Are you sure you want to disconnect ${prov}?`)) return;
                try {
                  await window.WorkSphereAPI.integrations.disconnect(prov);
                  showToast('Disconnected', `${prov.toUpperCase()} connection has been removed.`);
                  syncSaasIntegrations();
                } catch (e) {
                  showToast('Disconnect Failed', e.message);
                }
              });
            });

            cardsContainer.querySelectorAll('.btn-configure-int').forEach(b => {
              b.addEventListener('click', () => {
                const prov = b.getAttribute('data-provider');
                openConfigDrawer(prov);
              });
            });
          }

          if (focusProvider) {
            openConfigDrawer(focusProvider);
          }
        } catch (err) {
          console.warn('Sync integrations notice:', err.message);
        }
      };

      function openConfigDrawer(provider) {
        if (!configDrawer) return;
        configDrawer.style.display = 'block';

        if (provider === 'github') {
          configDrawer.innerHTML = `
            <h4 style="margin:0 0 8px; font-size:0.92rem; font-weight:800; color:#0F172A;">Connect GitHub Enterprise</h4>
            <p style="margin:0 0 14px; font-size:0.78rem; color:#64748B;">Enter a GitHub Personal Access Token (PAT) with repo & read:user scopes or configure OAuth.</p>
            <form id="formConnectGithub">
              <div style="margin-bottom:12px;">
                <label style="display:block; font-size:0.78rem; font-weight:700; margin-bottom:4px;">GitHub Personal Access Token *</label>
                <input type="password" id="inputGithubToken" placeholder="ghp_xxxxxxxxxxxxxxxxxxxx" required style="width:100%; padding:8px 12px; border:1px solid #CBD5E1; border-radius:6px; font-size:0.82rem;">
              </div>
              <div style="display:flex; justify-content:flex-end; gap:8px;">
                <button type="button" class="btn btn-outline btn-xs" id="btnCancelDrawer">Cancel</button>
                <button type="submit" class="btn btn-primary btn-xs" style="font-weight:700;">Verify & Connect &rarr;</button>
              </div>
            </form>
          `;
          const form = configDrawer.querySelector('#formConnectGithub');
          if (form) {
            form.addEventListener('submit', async (e) => {
              e.preventDefault();
              const token = configDrawer.querySelector('#inputGithubToken').value.trim();
              try {
                const res = await window.WorkSphereAPI.integrations.connectGithub({ token });
                if (res.success) {
                  showToast('GitHub Connected! 🐙', `Connected as ${res.data?.username || 'GitHub Contributor'}.`);
                  configDrawer.style.display = 'none';
                  syncSaasIntegrations();
                } else {
                  showToast('GitHub Connection Error', res.error?.message || 'Token verification failed.');
                }
              } catch (e) {
                showToast('Error', e.message);
              }
            });
          }
        } else if (provider === 'jira') {
          configDrawer.innerHTML = `
            <h4 style="margin:0 0 8px; font-size:0.92rem; font-weight:800; color:#0F172A;">Connect Atlassian Jira Cloud</h4>
            <form id="formConnectJira">
              <div style="margin-bottom:10px;">
                <label style="display:block; font-size:0.78rem; font-weight:700; margin-bottom:4px;">Jira Workspace Domain (e.g. your-org.atlassian.net) *</label>
                <input type="text" id="inputJiraDomain" placeholder="worksphere.atlassian.net" required style="width:100%; padding:8px 12px; border:1px solid #CBD5E1; border-radius:6px; font-size:0.82rem;">
              </div>
              <div style="margin-bottom:10px;">
                <label style="display:block; font-size:0.78rem; font-weight:700; margin-bottom:4px;">Atlassian Account Email *</label>
                <input type="email" id="inputJiraEmail" placeholder="admin@worksphere.io" required style="width:100%; padding:8px 12px; border:1px solid #CBD5E1; border-radius:6px; font-size:0.82rem;">
              </div>
              <div style="margin-bottom:12px;">
                <label style="display:block; font-size:0.78rem; font-weight:700; margin-bottom:4px;">Atlassian API Token *</label>
                <input type="password" id="inputJiraToken" placeholder="ATATT3xFfGF0..." required style="width:100%; padding:8px 12px; border:1px solid #CBD5E1; border-radius:6px; font-size:0.82rem;">
              </div>
              <div style="display:flex; justify-content:flex-end; gap:8px;">
                <button type="button" class="btn btn-outline btn-xs" id="btnCancelDrawer">Cancel</button>
                <button type="submit" class="btn btn-primary btn-xs" style="font-weight:700;">Connect Jira &rarr;</button>
              </div>
            </form>
          `;
          const form = configDrawer.querySelector('#formConnectJira');
          if (form) {
            form.addEventListener('submit', async (e) => {
              e.preventDefault();
              const domain = configDrawer.querySelector('#inputJiraDomain').value.trim();
              const email = configDrawer.querySelector('#inputJiraEmail').value.trim();
              const apiToken = configDrawer.querySelector('#inputJiraToken').value.trim();
              try {
                const res = await window.WorkSphereAPI.integrations.connectJira({ domain, email, apiToken });
                if (res.success) {
                  showToast('Jira Cloud Connected! 🎯', 'Connected to ' + domain);
                  configDrawer.style.display = 'none';
                  syncSaasIntegrations();
                } else {
                  showToast('Jira Error', res.error?.message || 'Failed to connect Jira.');
                }
              } catch (e) {
                showToast('Error', e.message);
              }
            });
          }
        } else if (provider === 'slack') {
          configDrawer.innerHTML = `
            <h4 style="margin:0 0 8px; font-size:0.92rem; font-weight:800; color:#0F172A;">Connect Slack Enterprise</h4>
            <form id="formConnectSlack">
              <div style="margin-bottom:10px;">
                <label style="display:block; font-size:0.78rem; font-weight:700; margin-bottom:4px;">Slack Webhook URL *</label>
                <input type="url" id="inputSlackWebhook" placeholder="https://hooks.slack.com/your-webhook" required style="width:100%; padding:8px 12px; border:1px solid #CBD5E1; border-radius:6px; font-size:0.82rem;">
              </div>
              <div style="margin-bottom:12px;">
                <label style="display:block; font-size:0.78rem; font-weight:700; margin-bottom:4px;">Default Broadcast Channel</label>
                <input type="text" id="inputSlackChannel" placeholder="#sprint-alerts" value="#sprint-alerts" style="width:100%; padding:8px 12px; border:1px solid #CBD5E1; border-radius:6px; font-size:0.82rem;">
              </div>
              <div style="display:flex; justify-content:flex-end; gap:8px;">
                <button type="button" class="btn btn-outline btn-xs" id="btnCancelDrawer">Cancel</button>
                <button type="submit" class="btn btn-primary btn-xs" style="font-weight:700;">Connect Slack &rarr;</button>
              </div>
            </form>
          `;
          const form = configDrawer.querySelector('#formConnectSlack');
          if (form) {
            form.addEventListener('submit', async (e) => {
              e.preventDefault();
              const webhookUrl = configDrawer.querySelector('#inputSlackWebhook').value.trim();
              const channel = configDrawer.querySelector('#inputSlackChannel').value.trim();
              try {
                const res = await window.WorkSphereAPI.integrations.connectSlack({ webhookUrl, channel });
                if (res.success) {
                  showToast('Slack Connected! 💬', 'Broadcasting to ' + channel);
                  configDrawer.style.display = 'none';
                  syncSaasIntegrations();
                } else {
                  showToast('Slack Error', res.error?.message || 'Failed to connect Slack.');
                }
              } catch (e) {
                showToast('Error', e.message);
              }
            });
          }
        } else {
          configDrawer.innerHTML = `
            <h4 style="margin:0 0 8px; font-size:0.92rem; font-weight:800; color:#0F172A;">Google Workspace OAuth</h4>
            <p style="margin:0 0 14px; font-size:0.78rem; color:#64748B;">Official OAuth integration requires GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET configured in .env file on the server.</p>
            <div style="display:flex; justify-content:flex-end;">
              <button type="button" class="btn btn-outline btn-xs" id="btnCancelDrawer">Close</button>
            </div>
          `;
        }

        const cancelBtn = configDrawer.querySelector('#btnCancelDrawer');
        if (cancelBtn) cancelBtn.addEventListener('click', () => { configDrawer.style.display = 'none'; });
      }
    }

    // 2. Sprint Management Hub Controller
    function initSaasSprintHub() {
      const modal = document.getElementById('modalManageSprint');
      const closeBtn = document.getElementById('closeManageSprintModal');
      const btnCancel = document.getElementById('btnCancelSprintForm');
      const tabNew = document.getElementById('tabBtnNewSprint');
      const tabAll = document.getElementById('tabBtnAllSprints');
      const form = document.getElementById('formCreateSprint');
      const paneAll = document.getElementById('paneAllSprintsList');
      const container = document.getElementById('allSprintsContainer');
      const projectSelect = document.getElementById('sprintSelectProject');

      function openModal(tab = 'create') {
        if (modal) modal.classList.add('open');
        populateProjectSelect();
        switchTab(tab);
      }

      function closeModal() {
        if (modal) modal.classList.remove('open');
        if (form) form.reset();
        const editId = document.getElementById('sprintEditId');
        if (editId) editId.value = '';
        const submitBtn = document.getElementById('btnSubmitSprint');
        if (submitBtn) submitBtn.textContent = 'Save Sprint \u2192';
      }

      function switchTab(tab) {
        if (tab === 'directory') {
          if (tabNew) tabNew.classList.remove('active');
          if (tabAll) tabAll.classList.add('active');
          if (form) form.style.display = 'none';
          if (paneAll) paneAll.style.display = 'block';
          loadSprintsDirectory();
        } else {
          if (tabAll) tabAll.classList.remove('active');
          if (tabNew) tabNew.classList.add('active');
          if (form) form.style.display = 'block';
          if (paneAll) paneAll.style.display = 'none';
        }
      }

      if (closeBtn) closeBtn.addEventListener('click', closeModal);
      if (btnCancel) btnCancel.addEventListener('click', closeModal);
      if (modal) {
        modal.addEventListener('click', (e) => {
          if (e.target === modal) closeModal();
        });
      }

      if (tabNew) tabNew.addEventListener('click', () => switchTab('create'));
      if (tabAll) tabAll.addEventListener('click', () => switchTab('directory'));

      // Triggers from Card 2
      const btnCreateNew = document.getElementById('terracottaBtnNew');
      if (btnCreateNew) {
        btnCreateNew.addEventListener('click', (e) => {
          e.preventDefault();
          openModal('create');
        });
      }

      const btnArrow = document.getElementById('btnSprintDetailsArrow');
      if (btnArrow) {
        btnArrow.addEventListener('click', (e) => {
          e.preventDefault();
          openModal('directory');
        });
      }

      function populateProjectSelect() {
        if (!projectSelect) return;
        let opts = '<option value="">(All Projects / General Squad)</option>';
        if (Array.isArray(projects)) {
          projects.forEach(p => {
            opts += `<option value="${p.id || p.key}">${escapeHtml(p.name)} (${escapeHtml(p.key || 'PRJ')})</option>`;
          });
        }
        projectSelect.innerHTML = opts;
      }

      syncSaasActiveSprint = async function() {
        if (!window.WorkSphereAPI) return;
        try {
          const res = await window.WorkSphereAPI.sprints.getActive();
          const subtitle = document.getElementById('sprintCardSubtitle');
          const pointsCount = document.getElementById('sprintPointsCount');
          const subtext = document.getElementById('sprintTrackSubtext');

          if (res && res.success && res.data) {
            const s = res.data;
            if (subtitle) subtitle.textContent = `Active delivery ${s.name}`;
            if (pointsCount) {
              pointsCount.textContent = s.targetPoints || 127;
              pointsCount.dataset.liveSprintSet = 'true';
            }
            if (subtext) {
              const pct = s.progress !== undefined ? s.progress : (s.targetPoints > 0 ? Math.round(((s.completedPoints || 0) / s.targetPoints) * 100) : 0);
              subtext.innerHTML = `${s.completedPoints || 0} of ${s.targetPoints || 127} pts &bull; ${pct}% on track`;
            }
          } else {
            if (subtitle) subtitle.textContent = 'No active sprint';
            if (pointsCount) pointsCount.textContent = '0';
            if (subtext) subtext.textContent = 'Click + Create New to launch delivery';
          }
        } catch (err) {
          console.warn('Sync active sprint notice:', err.message);
        }
      };

      async function loadSprintsDirectory() {
        if (!container || !window.WorkSphereAPI) return;
        container.innerHTML = '<div style="text-align:center; padding:24px; color:#64748B;">Loading sprints from PostgreSQL...</div>';
        try {
          const res = await window.WorkSphereAPI.sprints.getAll();
          if (!res || !res.success || !Array.isArray(res.data) || res.data.length === 0) {
            container.innerHTML = `
              <div style="text-align:center; padding:32px; background:#F8FAFC; border-radius:12px; border:1px dashed #CBD5E1;">
                <div style="font-size:2rem; margin-bottom:8px;">🏃</div>
                <h4 style="margin:0 0 4px; font-size:0.95rem; color:#0F172A;">No Sprints Recorded</h4>
                <p style="margin:0 0 14px; font-size:0.78rem; color:#64748B;">Create your first delivery sprint to plan capacity and velocity.</p>
                <button class="btn btn-primary btn-xs" id="btnEmptyCreateSprint">+ Create Sprint</button>
              </div>
            `;
            const emptyBtn = container.querySelector('#btnEmptyCreateSprint');
            if (emptyBtn) emptyBtn.addEventListener('click', () => switchTab('create'));
            return;
          }

          container.innerHTML = res.data.map(s => {
            const isActive = s.status === 'active';
            const isCompleted = s.status === 'completed';
            const badgeClass = isActive ? 'positive' : (isCompleted ? 'neutral' : 'review');
            const badgeText = isActive ? '● Active' : (isCompleted ? 'Completed' : 'Planned');
            const startStr = s.startDate ? new Date(s.startDate).toLocaleDateString([], { month: 'short', day: 'numeric' }) : 'TBD';
            const endStr = s.endDate ? new Date(s.endDate).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }) : 'TBD';
            const progress = s.progress !== undefined ? s.progress : (s.targetPoints > 0 ? Math.round(((s.completedPoints || 0) / s.targetPoints) * 100) : 0);

            return `
              <div class="sprint-item-card" style="background:#fff; border:1px solid #E2E8F0; border-radius:12px; padding:16px;">
                <div style="display:flex; align-items:flex-start; justify-content:space-between; margin-bottom:8px;">
                  <div>
                    <div style="display:flex; align-items:center; gap:8px;">
                      <strong style="font-size:0.98rem; color:#0F172A;">${escapeHtml(s.name)}</strong>
                      <span class="saas-growth-pill ${badgeClass}" style="font-size:0.72rem; padding:2px 8px;">${badgeText}</span>
                    </div>
                    <p style="margin:4px 0 0; font-size:0.78rem; color:#64748B;">${escapeHtml(s.goal || 'No sprint goal specified.')}</p>
                  </div>
                  <div style="text-align:right;">
                    <strong style="font-size:1.1rem; color:#FA6400; font-weight:800;">${s.completedPoints || 0} / ${s.targetPoints || 0}</strong>
                    <div style="font-size:0.72rem; color:#94A3B8;">points delivered</div>
                  </div>
                </div>

                <div style="background:#E2E8F0; height:6px; border-radius:3px; overflow:hidden; margin-bottom:10px;">
                  <div style="width:${progress}%; height:100%; background:${isActive ? '#FA6400' : '#10B981'}; transition:width 0.3s ease;"></div>
                </div>

                <div style="display:flex; align-items:center; justify-content:space-between; font-size:0.75rem; color:#64748B;">
                  <span>🗓️ ${startStr} - ${endStr}</span>
                  <div style="display:flex; gap:6px;">
                    ${!isActive ? `<button class="btn btn-outline btn-xs btn-activate-sprint" data-id="${s.id}" style="padding:3px 8px; font-size:0.72rem;">Set Active</button>` : ''}
                    <button class="btn btn-outline btn-xs btn-edit-sprint" data-sprint='${escapeHtml(JSON.stringify(s))}' style="padding:3px 8px; font-size:0.72rem;">Edit</button>
                    <button class="btn btn-outline btn-xs btn-delete-sprint" data-id="${s.id}" style="padding:3px 8px; font-size:0.72rem; color:#EF4444; border-color:#FCA5A5;">Delete</button>
                  </div>
                </div>
              </div>
            `;
          }).join('');

          // Bind directory actions
          container.querySelectorAll('.btn-activate-sprint').forEach(b => {
            b.addEventListener('click', async () => {
              const sid = b.getAttribute('data-id');
              try {
                await window.WorkSphereAPI.sprints.update(sid, { status: 'active' });
                showToast('Sprint Activated 🏃', 'Updated active delivery sprint.');
                syncSaasActiveSprint();
                loadSprintsDirectory();
              } catch (e) {
                showToast('Error', e.message);
              }
            });
          });

          container.querySelectorAll('.btn-edit-sprint').forEach(b => {
            b.addEventListener('click', () => {
              const s = JSON.parse(b.getAttribute('data-sprint'));
              document.getElementById('sprintEditId').value = s.id;
              document.getElementById('sprintInputName').value = s.name;
              document.getElementById('sprintInputGoal').value = s.goal || '';
              document.getElementById('sprintInputStartDate').value = s.startDate ? s.startDate.split('T')[0] : '';
              document.getElementById('sprintInputEndDate').value = s.endDate ? s.endDate.split('T')[0] : '';
              document.getElementById('sprintInputPoints').value = s.targetPoints || 120;
              document.getElementById('sprintSelectStatus').value = s.status || 'active';
              document.getElementById('btnSubmitSprint').textContent = 'Update Sprint \u2192';
              switchTab('create');
            });
          });

          container.querySelectorAll('.btn-delete-sprint').forEach(b => {
            b.addEventListener('click', async () => {
              const sid = b.getAttribute('data-id');
              if (!confirm('Are you sure you want to delete this sprint?')) return;
              try {
                await window.WorkSphereAPI.sprints.delete(sid);
                showToast('Sprint Deleted', 'Removed from PostgreSQL.');
                syncSaasActiveSprint();
                loadSprintsDirectory();
              } catch (e) {
                showToast('Delete Failed', e.message);
              }
            });
          });
        } catch (err) {
          container.innerHTML = `<div style="text-align:center; padding:24px; color:#EF4444;">Error loading sprints: ${escapeHtml(err.message)}</div>`;
        }
      }

      if (form) {
        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          const editId = document.getElementById('sprintEditId').value;
          const name = document.getElementById('sprintInputName').value.trim();
          const goal = document.getElementById('sprintInputGoal').value.trim();
          const startDate = document.getElementById('sprintInputStartDate').value;
          const endDate = document.getElementById('sprintInputEndDate').value;
          const targetPoints = parseInt(document.getElementById('sprintInputPoints').value, 10) || 120;
          const status = document.getElementById('sprintSelectStatus').value;

          if (!name || !startDate || !endDate) {
            showToast('Validation Error', 'Please specify sprint name, start and end dates.');
            return;
          }

          const payload = {
            name,
            goal,
            startDate: new Date(startDate).toISOString(),
            endDate: new Date(endDate).toISOString(),
            targetPoints,
            status
          };

          const submitBtn = document.getElementById('btnSubmitSprint');
          if (submitBtn) submitBtn.disabled = true;

          try {
            if (editId) {
              await window.WorkSphereAPI.sprints.update(editId, payload);
              showToast('Sprint Updated! 🏃', `"${name}" updated in PostgreSQL.`);
            } else {
              await window.WorkSphereAPI.sprints.create(payload);
              showToast('Sprint Created! 🏃', `"${name}" saved to PostgreSQL.`);
            }
            closeModal();
            syncSaasActiveSprint();
          } catch (err) {
            showToast('Sprint Save Error', err.message);
          } finally {
            if (submitBtn) submitBtn.disabled = false;
          }
        });
      }
    }

    // 3. Meeting Notes Hub Controller
    function initSaasMeetingNotesHub() {
      const modal = document.getElementById('modalMeetingNotes');
      const closeBtn = document.getElementById('closeMeetingNotesModal');
      const btnCancel = document.getElementById('btnCancelNoteForm');
      const tabNew = document.getElementById('tabBtnNewNote');
      const tabSaved = document.getElementById('tabBtnSavedNotes');
      const form = document.getElementById('formMeetingNote');
      const paneSaved = document.getElementById('paneSavedNotesList');
      const container = document.getElementById('savedNotesContainer');
      const countBadge = document.getElementById('savedNotesCount');
      const projectSelect = document.getElementById('noteSelectProject');

      function openModal(tab = 'new') {
        if (modal) modal.classList.add('open');
        populateProjectSelect();
        switchTab(tab);
      }

      function closeModal() {
        if (modal) modal.classList.remove('open');
        if (form) form.reset();
        const editId = document.getElementById('noteEditId');
        if (editId) editId.value = '';
        const submitBtn = document.getElementById('btnSubmitNote');
        if (submitBtn) submitBtn.textContent = 'Save Note to Database \u2192';
      }

      function switchTab(tab) {
        if (tab === 'saved') {
          if (tabNew) tabNew.classList.remove('active');
          if (tabSaved) tabSaved.classList.add('active');
          if (form) form.style.display = 'none';
          if (paneSaved) paneSaved.style.display = 'block';
          loadSavedNotes();
        } else {
          if (tabSaved) tabSaved.classList.remove('active');
          if (tabNew) tabNew.classList.add('active');
          if (form) form.style.display = 'block';
          if (paneSaved) paneSaved.style.display = 'none';
        }
      }

      if (closeBtn) closeBtn.addEventListener('click', closeModal);
      if (btnCancel) btnCancel.addEventListener('click', closeModal);
      if (modal) {
        modal.addEventListener('click', (e) => {
          if (e.target === modal) closeModal();
        });
      }

      if (tabNew) tabNew.addEventListener('click', () => switchTab('new'));
      if (tabSaved) tabSaved.addEventListener('click', () => switchTab('saved'));

      // Triggers from Card 3
      const btnPlus = document.getElementById('btnAddNote');
      if (btnPlus) {
        btnPlus.addEventListener('click', (e) => {
          e.preventDefault();
          openModal('new');
        });
      }

      const previewCard = document.getElementById('previewNoteCard');
      if (previewCard) {
        previewCard.addEventListener('click', (e) => {
          e.preventDefault();
          openModal('saved');
        });
      }

      function populateProjectSelect() {
        if (!projectSelect) return;
        let opts = '<option value="Billing System Integration">Billing System Integration</option>';
        if (Array.isArray(projects)) {
          projects.forEach(p => {
            opts += `<option value="${escapeHtml(p.name)}">${escapeHtml(p.name)}</option>`;
          });
        }
        projectSelect.innerHTML = opts;
      }

      syncSaasMeetingNotes = async function() {
        if (!window.WorkSphereAPI) return;
        try {
          const res = await window.WorkSphereAPI.meetings.getNotes();
          if (!res || !res.success || !Array.isArray(res.data)) return;
          const notes = res.data;

          if (countBadge) countBadge.textContent = notes.length;

          if (previewCard) {
            if (notes.length > 0) {
              const topNote = notes.find(n => n.isPinned) || notes[0];
              const dateStr = topNote.createdAt ? new Date(topNote.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' }) : 'Today';
              previewCard.innerHTML = `
                <span class="saas-meeting-tag-pill">${escapeHtml(topNote.category || 'Standup')} &bull; ${dateStr}</span>
                <div class="saas-meeting-title-sub">${escapeHtml(topNote.title)}</div>
                <div class="saas-meeting-space-ref">
                  <span style="color:var(--saas-primary);">●</span>
                  <span>${escapeHtml(topNote.spaceTag || 'Billing System Integration')}</span>
                </div>
              `;
            } else {
              previewCard.innerHTML = `
                <span class="saas-meeting-tag-pill">Empty</span>
                <div class="saas-meeting-title-sub" style="color:var(--saas-text-muted);">No notes recorded yet</div>
                <div class="saas-meeting-space-ref">
                  <span style="color:var(--saas-primary);">●</span>
                  <span>Click + to create meeting notes</span>
                </div>
              `;
            }
          }
        } catch (err) {
          console.warn('Sync meeting notes notice:', err.message);
        }
      };

      async function loadSavedNotes() {
        if (!container || !window.WorkSphereAPI) return;
        container.innerHTML = '<div style="text-align:center; padding:24px; color:#64748B;">Loading notes from PostgreSQL...</div>';
        try {
          const res = await window.WorkSphereAPI.meetings.getNotes();
          if (!res || !res.success || !Array.isArray(res.data) || res.data.length === 0) {
            container.innerHTML = `
              <div style="text-align:center; padding:32px; background:#F8FAFC; border-radius:12px; border:1px dashed #CBD5E1;">
                <div style="font-size:2rem; margin-bottom:8px;">📝</div>
                <h4 style="margin:0 0 4px; font-size:0.95rem; color:#0F172A;">No Meeting Notes Recorded</h4>
                <p style="margin:0 0 14px; font-size:0.78rem; color:#64748B;">Document sprint retros, architecture reviews, and standups.</p>
                <button class="btn btn-primary btn-xs" id="btnEmptyCreateNote">+ Add Meeting Note</button>
              </div>
            `;
            const emptyBtn = container.querySelector('#btnEmptyCreateNote');
            if (emptyBtn) emptyBtn.addEventListener('click', () => switchTab('new'));
            return;
          }

          if (countBadge) countBadge.textContent = res.data.length;

          container.innerHTML = res.data.map(n => {
            const dateStr = n.createdAt ? new Date(n.createdAt).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Recent';
            const authorName = n.author ? n.author.name : 'Team Member';
            const space = n.spaceTag || 'Billing System Integration';

            return `
              <div class="note-item-card" style="background:#fff; border:1px solid #E2E8F0; border-radius:12px; padding:16px;">
                <div style="display:flex; align-items:flex-start; justify-content:space-between; margin-bottom:8px;">
                  <div>
                    <div style="display:flex; align-items:center; gap:8px;">
                      <strong style="font-size:0.95rem; color:#0F172A;">${escapeHtml(n.title)}</strong>
                      <span class="saas-meeting-tag-pill" style="font-size:0.7rem; padding:2px 8px;">${escapeHtml(n.category || 'Standup')}</span>
                      ${n.isPinned ? '<span style="font-size:0.72rem; color:#FA6400; font-weight:700;">📌 Pinned</span>' : ''}
                    </div>
                    <div style="font-size:0.74rem; color:#64748B; margin-top:3px;">
                      <span>📁 ${escapeHtml(space)}</span> &bull; <span>👤 ${escapeHtml(authorName)}</span> &bull; <span>🕒 ${dateStr}</span>
                    </div>
                  </div>
                  <div style="display:flex; gap:6px;">
                    <button class="btn btn-outline btn-xs btn-edit-note" data-note='${escapeHtml(JSON.stringify(n))}' style="padding:3px 8px; font-size:0.72rem;">Edit</button>
                    <button class="btn btn-outline btn-xs btn-delete-note" data-id="${n.id}" style="padding:3px 8px; font-size:0.72rem; color:#EF4444; border-color:#FCA5A5;">Delete</button>
                  </div>
                </div>

                <div style="font-size:0.8rem; color:#334155; line-height:1.5; white-space:pre-wrap; background:#F8FAFC; padding:10px 12px; border-radius:8px; border:1px solid #F1F5F9;">${escapeHtml(n.content || '')}</div>
              </div>
            `;
          }).join('');

          // Bind note actions
          container.querySelectorAll('.btn-edit-note').forEach(b => {
            b.addEventListener('click', () => {
              const n = JSON.parse(b.getAttribute('data-note'));
              document.getElementById('noteEditId').value = n.id;
              document.getElementById('noteInputTitle').value = n.title;
              document.getElementById('noteSelectCategory').value = n.category || 'Standup';
              document.getElementById('noteSelectProject').value = n.spaceTag || 'Billing System Integration';
              document.getElementById('noteInputContent').value = n.content || '';
              document.getElementById('noteCheckPinned').checked = Boolean(n.isPinned);
              document.getElementById('btnSubmitNote').textContent = 'Update Note \u2192';
              switchTab('new');
            });
          });

          container.querySelectorAll('.btn-delete-note').forEach(b => {
            b.addEventListener('click', async () => {
              const nid = b.getAttribute('data-id');
              if (!confirm('Are you sure you want to delete this meeting note?')) return;
              try {
                await window.WorkSphereAPI.meetings.deleteNote(nid);
                showToast('Note Deleted', 'Removed from PostgreSQL.');
                syncSaasMeetingNotes();
                loadSavedNotes();
              } catch (e) {
                showToast('Delete Failed', e.message);
              }
            });
          });
        } catch (err) {
          container.innerHTML = `<div style="text-align:center; padding:24px; color:#EF4444;">Error loading notes: ${escapeHtml(err.message)}</div>`;
        }
      }

      if (form) {
        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          const editId = document.getElementById('noteEditId').value;
          const title = document.getElementById('noteInputTitle').value.trim();
          const category = document.getElementById('noteSelectCategory').value;
          const spaceTag = document.getElementById('noteSelectProject').value || 'Billing System Integration';
          const content = document.getElementById('noteInputContent').value.trim();
          const isPinned = document.getElementById('noteCheckPinned').checked;

          if (!title || !content) {
            showToast('Validation Error', 'Please enter note title and content.');
            return;
          }

          const payload = { title, category, spaceTag, content, isPinned };
          const submitBtn = document.getElementById('btnSubmitNote');
          if (submitBtn) submitBtn.disabled = true;

          try {
            if (editId) {
              await window.WorkSphereAPI.meetings.updateNote(editId, payload);
              showToast('Note Updated! 📝', `"${title}" updated in PostgreSQL.`);
            } else {
              await window.WorkSphereAPI.meetings.createNote(payload);
              showToast('Note Created! 📝', `"${title}" saved to PostgreSQL.`);
            }
            closeModal();
            syncSaasMeetingNotes();
          } catch (err) {
            showToast('Note Save Error', err.message);
          } finally {
            if (submitBtn) submitBtn.disabled = false;
          }
        });
      }
    }

    // 4. Most Clients by Region Hub Controller
    function initSaasRegionalClientsHub() {
      const modal = document.getElementById('modalRegionalClients');
      const closeBtn = document.getElementById('closeRegionalClientsModal');
      const statsContainer = document.getElementById('regionalStatsPills');
      const breakdownContainer = document.getElementById('regionalBreakdownContainer');
      const btnToggleAdd = document.getElementById('btnToggleAddClientDrawer');
      const formAdd = document.getElementById('formAddRegionalClient');
      const btnCancelAdd = document.getElementById('btnCancelAddClient');

      function openModal() {
        if (modal) modal.classList.add('open');
        if (typeof syncSaasRegionalClients === 'function') syncSaasRegionalClients();
      }

      function closeModal() {
        if (modal) modal.classList.remove('open');
        if (formAdd) {
          formAdd.reset();
          formAdd.style.display = 'none';
        }
      }

      if (closeBtn) closeBtn.addEventListener('click', closeModal);
      if (modal) {
        modal.addEventListener('click', (e) => {
          if (e.target === modal) closeModal();
        });
      }

      // Triggers from Card 4
      const btnArrow = document.getElementById('btnClientsRegionArrow');
      if (btnArrow) {
        btnArrow.addEventListener('click', (e) => {
          e.preventDefault();
          openModal();
        });
      }

      const graphicWrap = document.getElementById('clientsRegionGraphicWrap');
      if (graphicWrap) {
        graphicWrap.addEventListener('click', (e) => {
          e.preventDefault();
          openModal();
        });
      }

      if (btnToggleAdd && formAdd) {
        btnToggleAdd.addEventListener('click', () => {
          const isHidden = formAdd.style.display === 'none' || !formAdd.style.display;
          formAdd.style.display = isHidden ? 'block' : 'none';
        });
      }

      if (btnCancelAdd && formAdd) {
        btnCancelAdd.addEventListener('click', () => {
          formAdd.style.display = 'none';
        });
      }

      syncSaasRegionalClients = async function() {
        if (!window.WorkSphereAPI) return;
        try {
          const res = await window.WorkSphereAPI.clients.getRegionalAnalytics();
          if (!res || !res.success || !res.data) return;
          const data = res.data;

          // 1. Update Card 4
          const flagEl = document.getElementById('clientsRegionTopFlag');
          const countEl = document.getElementById('clientsRegionTopCount');
          const nameEl = document.getElementById('clientsRegionTopName');
          const subEl = document.getElementById('clientsRegionSubtitle');
          const badgeEl = document.getElementById('clientsRegionFloatingBadge');

          if (data.totalClients > 0 && data.topRegion) {
            if (flagEl) flagEl.textContent = data.topRegion.flag || '🌐';
            if (countEl) countEl.textContent = data.topRegion.count;
            if (nameEl) nameEl.textContent = `${data.topRegion.region} (${data.topRegion.percentage}%)`;
            if (subEl) subEl.textContent = `${data.totalClients} global delivery footprints`;
            if (badgeEl) badgeEl.style.display = 'inline-flex';
          } else {
            if (flagEl) flagEl.textContent = '🌐';
            if (countEl) countEl.textContent = '0';
            if (nameEl) nameEl.textContent = 'No Client Footprint';
            if (subEl) subEl.textContent = 'No clients enrolled yet';
          }

          // Also update statTotalClients in the top stat bar
          const statTotalClients = document.getElementById('statTotalClients');
          if (statTotalClients) statTotalClients.textContent = data.totalClients;

          // 2. Render Modal Metrics
          if (statsContainer) {
            statsContainer.innerHTML = `
              <div style="background:#F8FAFC; border:1px solid #E2E8F0; border-radius:10px; padding:12px; text-align:center;">
                <span style="font-size:0.74rem; color:#64748B; font-weight:700;">TOTAL CLIENTS</span>
                <div style="font-size:1.4rem; font-weight:800; color:#0F172A; margin-top:2px;">${data.totalClients}</div>
              </div>
              <div style="background:#F8FAFC; border:1px solid #E2E8F0; border-radius:10px; padding:12px; text-align:center;">
                <span style="font-size:0.74rem; color:#64748B; font-weight:700;">ACTIVE REGIONS</span>
                <div style="font-size:1.4rem; font-weight:800; color:#10B981; margin-top:2px;">${data.regions ? data.regions.length : 0}</div>
              </div>
              <div style="background:#F8FAFC; border:1px solid #E2E8F0; border-radius:10px; padding:12px; text-align:center;">
                <span style="font-size:0.74rem; color:#64748B; font-weight:700;">TOP REGION</span>
                <div style="font-size:1.1rem; font-weight:800; color:#FA6400; margin-top:4px;">${data.topRegion ? `${data.topRegion.flag} ${data.topRegion.region}` : 'None'}</div>
              </div>
            `;
          }

          // 3. Render Regional Breakdown Rows
          if (breakdownContainer) {
            if (!data.regions || data.regions.length === 0) {
              breakdownContainer.innerHTML = `
                <div style="text-align:center; padding:24px; color:#64748B; background:#F8FAFC; border-radius:10px;">
                  No client accounts enrolled yet. Use the drawer below to add your first enterprise client.
                </div>
              `;
            } else {
              breakdownContainer.innerHTML = data.regions.map(r => {
                const clientsList = (r.clients || []).map(c => `<span style="font-size:0.72rem; background:#F1F5F9; color:#334155; padding:2px 8px; border-radius:6px; border:1px solid #E2E8F0;">${escapeHtml(c.name)}</span>`).join(' ');

                return `
                  <div class="region-item-row" style="background:#fff; border:1px solid #E2E8F0; border-radius:12px; padding:14px;">
                    <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:6px;">
                      <div style="display:flex; align-items:center; gap:8px;">
                        <span style="font-size:1.2rem;">${r.flag || '🌐'}</span>
                        <strong style="font-size:0.92rem; color:#0F172A;">${escapeHtml(r.region)}</strong>
                        <span style="font-size:0.75rem; color:#64748B;">(${r.count} client${r.count === 1 ? '' : 's'})</span>
                      </div>
                      <div style="text-align:right;">
                        <strong style="font-size:0.92rem; color:#10B981;">${r.percentage}%</strong>
                      </div>
                    </div>

                    <div class="region-progress-track" style="background:#E2E8F0; height:6px; border-radius:3px; overflow:hidden; margin-bottom:10px;">
                      <div class="region-progress-fill" style="width:${r.percentage}%; height:100%; background:#FA6400; border-radius:3px;"></div>
                    </div>

                    <div style="display:flex; flex-wrap:wrap; gap:6px;">
                      ${clientsList}
                    </div>
                  </div>
                `;
              }).join('');
            }
          }
        } catch (err) {
          console.warn('Sync regional clients notice:', err.message);
        }
      };

      if (formAdd) {
        formAdd.addEventListener('submit', async (e) => {
          e.preventDefault();
          const name = document.getElementById('clientInputName').value.trim();
          const company = document.getElementById('clientInputCompany').value.trim();
          const region = document.getElementById('clientSelectRegion').value;
          const dealValue = document.getElementById('clientInputDealValue').value.trim();
          const email = document.getElementById('clientInputEmail').value.trim();

          if (!name || !company || !region) {
            showToast('Validation Error', 'Please fill in client name, company, and region.');
            return;
          }

          const submitBtn = document.getElementById('btnSubmitAddClient');
          if (submitBtn) submitBtn.disabled = true;

          try {
            const res = await window.WorkSphereAPI.clients.create({
              name,
              company,
              region,
              dealValue: dealValue || '$250,000',
              email: email || undefined
            });

            if (res.success) {
              showToast('Client Enrolled! 🌐', `${name} (${region}) registered in PostgreSQL.`);
              formAdd.reset();
              formAdd.style.display = 'none';
              syncSaasRegionalClients();
            } else {
              showToast('Enrollment Failed', res.error?.message || 'Could not enroll client.');
            }
          } catch (err) {
            showToast('Error', err.message);
          } finally {
            if (submitBtn) submitBtn.disabled = false;
          }
        });
      }
    }

    // Initialize all 4 SaaS Hubs
    initSaasIntegrationsHub();
    initSaasSprintHub();
    initSaasMeetingNotesHub();
    initSaasRegionalClientsHub();

    // Full PostgreSQL Database Synchronization
    async function syncFullDashboardFromDatabase() {
      if (!window.WorkSphereAPI) return;
      try {
        // 1. Live Dashboard Stats from PostgreSQL
        const statsRes = await window.WorkSphereAPI.dashboard.getStats().catch(() => null);
        if (statsRes && statsRes.success && statsRes.data) {
          const d = statsRes.data;
          const statTotalProjects = document.getElementById('statTotalProjects');
          const statActiveProjects = document.getElementById('statActiveProjects');
          const statCompletedProjects = document.getElementById('statCompletedProjects');
          const statTotalClients = document.getElementById('statTotalClients');
          const statPendingTasks = document.getElementById('statPendingTasks');
          const sprintPointsCount = document.getElementById('sprintPointsCount');
          const gaugeSpeedVal = document.getElementById('gaugeSpeedVal');

          if (statTotalProjects) statTotalProjects.textContent = d.totalProjects;
          if (statActiveProjects) statActiveProjects.textContent = d.activeProjects;
          if (statCompletedProjects) statCompletedProjects.textContent = d.completedProjects || 4;
          if (statTotalClients) statTotalClients.textContent = d.totalClients;
          if (statPendingTasks) statPendingTasks.textContent = d.pendingTasks;
          if (sprintPointsCount) sprintPointsCount.textContent = d.sprintPoints || '127';
          if (gaugeSpeedVal) gaugeSpeedVal.textContent = d.velocityScore || '368';
        }

        // 1.b Sync Genuine Organization Members from PostgreSQL Database
        const dirRes = await window.WorkSphereAPI.users.getTeamDirectory().catch(() => null);
        if (dirRes && dirRes.success && Array.isArray(dirRes.data)) {
          const freshMembers = {};
          dirRes.data.forEach(u => {
            const cleanId = u.id ? u.id.replace('usr_', '') : 'yash';
            freshMembers[cleanId] = {
              id: cleanId,
              name: u.name,
              email: u.email,
              role: u.jobTitle || u.orgRole || u.role || 'Member',
              dept: u.department || 'Engineering',
              initials: u.initials || 'YP',
              avatarColor: u.avatarColor || '#FA6400',
              bio: u.bio || '',
              status: u.status || 'online'
            };
          });
          if (Object.keys(freshMembers).length > 0) {
            teamMembers = freshMembers;
            saveTeamMembers(teamMembers);
            renderSaasTeamLeaderboard();
            renderSaasProjectsTable(activeProjectFilter);
            if (typeof renderDirectoryTab === 'function') renderDirectoryTab();
            if (typeof populateAssigneeSelect === 'function') populateAssigneeSelect();
          }
        }

        // 2.b Live Meetings from PostgreSQL
        const meetRes = await window.WorkSphereAPI.meetings.getAll().catch(() => null);
        if (meetRes && meetRes.success && Array.isArray(meetRes.data) && meetRes.data.length > 0) {
          saasMeetings = meetRes.data;
          renderSaasMeetingCalendar();
        }

        // 2. Live Projects from PostgreSQL
        const projRes = await window.WorkSphereAPI.projects.getAll().catch(() => null);
        if (projRes && projRes.success && Array.isArray(projRes.data) && projRes.data.length > 0) {
          const seenNames = new Set();
          const uniqueProjects = [];
          for (const p of projRes.data) {
            const cleanName = (p.name || '').replace(/^\(Example\)\s*/i, '').trim();
            if (!cleanName || seenNames.has(cleanName.toLowerCase())) continue;
            seenNames.add(cleanName.toLowerCase());
            uniqueProjects.push({
              id: p.id,
              name: cleanName,
              key: p.key || 'PRJ',
              category: p.category || 'Software & DevOps',
              client: p.client ? (typeof p.client === 'string' ? p.client : p.client.name) : 'Enterprise',
              deadline: p.deadline ? (typeof p.deadline === 'string' ? p.deadline : new Date(p.deadline).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })) : 'Nov 20, 2026',
              status: p.status || 'active',
              color: p.color || '#FA6400',
              manager: p.manager,
              dealsValue: p.dealsValue || '$300,000'
            });
          }
          projects = uniqueProjects;
          saveProjects(projects);
          renderSaasProjectsTable('all');
        }

        // 3. Live Tasks from PostgreSQL
        const taskRes = await window.WorkSphereAPI.tasks.getAll().catch(() => null);
        if (taskRes && taskRes.success && Array.isArray(taskRes.data) && taskRes.data.length > 0) {
          tasks = taskRes.data.map(t => ({
            id: t.key || t.id,
            title: t.title,
            desc: t.description || '',
            assigneeId: t.assigneeId ? t.assigneeId.replace('usr_', '') : 'yash',
            assignedById: t.reporterId ? t.reporterId.replace('usr_', '') : 'yash',
            priority: t.priority || 'medium',
            status: t.status || 'todo',
            points: t.points || 5,
            project: t.project ? (typeof t.project === 'string' ? t.project : t.project.name) : 'Billing System Integration',
            dueDate: t.dueDate ? new Date(t.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'Oct 28',
            sprint: t.sprint ? (typeof t.sprint === 'string' ? t.sprint : t.sprint.name) : 'Sprint 42'
          }));
          saveTasks(tasks);
          renderSaasActionItems();
          if (typeof renderAssignedTasksTab === 'function') renderAssignedTasksTab();
          if (typeof renderDelegatedTasksTab === 'function') renderDelegatedTasksTab();
        }

        // 4. Live Activities Feed from PostgreSQL
        const actRes = await window.WorkSphereAPI.dashboard.getActivities().catch(() => null);
        if (actRes && actRes.success && Array.isArray(actRes.data) && actRes.data.length > 0) {
          const feed = document.getElementById('saasActivitiesFeed');
          if (feed) {
            feed.innerHTML = actRes.data.map(a => `
              <div class="saas-activity-item">
                <div class="saas-activity-icon-dot" style="background:${a.bg || '#EFF6FF'};">${a.icon || '⚡'}</div>
                <div class="saas-activity-content">
                  <span class="saas-activity-text"><strong>${escapeHtml(a.user ? a.user.name : 'Team Member')}</strong> ${escapeHtml(a.action)}</span>
                  <span class="saas-activity-time">${new Date(a.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
              </div>
            `).join('');
          }
        }

        // 5. Live Team Leaderboard from PostgreSQL
        const leadRes = await window.WorkSphereAPI.users.getLeaderboard().catch(() => null);
        if (leadRes && leadRes.success && Array.isArray(leadRes.data)) {
          const list = document.getElementById('saasTeamLeaderboardList');
          if (list) {
            if (leadRes.data.length === 0) {
              list.innerHTML = `
                <div style="text-align:center; padding:24px 16px;">
                  <div style="font-size:1.8rem; margin-bottom:8px;">👥</div>
                  <div style="font-weight:700; color:var(--saas-navy); font-size:0.95rem; margin-bottom:4px;">No team members yet</div>
                  <div style="font-size:0.82rem; color:var(--saas-text-muted); margin-bottom:12px;">Grow your workspace by inviting your colleagues.</div>
                  <button class="saas-filter-pill-btn" id="btnDashboardInviteEmpty" style="cursor:pointer; font-weight:700;">+ Invite Team Member</button>
                </div>
              `;
              const emptyBtn = list.querySelector('#btnDashboardInviteEmpty');
              if (emptyBtn) emptyBtn.addEventListener('click', () => openProfileModal(activeUserId || 'yash', 'directory'));
            } else {
              const blockedMembers = new Set([
                'elena', 'marcus', 'sarah', 'rohan', 'priya', 'alex', 'ananya',
                'dev_tester', 'superadmin', 'usr_superadmin', 'usr_elena', 'usr_marcus',
                'usr_sarah', 'usr_client', 'dev tester', 'shashank google',
                'rohan verma', 'priya sharma', 'ananya patel', 'alex rivera',
                'marcus brody', 'elena rostova', 'sarah lin', '230160223049 yash'
              ]);
              const filteredLead = leadRes.data.filter(m => {
                if (!m || !m.name) return false;
                const cleanName = m.name.toLowerCase().trim();
                const cleanId = (m.id || '').toLowerCase().trim();
                return !blockedMembers.has(cleanName) && !blockedMembers.has(cleanId);
              });
              let html = filteredLead.map(m => {
                const isCurrent = (m.id && m.id.includes(activeUserId)) || (m.name && m.name.toLowerCase().includes('yash'));
                return `
                  <div class="saas-team-member-item">
                    <div class="saas-team-member-left">
                      <div class="saas-member-avatar-wrap">
                        <div class="saas-member-avatar" style="background:${m.avatarColor || '#FA6400'};">${escapeHtml(m.initials || 'YP')}</div>
                        <span class="saas-member-online-dot"></span>
                      </div>
                      <div class="saas-member-meta">
                        <span class="saas-member-name">${escapeHtml(m.name)} ${isCurrent ? '<span style="font-size:0.65rem; color:var(--saas-primary); font-weight:800;">(YOU)</span>' : ''}</span>
                        <span class="saas-member-role-title">${escapeHtml(m.role || 'Organization Member')}</span>
                      </div>
                    </div>
                    <div class="saas-team-member-right">
                      <span class="saas-member-score-badge">${m.score || 0} pts</span>
                    </div>
                  </div>
                `;
              }).join('');

              if (leadRes.data.length === 1) {
                html += `
                  <div style="margin-top:12px; padding:12px 14px; border:1.5px dashed var(--border-light, #E2E8F0); border-radius:10px; text-align:center; background:rgba(0,0,0,0.01);">
                    <div style="font-size:0.8rem; color:var(--saas-text-muted); margin-bottom:6px;">You are the only member in this organization.</div>
                    <button class="saas-filter-pill-btn" id="btnDashboardInviteSingle" style="cursor:pointer; font-weight:700;">+ Invite Team Member</button>
                  </div>
                `;
              }

              list.innerHTML = html;
              const singleBtn = list.querySelector('#btnDashboardInviteSingle');
              if (singleBtn) singleBtn.addEventListener('click', () => openProfileModal(activeUserId || 'yash', 'directory'));
            }
          }
        }

        // 6. Live Integrations Sync from PostgreSQL
        if (typeof syncSaasIntegrations === 'function') {
          await syncSaasIntegrations().catch(() => {});
        }

        // 7. Live Active Sprint Sync from PostgreSQL
        if (typeof syncSaasActiveSprint === 'function') {
          await syncSaasActiveSprint().catch(() => {});
        }

        // 8. Live Meeting Notes from PostgreSQL
        if (typeof syncSaasMeetingNotes === 'function') {
          await syncSaasMeetingNotes().catch(() => {});
        }

        // 9. Live Regional Clients from PostgreSQL
        if (typeof syncSaasRegionalClients === 'function') {
          await syncSaasRegionalClients().catch(() => {});
        }
      } catch (err) {
        console.warn('Dashboard DB sync notice:', err.message);
      }
    }

    syncFullDashboardFromDatabase();

    // Top Navigation Pill switching
    const navPills = document.querySelectorAll('.saas-nav-pill-item');
    navPills.forEach(pill => {
      pill.addEventListener('click', (e) => {
        e.preventDefault();
        navPills.forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        const navTarget = pill.getAttribute('data-nav');
        if (navTarget === 'projects') {
          const el = document.getElementById('cardRecentProjects');
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else if (navTarget === 'tasks') {
          const el = document.getElementById('cardActionItems');
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else if (navTarget === 'clients') {
          if (window.WorkSphereAPI) {
            window.WorkSphereAPI.clients.getAll().then(res => {
              if (res.success && res.data) {
                const names = res.data.slice(0, 3).map(c => `${c.name} (${c.region})`).join(', ');
                showToast(`Enterprise Clients (${res.data.length}) 🌐`, names);
              }
            }).catch(() => {});
          }
          const el = document.getElementById('cardClientsCountry');
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else if (navTarget === 'reports') {
          showToast('Generating Sprint Report 📊', 'Streaming live sprint performance data from PostgreSQL...');
          if (window.WorkSphereAPI && window.WorkSphereAPI.reports) {
            window.WorkSphereAPI.reports.exportCSV().then(() => {
              showToast('Report Downloaded ✅', 'worksphere_sprint_report.csv generated successfully.');
            }).catch(err => {
              console.warn('CSV export error:', err);
            });
          }
          const el = document.getElementById('cardProjectAnalytics');
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else if (navTarget === 'settings') {
          openProfileModal(activeUserId, 'directory');
          showToast('Workspace Settings ⚙️', 'Managing team directory, user roles, and workspace profile.');
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      });
    });

    // Left Dock Buttons
    const dockBtns = document.querySelectorAll('.saas-dock-btn[data-nav]');
    dockBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        dockBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const navTarget = btn.getAttribute('data-nav');
        if (navTarget === 'projects') {
          const el = document.getElementById('cardRecentProjects');
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else if (navTarget === 'tasks') {
          const el = document.getElementById('cardActionItems');
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else if (navTarget === 'schedule') {
          const el = document.getElementById('cardMeetingCalendar');
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else if (navTarget === 'analytics') {
          const el = document.getElementById('cardProjectAnalytics');
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else if (navTarget === 'team') {
          openProfileModal(activeUserId, 'directory');
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      });
    });

    // Search input live filtering
    const searchInput = document.getElementById('saasDashboardSearch');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        const val = e.target.value;
        renderSaasProjectsTable(activeProjectFilter, val);
      });
    }

    // Project Filter Pills
    const filterBtns = document.querySelectorAll('.saas-filter-pill-btn[data-filter]');
    filterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const filter = btn.getAttribute('data-filter');
        renderSaasProjectsTable(filter, searchInput ? searchInput.value : '');
      });
    });

    // Chart Type Switcher Pills
    const chartTabBtns = document.querySelectorAll('.saas-chart-tab-btn[data-chart]');
    chartTabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        chartTabBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const cType = btn.getAttribute('data-chart') || 'bar';
        renderSaasAnalyticsChart(cType, saasCurrentChartPeriod);
      });
    });

    // Chart Period Selector
    const chartSelect = document.getElementById('chartPeriodSelect');
    const chartSubtitle = document.getElementById('chartCardSubtitle');
    if (chartSelect) {
      chartSelect.addEventListener('change', (e) => {
        const val = e.target.value;
        if (chartSubtitle) {
          const subtitles = {
            '7m': 'Delivery velocity throughput & deals velocity (Last 7 months)',
            'sprint': 'Sprint velocity throughput & iteration deals velocity (Sprint 38-44)',
            'weekly': 'Weekly throughput & rolling deals sprint metrics',
            'monthly': 'Monthly delivery velocity & rolling baseline targets'
          };
          chartSubtitle.textContent = subtitles[val] || 'Delivery velocity throughput & deals velocity';
        }
        saasSelectedDataIndex = 4;
        renderSaasAnalyticsChart(saasCurrentChartType, val);
      });
    }

    // Action Triggers (Note: #terracottaBtnNew is handled by initSaasSprintHub)

    const dockBtnCreate = document.getElementById('dockBtnCreate');
    if (dockBtnCreate) {
      dockBtnCreate.addEventListener('click', () => {
        openProfileModal(activeUserId, 'create');
      });
    }

    const btnQuickAddTask = document.getElementById('btnQuickAddTask');
    if (btnQuickAddTask) {
      btnQuickAddTask.addEventListener('click', () => {
        openProfileModal(activeUserId, 'create');
      });
    }

    const btnOpenTeamDirectory = document.getElementById('btnOpenTeamDirectory');
    if (btnOpenTeamDirectory) {
      btnOpenTeamDirectory.addEventListener('click', () => {
        openProfileModal(activeUserId, 'directory');
      });
    }

    // Schedule Meeting Modal Triggers
    const btnOpenSched = document.getElementById('btnOpenScheduleMeetingModal');
    if (btnOpenSched) {
      btnOpenSched.addEventListener('click', () => {
        openScheduleMeetingModal(saasSelectedCalendarDate);
      });
    }

    const btnCloseSched = document.getElementById('closeScheduleMeetingModal');
    if (btnCloseSched) btnCloseSched.addEventListener('click', closeScheduleMeetingModal);
    const btnCancelSched = document.getElementById('btnCancelScheduleMeeting');
    if (btnCancelSched) btnCancelSched.addEventListener('click', closeScheduleMeetingModal);

    const schedModal = document.getElementById('scheduleMeetingModal');
    if (schedModal) {
      schedModal.addEventListener('click', (e) => {
        if (e.target === schedModal) closeScheduleMeetingModal();
      });
    }

    // Schedule Meeting Form Submit Handler
    const formSched = document.getElementById('formScheduleMeeting');
    if (formSched) {
      formSched.addEventListener('submit', async (e) => {
        e.preventDefault();
        const title = document.getElementById('meetingInputTitle').value.trim();
        const projectId = document.getElementById('meetingSelectProject').value || null;
        const date = document.getElementById('meetingInputDate').value;
        const startTime = document.getElementById('meetingInputStartTime').value.trim();
        const endTime = document.getElementById('meetingInputEndTime').value.trim();
        const attendee = document.getElementById('meetingSelectAttendee').value;
        const roomUrl = document.getElementById('meetingInputRoomUrl').value.trim();

        if (!title || !date) {
          showToast('Validation Error', 'Please enter a title and date.');
          return;
        }

        const payload = {
          title,
          projectId,
          date: new Date(date).toISOString(),
          startTime: startTime || '10:00 AM',
          endTime: endTime || '11:00 AM',
          roomUrl: roomUrl || `https://meet.worksphere.io/guild-${Math.random().toString(36).substring(2, 8)}`,
          attendees: [attendee]
        };

        let createdMeeting = null;
        if (window.WorkSphereAPI && window.WorkSphereAPI.meetings) {
          try {
            const res = await window.WorkSphereAPI.meetings.create(payload);
            if (res && res.success && res.data) {
              createdMeeting = res.data;
            }
          } catch (err) {
            console.warn('Meeting API notice:', err.message);
          }
        }

        const curUser = getActiveUser() || teamMembers['yash'] || { name: 'Organizer', initials: 'WS', avatarColor: '#FA6400' };
        if (!createdMeeting) {
          createdMeeting = {
            id: 'meet-' + Date.now(),
            ...payload,
            project: projects.find(p => p.id === projectId),
            creator: { name: curUser.name, initials: curUser.initials, avatarColor: curUser.avatarColor }
          };
        }

        saasMeetings.push(createdMeeting);
        saasSelectedCalendarDate = date;
        closeScheduleMeetingModal();
        renderSaasMeetingCalendar();
        showToast('Meeting Scheduled 📅', `Assigned "${title}" for ${date} at ${startTime}.`);
        formSched.reset();
      });
    }

    // Video Conference Room Modal Controls
    const btnCloseRoom = document.getElementById('closeMeetingRoomModal');
    if (btnCloseRoom) btnCloseRoom.addEventListener('click', closeMeetingRoomModal);
    const btnLeaveRoom = document.getElementById('roomBtnLeaveCall');
    if (btnLeaveRoom) btnLeaveRoom.addEventListener('click', closeMeetingRoomModal);

    const roomModal = document.getElementById('meetingRoomModal');
    if (roomModal) {
      roomModal.addEventListener('click', (e) => {
        if (e.target === roomModal) closeMeetingRoomModal();
      });
    }

    const roomBtnMic = document.getElementById('roomBtnMic');
    if (roomBtnMic) {
      roomBtnMic.addEventListener('click', () => {
        roomBtnMic.classList.toggle('active-muted');
        const isMuted = roomBtnMic.classList.contains('active-muted');
        showToast(isMuted ? 'Microphone Muted 🔇' : 'Microphone Active 🎙️', isMuted ? 'Your audio is now muted.' : 'Attendees can hear you.');
      });
    }

    const roomBtnCamera = document.getElementById('roomBtnCamera');
    if (roomBtnCamera) {
      roomBtnCamera.addEventListener('click', () => {
        roomBtnCamera.classList.toggle('active-muted');
        const isOff = roomBtnCamera.classList.contains('active-muted');
        showToast(isOff ? 'Camera Turned Off 📷' : 'Camera Active 📹', isOff ? 'Avatar tile displayed to attendees.' : 'Broadcasting HD video feed.');
      });
    }

    const roomBtnShare = document.getElementById('roomBtnShare');
    if (roomBtnShare) {
      roomBtnShare.addEventListener('click', () => {
        showToast('Screen Sharing 🖥️', 'Broadcasting active desktop display to meeting participants.');
      });
    }

    const roomBtnCopy = document.getElementById('roomBtnCopyLink');
    if (roomBtnCopy) {
      roomBtnCopy.addEventListener('click', () => {
        navigator.clipboard?.writeText(window.location.origin + '/meet?room=guild-sync').catch(() => {});
        showToast('Link Copied 📋', 'Meeting invite link copied to clipboard.');
      });
    }

    // (Note: #btnAddNote is managed by initSaasMeetingNotesHub; #btnRefreshIntegrations is managed by initSaasIntegrationsHub)

    // Real-Time Notifications Hub
    const saasNotificationsBtn = document.getElementById('saasNotificationsBtn');
    if (saasNotificationsBtn) {
      saasNotificationsBtn.addEventListener('click', async () => {
        try {
          if (window.WorkSphereAPI) {
            const res = await window.WorkSphereAPI.notifications.getAll();
            if (res.success && res.data) {
              const count = res.data.unreadCount || (res.data.notifications ? res.data.notifications.length : 3);
              const notifs = res.data.notifications || [];
              const titles = notifs.slice(0, 2).map(n => n.title).join(' • ');
              showToast(`Notifications (${count} unread) 🔔`, titles || 'Sprint tasks and PR reviews updated.');
              await window.WorkSphereAPI.notifications.markAllRead();
              const badge = saasNotificationsBtn.querySelector('.saas-badge-dot');
              if (badge) badge.style.display = 'none';
              return;
            }
          }
        } catch (e) {
          console.warn('Notifications fetch notice:', e.message);
        }
        showToast('Notifications 🔔', 'All sprint notifications are up to date.');
      });
    }

    const saasSettingsBtn = document.getElementById('saasSettingsBtn');
    if (saasSettingsBtn) {
      saasSettingsBtn.addEventListener('click', () => {
        openProfileModal(activeUserId, 'directory');
        showToast('Workspace Settings ⚙️', 'Enterprise RBAC, API integrations & webhook tokens are operational.');
      });
    }

    const dockThemeToggle = document.getElementById('dockThemeToggle');
    if (dockThemeToggle) {
      dockThemeToggle.addEventListener('click', () => {
        const current = htmlRoot.getAttribute('data-theme');
        const target = current === 'dark' ? 'light' : 'dark';
        htmlRoot.setAttribute('data-theme', target);
        localStorage.setItem('ws-theme', target);
        showToast('Theme Changed', `Switched to ${target === 'dark' ? 'Dark Mode' : 'Light Mode'} appearance.`);
      });
    }

    const calendarDays = document.querySelectorAll('.saas-calendar-day-box');
    calendarDays.forEach(day => {
      day.addEventListener('click', () => {
        calendarDays.forEach(d => d.classList.remove('active'));
        day.classList.add('active');
        const dayNum = day.querySelector('.saas-day-num') ? day.querySelector('.saas-day-num').textContent : '';
        const dayName = day.querySelector('.saas-day-name') ? day.querySelector('.saas-day-name').textContent : '';
        showToast(`Schedule for ${dayName} ${dayNum}`, '2 sprint standups and 1 client review scheduled.');
      });
    });
  }

  // Hook into navbar update to sync user capsule & stats
  const origUpdateNavbarAuthUI = updateNavbarAuthUI;
  updateNavbarAuthUI = function() {
    if (typeof origUpdateNavbarAuthUI === 'function') origUpdateNavbarAuthUI();
    const user = getActiveUser();
    const cAvatar = document.getElementById('capsuleAvatar');
    const cName = document.getElementById('capsuleName');
    const cRole = document.getElementById('capsuleRole');
    if (user) {
      if (cAvatar) {
        cAvatar.textContent = user.initials;
        cAvatar.style.background = user.avatarColor || '#FA6400';
      }
      if (cName) cName.textContent = user.name;
      if (cRole) cRole.textContent = user.role;
    }
    updateSaasDashboardMetrics();
    renderSaasTeamLeaderboard();
  };

  // Run initialization
  initSaasDashboard();

});

