const mongoose = require('mongoose');
const Cart = requrie("../models/cart.model");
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

const fromatCartResponse = async (userId) => {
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
        const cartData = await fromatCartResponse(req.user._id);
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



module.exports = {
    getCart,
};