import multer from 'multer';

const allowedMimeTypes = new Set([
  'application/pdf',
  'text/plain',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/msword',
]);

const storage = multer.memoryStorage();

export const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter(req, file, cb) {
    const isAllowed = allowedMimeTypes.has(file.mimetype);
    if (!isAllowed) {
      return cb(new Error('Invalid file type. Only PDF, DOC, DOCX, and TXT are allowed.'));
    }
    return cb(null, true);
  },
});
