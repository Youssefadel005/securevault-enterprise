import { query } from '../db.js';

export async function logAudit({ userId = null, action, entityType = null, entityId = null, metadata = null }) {
  try {
    await query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, metadata)
       VALUES ($1, $2, $3, $4, $5)`,
      [userId, action, entityType, entityId, metadata]
    );
  } catch (err) {
    console.error('Audit log write failed:', err.message);
  }
}
