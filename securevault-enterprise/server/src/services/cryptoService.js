import crypto from 'crypto';

const keyBase64 = process.env.FILE_ENCRYPTION_KEY_BASE64;
if (!keyBase64) {
  throw new Error('FILE_ENCRYPTION_KEY_BASE64 is required');
}

const key = Buffer.from(keyBase64, 'base64');
if (key.length !== 32) {
  throw new Error('FILE_ENCRYPTION_KEY_BASE64 must decode to exactly 32 bytes for AES-256');
}

export function sha256(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

export function encryptBuffer(buffer) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(buffer), cipher.final()]);
  const tag = cipher.getAuthTag();
  return {
    encryptedBuffer: encrypted,
    iv: iv.toString('base64'),
    tag: tag.toString('base64'),
  };
}

export function decryptBuffer(encryptedBuffer, ivBase64, tagBase64) {
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(ivBase64, 'base64'));
  decipher.setAuthTag(Buffer.from(tagBase64, 'base64'));
  return Buffer.concat([decipher.update(encryptedBuffer), decipher.final()]);
}
