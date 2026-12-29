const mongoose = require('mongoose');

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
    { _id: false }
);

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
    { _id: false }
);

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
    { _id: false }
);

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
        timestamps: true,
    }
)

module.exports = mongoose.model('Order', orderSchema);