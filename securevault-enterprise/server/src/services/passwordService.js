import bcrypt from 'bcryptjs';

export function validatePasswordPolicy(password) {
  const errors = [];
  if (typeof password !== 'string' || password.length < 12) errors.push('Password must be at least 12 characters long.');
  if (!/[A-Z]/.test(password)) errors.push('Password must contain at least one uppercase letter.');
  if (!/[a-z]/.test(password)) errors.push('Password must contain at least one lowercase letter.');
  if (!/\d/.test(password)) errors.push('Password must contain at least one digit.');
  if (!/[!@#$%^&*(),.?":{}|<>_\-\\/\[\];'`~+=]/.test(password)) errors.push('Password must contain at least one special character.');
  return errors;
}

export async function hashPassword(password) {
  return bcrypt.hash(password, 12);
}

export async function comparePassword(password, hash) {
  return bcrypt.compare(password, hash);
}
