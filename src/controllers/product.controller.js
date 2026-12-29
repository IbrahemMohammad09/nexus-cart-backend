const mongoose = require('mongoose');
const Product = require("../models/product.model");

// Check if an ID is a valid MongoDB ObjectId.
const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

// Get all active products with filtering and pagination.
const getAllProducts = async (req, res) => {
    try {
        const { category, vendor, search, page = 1, limit = 10 } = req.query;
        const filter = { isActive: true };

        // Filter products by category.
        if (category) {
            filter.category = category.trim().toLowerCase();
        }

        // Validate and filter by vendor.
        if (vendor) {
            if (!isValidObjectId(vendor)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid vendor ID format"
                })
            }
            filter.vendor = vendor;
        }

        // Search products by title or description.
        if (search && search.trim()) {
            const escapedSearch = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
            const regex = new RegExp(escapedSearch, 'i')
            filter.$or = [
                { 'title.en': regex },
                { 'title.de': regex },
                { 'description.en': regex },
                { 'description.de': regex },
            ]
        }

        // Calculate pagination values.
        const pageNum = Math.max(parseInt(page, 10) || 1, 1);
        const limitNum = Math.min(Math.max(parseInt(limit, 10) || 10, 1), 100);
        const skip = (pageNum - 1) * limitNum;

        // Fetch products and total count in parallel.
        const [products, total] = await Promise.all([
            Product.find(filter)
                .populate('vendor', 'name email role')
                .sort({ creatAt: -1 })
                .skip(skip)
                .limit(limitNum),
            Product.countDocuments(filter),
        ])

        res.status(200).json({
            success: true,
            count: products.length,
            total,
            page: pageNum,
            pages: Math.ceil(total / limitNum) || 1,
            data: products
        })
    } catch (error) {
        // Handle server errors.
        res.status(500).json({
            success: false,
            message: 'Server Error',
            error: error.message,
        })
    }

}

// Get a single product by its ID.
const getProductById = async (req, res) => {
    try {
        const { id } = req.params;

        // Validate product ID.
        if (!isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid product ID format'
            })
        }

        // Find the product and populate vendor details.
        const product = await Product.findById(id).populate('vendor', 'name email role');

        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'Product not found',
            })
        }

        res.status(200).json({
            success: true,
            data: product
        })
    } catch (error) {
        // Handle server errors.
        res.status(500).json({
            success: false,
            message: 'Server Error',
            error: error.message,
        });
    }
}

// Create a new product.
const createProduct = async (req, res) => {
    try {
        const { title, description, price, stock, category, images, isActive } = req.body;

        // Admins can choose a vendor; other users use their own ID.
        const vendorId =
            req.user.role === 'admin' && req.body.vendor ? req.body.vendor : req.user._id

        // Validate vendor ID.
        if (!isValidObjectId(vendorId)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid vendor ID format',
            });
        }

        // Save the new product.
        const product = await Product.create({
            vendor: vendorId,
            title,
            description,
            price,
            stock,
            category,
            images,
            isActive,
        });

        // Populate vendor details in the response.
        const populatedProduct = await product.populate('vendor', 'name email role');

        res.status(201).json({
            success: true,
            message: 'Product created successfully',
            data: populatedProduct
        });
    } catch (error) {
        // Handle validation errors.
        if (error.name === 'ValidationError') {
            return res.status(400).json({
                success: false,
                message: 'Validation Error',
                error: error.message
            });
        }

        // Handle server errors.
        res.status(500).json({
            success: false,
            message: 'Server Error',
            error: error.message,
        });
    }
}

// Update an existing product.
const updateProduct = async (req, res) => {
    try {
        const { id } = req.params;

        // Validate product ID.
        if (!isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid product ID format',
            });
        }

        // Find the product.
        const product = await Product.findById(id);

        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'Product not found',
            })
        }

        // Check if the user owns the product or is an admin.
        const isOwner = product.vendor.toString() === req.user._id.toString();
        const isAdmin = req.user.role === 'admin'

        if (!isOwner && !isAdmin) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to update this product',
            });
        }

        const { title, description, price, stock, category, images, isActive, vendor } = req.body;

        // Update only the provided fields.
        if (title !== undefined) {
            product.title = {
                ...product.title.toObject(),
                ...title,
            }
        }

        if (description !== undefined) {
            product.description = {
                ...product.description.toObject(),
                ...description,
            };
        }

        if (price !== undefined) product.price = price;
        if (stock !== undefined) product.stock = stock;
        if (category !== undefined) product.category = category;
        if (images !== undefined) product.images = images;
        if (isActive !== undefined) product.isActive = isActive;

        // Only admins can change the product vendor.
        if (vendor !== undefined && isAdmin) {
            if (!isValidObjectId(vendor)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid vendor ID format',
                });
            }
            product.vendor = vendor;
        }

        await product.save();

        // Fetch the updated product with vendor details.
        const updatedProduct = await Product.findById(product._id).populate(
            'vendor',
            'name email role'
        );
        res.status(200).json({
            success: true,
            message: 'Product updated successfully',
            data: updatedProduct,
        });
    } catch (error) {
        // Handle validation errors.
        if (error.name === 'ValidationError') {
            return res.status(400).json({
                success: false,
                message: 'Validation Error',
                error: error.message,
            });
        }

        // Handle server errors.
        res.status(500).json({
            success: false,
            message: 'Server Error',
            error: error.message,
        });
    }
}

// Delete a product.
const deleteProduct = async (req, res) => {
    try {
        const { id } = req.params;

        // Validate product ID.
        if (!isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid product ID format'
            })
        }

        // Find the product.
        const product = await Product.findById(id);

        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            })
        }

        // Check if the user owns the product or is an admin.
        const isOwner = product.vendor.toString() === req.user._id.toString();
        const isAdmin = req.user.role === 'admin';

        if (!isOwner && !isAdmin) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to delete this product'
            })
        }

        // Delete the product.
        await product.deleteOne();

        res.status(200).json({
            success: true,
            message: 'Product deleted successfully'
        })

    } catch (error) {
        // Handle server errors.
        res.status(500).json({
            success: false,
            message: 'Server Error',
            error: error.message
        })
    }
}

// Export product controllers.
module.exports = {
    getAllProducts,
    getProductById,
    createProduct,
    updateProduct,
    deleteProduct,
}