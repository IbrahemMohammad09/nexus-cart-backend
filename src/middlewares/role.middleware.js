// Create middleware to check if the user's role is allowed.
const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    // Check if the user or their role is missing.
    if (!req.user || !req.user.role) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized, user role not found',
      });
    }

    // Check if the user's role is included in the allowed roles.
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Role '${req.user.role}' is not allowed to perform this action`,
      });
    }

    // Allow the request to continue.
    next();
  };
};

// Export the authorization middleware.
module.exports = { authorize };