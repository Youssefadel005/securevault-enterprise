import express from 'express';
import passport from 'passport';
import { Strategy as GitHubStrategy } from 'passport-github2';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { asyncHandler } from '../utils/asyncHandler.js';
import { query } from '../db.js';
import { comparePassword, hashPassword, validatePasswordPolicy } from '../services/passwordService.js';
import { signAccessToken, signPending2FAToken, verifyToken } from '../services/jwtService.js';
import { authenticate } from '../middleware/auth.js';
import { generateTwoFactorSecret, verifyTwoFactorToken, buildQrCodeDataUrl } from '../services/otpService.js';
import { logAudit } from '../utils/audit.js';

const router = express.Router();

passport.use(
  new GitHubStrategy(
    {
      clientID: process.env.GITHUB_CLIENT_ID || '',
      clientSecret: process.env.GITHUB_CLIENT_SECRET || '',
      callbackURL: process.env.GITHUB_CALLBACK_URL || 'http://localhost:5000/api/auth/github/callback',
    },
    async (_accessToken, _refreshToken, profile, done) => {
      try {
        const email = profile.emails?.[0]?.value || `${profile.username}@github.local`;
        const displayName = profile.displayName || profile.username || 'GitHub User';
        const githubId = String(profile.id);

        // 1) Look up by provider ID only (prevents account takeover via email collision)
        const byProvider = await query('SELECT * FROM users WHERE github_id = $1 LIMIT 1', [githubId]);
        if (byProvider.rows[0]) {
          return done(null, byProvider.rows[0]);
        }

        // 2) If no provider match, try creating a new account.
        // If email already exists (local account), creation will fail safely with UNIQUE violation.
        try {
          const created = await query(
            `INSERT INTO users (full_name, email, role, github_id)
             VALUES ($1, $2, 'user', $3)
             RETURNING *`,
            [displayName, email, githubId]
          );
          return done(null, created.rows[0]);
        } catch (insertErr) {
          if (insertErr.code === '23505') {
            return done(null, false, { message: 'An account with this email already exists. Please log in with your password first, then link your account.' });
          }
          throw insertErr;
        }
      } catch (error) {
        return done(error);
      }
    }
  )
);

passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID || '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
      callbackURL: process.env.GOOGLE_CALLBACK_URL || 'http://localhost:5000/api/auth/google/callback',
    },
    async (_accessToken, _refreshToken, profile, done) => {
      try {
        const email = profile.emails?.[0]?.value || `${profile.id}@google.local`;
        const displayName = profile.displayName || 'Google User';
        const googleId = String(profile.id);

        // 1) Look up by provider ID only (prevents account takeover via email collision)
        const byProvider = await query('SELECT * FROM users WHERE google_id = $1 LIMIT 1', [googleId]);
        if (byProvider.rows[0]) {
          return done(null, byProvider.rows[0]);
        }

        // 2) Try creating a new account. Fail safely if email already exists locally.
        try {
          const created = await query(
            `INSERT INTO users (full_name, email, role, google_id)
             VALUES ($1, $2, 'user', $3)
             RETURNING *`,
            [displayName, email, googleId]
          );
          return done(null, created.rows[0]);
        } catch (insertErr) {
          if (insertErr.code === '23505') {
            return done(null, false, { message: 'An account with this email already exists. Please log in with your password first, then link your account.' });
          }
          throw insertErr;
        }
      } catch (error) {
        return done(error);
      }
    }
  )
);

router.post('/register', asyncHandler(async (req, res) => {
  const { fullName, email, password } = req.body;
  if (!fullName || !email || !password) {
    return res.status(400).json({ message: 'Full name, email, and password are required.' });
  }

  const passwordErrors = validatePasswordPolicy(password);
  if (passwordErrors.length > 0) {
    return res.status(400).json({ message: 'Password policy failed.', errors: passwordErrors });
  }

  const existing = await query('SELECT id FROM users WHERE email = $1 LIMIT 1', [email.toLowerCase()]);
  if (existing.rows.length > 0) {
    return res.status(409).json({ message: 'Email already registered.' });
  }

  const passwordHash = await hashPassword(password);
  const result = await query(
    `INSERT INTO users (full_name, email, password_hash, role)
     VALUES ($1, $2, $3, 'user')
     RETURNING id, full_name, email, role, two_factor_enabled`,
    [fullName, email.toLowerCase(), passwordHash]
  );

  const user = result.rows[0];
  await logAudit({ userId: user.id, action: 'register', entityType: 'user', entityId: user.id });
  res.status(201).json({ message: 'Registration successful.', user });
}));

router.post('/login', asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required.' });
  }

  const result = await query('SELECT * FROM users WHERE email = $1 LIMIT 1', [email.toLowerCase()]);
  const user = result.rows[0];
  if (!user || !user.password_hash) {
    return res.status(401).json({ message: 'Invalid credentials.' });
  }

  const isValid = await comparePassword(password, user.password_hash);
  if (!isValid) {
    await logAudit({ userId: user.id, action: 'login_failed', entityType: 'user', entityId: user.id });
    return res.status(401).json({ message: 'Invalid credentials.' });
  }

  if (user.two_factor_enabled) {
    const tempToken = signPending2FAToken(user);
    await logAudit({ userId: user.id, action: 'login_pending_2fa', entityType: 'user', entityId: user.id });
    return res.json({ requires2fa: true, tempToken, message: '2FA required.' });
  }

  const token = signAccessToken(user);
  await logAudit({ userId: user.id, action: 'login', entityType: 'user', entityId: user.id });
  return res.json({ message: 'Login successful.', token, user: { id: user.id, fullName: user.full_name, email: user.email, role: user.role } });
}));

router.post('/2fa/setup', authenticate, asyncHandler(async (req, res) => {
  const userResult = await query('SELECT * FROM users WHERE id = $1 LIMIT 1', [req.user.id]);
  const user = userResult.rows[0];

  const secret = generateTwoFactorSecret(user.email);
  await query('UPDATE users SET two_factor_secret = $1, updated_at = NOW() WHERE id = $2', [secret.base32, user.id]);

  const qrCodeDataUrl = await buildQrCodeDataUrl(secret.otpauth_url);
  await logAudit({ userId: user.id, action: '2fa_setup_started', entityType: 'user', entityId: user.id });
  res.json({ secret: secret.base32, qrCodeDataUrl, otpauthUrl: secret.otpauth_url });
}));

router.post('/2fa/confirm', authenticate, asyncHandler(async (req, res) => {
  const { token } = req.body;
  if (!token) return res.status(400).json({ message: '2FA token is required.' });

  const userResult = await query('SELECT * FROM users WHERE id = $1 LIMIT 1', [req.user.id]);
  const user = userResult.rows[0];
  if (!user.two_factor_secret) return res.status(400).json({ message: '2FA setup has not been started.' });

  const valid = verifyTwoFactorToken(user.two_factor_secret, token);
  if (!valid) return res.status(400).json({ message: 'Invalid 2FA token.' });

  await query('UPDATE users SET two_factor_enabled = TRUE, updated_at = NOW() WHERE id = $1', [user.id]);
  await logAudit({ userId: user.id, action: '2fa_enabled', entityType: 'user', entityId: user.id });
  res.json({ message: '2FA enabled successfully.' });
}));

router.post('/2fa/verify', asyncHandler(async (req, res) => {
  const { tempToken, token } = req.body;
  if (!tempToken || !token) return res.status(400).json({ message: 'Temp token and 2FA token are required.' });

  let payload;
  try {
    payload = verifyToken(tempToken);
    if (payload.type !== '2fa') throw new Error('Invalid token type');
  } catch {
    return res.status(401).json({ message: 'Invalid or expired temp token.' });
  }

  const userResult = await query('SELECT * FROM users WHERE id = $1 LIMIT 1', [payload.sub]);
  const user = userResult.rows[0];
  if (!user || !user.two_factor_secret) return res.status(401).json({ message: '2FA not configured.' });

  const valid = verifyTwoFactorToken(user.two_factor_secret, token);
  if (!valid) return res.status(400).json({ message: 'Invalid 2FA token.' });

  const accessToken = signAccessToken(user);
  await logAudit({ userId: user.id, action: 'login_2fa_success', entityType: 'user', entityId: user.id });
  res.json({ message: 'Login successful.', token: accessToken, user: { id: user.id, fullName: user.full_name, email: user.email, role: user.role } });
}));

router.get('/me', authenticate, asyncHandler(async (req, res) => {
  const userResult = await query('SELECT id, full_name, email, role, two_factor_enabled, github_id, google_id, created_at FROM users WHERE id = $1 LIMIT 1', [req.user.id]);
  res.json({ user: userResult.rows[0] });
}));

router.post('/logout', authenticate, asyncHandler(async (req, res) => {
  await logAudit({ userId: req.user.id, action: 'logout', entityType: 'user', entityId: req.user.id });
  res.json({ message: 'Logged out.' });
}));

router.get('/github', passport.authenticate('github', { session: false, scope: ['user:email'] }));

router.get(
  '/github/callback',
  passport.authenticate('github', { session: false, failureRedirect: `${process.env.FRONTEND_URL}/login?oauth=failed` }),
  asyncHandler(async (req, res) => {
    if (!req.user) {
      return res.redirect(`${process.env.FRONTEND_URL}/login?oauth=failed&reason=account_conflict`);
    }
    const user = req.user;
    const token = signAccessToken(user);
    await logAudit({ userId: user.id, action: 'login_github', entityType: 'user', entityId: user.id });
    const redirectUrl = `${process.env.FRONTEND_URL}/oauth/success#token=${encodeURIComponent(token)}`;
    res.redirect(redirectUrl);
  })
);

router.get('/google', passport.authenticate('google', { session: false, scope: ['profile', 'email'] }));

router.get(
  '/google/callback',
  passport.authenticate('google', { session: false, failureRedirect: `${process.env.FRONTEND_URL}/login?oauth=failed` }),
  asyncHandler(async (req, res) => {
    if (!req.user) {
      return res.redirect(`${process.env.FRONTEND_URL}/login?oauth=failed&reason=account_conflict`);
    }
    const user = req.user;
    const token = signAccessToken(user);
    await logAudit({ userId: user.id, action: 'login_google', entityType: 'user', entityId: user.id });
    const redirectUrl = `${process.env.FRONTEND_URL}/oauth/success#token=${encodeURIComponent(token)}`;
    res.redirect(redirectUrl);
  })
);

export default router;
