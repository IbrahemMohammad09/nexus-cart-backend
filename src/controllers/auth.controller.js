const User = require("../models/user.model");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// Generate a JWT token for the user.
const generateToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET || "fallback_secret", {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
};

// Register a new user.
const register = async (req, res) => {
  try {
    const { name, email, password, role, language } = req.body;

    // Check if the email is already registered.
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: "Email is already in use. Please login or use another email.",
      });
    }

    // Create a new user with default role and language.
    const user = await User.create({
      name,
      email,
      password,
      role: role || "customer",
      language: language || "en",
    });

    // Generate an authentication token.
    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      message: "User registered successfully",
      token,
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        language: user.language,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    // Handle registration errors.
    res.status(500).json({
      success: false,
      message: "Server Error",
      error: error.message,
    });
  }
};

// Log in an existing user.
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Check if email and password are provided.
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Please provide both email and password",
      });
    }

    // Find the user by email.
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    // Compare the provided password with the stored password.
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    // Generate an authentication token.
    const token = generateToken(user._id);

    res.status(200).json({
      success: true,
      message: "Logged in Successfully",
      token,
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        language: user.language,
      },
    });
  } catch (error) {
    // Handle login errors.
    res.status(500).json({
      success: false,
      message: "Server Error",
      error: error.message,
    });
  }
};

// Get the current user's information.
const getMe = async (req, res) => {
  res.status(200).json({
    success: true,
    data: req.user
  })
}


// Export the authentication controllers.
module.exports = {
  register,
  login,
  getMe,

};