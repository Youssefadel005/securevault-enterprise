export function notFound(req, res) {
  res.status(404).json({
    message: 'Route not found.',
    note: 'This is the SecureVault API backend. Please use the frontend at the configured FRONTEND_URL, or call a valid API endpoint such as /api/auth/login or /health.',
  });
}

export function errorHandler(err, req, res, next) {
  console.error(err);
  const status = err.statusCode || 500;
  const isDev = process.env.NODE_ENV !== 'production';
  res.status(status).json({
    message: isDev ? (err.message || 'Internal server error.') : 'Internal server error.',
  });
}
