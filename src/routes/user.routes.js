// Import Express to create the user routes.
const express = require('express');
const router = express.Router();

// Import user controller functions.
const {
    updateProfile,
    getAllUsers,
    getUserById,
    updateUserById,
    deleteUserById,
} = require('../controllers/user.controller');

// Import authentication middleware.
const { protect } = require('../middlewares/auth.middleware');
// Import role-based authorization middleware.
const { authorize } = require('../middlewares/role.middleware');

// Current user routes

// Update the authenticated user's profile.
router.patch('/profile', protect, updateProfile);

// Admin user management routes

// Get all users (admins only).
router.get('/', protect, authorize('admin'), getAllUsers);

// Get a specific user by ID (admins only).
router.get('/:id', protect, authorize('admin'), getUserById);

// Update a specific user by ID (admins only).
router.patch('/:id', protect, authorize('admin'), updateUserById);

// Delete a specific user by ID (admins only).
router.delete('/:id', protect, authorize('admin'), deleteUserById);

// Export the user router.
module.exports = router;