import express from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { authenticate } from '../middleware/auth.js';
import { query } from '../db.js';

const router = express.Router();

router.get('/profile', authenticate, asyncHandler(async (req, res) => {
  const result = await query(
    'SELECT id, full_name, email, role, two_factor_enabled, github_id, google_id, created_at FROM users WHERE id = $1 LIMIT 1',
    [req.user.id]
  );
  res.json({ profile: result.rows[0] });
}));

export default router;
