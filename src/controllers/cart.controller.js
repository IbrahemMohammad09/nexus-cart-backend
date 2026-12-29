const mongoose = require('mongoose');
const Cart = require("../models/cart.model");
const Product = require("../models/product.model");

// Check if an ID is a valid MongoDB ObjectId.
const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

// Populate product and vendor details in the cart.
const populateCart = (query) =>
    query.populate({
        path: 'items.product',
        select: 'title description price stock category images isActive vendor',
        populate: {
            path: 'vendor',
            select: 'name email'
        },
    });

// Format cart data and calculate totals.
const formatCartResponse = async (userId) => {
    let cart = await populateCart(Cart.findOne({ user: userId }));

    // Create an empty cart if none exists.
    if (!cart) {
        cart = await Cart.create({ user: userId, items: [] });
        cart = await populateCart(Cart.findById(cart._id))
    }

    // Remove unavailable or inactive products.
    const validItems = cart.items.filter((item) => item.product && item.product.isActive);
    if (validItems.length !== cart.items.length) {
        cart.items = validItems.map((item) => ({
            product: item.product,
            quantity: item.quantity,
        }));
        await cart.save();
        cart = await populateCart(Cart.findById(cart._id));
    }

    // Calculate total quantity and subtotal.
    let totalItems = 0;
    let subtotal = 0;

    const formattedItems = cart.items.map((item) => {
        const unitPrice = item.product.price;
        const itemTotal = Number((unitPrice * item.quantity).toFixed(2));
        totalItems += item.quantity;
        subtotal = Number((subtotal + itemTotal).toFixed(2));

        return {
            product: item.product,
            quantity: item.quantity,
            unitPrice,
            itemTotal,
        };
    });

    return {
        _id: cart._id,
        user: cart.user,
        items: formattedItems,
        totalItems,
        subtotal,
        updatedAt: cart.updatedAt,
    };
};

// Get the current user's cart.
const getCart = async (req, res) => {
    try {
        const cartData = await formatCartResponse(req.user._id);
        res.status(200).json({
            success: true,
            data: cartData,
        });
    } catch (error) {
        // Handle server errors.
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message,
        });
    }
};

// Add a product to the cart.
const addToCart = async (req, res) => {
    try {
        const { productId, quantity = 1 } = req.body;
        const qty = Number(quantity);

        // Validate product ID.
        if (!productId || !isValidObjectId(productId)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid product ID',
            });
        }

        // Validate product quantity.
        if (!Number.isInteger(qty) || qty < 1) {
            return res.status(400).json({
                success: false,
                message: 'Quantity must be a positive integer',
            });
        }

        // Check if the product exists and is active.
        const product = await Product.findById(productId);
        if (!product || !product.isActive) {
            return res.status(404).json({
                success: false,
                message: 'Product not found or unavailable',
            })
        }

        // Find or create the user's cart.
        let cart = await Cart.findOne({ user: req.user._id });
        if (!cart) {
            cart = await Cart.create({ user: req.user._id, items: [] });
        }

        // Check if the product already exists in the cart.
        const existingItemIndex = cart.items.findIndex(
            (item) => item.product.toString() === productId
        )

        // Calculate the updated quantity.
        const nextQuantity = existingItemIndex > -1 ? cart.items[existingItemIndex].quantity + qty : qty;

        // Check available stock.
        if (nextQuantity > product.stock) {
            return res.status(400).json({
                success: false,
                message: `Cannot add ${qty} items to cart. Only ${product.stock} items in stock.`,
            });
        }

        // Update the existing item or add a new one.
        if (existingItemIndex > -1) {
            cart.items[existingItemIndex].quantity = nextQuantity;
        } else {
            cart.items.push({ product: productId, quantity: qty });
        }

        await cart.save();
        const cartData = await formatCartResponse(req.user._id);

        res.status(200).json({
            success: true,
            message: 'Product added to cart successfully',
            data: cartData,
        });
    } catch (error) {
        // Handle server errors.
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message,
        });
    }
};

// Update the quantity of a cart item.
const updateCartItem = async (req, res) => {
    try {
        const { productId } = req.params;
        const qty = Number(req.body.quantity);

        // Validate product ID.
        if (!isValidObjectId(productId)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid product ID format',
            });
        }

        // Validate the new quantity.
        if (!Number.isInteger(qty) || qty < 0) {
            return res.status(400).json({
                success: false,
                message: 'Quantity must be a non-negative integer',
            });
        }

        // Find the user's cart.
        const cart = await Cart.findOne({ user: req.user._id });

        if (!cart) {
            return res.status(404).json({
                success: false,
                message: 'Cart not found',
            });
        }

        // Find the product in the cart.
        const itemIndex = cart.items.findIndex(
            (item) => item.product.toString() === productId
        );

        if (itemIndex === -1) {
            return res.status(404).json({
                success: false,
                message: 'Product not found in cart',
            });
        }

        // Remove the item if the quantity is zero.
        if (qty === 0) {
            cart.items.splice(itemIndex, 1);
        } else {
            // Check if the product is available.
            const product = await Product.findById(productId);

            if (!product || !product.isActive) {
                return res.status(404).json({
                    success: false,
                    message: 'Product not found or unavailable',
                });
            }

            // Check if the requested quantity is in stock.
            if (qty > product.stock) {
                return res.status(400).json({
                    success: false,
                    message: `Insufficient stock. Available stock: ${product.stock}`,
                });
            }

            // Update the item quantity.
            cart.items[itemIndex].quantity = qty;
        }

        await cart.save();

        const cartData = await formatCartResponse(req.user._id);

        return res.status(200).json({
            success: true,
            message: 'Cart updated successfully',
            data: cartData,
        });

    } catch (error) {
        // Handle server errors.
        return res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message,
        });
    }
};

// Remove a product from the cart.
const removeCartItem = async (req, res) => {
    try {
        const { productId } = req.params;

        // Validate product ID.
        if (!isValidObjectId(productId)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid product ID format',
            });
        }

        // Find the user's cart.
        const cart = await Cart.findOne({ user: req.user._id });
        if (!cart) {
            return res.status(404).json({
                success: false,
                message: 'Cart not found',
            });
        }

        // Remove the product and check if it existed.
        const initialLength = cart.items.length;
        cart.items = cart.items.filter((item) => item.product.toString() !== productId);

        if (cart.items.length === initialLength) {
            return res.status(404).json({
                success: false,
                message: 'Product not found in cart',
            });
        }

        await cart.save();
        const cartData = await formatCartResponse(req.user._id);

        res.status(200).json({
            success: true,
            message: 'Product removed from cart successfully',
            data: cartData,
        });

    } catch (error) {
        // Handle server errors.
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message,
        });
    }
}

// Clear all items from the user's cart.
const clearCart = async (req, res) => {
    try {
        let cart = await Cart.findOne({ user: req.user._id });

        // Create an empty cart if none exists.
        if (!cart) {
            cart = await Cart.create({ user: req.user._id, items: [] });
        } else {
            // Remove all cart items.
            cart.items = [];
            await cart.save();
        }

        const cartData = await formatCartResponse(req.user._id);

        res.status(200).json({
            success: true,
            message: 'Cart cleared successfully',
            data: cartData,
        });
    } catch (error) {
        // Handle server errors.
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message,
        });
    }
}

// Export cart controllers.
module.exports = {
    getCart,
    addToCart,
    updateCartItem,
    removeCartItem,
    clearCart,
};