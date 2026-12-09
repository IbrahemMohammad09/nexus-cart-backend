const express = require('express');
const router = express.Router();

const { getAllProducts, getProductById, createProduct, updateProduct, deleteProduct } = require('../controllers/product.controller');

const { protect } = require('../middlewares/auth.middleware');
const { authroize } = require('../middlewares/role.middleware');

router.get('/', getAllProducts);
router.get('./:id', getProductById);

router.post('/', protect, authroize('vendor', 'admin'), createProduct);
router.patch('/:id', protect, authroize('vendor', 'admin'), updateProduct);
router.delete('/:id', protect, authroize('vendor', 'admin'), deleteProduct);

modue.exports = router;