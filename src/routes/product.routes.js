// Import Express to create the product routes.
const express = require('express');
const router = express.Router();

// Import product controller functions.
const { getAllProducts, getProductById, createProduct, updateProduct, deleteProduct } = require('../controllers/product.controller');

// Import authentication middleware.
const { protect } = require('../middlewares/auth.middleware');
// Import role-based authorization middleware.
const { authorize } = require('../middlewares/role.middleware');

// Get all products.
router.get('/', getAllProducts);

// Get a single product by its ID.
router.get('/:id', getProductById);

// Create a product (vendors and admins only).
router.post('/', protect, authorize('vendor', 'admin'), createProduct);

// Update a product (vendors and admins only).
router.patch('/:id', protect, authorize('vendor', 'admin'), updateProduct);

// Delete a product (vendors and admins only).
router.delete('/:id', protect, authorize('vendor', 'admin'), deleteProduct);

// Export the product router.
module.exports = router;