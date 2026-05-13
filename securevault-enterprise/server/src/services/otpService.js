import speakeasy from 'speakeasy';
import qrcode from 'qrcode';

export function generateTwoFactorSecret(email) {
  const secret = speakeasy.generateSecret({
    name: `SecureVault (${email})`,
    length: 20,
  });
  return secret;
}

export function verifyTwoFactorToken(secret, token) {
  return speakeasy.totp.verify({
    secret,
    encoding: 'base32',
    token,
    window: 1,
  });
}

export async function buildQrCodeDataUrl(otpauthUrl) {
  return qrcode.toDataURL(otpauthUrl);
}
