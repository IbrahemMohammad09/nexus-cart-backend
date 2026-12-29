const mongoose = require('mongoose');
const Cart = require("../models/cart.model");
const Product = require("../models/product.model");

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const populateCart = (query) =>
    query.populate({
        path: 'items.product',
        select: 'title description price stock category images isActive vendor',
        populate: {
            path: 'vendor',
            select: 'name email'
        },
    });

const formatCartResponse = async (userId) => {
    let cart = await populateCart(Cart.findOne({ user: userId }));

    if (!cart) {
        cart = await Cart.create({ user: userId, items: [] });
        cart = await populateCart(Cart.findById(cart._id))
    }

    const validItems = cart.items.filter((item) => item.product && item.product.isActive);
    if (validItems.length !== cart.items.length) {
        cart.items = validItems.map((item) => ({
            product: item.product,
            quantity: item.quantity,
        }));
        await cart.save();
        cart = await populateCart(Cart.findById(cart._id));
    }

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

const getCart = async (req, res) => {
    try {
        const cartData = await formatCartResponse(req.user._id);
        res.status(200).json({
            success: true,
            data: cartData,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message,
        });
    }
};

const addToCart = async (req, res) => {
    try {
        const { productId, quantity = 1 } = req.body;
        const qty = Number(quantity);

        if (!productId || !isValidObjectId(productId)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid product ID',
            });
        }

        if (!Number.isInteger(qty) || qty < 1) {
            return res.status(400).json({
                success: false,
                message: 'Quantity must be a positive integer',
            });
        }

        const product = await Product.findById(productId);
        if (!product || !product.isActive) {
            return res.status(404).json({
                success: false,
                message: 'Product not found or unavailable',
            })
        }

        let cart = await Cart.findOne({ user: req.user._id });
        if (!cart) {
            cart = await Cart.create({ user: req.user._id, items: [] });
        }

        const existingItemIndex = cart.items.findIndex(
            (item) => item.product.toString() === productId
        )

        const nextQuantity = existingItemIndex > -1 ? cart.items[existingItemIndex].quantity + qty : qty;

        if (nextQuantity > product.stock) {
            return res.status(400).json({
                success: false,
                message: `Cannot add ${qty} items to cart. Only ${product.stock} items in stock.`,
            });
        }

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
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message,
        });
    }
};

const updateCartItem = async (req, res) => {
    try {
        const { productId } = req.params;
        const qty = Number(req.body.quantity);

        if (!isValidObjectId(productId)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid product ID format',
            });
        }

        if (!Number.isInteger(qty) || qty < 0) {
            return res.status(400).json({
                success: false,
                message: 'Quantity must be a non-negative integer',
            });
        }

        const cart = await Cart.findOne({ user: req.user._id });

        if (!cart) {
            return res.status(404).json({
                success: false,
                message: 'Cart not found',
            });
        }

        const itemIndex = cart.items.findIndex(
            (item) => item.product.toString() === productId
        );

        if (itemIndex === -1) {
            return res.status(404).json({
                success: false,
                message: 'Product not found in cart',
            });
        }

        if (qty === 0) {
            cart.items.splice(itemIndex, 1);
        } else {
            const product = await Product.findById(productId);

            if (!product || !product.isActive) {
                return res.status(404).json({
                    success: false,
                    message: 'Product not found or unavailable',
                });
            }

            if (qty > product.stock) {
                return res.status(400).json({
                    success: false,
                    message: `Insufficient stock. Available stock: ${product.stock}`,
                });
            }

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
        return res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message,
        });
    }
};

const removeCartItem = async (req, res) => {
    try {
        const { productId } = req.params;

        if (!isValidObjectId(productId)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid product ID format',
            });
        }

        const cart = await Cart.findOne({ user: req.user._id });
        if (!cart) {
            return res.status(404).json({
                success: false,
                message: 'Cart not found',
            });
        }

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
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message,
        });
    }
}

const clearCart = async (req, res) => {
    try {
        let cart = await Cart.findOne({ user: req.user._id });

        if (!cart) {
            cart = await Cart.create({ user: req.user._id, items: [] });
        } else {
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
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message,
        });
    }
};

module.exports = {
    getCart,
    addToCart,
    updateCartItem,
    removeCartItem,
    clearCart,
};