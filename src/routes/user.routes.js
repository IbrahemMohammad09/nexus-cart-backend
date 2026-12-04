const express = require('express');
const router = express.Router();
const {
    updateProfile,
    getAllUsers,
    getUserById,
    updateUserById,
    deleteUserById,
} = require('../controllers/user.controller');
const { protect } = require('../middlewares/auth.middleware');
const { authorize } = require('../middlewares/role.middleware');

// Current user routes
router.patch('/profile', protect, updateProfile);

// Admin user management routes
router.get('/', protect, authorize('admin'), getAllUsers);
router.get('/:id', protect, authorize('admin'), getUserById);
router.patch('/:id', protect, authorize('admin'), updateUserById);
router.delete('/:id', protect, authorize('admin'), deleteUserById);

module.exports = router;