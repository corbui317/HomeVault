const { isSetupCompleted } = require('../services/configService');

/**
 * Middleware to check if setup is required
 * Allows setup-related routes, blocks others until setup is complete
 */
function requireSetup(req, res, next) {
  // Always allow these routes (needed for setup process)
  const allowedPaths = [
    '/api/config/current',
    '/api/config/test/',
    '/api/config/save',
    '/api/config/status',
    '/health',
    '/api/health',
    '/setup'
  ];

  // Check if this route is allowed during setup
  const isAllowed = allowedPaths.some(path => req.path.startsWith(path));

  if (isAllowed) {
    return next();
  }

  // Check if setup is completed
  if (!isSetupCompleted()) {
    return res.status(503).json({
      error: 'Setup required',
      message: 'Please complete setup wizard at /setup',
      setupUrl: '/setup'
    });
  }

  next();
}

/**
 * Middleware to check setup status (returns status instead of blocking)
 * Useful for endpoints that need to know setup state but not block
 */
function attachSetupStatus(req, res, next) {
  req.setupCompleted = isSetupCompleted();
  next();
}

module.exports = {
  requireSetup,
  attachSetupStatus
};
