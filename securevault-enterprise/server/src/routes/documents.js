import express from 'express';
import fs from 'fs';
import path from 'path';
import { asyncHandler } from '../utils/asyncHandler.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';
import { query } from '../db.js';
import { decryptBuffer, encryptBuffer, sha256 } from '../services/cryptoService.js';
import { signBuffer, verifyBufferSignature } from '../services/signatureService.js';
import { logAudit } from '../utils/audit.js';

const router = express.Router();
const uploadDir = path.resolve(process.cwd(), 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });

function safeName(name) {
  return `${Date.now()}-${name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
}

router.post('/', authenticate, upload.single('document'), asyncHandler(async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No file uploaded.' });

  const allowedExtensions = ['.pdf', '.txt', '.doc', '.docx'];
  const ext = path.extname(req.file.originalname).toLowerCase();
  if (!allowedExtensions.includes(ext)) {
    return res.status(400).json({ message: 'Invalid file extension.' });
  }

  const plaintext = req.file.buffer;

  // Defense-in-depth: verify magic bytes match claimed extension
  function validateMagicBytes(buffer, ext) {
    if (ext === '.pdf') return buffer.slice(0, 4).toString() === '%PDF';
    if (ext === '.docx') return buffer.slice(0, 2).toString('hex') === '504b'; // ZIP header
    if (ext === '.doc') return buffer.slice(0, 4).toString('hex') === 'd0cf11e0'; // OLE2
    if (ext === '.txt') return true; // plain text has no reliable magic bytes
    return false;
  }
  if (!validateMagicBytes(plaintext, ext)) {
    return res.status(400).json({ message: 'File content does not match the claimed extension.' });
  }

  const hash = sha256(plaintext);
  const signature = signBuffer(plaintext);
  const { encryptedBuffer, iv, tag } = encryptBuffer(plaintext);
  const storedFilename = safeName(req.file.originalname) + '.enc';
  const storedPath = path.join(uploadDir, storedFilename);
  fs.writeFileSync(storedPath, encryptedBuffer);

  const result = await query(
    `INSERT INTO documents
      (owner_id, original_filename, stored_filename, mime_type, file_size, sha256_hash, signature, encryption_iv)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING *`,
    [req.user.id, req.file.originalname, storedFilename, req.file.mimetype, req.file.size, hash, signature, { iv, tag }]
  );

  await logAudit({ userId: req.user.id, action: 'document_upload', entityType: 'document', entityId: result.rows[0].id, metadata: { filename: req.file.originalname } });
  res.status(201).json({ message: 'Document uploaded successfully.', document: result.rows[0] });
}));

router.get('/', authenticate, asyncHandler(async (req, res) => {
  let rows;
  if (req.user.role === 'admin' || req.user.role === 'manager') {
    rows = await query(
      `SELECT d.*, u.full_name AS owner_name, u.email AS owner_email
       FROM documents d
       JOIN users u ON u.id = d.owner_id
       WHERE d.is_active = TRUE
       ORDER BY d.uploaded_at DESC`
    );
  } else {
    rows = await query(
      `SELECT d.*, u.full_name AS owner_name, u.email AS owner_email
       FROM documents d
       JOIN users u ON u.id = d.owner_id
       WHERE d.owner_id = $1 AND d.is_active = TRUE
       ORDER BY d.uploaded_at DESC`,
      [req.user.id]
    );
  }
  res.json({ documents: rows.rows });
}));

router.get('/manager/pending', authenticate, requireRole('manager', 'admin'), asyncHandler(async (req, res) => {
  const rows = await query(
    `SELECT d.*, u.full_name AS owner_name, u.email AS owner_email
     FROM documents d
     JOIN users u ON u.id = d.owner_id
     WHERE d.is_active = TRUE
     ORDER BY d.uploaded_at DESC`
  );
  res.json({ documents: rows.rows });
}));


router.get('/:id/verify', authenticate, asyncHandler(async (req, res) => {
  const result = await query('SELECT * FROM documents WHERE id = $1 LIMIT 1', [req.params.id]);
  const document = result.rows[0];
  if (!document) return res.status(404).json({ message: 'Document not found.' });
  if (req.user.role === 'user' && document.owner_id !== req.user.id) {
    return res.status(403).json({ message: 'Forbidden.' });
  }

  const encryption = document.encryption_iv;
  const storedPath = path.join(uploadDir, document.stored_filename);
  const encryptedBuffer = fs.readFileSync(storedPath);
  const plaintext = decryptBuffer(encryptedBuffer, encryption.iv, encryption.tag);
  const currentHash = sha256(plaintext);
  const signatureValid = verifyBufferSignature(plaintext, document.signature);

  const verified = currentHash === document.sha256_hash && signatureValid;
  await logAudit({ userId: req.user.id, action: 'document_verify', entityType: 'document', entityId: document.id, metadata: { verified } });

  res.json({
    documentId: document.id,
    verified,
    hashMatches: currentHash === document.sha256_hash,
    signatureValid,
    storedHash: document.sha256_hash,
    currentHash,
  });
}));

router.get('/:id/download', authenticate, asyncHandler(async (req, res) => {
  const result = await query('SELECT * FROM documents WHERE id = $1 LIMIT 1', [req.params.id]);
  const document = result.rows[0];
  if (!document) return res.status(404).json({ message: 'Document not found.' });
  if (req.user.role === 'user' && document.owner_id !== req.user.id) {
    return res.status(403).json({ message: 'Forbidden.' });
  }

  const encryption = document.encryption_iv;
  const storedPath = path.join(uploadDir, document.stored_filename);
  const encryptedBuffer = fs.readFileSync(storedPath);
  const plaintext = decryptBuffer(encryptedBuffer, encryption.iv, encryption.tag);

  await logAudit({ userId: req.user.id, action: 'document_download', entityType: 'document', entityId: document.id, metadata: { filename: document.original_filename } });

  const safeFilename = document.original_filename.replace(/[^a-zA-Z0-9._-]/g, '_');
  res.setHeader('Content-Type', document.mime_type);
  res.setHeader('Content-Disposition', `attachment; filename="${safeFilename}"; filename*=UTF-8''${encodeURIComponent(document.original_filename)}`);
  res.send(plaintext);
}));

router.delete('/:id', authenticate, asyncHandler(async (req, res) => {
  const result = await query('SELECT * FROM documents WHERE id = $1 LIMIT 1', [req.params.id]);
  const document = result.rows[0];
  if (!document) return res.status(404).json({ message: 'Document not found.' });
  if (req.user.role === 'user' && document.owner_id !== req.user.id) {
    return res.status(403).json({ message: 'Forbidden.' });
  }

  const storedPath = path.join(uploadDir, document.stored_filename);
  if (fs.existsSync(storedPath)) fs.unlinkSync(storedPath);

  await query('UPDATE documents SET is_active = FALSE, deleted_at = NOW() WHERE id = $1', [document.id]);
  await logAudit({ userId: req.user.id, action: 'document_delete', entityType: 'document', entityId: document.id });
  res.json({ message: 'Document deleted successfully.' });
}));

router.get('/public/:id/meta', authenticate, asyncHandler(async (req, res) => {
  const result = await query('SELECT id, original_filename, mime_type, file_size, sha256_hash, uploaded_at, owner_id FROM documents WHERE id = $1 LIMIT 1', [req.params.id]);
  const document = result.rows[0];
  if (!document) return res.status(404).json({ message: 'Document not found.' });
  if (req.user.role === 'user' && document.owner_id !== req.user.id) {
    return res.status(403).json({ message: 'Forbidden.' });
  }
  res.json({ document });
}));

export default router;
