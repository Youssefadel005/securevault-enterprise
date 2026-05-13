import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

const privateKeyPath = process.env.SIGNING_PRIVATE_KEY_PATH || './keys/private.pem';
const publicKeyPath = process.env.SIGNING_PUBLIC_KEY_PATH || './keys/public.pem';

function readKey(filePath) {
  const resolved = path.resolve(process.cwd(), filePath);
  if (!fs.existsSync(resolved)) {
    throw new Error(`Signing key not found: ${resolved}. Run: openssl genpkey -algorithm RSA -out ${privateKeyPath} -pkeyopt rsa_keygen_bits:3072`);
  }
  return fs.readFileSync(resolved, 'utf8');
}

// Eager startup validation
(function validateKeys() {
  readKey(privateKeyPath);
  readKey(publicKeyPath);
})();

export function signBuffer(buffer) {
  const privateKey = readKey(privateKeyPath);
  const signature = crypto.sign('sha256', buffer, privateKey);
  return signature.toString('base64');
}

export function verifyBufferSignature(buffer, signatureBase64) {
  const publicKey = readKey(publicKeyPath);
  return crypto.verify('sha256', buffer, publicKey, Buffer.from(signatureBase64, 'base64'));
}
