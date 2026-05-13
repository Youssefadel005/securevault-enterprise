-- Seed demo accounts for SecureVault
-- Run this after schema.sql if you want pre-made accounts for testing.
-- Password for all seeded accounts: SecurePass123!

INSERT INTO users (full_name, email, password_hash, role, two_factor_enabled, created_at, updated_at)
VALUES
  ('System Admin', 'admin@securevault.local', '$2a$12$wJilF99I4HGrUC1gCT8K5u1X0T1.z.lqXIoFxwtfPEC4mbI3y3mb2', 'admin', false, NOW(), NOW()),
  ('Document Manager', 'manager@securevault.local', '$2a$12$wJilF99I4HGrUC1gCT8K5u1X0T1.z.lqXIoFxwtfPEC4mbI3y3mb2', 'manager', false, NOW(), NOW()),
  ('Regular User', 'user@securevault.local', '$2a$12$wJilF99I4HGrUC1gCT8K5u1X0T1.z.lqXIoFxwtfPEC4mbI3y3mb2', 'user', false, NOW(), NOW())
ON CONFLICT (email) DO NOTHING;
