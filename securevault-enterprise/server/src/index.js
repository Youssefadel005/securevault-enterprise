import fs from 'fs';
import path from 'path';
import http from 'http';
import https from 'https';
import dotenv from 'dotenv';
import app from './app.js';

dotenv.config();

if (!process.env.FRONTEND_URL) {
  console.warn('WARNING: FRONTEND_URL is not set in .env. OAuth redirects may fail.');
}

const port = Number(process.env.PORT || 5000);
const keyPath = path.resolve(process.cwd(), process.env.HTTPS_KEY_PATH || './certs/server.key');
const certPath = path.resolve(process.cwd(), process.env.HTTPS_CERT_PATH || './certs/server.crt');
const httpsEnabled = process.env.HTTPS_ENABLED === 'true';

if (httpsEnabled) {
  const options = {
    key: fs.readFileSync(keyPath),
    cert: fs.readFileSync(certPath),
  };
  https.createServer(options, app).listen(port, () => {
    console.log(`SecureVault HTTPS server running on https://localhost:${port}`);
  });
} else {
  http.createServer(app).listen(port, () => {
    console.log(`SecureVault HTTP server running on http://localhost:${port}`);
  });
}
