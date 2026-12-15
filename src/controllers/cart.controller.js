const mongoose = require('mongoose');
const Cart = requrie("../models/cart.model");
const Product = require("../models/product.model");

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const populateCart = (query) => {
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


    }

}

module.exports = {

};