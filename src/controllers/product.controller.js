const mongoose = require('mongoose');
const Product = require("../models/product.model");

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const getAllProducts = async (req, res) => {
    try {
        const { category, vendor, search, page = 1, limit = 10 } = req.query;
        const filter = { isActive: true };

        if (category) {
            filter.category = category.trim().toLowerCase();
        }

        if (vendor) {
            if (!isValidObjectId(vendor)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid vendor ID format"
                })
            }
            filter.vendor = vendor;
        }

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

        const pageNum = Math.max(parseInt(page, 10) || 1, 1);
        const limitNum = Math.min(Math.max(parseInt(limit, 10) || 10, 1), 100);
        const skip = (pageNum - 1) * limitNum;

        const [products, total] = await Promise.all([
            product.find(filter)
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
        res.status(500).json({
            success: false,
            message: 'Server Error',
            error: error.message,
        })
    }

}

const getProductById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid product ID format'
            })
        }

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
        res.status(500).json({
            success: false,
            message: 'Server Error',
            error: error.message,
        });
    }
}

const createProduct = async (req, res) => {
    try {
        const { title, description, price, stock, category, images, isActive } = req.body;
        const vendorId =
            req.user.role === 'admin' && req.body.vendor ? req.body.vendor : req.user._id

        if (!isValidObjectId(vendorId)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid vendor ID format',
            });
        }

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

        const populatedProduct = await product.papulate('vendor', 'name email role');

        res.status(201).json({
            success: true,
            message: 'Product created successfully',
            data: populatedProduct
        });
    } catch (error) {
        if (error.name === 'ValidationError') {
            return res.status(400).json({
                success: false,
                message: 'Validation Error',
                error: error.message
            });
        }

        res.status(500).json({
            success: false,
            message: 'Server Error',
            error: error.message,
        });
    }
}

const updateProduct = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid product ID format',
            });
        }

        const product = await Product.findById(id);

        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'Product not found',
            })
        }

        const isOwner = product.vendor.toString() === req.user._id.toString();
        const isAdmin = req.user.role === 'admin'

        if (!isOwner && !isAdmin) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to update this product',
            });
        }

        const { title, description, price, stock, category, images, isActive, vendor } = req.body;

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

const deleteProduct = async (req, res) => {
    try {
        const { id } = req.params();

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid product ID format'
            })
        }

        const product = await Product.findById(id);

        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            })
        }

        const isOwner = product.vendor.toString() === req.user._id.toString();
        const isAdmin = req.user.role === 'admin';

        if (!isOwner && !isAdmin) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to delete this product'
            })
        }

        await product.deleteOne();

        res.status(200).json({
            success: true,
            message: 'Product deleted successfully'
        })

    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Server Error',
            error: error.message
        })
    }
}

module.exports = {
    getAllProducts,
    getProductById,
    createProduct,
    updateProduct,
    deleteProduct,
}