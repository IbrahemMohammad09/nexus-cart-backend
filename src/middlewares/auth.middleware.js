const jwt = require('jsonwebtoken');
const User = require('../models/user.model');

// Verify the JWT token and authenticate the user.
const protect = async (req, res, next) => {
  try {
    let token;

    // Extract the Bearer token from the authorization header.
    if (req.headers.authorization) {
      const parts = req.headers.authorization.trim().split(/\s+/);
      if (parts.length === 2 && parts[0].toLowerCase() === 'bearer') {
        token = parts[1];
      }
    }

    // Check if the token exists.
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized, token is missing',
      });
    }

    // Verify the token and decode its payload.
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || 'fallback_secret'
    );

    // Find the user without the password field.
    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized, user no longer exists',
      });
    }

    // Attach the user to the request object.
    req.user = user;
    next();
  } catch (error) {
    // Handle invalid or expired tokens.
    return res.status(401).json({
      success: false,
      message: 'Not authorized, token is invalid or expired',
      error: error.message,
    });
  }
};

// Export the authentication middleware.
module.exports = { protect };