// Import Express to create the cart routes.
const express = require("express");
const router = express.Router();

// Import cart controller functions.
const {
    getCart,
    addToCart,
    updateCartItem,
    removeCartItem,
    clearCart,
} = require('../controllers/cart.controller');

// Import middleware to protect routes.
const { protect } = require('../middlewares/auth.middleware');

// Apply authentication middleware to all cart routes.
router.use(protect);

// Get the user's cart.
router.get('/', getCart);

// Add a product to the cart.
router.post('/items', addToCart);

// Update the quantity of a cart item.
router.patch('/items/:productId', updateCartItem);

// Remove a product from the cart.
router.delete('/items/:productId', removeCartItem);

// Remove all items from the cart.
router.delete('/', clearCart);

// Export the cart router.
module.exports = router;