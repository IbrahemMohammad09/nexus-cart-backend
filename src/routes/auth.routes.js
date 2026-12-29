// Import Express to create the authentication routes.
const express = require("express");
const router = express.Router();

// Import authentication controller functions.
const { register, login, getMe } = require("../controllers/auth.controller");

// Import middleware to protect private routes.
const { protect } = require("../middlewares/auth.middleware")

// Register a new user.
router.post("/register", register);

// Log in an existing user.
router.post("/login", login);

// Get the currently authenticated user's information.
router.get('/me', protect, getMe);

// Export the authentication router.
module.exports = router;