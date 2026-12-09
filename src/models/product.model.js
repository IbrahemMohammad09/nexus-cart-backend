const mongoose = require('mongoose');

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
    { _id: false }
);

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
        timestamps: true,
    }
);

module.exports = mongoose.model('Product', productSchema);