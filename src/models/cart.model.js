// Import Mongoose to define the cart schemas.
const mongoose = require('mongoose');

// Define the schema for each item inside the cart.
const cartItemSchema = new mongoose.Schema(
    {
        product: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Product',
            required: [true, "Product reference is required"]
        },
        quantity: {
            type: Number,
            required: [true, "Quantity is required"],
            min: [1, "Quantity must be at least 1"],
            default: 1
        },
    },
    // Prevent Mongoose from creating an _id for each cart item.
    { _id: false }
)

// Define the main cart schema.
const cartSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: [true, "User reference is required"],
            unique: true,
            index: true
        },
        items: {
            type: [cartItemSchema],
            default: []
        }
    },
    {
        // Automatically add createdAt and updatedAt fields.
        timestamps: true,
    }
)

// Create and export the Cart model.
module.exports = mongoose.model('Cart', cartSchema);