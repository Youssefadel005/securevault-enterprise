import jwt from 'jsonwebtoken';

const secret = process.env.JWT_SECRET;
if (!secret || secret.length < 32) {
  throw new Error('JWT_SECRET is required and must be at least 32 characters long.');
}
const expiresIn = process.env.JWT_EXPIRES_IN || '8h';

export function signAccessToken(user) {
  return jwt.sign(
    {
      sub: String(user.id),
      email: user.email,
      role: user.role,
      fullName: user.full_name,
      type: 'access',
    },
    secret,
    { expiresIn }
  );
}

export function signPending2FAToken(user) {
  return jwt.sign(
    {
      sub: String(user.id),
      email: user.email,
      role: user.role,
      fullName: user.full_name,
      type: '2fa',
    },
    secret,
    { expiresIn: '10m' }
  );
}

export function verifyToken(token) {
  return jwt.verify(token, secret);
}
