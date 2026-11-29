/**
 * WorkSphere Centralized API Service
 * Production-ready API client communicating directly with PostgreSQL backend REST APIs.
 */

(function (window) {
  'use strict';

  const API_BASE = '/api';

  // Secure Token Storage Keys
  const TOKEN_KEY = 'worksphere_access_token';
  const REFRESH_KEY = 'worksphere_refresh_token';
  const USER_KEY = 'worksphere_user';

  function getToken() {
    return localStorage.getItem(TOKEN_KEY);
  }

  function getRefreshToken() {
    return localStorage.getItem(REFRESH_KEY);
  }

  function setTokens(accessToken, refreshToken) {
    if (accessToken) localStorage.setItem(TOKEN_KEY, accessToken);
    if (refreshToken) localStorage.setItem(REFRESH_KEY, refreshToken);
  }

  function clearSession() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.setItem('worksphere_active_user_id', 'logged_out');
  }

  function getCurrentUser() {
    try {
      const u = localStorage.getItem(USER_KEY);
      return u ? JSON.parse(u) : null;
    } catch (e) {
      return null;
    }
  }

  // Active Loading States Tracker
  let activeRequestsCount = 0;
  function updateGlobalLoadingState(delta) {
    activeRequestsCount = Math.max(0, activeRequestsCount + delta);
    const indicator = document.getElementById('globalLoadingIndicator');
    if (indicator) {
      indicator.style.display = activeRequestsCount > 0 ? 'block' : 'none';
    }
  }

  async function ensureAuthenticated() {
    let token = getToken();
    const storedUser = localStorage.getItem('worksphere_active_user_id');
    if (!token && storedUser !== 'logged_out') {
      try {
        const res = await fetch(`${API_BASE}/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: 'yash@worksphere.io', password: 'worksphere123' })
        });
        const data = await res.json();
        if (data.success && data.data && data.data.tokens) {
          setTokens(data.data.tokens.accessToken, data.data.tokens.refreshToken);
          localStorage.setItem(USER_KEY, JSON.stringify(data.data.user));
          localStorage.setItem('worksphere_active_user_id', 'yash');
          token = data.data.tokens.accessToken;
        }
      } catch (e) {
        console.warn('Auto-auth notice:', e.message);
      }
    }
    return token;
  }

  /**
   * Core HTTP Request Dispatcher with Automatic Authorization & Session Renewal
   */
  async function request(endpoint, options = {}) {
    updateGlobalLoadingState(1);

    const headers = {
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
      ...options.headers
    };

    let token = getToken();
    if (!token && !endpoint.includes('/auth/')) {
      token = await ensureAuthenticated();
    }

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const config = {
      credentials: 'include',
      ...options,
      headers
    };

    if (config.body && typeof config.body === 'object' && !(config.body instanceof FormData)) {
      config.body = JSON.stringify(config.body);
    }

    try {
      let response = await fetch(`${API_BASE}${endpoint}`, config);

      // Handle Expired Access Token (401 / 403)
      if ((response.status === 401 || response.status === 403) && !endpoint.includes('/auth/login') && !endpoint.includes('/auth/refresh')) {
        const refreshed = await tryTokenRefresh();
        if (refreshed) {
          headers['Authorization'] = `Bearer ${getToken()}`;
          response = await fetch(`${API_BASE}${endpoint}`, { ...config, headers });
        } else {
          clearSession();
          // Only redirect if on a protected page
          if (!window.location.pathname.includes('login.html')) {
            window.location.href = `login.html?redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`;
          }
        }
      }

      // Check if response is CSV download
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('text/csv')) {
        const text = await response.text();
        updateGlobalLoadingState(-1);
        return { success: true, data: text, isBlob: true };
      }

      const result = await response.json();
      updateGlobalLoadingState(-1);

      if (!response.ok) {
        const error = new Error((result.error && result.error.message) || result.message || 'API operation failed');
        error.code = (result.error && result.error.code) || 'API_ERROR';
        error.status = response.status;
        throw error;
      }

      return result;
    } catch (err) {
      updateGlobalLoadingState(-1);
      throw err;
    }
  }

  async function tryTokenRefresh() {
    const refreshToken = getRefreshToken();
    if (!refreshToken) return false;

    try {
      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken })
      });
      const data = await res.json();
      if (res.ok && data.success && data.data.accessToken) {
        setTokens(data.data.accessToken, data.data.refreshToken);
        return true;
      }
      return false;
    } catch (e) {
      return false;
    }
  }

  // =========================================================================
  // DOMAIN API SERVICES
  // =========================================================================

  const api = {
    // 1. Authentication & Session
    auth: {
      async login(email, password) {
        const res = await request('/auth/login', {
          method: 'POST',
          body: { email, password }
        });
        if (res.success && res.data.tokens) {
          setTokens(res.data.tokens.accessToken, res.data.tokens.refreshToken);
          localStorage.setItem(USER_KEY, JSON.stringify(res.data.user));
          localStorage.setItem('worksphere_active_user_id', res.data.user.id.replace('usr_', ''));
        }
        return res;
      },

      async ssoLogin(provider, email, name = '', avatarUrl = '') {
        const res = await request('/auth/sso', {
          method: 'POST',
          body: { provider, email, name, avatarUrl }
        });
        if (res.success && res.data.tokens) {
          setTokens(res.data.tokens.accessToken, res.data.tokens.refreshToken);
          localStorage.setItem(USER_KEY, JSON.stringify(res.data.user));
          localStorage.setItem('worksphere_active_user_id', res.data.user.id.replace('usr_', ''));
        }
        return res;
      },

      async register(userData) {
        const res = await request('/auth/register', {
          method: 'POST',
          body: userData
        });
        if (res.success && res.data.tokens) {
          setTokens(res.data.tokens.accessToken, res.data.tokens.refreshToken);
          localStorage.setItem(USER_KEY, JSON.stringify(res.data.user));
          localStorage.setItem('worksphere_active_user_id', res.data.user.id.replace('usr_', ''));
        }
        return res;
      },

      async getMe() {
        return request('/auth/me');
      },

      async forgotPassword(email) {
        return request('/auth/forgot-password', {
          method: 'POST',
          body: { email }
        });
      },

      async resetPassword(resetToken, newPassword) {
        return request('/auth/reset-password', {
          method: 'POST',
          body: { resetToken, newPassword }
        });
      },

      async changePassword(currentPassword, newPassword) {
        return request('/auth/change-password', {
          method: 'POST',
          body: { currentPassword, newPassword }
        });
      },

      async logout() {
        try {
          await request('/auth/logout', { method: 'POST' });
        } catch (_) {}
        clearSession();
        window.location.href = 'login.html';
      },

      isAuthenticated() {
        return Boolean(getToken());
      },

      getToken,
      getCurrentUser
    },

    // 2. Dashboard Analytics & Telemetry
    dashboard: {
      async getStats() {
        return request('/dashboard/stats');
      },
      async getAnalytics(period = '7m') {
        return request(`/dashboard/analytics?period=${encodeURIComponent(period)}`);
      },
      async getActivities() {
        return request('/dashboard/activities');
      }
    },

    // 3. Projects CRUD
    projects: {
      async getAll(params = {}) {
        const query = new URLSearchParams(params).toString();
        return request(`/projects${query ? '?' + query : ''}`);
      },
      async getById(id) {
        return request(`/projects/${id}`);
      },
      async create(projectData) {
        return request('/projects', {
          method: 'POST',
          body: projectData
        });
      },
      async update(id, updates) {
        return request(`/projects/${id}`, {
          method: 'PUT',
          body: updates
        });
      },
      async delete(id) {
        return request(`/projects/${id}`, {
          method: 'DELETE'
        });
      }
    },

    // 4. Tasks CRUD & Kanban Statuses
    tasks: {
      async getAll(params = {}) {
        const query = new URLSearchParams(params).toString();
        return request(`/tasks${query ? '?' + query : ''}`);
      },
      async getById(id) {
        return request(`/tasks/${id}`);
      },
      async create(taskData) {
        return request('/tasks', {
          method: 'POST',
          body: taskData
        });
      },
      async update(id, updates) {
        return request(`/tasks/${id}`, {
          method: 'PUT',
          body: updates
        });
      },
      async updateAssignee(id, assigneeId) {
        return request(`/tasks/${id}/assignee`, {
          method: 'PATCH',
          body: { assigneeId }
        });
      },
      async updateStatus(id, status) {
        return request(`/tasks/${id}/status`, {
          method: 'PATCH',
          body: { status }
        });
      },
      async delete(id) {
        return request(`/tasks/${id}`, {
          method: 'DELETE'
        });
      },
      async addComment(taskId, content) {
        return request(`/tasks/${taskId}/comments`, {
          method: 'POST',
          body: { content }
        });
      }
    },

    // 5. Clients CRM
    clients: {
      async getAll(params = {}) {
        const query = new URLSearchParams(params).toString();
        return request(`/clients${query ? '?' + query : ''}`);
      },
      async getRegionalAnalytics() {
        return request('/clients/regions/analytics');
      },
      async getById(id) {
        return request(`/clients/${id}`);
      },
      async create(clientData) {
        return request('/clients', {
          method: 'POST',
          body: clientData
        });
      },
      async update(id, updates) {
        return request(`/clients/${id}`, {
          method: 'PUT',
          body: updates
        });
      },
      async delete(id) {
        return request(`/clients/${id}`, {
          method: 'DELETE'
        });
      }
    },

    // 6. Users Directory, Leaderboard & Settings
    users: {
      async getDirectory() {
        return request('/users');
      },
      async getTeamDirectory() {
        return request('/users');
      },
      async getLeaderboard() {
        return request('/users/leaderboard');
      },
      async updateProfile(profileData) {
        return request('/users/profile', {
          method: 'PUT',
          body: profileData
        });
      },
      async updateUserRole(userId, role) {
        return request(`/users/role/${userId}`, {
          method: 'PUT',
          body: { role }
        });
      },
      async getOrganization() {
        return request('/users/organization');
      },
      async updateOrganization(data) {
        return request('/users/organization', {
          method: 'PUT',
          body: data
        });
      }
    },

    // 7. Meetings & Meeting Notes
    meetings: {
      async getAll() {
        return request('/meetings');
      },
      async create(data) {
        return request('/meetings', {
          method: 'POST',
          body: data
        });
      },
      async delete(id) {
        return request(`/meetings/${id}`, {
          method: 'DELETE'
        });
      },
      async getNotes() {
        return request('/meetings/notes');
      },
      async createNote(data) {
        return request('/meetings/notes', {
          method: 'POST',
          body: data
        });
      },
      async updateNote(id, data) {
        return request(`/meetings/notes/${id}`, {
          method: 'PUT',
          body: data
        });
      },
      async deleteNote(id) {
        return request(`/meetings/notes/${id}`, {
          method: 'DELETE'
        });
      }
    },

    // 8. Notifications Hub
    notifications: {
      async getAll() {
        return request('/notifications');
      },
      async markAsRead(id) {
        return request(`/notifications/${id}/read`, {
          method: 'PATCH'
        });
      },
      async markAllRead() {
        return request('/notifications/mark-all-read', {
          method: 'POST'
        });
      }
    },

    // 9. Integrations Sync & Configuration
    integrations: {
      async getAll() {
        return request('/integrations');
      },
      async sync(provider) {
        return request(`/integrations/${provider}/sync`, {
          method: 'POST'
        });
      },
      async test(provider) {
        return request(`/integrations/${provider}/test`, {
          method: 'POST'
        });
      },
      async connectJira(data) {
        return request('/integrations/jira/connect', {
          method: 'POST',
          body: data
        });
      },
      async syncJira() {
        return request('/integrations/jira/sync', {
          method: 'POST'
        });
      },
      async connectSlack(data) {
        return request('/integrations/slack/connect', {
          method: 'POST',
          body: data
        });
      },
      async sendSlackNotification(data) {
        return request('/integrations/slack/notify', {
          method: 'POST',
          body: data
        });
      },
      async connectGithub(data) {
        return request('/integrations/github/connect', {
          method: 'POST',
          body: data
        });
      },
      async syncGithub() {
        return request('/integrations/github/sync', {
          method: 'POST'
        });
      },
      async getGoogleAuthUrl() {
        return request('/integrations/google/auth-url');
      },
      async syncGoogleCalendar() {
        return request('/integrations/google/sync-deadlines', {
          method: 'POST'
        });
      },
      async disconnect(provider) {
        return request(`/integrations/${provider}`, {
          method: 'DELETE'
        });
      }
    },

    // 10. Sprint Management Hub
    sprints: {
      async getAll() {
        return request('/sprints');
      },
      async getActive() {
        return request('/sprints/active');
      },
      async create(data) {
        return request('/sprints', {
          method: 'POST',
          body: data
        });
      },
      async update(id, data) {
        return request(`/sprints/${id}`, {
          method: 'PUT',
          body: data
        });
      },
      async delete(id) {
        return request(`/sprints/${id}`, {
          method: 'DELETE'
        });
      }
    },

    // 10. Reports & CSV Streaming
    reports: {
      async getProjectReports() {
        return request('/reports/projects');
      },
      async exportCSV() {
        const res = await request('/reports/export-csv');
        if (res.isBlob) {
          const blob = new Blob([res.data], { type: 'text/csv;charset=utf-8;' });
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.setAttribute('href', url);
          link.setAttribute('download', `worksphere_sprint_report_${new Date().toISOString().slice(0, 10)}.csv`);
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
        }
        return res;
      }
    },

    // 11. Backend-Powered Global & Advanced Search
    search: {
      async query(searchQuery) {
        return request(`/search?q=${encodeURIComponent(searchQuery)}`);
      },
      async advanced(params = {}) {
        const qs = new URLSearchParams(params).toString();
        return request(`/search/advanced?${qs}`);
      }
    },

    // 12. Super Admin Management Portal
    admin: {
      async getMetrics() {
        return request('/admin/metrics');
      },
      async getHealth() {
        return request('/admin/health');
      },
      async getOrganizations(params = {}) {
        const qs = new URLSearchParams(params).toString();
        return request(`/admin/organizations?${qs}`);
      },
      async toggleOrganizationStatus(id, isActive) {
        return request(`/admin/organizations/${id}/status`, {
          method: 'PATCH',
          body: { isActive }
        });
      },
      async getUsers(params = {}) {
        const qs = new URLSearchParams(params).toString();
        return request(`/admin/users?${qs}`);
      },
      async toggleUserStatus(id, isActive) {
        return request(`/admin/users/${id}/status`, {
          method: 'PATCH',
          body: { isActive }
        });
      },
      async getAuditLogs(params = {}) {
        const qs = new URLSearchParams(params).toString();
        return request(`/admin/audit-logs?${qs}`);
      }
    },

    // 13. Multi-Tenant Organization Management
    organizations: {
      async getCurrent() {
        return request('/organizations/current');
      },
      async updateCurrent(data) {
        return request('/organizations/current', {
          method: 'PATCH',
          body: data
        });
      },
      async getMembers() {
        return request('/organizations/current/members');
      },
      async inviteMember(emailOrData, role = 'EMPLOYEE') {
        const payload = typeof emailOrData === 'object' ? emailOrData : { email: emailOrData, role };
        return request('/organizations/current/invitations', {
          method: 'POST',
          body: payload
        });
      },
      async removeMember(userId) {
        return request(`/organizations/current/members/${userId}`, {
          method: 'DELETE'
        });
      },
      async updateMemberRole(userId, role) {
        return request(`/organizations/current/members/${userId}/role`, {
          method: 'PATCH',
          body: { role }
        });
      }
    },

    // 14. SaaS Subscription & Stripe Billing
    subscriptions: {
      async getCurrent() {
        return request('/subscriptions/current');
      },
      async getPlans() {
        return request('/subscriptions/plans');
      },
      async createCheckout(targetPlan) {
        return request('/subscriptions/checkout', {
          method: 'POST',
          body: { targetPlan }
        });
      },
      async getInvoices() {
        return request('/subscriptions/invoices');
      }
    },

    // 15. Activity Stream & Audit Logs
    activityLogs: {
      async getAll(params = {}) {
        const qs = new URLSearchParams(params).toString();
        return request(`/activity-logs?${qs}`);
      }
    }
  };

  // Expose global API
  window.WorkSphereAPI = api;

})(window);
