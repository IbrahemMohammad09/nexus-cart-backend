// Import Mongoose to define the order schemas.
const mongoose = require('mongoose');

// Define a schema for storing product text in multiple languages.
const localizedTextSnapshotSchema = new mongoose.Schema(
    {
        en: {
            type: String,
            required: true,
            trim: true
        },
        de: {
            type: String,
            required: true,
            trim: true
        }
    },
    // Prevent Mongoose from creating an _id for this subdocument.
    { _id: false }
);

// Define the schema for each item inside an order.
const orderItemSchema = new mongoose.Schema(
    {
        product: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Product',
            required: [true, "Product reference is required"]
        },
        vendor: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'Vendor reference is required'],
            index: true,
        },
        title: {
            type: localizedTextSnapshotSchema,
            required: [true, 'Product title snapshot is required'],
        },
        unitPrice: {
            type: Number,
            required: [true, 'Unit price is required'],
            min: [0, 'Unit price cannot be negative'],
        },
        quantity: {
            type: Number,
            required: [true, 'Quantity is required'],
            min: [1, 'Quantity must be at least 1'],
        },
        itemTotal: {
            type: Number,
            required: [true, 'Item total is required'],
            min: [0, 'Item total cannot be negative'],
        },
    },
    // Prevent Mongoose from creating an _id for each order item.
    { _id: false }
);

// Define the schema for the customer's shipping address.
const shippingAddressSchema = new mongoose.Schema(
    {
        fullName: {
            type: String,
            required: [true, 'Recipient full name is required'],
            trim: true
        },
        street: {
            type: String,
            required: [true, 'Street address is required'],
            trim: true
        },
        city: {
            type: String,
            required: [true, 'City is required'],
            trim: true
        },
        postalCode: {
            type: String,
            required: [true, 'Postal code is required'],
            trim: true
        },
        country: {
            type: String,
            required: [true, 'Country is required'],
            trim: true
        },
        phone: {
            type: String,
            required: [true, 'Phone number is required'],
            trim: true
        },
    },
    // Prevent Mongoose from creating an _id for the address.
    { _id: false }
);

// Define the main order schema.
const orderSchema = new mongoose.Schema(
    {
        customer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'Customer reference is required'],
            index: true,
        },
        deliveryPerson: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            default: null,
            index: true,
        },
        items: {
            type: [orderItemSchema],
            // Ensure that every order contains at least one item.
            validate: {
                validator: (val) => Array.isArray(val) && val.length > 0,
                message: 'Order must contain at least one item',
            },
        },
        shippingAddress: {
            type: shippingAddressSchema,
            required: [true, 'Shipping address is required'],
        },
        subtotal: {
            type: Number,
            required: [true, 'Subtotal is required'],
            min: [0, 'Subtotal cannot be negative'],
        },
        status: {
            type: String,
            // Restrict the order status to the listed values.
            enum: [
                'pending',
                'confirmed',
                'preparing',
                'out_for_delivery',
                'delivered',
                'cancelled',
            ],
            default: 'pending',
            index: true,
        },
        paymentMethod: {
            type: String,
            // Allow only the supported payment methods.
            enum: ['cash_on_delivery', 'card', 'online'],
            default: 'cash_on_delivery',
        },
        isPaid: {
            type: Boolean,
            default: false,
        },
        paidAt: {
            type: Date,
            default: null,
        },
        deliveredAt: {
            type: Date,
            default: null,
        },
        notes: {
            type: String,
            trim: true,
            maxlength: [500, 'Notes cannot exceed 500 characters'],
        },
    },
    {
        // Automatically add createdAt and updatedAt fields.
        timestamps: true,
    }
)

// Create and export the Order model.
module.exports = mongoose.model('Order', orderSchema);