import express from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { query } from '../db.js';
import { logAudit } from '../utils/audit.js';

const router = express.Router();

router.use(authenticate, requireRole('admin'));

router.get('/users', asyncHandler(async (req, res) => {
  const rows = await query(
    'SELECT id, full_name, email, role, github_id, google_id, two_factor_enabled, created_at FROM users ORDER BY created_at DESC'
  );
  res.json({ users: rows.rows });
}));

router.patch('/users/:id/role', asyncHandler(async (req, res) => {
  const { role } = req.body;
  const allowed = ['admin', 'manager', 'user'];
  if (!allowed.includes(role)) return res.status(400).json({ message: 'Invalid role.' });

  const updated = await query(
    'UPDATE users SET role = $1, updated_at = NOW() WHERE id = $2 RETURNING id, full_name, email, role',
    [role, req.params.id]
  );
  if (updated.rows.length === 0) return res.status(404).json({ message: 'User not found.' });

  await logAudit({ userId: req.user.id, action: 'role_update', entityType: 'user', entityId: Number(req.params.id), metadata: { role } });
  res.json({ message: 'Role updated successfully.', user: updated.rows[0] });
}));

router.get('/audit-logs', asyncHandler(async (req, res) => {
  const rows = await query(
    `SELECT a.*, u.full_name AS actor_name
     FROM audit_logs a
     LEFT JOIN users u ON u.id = a.user_id
     ORDER BY a.created_at DESC
     LIMIT 200`
  );
  res.json({ logs: rows.rows });
}));

export default router;
