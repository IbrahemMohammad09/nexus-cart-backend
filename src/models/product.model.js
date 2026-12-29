// Import Mongoose to define the product schema.
const mongoose = require('mongoose');

// Define a schema for product text in multiple languages.
const localizedTextSchema = new mongoose.Schema(
    {
        en: {
            type: String,
            required: [true, 'English text is required'],
            trim: true,
        },
        de: {
            type: String,
            required: [true, 'German text is required'],
            trim: true,
        },
    },
    // Prevent Mongoose from creating an _id for this subdocument.
    { _id: false }
);

// Define the main product schema.
const productSchema = new mongoose.Schema(
    {
        vendor: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'Vendor reference is required'],
            index: true,
        },
        title: {
            type: localizedTextSchema,
            required: [true, 'Product title is required'],
        },
        description: {
            type: localizedTextSchema,
            required: [true, 'Product description is required'],
        },
        price: {
            type: Number,
            required: [true, 'Product price is required'],
            min: [0, 'Price cannot be negative'],
        },
        stock: {
            type: Number,
            required: [true, 'Product stock is required'],
            min: [0, 'Stock cannot be negative'],
            default: 0,
        },
        category: {
            type: String,
            required: [true, 'Category is required'],
            trim: true,
            lowercase: true,
        },
        images: {
            type: [String],
            default: [],
        },
        isActive: {
            type: Boolean,
            default: true,
        },
    },
    {
        // Automatically add createdAt and updatedAt fields.
        timestamps: true,
    }
);

// Create and export the Product model.
module.exports = mongoose.model('Product', productSchema);