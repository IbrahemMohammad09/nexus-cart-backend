const express = require('express');
const router = express.Router();
const { updateProfile, getAllUsers } = require('../controllers/user.controller');
const { protect } = require('../middlewares/auth.middleware');
const { authorize } = require('../middlewares/role.middleware');

router.patch('/profile', protect, updateProfile);

router.get('/', protect, authorize('admin'), getAllUsers);

module.exports = router;