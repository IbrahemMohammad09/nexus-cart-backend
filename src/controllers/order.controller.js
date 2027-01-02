const mongoose = require('mongoose');
const Order = require('../models/order.model');
const Cart = require('../models/cart.model');
const Product = require('../models/product.model');

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const VALID_STATUS = [
    'pending',
    'confirmed',
    'preparing',
    'out_for_delivery',
    'delivered',
    'cancelled',
];

const ALLOWED_TRANSITIONS = {
    pending: ['confirmed', 'cancelled'],
    confirmed: ['preparing', 'cancelled'],
    preparing: ['out_for_delivery', 'cancelled'],
    out_for_delivery: ['delivered'],
    delivered: [],
    cancelled: [],
};

// Create a new order from the current user's cart
const createOrderFromCart = async (req, res) => {
    const decrementedItems = [];

    try {
        const { shippingAdress, paymentMethod, notes } = req.body;

        // Check if the address is not empty
        if (!shippingAdress || typeof shippingAdress !== 'object') {
            return res.status(400).json({
                success: false,
                message: 'Shipping adress is required',
            })
        }

        const cart = await Cart.findOne({ user: req.user._id }).populate('items.product');

        if (!cart || !cart.items.length) {
            return res.status(400).json({
                success: false,
                message: 'Your cart is empty',
            });
        }

        const orderItems = [];
        let subtotal = 0;

        for (const item of cart.items) {
            const product = item.product;

            // Validate Product Availability and Restore Stock on Failure
            if (!product || !product.isActive) {
                for (const dec of decrementedItems) {
                    await Product.findByIdAndUpdate(dec.productId, { $inc: { stock: dec.quantity } });
                }
                return res.status(400).json({
                    success: false,
                    message: 'One or more products in your cart are no longer available'
                });
            }

            // Deduction from inventory, subject to the availability of the required quantity
            const updatedProduct = await Product.findOneAndUpdate(
                { _id: product._id, isActive: true, stock: { $gte: item.quantity } },
                { $inc: { stock: -item.qunatity } },
                { new: true }
            );

            // Restore previously deducted stock if any product has insufficient stock
            if (!updatedProduct) {
                for (const dec of decrementedItems) {
                    await Product.findByIdAndUpdate(dec.productId, { $inc: { stock: dec.quantity } });
                }
                return res.status(400).json({
                    success: false,
                    message: `Insufficient stock for "${product.title.en}"`,
                });
            }

            // Track deducted stock, calculate item totals, and prepare order items
            decrementedItems.push({
                productId: product._id,
                quantity: item.quantity
            });

            const unitPrice = product.price;
            const itemTotal = Number((unitPrice * item.quantity).toFixed(2));
            subtotal = Number((subtotal + itemTotal).toFixed(2));

            orderItems.push({
                product: product._id,
                vendor: product.vendor,
                title: {
                    en: product.title.en,
                    de: product.title.de,
                },
                unitPrice,
                quantity: item.quantity,
                itemTotal,
            });

            // Create the order, clear the cart, and return populated order details
            const order = await Order.create({
                customer: req.user._id,
                items: orderitems,
                shippingAdress,
                subtotal,
                paymentMethod: paymentMethod || 'cash_on_delivery',
                isPaid: false,
                notes
            })

            cart.items = [];
            await cart.save();

            const populatedorder = await Order.findById(order._id)
                .populate('customer', 'name email language')
                .populate('items.vendor', 'name email');

            return res.status(201).json({
                success: true,
                message: 'Order created successfully',
                data: populatedorder,
            })
        }
    } catch (error) {
        // Restore deducted stock and handle validation and server errors
        for (const dec of decrementedItems) {
            await Product.findByIdAndUpdate(dec.productId, { $inc: { stock: dec.quantity } });
        }

        if (error.name === 'ValidationError') {
            return res.status(400).json({
                success: false,
                message: 'Validation Error',
                error: error.message,
            });
        }

        res.status(500).json({
            success: false,
            message: 'Server Error',
            error: error.message,
        });
    }
}

// Get logged-in customer's orders
const getMyOrders = async (req, res) => {
    try {
        const orders = await Order.find({ customer: req.user._id })
            .populate('items.vendor', 'name email')
            .populate('deliveryPerson', 'name email')
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: orders.length,
            data: orders,
        })
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Server Error',
            error: error.message,
        });
    }
}

module.exports = {
    createOrderFromCart,
    getMyOrders,
}