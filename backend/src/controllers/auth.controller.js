const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../config/prisma');
const config = require('../config');

/**
 * Generate Access and Refresh JWT Tokens
 */
function generateTokens(payload, isPersistent = true) {
  const accessToken = jwt.sign(payload, config.jwt.accessSecret, {
    expiresIn: config.jwt.accessExpiry || '15m',
    jwtid: crypto.randomUUID()
  });
  const refreshToken = jwt.sign(payload, config.jwt.refreshSecret, {
    expiresIn: isPersistent ? '30d' : (config.jwt.refreshExpiry || '7d'),
    jwtid: crypto.randomUUID()
  });
  return { accessToken, refreshToken };
}

/**
 * Set Secure HTTP-only Authentication Cookies
 */
function setAuthCookies(res, tokens, isPersistent = true) {
  const isProd = config.nodeEnv === 'production';

  // Access Token Cookie (15 min)
  res.cookie('accessToken', tokens.accessToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    maxAge: 15 * 60 * 1000,
    path: '/'
  });

  // Refresh Token Cookie
  const refreshCookieOptions = {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/'
  };

  if (isPersistent) {
    refreshCookieOptions.maxAge = 30 * 24 * 60 * 60 * 1000; // 30 days persistent
  }

  res.cookie('refreshToken', tokens.refreshToken, refreshCookieOptions);
}

/**
 * Clear Authentication Cookies on Logout
 */
function clearAuthCookies(res) {
  const isProd = config.nodeEnv === 'production';
  res.clearCookie('accessToken', { httpOnly: true, secure: isProd, sameSite: 'lax', path: '/' });
  res.clearCookie('refreshToken', { httpOnly: true, secure: isProd, sameSite: 'lax', path: '/' });
}

/**
 * Store Refresh Token in Database
 */
async function storeRefreshToken(userId, token, req, isPersistent = true) {
  try {
    const expiresAt = new Date(Date.now() + (isPersistent ? 30 * 24 * 60 * 60 * 1000 : 7 * 24 * 60 * 60 * 1000));
    const userAgent = req.headers['user-agent'] || null;
    const ipAddress = req.ip || req.connection?.remoteAddress || null;

    await prisma.refreshToken.create({
      data: {
        token,
        userId,
        userAgent,
        ipAddress,
        isPersistent,
        expiresAt
      }
    });
  } catch (err) {
    console.warn('Refresh token persistence warning:', err.message);
  }
}

/**
 * 1. Register User & Organization
 */
async function register(req, res, next) {
  try {
    const { name, email, password, confirmPassword, jobTitle, department, organizationName, invitationToken } = req.body;

    const cleanEmail = email.toLowerCase().trim();

    // Check if email already registered
    const existingUser = await prisma.user.findUnique({
      where: { email: cleanEmail }
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        error: { code: 'USER_EXISTS', message: 'An account with this email address already exists. Please sign in.' }
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const initials = name.trim().split(' ').map(n => n.charAt(0).toUpperCase()).join('').slice(0, 2) || 'WS';

    let org;
    let assignedRole = 'EMPLOYEE';

    // 1. Check invitation token if present
    if (invitationToken) {
      const invitation = await prisma.invitation.findUnique({
        where: { token: invitationToken },
        include: { organization: true }
      });

      if (invitation && invitation.status === 'pending' && new Date() < new Date(invitation.expiresAt)) {
        org = invitation.organization;
        assignedRole = invitation.role;

        await prisma.invitation.update({
          where: { id: invitation.id },
          data: { status: 'accepted' }
        });
      }
    }

    // 2. Organization tenant logic
    if (!org) {
      const isNewTenant = Boolean(organizationName && organizationName.trim() && organizationName.trim() !== 'WorkSphere Engineering Guild');

      if (isNewTenant) {
        const baseSlug = organizationName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
        const uniqueSlug = `${baseSlug}-${Date.now().toString(36)}`;
        org = await prisma.organization.create({
          data: {
            name: organizationName.trim(),
            slug: uniqueSlug,
            plan: 'ENTERPRISE'
          }
        });
        assignedRole = 'ORGANIZATION_OWNER';
      } else {
        org = await prisma.organization.findFirst({
          where: { slug: 'worksphere-guild' }
        });

        if (!org) {
          org = await prisma.organization.create({
            data: {
              name: 'WorkSphere Engineering Guild',
              slug: 'worksphere-guild',
              plan: 'ENTERPRISE'
            }
          });
        }
      }
    }

    // 3. Create User in PostgreSQL
    const user = await prisma.user.create({
      data: {
        email: cleanEmail,
        passwordHash,
        name: name.trim(),
        initials,
        jobTitle: jobTitle || (assignedRole === 'ORGANIZATION_OWNER' ? 'Founder & CEO' : 'Software Engineer'),
        department: department || 'Engineering',
        role: assignedRole,
        isEmailVerified: false,
        organizations: {
          create: {
            organizationId: org.id,
            role: assignedRole
          }
        }
      }
    });

    // 4. Create Email Verification Token
    const verifyToken = crypto.randomBytes(32).toString('hex');
    await prisma.emailVerificationToken.create({
      data: {
        token: verifyToken,
        email: cleanEmail,
        userId: user.id,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours
      }
    });

    // 5. Generate Tokens & Set Cookies
    const tokenPayload = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      organizationId: org.id
    };

    const tokens = generateTokens(tokenPayload, true);
    await storeRefreshToken(user.id, tokens.refreshToken, req, true);
    setAuthCookies(res, tokens, true);

    // 6. Log Activity
    await prisma.activityLog.create({
      data: {
        icon: '👋',
        bg: '#EFF6FF',
        action: `registered on WorkSphere as ${user.jobTitle}`,
        entityType: 'auth',
        userId: user.id,
        organizationId: org.id
      }
    });

    return res.status(201).json({
      success: true,
      data: {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          initials: user.initials,
          avatarColor: user.avatarColor,
          jobTitle: user.jobTitle,
          isEmailVerified: user.isEmailVerified,
          organizationId: org.id,
          organizationName: org.name
        },
        tokens,
        emailVerification: {
          token: verifyToken,
          expiresIn: '24h',
          message: 'Verification token generated. Please verify your email.'
        }
      },
      message: 'Account created successfully! Welcome to WorkSphere.'
    });
  } catch (error) {
    next(error);
  }
}

/**
 * 2. Login with Email & Password
 */
async function login(req, res, next) {
  try {
    const { email, password, rememberMe = false } = req.body;

    const cleanEmail = email.toLowerCase().trim();
    const user = await prisma.user.findUnique({
      where: { email: cleanEmail },
      include: {
        organizations: {
          include: { organization: true }
        }
      }
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        error: { code: 'INVALID_CREDENTIALS', message: 'No account found with this email address.' }
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        error: { code: 'ACCOUNT_SUSPENDED', message: 'Your account has been deactivated. Please contact your workspace administrator.' }
      });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        error: { code: 'INVALID_CREDENTIALS', message: 'Incorrect password. Please verify and try again.' }
      });
    }

    const primaryOrg = user.organizations[0]?.organization || { id: 'default', name: 'WorkSphere' };

    const tokenPayload = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      organizationId: primaryOrg.id
    };

    const isPersistent = Boolean(rememberMe);
    const tokens = generateTokens(tokenPayload, isPersistent);
    await storeRefreshToken(user.id, tokens.refreshToken, req, isPersistent);
    setAuthCookies(res, tokens, isPersistent);

    return res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          initials: user.initials,
          avatarColor: user.avatarColor,
          jobTitle: user.jobTitle,
          isEmailVerified: user.isEmailVerified,
          organizationId: primaryOrg.id,
          organizationName: primaryOrg.name
        },
        tokens
      },
      message: `Welcome back, ${user.name}!`
    });
  } catch (error) {
    next(error);
  }
}

/**
 * 3. Logout & Invalidate Session
 */
async function logout(req, res, next) {
  try {
    const refreshToken = req.cookies?.refreshToken || req.body?.refreshToken;

    if (refreshToken) {
      await prisma.refreshToken.updateMany({
        where: { token: refreshToken, revokedAt: null },
        data: { revokedAt: new Date() }
      }).catch(() => {});
    }

    clearAuthCookies(res);

    return res.json({
      success: true,
      message: 'You have been successfully logged out.'
    });
  } catch (error) {
    next(error);
  }
}

/**
 * 4. Refresh Access Token
 */
async function refreshToken(req, res, next) {
  try {
    const token = req.body?.refreshToken || req.cookies?.refreshToken;

    if (!token) {
      return res.status(400).json({
        success: false,
        error: { code: 'TOKEN_REQUIRED', message: 'Refresh token is required.' }
      });
    }

    // Verify token expiration and revocation in database
    const dbToken = await prisma.refreshToken.findUnique({
      where: { token }
    });

    if (!dbToken || dbToken.revokedAt || new Date() > new Date(dbToken.expiresAt)) {
      clearAuthCookies(res);
      return res.status(403).json({
        success: false,
        error: { code: 'INVALID_REFRESH_TOKEN', message: 'Refresh token is invalid, revoked, or expired.' }
      });
    }

    jwt.verify(token, config.jwt.refreshSecret, async (err, decoded) => {
      if (err) {
        clearAuthCookies(res);
        return res.status(403).json({
          success: false,
          error: { code: 'INVALID_REFRESH_TOKEN', message: 'Refresh token signature verification failed.' }
        });
      }

      const user = await prisma.user.findUnique({
        where: { id: decoded.id },
        include: {
          organizations: {
            include: { organization: true }
          }
        }
      });

      if (!user || !user.isActive) {
        clearAuthCookies(res);
        return res.status(404).json({
          success: false,
          error: { code: 'USER_NOT_FOUND', message: 'User account not found or deactivated.' }
        });
      }

      const primaryOrg = user.organizations[0]?.organization || { id: 'default' };

      const tokenPayload = {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        organizationId: primaryOrg.id
      };

      const tokens = generateTokens(tokenPayload, dbToken.isPersistent);
      await storeRefreshToken(user.id, tokens.refreshToken, req, dbToken.isPersistent);
      setAuthCookies(res, tokens, dbToken.isPersistent);

      return res.json({
        success: true,
        data: tokens,
        message: 'Tokens renewed successfully.'
      });
    });
  } catch (error) {
    next(error);
  }
}

/**
 * 5. Get Current Authenticated User Profile
 */
async function getMe(req, res, next) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        initials: true,
        avatarColor: true,
        avatarUrl: true,
        jobTitle: true,
        department: true,
        bio: true,
        status: true,
        timezone: true,
        isEmailVerified: true,
        createdAt: true,
        organizations: {
          select: {
            role: true,
            organization: {
              select: { id: true, name: true, slug: true, plan: true }
            }
          }
        }
      }
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        error: { code: 'USER_NOT_FOUND', message: 'User profile not found.' }
      });
    }

    return res.json({
      success: true,
      data: user
    });
  } catch (error) {
    next(error);
  }
}

/**
 * 6. Change Password
 */
async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await prisma.user.findUnique({
      where: { id: req.user.id }
    });

    const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        error: { code: 'INCORRECT_PASSWORD', message: 'Current password does not match.' }
      });
    }

    const newHash = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: req.user.id },
      data: { passwordHash: newHash }
    });

    return res.json({
      success: true,
      message: 'Password updated successfully.'
    });
  } catch (error) {
    next(error);
  }
}

/**
 * 7. Forgot Password - Dispatches reset token
 */
async function forgotPassword(req, res, next) {
  try {
    const { email } = req.body;
    const cleanEmail = email.toLowerCase().trim();

    const user = await prisma.user.findUnique({
      where: { email: cleanEmail }
    });

    let resetToken = null;

    if (user) {
      // Invalidate existing unused tokens for this user
      await prisma.passwordResetToken.updateMany({
        where: { userId: user.id, usedAt: null },
        data: { usedAt: new Date() }
      });

      resetToken = crypto.randomBytes(32).toString('hex');
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

      await prisma.passwordResetToken.create({
        data: {
          token: resetToken,
          userId: user.id,
          expiresAt
        }
      });
    }

    // Generic safe response to prevent email enumeration
    return res.json({
      success: true,
      message: 'If an account exists with this email address, password reset instructions have been dispatched.',
      resetToken: config.nodeEnv === 'development' ? resetToken : undefined
    });
  } catch (error) {
    next(error);
  }
}

/**
 * 8. Reset Password with Single-Use Token
 */
async function resetPassword(req, res, next) {
  try {
    const { token, newPassword } = req.body;

    if (!token || !newPassword) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Token and new password are required.' }
      });
    }

    const resetRecord = await prisma.passwordResetToken.findUnique({
      where: { token }
    });

    if (!resetRecord || resetRecord.usedAt || new Date() > new Date(resetRecord.expiresAt)) {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_OR_EXPIRED_TOKEN', message: 'Password reset token is invalid or has expired. Please request a new link.' }
      });
    }

    const newHash = await bcrypt.hash(newPassword, 10);

    // Update password
    await prisma.user.update({
      where: { id: resetRecord.userId },
      data: { passwordHash: newHash }
    });

    // Invalidate reset token
    await prisma.passwordResetToken.update({
      where: { id: resetRecord.id },
      data: { usedAt: new Date() }
    });

    // Revoke all existing sessions for this user for security
    await prisma.refreshToken.updateMany({
      where: { userId: resetRecord.userId, revokedAt: null },
      data: { revokedAt: new Date() }
    });

    return res.json({
      success: true,
      message: 'Password has been successfully updated. You can now sign in with your new password.'
    });
  } catch (error) {
    next(error);
  }
}

/**
 * 9. Verify Email Token
 */
async function verifyEmail(req, res, next) {
  try {
    const token = req.query.token || req.body.token;

    if (!token) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Verification token is required.' }
      });
    }

    const verifyRecord = await prisma.emailVerificationToken.findUnique({
      where: { token }
    });

    if (!verifyRecord || verifyRecord.usedAt || new Date() > new Date(verifyRecord.expiresAt)) {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_OR_EXPIRED_TOKEN', message: 'Email verification token is invalid or has expired.' }
      });
    }

    await prisma.user.update({
      where: { id: verifyRecord.userId },
      data: { isEmailVerified: true }
    });

    await prisma.emailVerificationToken.update({
      where: { id: verifyRecord.id },
      data: { usedAt: new Date() }
    });

    if (req.method === 'GET') {
      return res.redirect('/index.html?verified=true');
    }

    return res.json({
      success: true,
      message: 'Email address has been successfully verified!'
    });
  } catch (error) {
    next(error);
  }
}

/**
 * 10. Check OAuth Providers Status
 */
async function getProviders(req, res, next) {
  try {
    return res.json({
      success: true,
      data: {
        github: Boolean(config.oauth.github.clientId && config.oauth.github.clientSecret),
        google: Boolean(config.oauth.google.clientId && config.oauth.google.clientSecret),
        microsoft: Boolean(config.oauth.microsoft.clientId && config.oauth.microsoft.clientSecret),
        slack: Boolean(config.oauth.slack.clientId && config.oauth.slack.clientSecret)
      }
    });
  } catch (error) {
    next(error);
  }
}

/**
 * 11. Get Authenticated Organization Members for Display
 */
async function getOrganizationMembers(req, res, next) {
  try {
    const members = await prisma.user.findMany({
      where: {
        isActive: true,
        role: { not: 'SUPER_ADMIN' }
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        jobTitle: true,
        initials: true,
        avatarColor: true,
        avatarUrl: true
      },
      take: 4,
      orderBy: { createdAt: 'asc' }
    });

    return res.json({
      success: true,
      data: members
    });
  } catch (error) {
    next(error);
  }
}

/**
 * 12. GitHub OAuth Flow
 */
async function githubAuth(req, res, next) {
  try {
    const { clientId, callbackUrl } = config.oauth.github;

    if (!clientId || !config.oauth.github.clientSecret) {
      return res.redirect('/login.html?error=github_not_configured');
    }

    const state = crypto.randomBytes(16).toString('hex');
    res.cookie('oauth_state_github', state, {
      httpOnly: true,
      secure: config.nodeEnv === 'production',
      sameSite: 'lax',
      maxAge: 10 * 60 * 1000 // 10 minutes
    });

    const targetUrl = `https://github.com/login/oauth/authorize?client_id=${clientId}&redirect_uri=${encodeURIComponent(callbackUrl)}&scope=read:user,user:email&state=${state}`;
    return res.redirect(targetUrl);
  } catch (error) {
    next(error);
  }
}

async function githubCallback(req, res, next) {
  try {
    const { code, state, error, error_description } = req.query;

    if (error) {
      console.warn('GitHub OAuth authorization cancelled or rejected:', error, error_description);
      return res.redirect('/login.html?error=github_cancelled');
    }

    if (!code) {
      return res.redirect('/login.html?error=missing_code');
    }

    // Verify CSRF state
    const savedState = req.cookies?.oauth_state_github;
    res.clearCookie('oauth_state_github', { path: '/' });

    if (!state || !savedState || state !== savedState) {
      return res.redirect('/login.html?error=csrf_state_mismatch');
    }

    const { clientId, clientSecret, callbackUrl } = config.oauth.github;

    // Exchange code for GitHub access token
    const tokenResponse = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        code,
        redirect_uri: callbackUrl
      })
    });

    const tokenData = await tokenResponse.json();
    if (!tokenData || !tokenData.access_token) {
      console.error('GitHub token exchange failure:', tokenData);
      return res.redirect('/login.html?error=github_token_exchange_failed');
    }

    const ghAccessToken = tokenData.access_token;

    // Fetch user profile from GitHub API
    const profileRes = await fetch('https://api.github.com/user', {
      headers: {
        'Authorization': `Bearer ${ghAccessToken}`,
        'User-Agent': 'WorkSphere-Enterprise-SaaS'
      }
    });
    const ghUser = await profileRes.json();

    if (!ghUser || !ghUser.id) {
      return res.redirect('/login.html?error=github_profile_failed');
    }

    // Fetch verified email from GitHub (especially if user email is private)
    let email = ghUser.email;
    if (!email) {
      try {
        const emailsRes = await fetch('https://api.github.com/user/emails', {
          headers: {
            'Authorization': `Bearer ${ghAccessToken}`,
            'User-Agent': 'WorkSphere-Enterprise-SaaS'
          }
        });
        const emails = await emailsRes.json();
        if (Array.isArray(emails)) {
          const primaryEmail = emails.find(e => e.primary && e.verified) || emails.find(e => e.verified) || emails[0];
          if (primaryEmail) email = primaryEmail.email;
        }
      } catch (err) {
        console.warn('GitHub emails fetch warning:', err.message);
      }
    }

    if (!email) {
      email = `${ghUser.login}@users.noreply.github.com`;
    }

    email = email.toLowerCase().trim();
    const providerAccountId = String(ghUser.id);

    // 1. Check if OAuth account already exists
    let oauthAccount = await prisma.oAuthAccount.findUnique({
      where: {
        provider_providerAccountId: {
          provider: 'github',
          providerAccountId
        }
      },
      include: {
        user: {
          include: {
            organizations: {
              include: { organization: true }
            }
          }
        }
      }
    });

    let user;

    if (oauthAccount) {
      user = oauthAccount.user;
      await prisma.oAuthAccount.update({
        where: { id: oauthAccount.id },
        data: {
          accessToken: ghAccessToken,
          scope: tokenData.scope || null,
          profileData: JSON.stringify(ghUser)
        }
      });
    } else {
      // 2. Check if user exists with this email
      user = await prisma.user.findUnique({
        where: { email },
        include: {
          organizations: {
            include: { organization: true }
          }
        }
      });

      if (!user) {
        let primaryOrg = await prisma.organization.findFirst({
          where: { slug: 'worksphere-guild' }
        });
        if (!primaryOrg) {
          primaryOrg = await prisma.organization.create({
            data: {
              name: 'WorkSphere Engineering Guild',
              slug: 'worksphere-guild',
              plan: 'ENTERPRISE'
            }
          });
        }

        const rawName = ghUser.name && ghUser.name.trim() ? ghUser.name.trim() : (ghUser.login || 'GitHub Contributor');
        const initials = rawName.split(' ').map(n => n.charAt(0).toUpperCase()).join('').slice(0, 2) || 'GH';
        const passwordHash = await bcrypt.hash(crypto.randomBytes(24).toString('hex'), 10);

        user = await prisma.user.create({
          data: {
            email,
            name: rawName,
            passwordHash,
            role: 'EMPLOYEE',
            initials,
            avatarColor: '#24292F',
            avatarUrl: ghUser.avatar_url || null,
            jobTitle: 'GitHub Contributor',
            department: 'Engineering',
            isEmailVerified: true,
            organizations: {
              create: {
                organizationId: primaryOrg.id,
                role: 'EMPLOYEE'
              }
            }
          },
          include: {
            organizations: {
              include: { organization: true }
            }
          }
        });
      }

      await prisma.oAuthAccount.create({
        data: {
          userId: user.id,
          provider: 'github',
          providerAccountId,
          accessToken: ghAccessToken,
          scope: tokenData.scope || null,
          profileData: JSON.stringify(ghUser)
        }
      });
    }

    const primaryOrg = user.organizations[0]?.organization || { id: 'default' };

    const tokenPayload = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      organizationId: primaryOrg.id
    };

    const tokens = generateTokens(tokenPayload, true);
    await storeRefreshToken(user.id, tokens.refreshToken, req, true);
    setAuthCookies(res, tokens, true);

    return res.redirect('/index.html?auth=github_success');
  } catch (error) {
    console.error('GitHub callback error:', error);
    return res.redirect('/login.html?error=github_internal_error');
  }
}

/**
 * 13. Google OAuth Stubs
 */
async function googleAuth(req, res, next) {
  const { clientId, callbackUrl } = config.oauth.google;
  if (!clientId || !config.oauth.google.clientSecret) {
    return res.redirect('/login.html?error=google_not_configured');
  }
  const state = crypto.randomBytes(16).toString('hex');
  res.cookie('oauth_state_google', state, { httpOnly: true, maxAge: 600000, path: '/' });
  const url = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&redirect_uri=${encodeURIComponent(callbackUrl)}&response_type=code&scope=openid%20profile%20email&state=${state}`;
  return res.redirect(url);
}

async function googleCallback(req, res, next) {
  if (req.query.error) return res.redirect('/login.html?error=google_cancelled');
  return res.redirect('/login.html?error=google_not_configured');
}

/**
 * 14. Microsoft OAuth Stubs
 */
async function microsoftAuth(req, res, next) {
  const { clientId, callbackUrl } = config.oauth.microsoft;
  if (!clientId || !config.oauth.microsoft.clientSecret) {
    return res.redirect('/login.html?error=microsoft_not_configured');
  }
  const state = crypto.randomBytes(16).toString('hex');
  res.cookie('oauth_state_microsoft', state, { httpOnly: true, maxAge: 600000, path: '/' });
  const url = `https://login.microsoftonline.com/common/oauth2/v2.0/authorize?client_id=${clientId}&redirect_uri=${encodeURIComponent(callbackUrl)}&response_type=code&scope=openid%20profile%20email&state=${state}`;
  return res.redirect(url);
}

async function microsoftCallback(req, res, next) {
  if (req.query.error) return res.redirect('/login.html?error=microsoft_cancelled');
  return res.redirect('/login.html?error=microsoft_not_configured');
}

/**
 * 15. Slack OAuth Stubs
 */
async function slackAuth(req, res, next) {
  const { clientId, callbackUrl } = config.oauth.slack;
  if (!clientId || !config.oauth.slack.clientSecret) {
    return res.redirect('/login.html?error=slack_not_configured');
  }
  const state = crypto.randomBytes(16).toString('hex');
  res.cookie('oauth_state_slack', state, { httpOnly: true, maxAge: 600000, path: '/' });
  const url = `https://slack.com/oauth/v2/authorize?client_id=${clientId}&user_scope=identity.basic,identity.email&redirect_uri=${encodeURIComponent(callbackUrl)}&state=${state}`;
  return res.redirect(url);
}

async function slackCallback(req, res, next) {
  if (req.query.error) return res.redirect('/login.html?error=slack_cancelled');
  return res.redirect('/login.html?error=slack_not_configured');
}

/**
 * 16. Single Sign-On (Direct SSO endpoint)
 */
async function ssoLogin(req, res, next) {
  try {
    const { email, name, provider = 'google', avatarUrl } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Email address is required for SSO authentication.' }
      });
    }

    const cleanEmail = email.toLowerCase().trim();
    let user = await prisma.user.findUnique({
      where: { email: cleanEmail },
      include: {
        organizations: {
          include: { organization: true }
        }
      }
    });

    let primaryOrg;

    if (!user) {
      primaryOrg = await prisma.organization.findFirst({
        where: { slug: 'worksphere-guild' }
      });

      if (!primaryOrg) {
        primaryOrg = await prisma.organization.create({
          data: {
            name: 'WorkSphere Engineering Guild',
            slug: 'worksphere-guild',
            plan: 'ENTERPRISE'
          }
        });
      }

      const rawName = name && name.trim() ? name.trim() : cleanEmail.split('@')[0].replace(/[._-]/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
      const initials = rawName.split(' ').map(n => n.charAt(0).toUpperCase()).join('').slice(0, 2) || 'WS';
      const colors = ['#FA6400', '#0C66E4', '#00B8D9', '#6554C0', '#36B37E', '#FF5630', '#FFAB00'];
      const avatarColor = colors[Math.floor(Math.random() * colors.length)];
      const passwordHash = await bcrypt.hash('worksphere123', 10);

      user = await prisma.user.create({
        data: {
          email: cleanEmail,
          name: rawName,
          passwordHash,
          role: 'EMPLOYEE',
          initials,
          avatarColor,
          avatarUrl: avatarUrl || null,
          jobTitle: `${provider.charAt(0).toUpperCase() + provider.slice(1)} Contributor`,
          department: 'Product & Engineering',
          status: 'online',
          isEmailVerified: true,
          organizations: {
            create: {
              organizationId: primaryOrg.id,
              role: 'EMPLOYEE'
            }
          }
        },
        include: {
          organizations: {
            include: { organization: true }
          }
        }
      });

      await prisma.activityLog.create({
        data: {
          icon: '🌐',
          bg: '#EFF6FF',
          action: `signed in via ${provider.toUpperCase()} SSO`,
          entityType: 'auth',
          userId: user.id,
          organizationId: primaryOrg.id
        }
      });
    } else {
      primaryOrg = user.organizations[0]?.organization;
      if (!primaryOrg) {
        const defaultOrg = await prisma.organization.findFirst({ where: { slug: 'worksphere-guild' } });
        if (defaultOrg) {
          await prisma.organizationMember.create({
            data: {
              organizationId: defaultOrg.id,
              userId: user.id,
              role: user.role === 'ORGANIZATION_OWNER' ? 'ORGANIZATION_OWNER' : 'EMPLOYEE'
            }
          }).catch(() => {});
          primaryOrg = defaultOrg;
        }
      }
    }

    const orgId = primaryOrg ? primaryOrg.id : 'default';
    const tokenPayload = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      organizationId: orgId
    };

    const tokens = generateTokens(tokenPayload, true);
    await storeRefreshToken(user.id, tokens.refreshToken, req, true);
    setAuthCookies(res, tokens, true);

    return res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          initials: user.initials,
          avatarColor: user.avatarColor,
          avatarUrl: user.avatarUrl,
          jobTitle: user.jobTitle,
          isEmailVerified: user.isEmailVerified,
          organizationId: orgId,
          organizationName: primaryOrg ? primaryOrg.name : 'WorkSphere'
        },
        tokens,
        provider
      },
      message: `Successfully authenticated via ${provider}.`
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  register,
  login,
  logout,
  refreshToken,
  getMe,
  changePassword,
  forgotPassword,
  resetPassword,
  verifyEmail,
  getProviders,
  getOrganizationMembers,
  githubAuth,
  githubCallback,
  googleAuth,
  googleCallback,
  microsoftAuth,
  microsoftCallback,
  slackAuth,
  slackCallback,
  ssoLogin
};
