const User = require("../models/user.model")
const mongoose = require('mongoose');

const isValidObjectId = (id) => mongoose.isValidObjectId(id);

const getUserById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID format"
            });
        }

        const user = await User.findById(id).select('-password');

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        res.status(200).json({
            success: true,
            data: user
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Server Error",
            error: error.message
        })
    }
}

const updateUserById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid User Id format"
            });
        }

        const user = await User.findById(id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not Found"
            });
        }

        const { name, email, password, role, language, ...extraFields } = req.body

        if (name !== undefined) {
            user.name = name;
        }

        if (email !== undefined && email !== user.email) {
            const emailExists = await User.findOne({ email });
            if (emailExists) {
                return res.status(400).json({
                    success: false,
                    message: "Email is already in use"
                })
            }
            user.email = email
        }

        if (role !== undefined) {
            const allowedRoles = ['customer', 'vendor', 'admin', 'delivery'];
            if (!allowedRoles.includes(role)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid role value'
                })
            }
            user.role = role
        }

        if (language !== undefined) {
            if (!['en', 'de'].includes(language)) {
                return res.status(400).json({
                    success: false,
                    message: "Language must be either 'en' or 'de'",
                })
            }
            user.language = language
        }

        if (password !== undefined) {
            if (password < 6) {
                return res.status(400).json({
                    success: false,
                    message: 'password must be at least 6 characters'
                })
            }
            user.password = password
        }

        const disallowedKeys = ['_id', 'createdAt', 'updatedAt', '__v'];
        for (const [key, value] of Object.entries(extraFields)) {
            if (!disallowedKeys.includes(key) && value !== undefined) {
                user[key] = value;
            }
        }

        await user.save();

        const updatedUser = await User.findById(user._id).select('-password');

        res.status(200).json({
            success: true,
            message: 'User updated successfully',
            data: updatedUser,
        })

    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Server Error',
            error: error.message
        })
    }
}

const deleteUserById = async (req, res) => {
    try {
        const { id } = req.params

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid user ID format'
            })
        }

        if (req.user._id.toString() === id) {
            return res.status(400).json({
                success: false,
                message: 'Admin con not delete their own account'
            })
        }

        const deletedUser = await User.findByIdAndDelete(id).select('-password')

        if (!deletedUser) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            })
        }

        res.status(200).json({
            success: true,
            message: 'User deleted successfully',
            data: deletedUser,
        })
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Server Error',
            error: error.message
        })
    }
}

const updateProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user._id);

        if (!user) {
            return res.status(400).json({
                success: false,
                message: 'User not Found'
            })
        }

        const { name, email, password, language, role, ...extraFields } = req.body;

        if (name !== undefined) {
            user.name = name;
        }

        if (email !== undefined && email !== user.email) {
            const emailExists = await User.findOne({ email });
            if (emailExists) {
                return res.status(400).json({
                    success: false,
                    message: 'Email is already in use',
                })
            }
            user.email = email;
        }

        if (language !== undefined) {
            if (!['en', 'de'].includes(language)) {
                return res.status(400).json({
                    success: false,
                    message: "Language must be either 'en' or 'de'",
                })
            }
            user.language = language;
        }

        if (password !== undefined) {
            if (password.length < 6) {
                return res.status(400).json({
                    success: false,
                    message: 'Password must be at least 6 characters',
                })
            }
            user.password = password;
        }

        if (role !== undefined) {
            if (req.user.role !== 'admin') {
                return res.status(403).json({
                    success: false,
                    message: 'Only admin can change user role',
                })
            }
            user.role = role
        }

        const disallowedKeys = ['_id', 'createdAt', 'updatedAt', '__v'];
        for (const [key, value] of Object.entries(extraFields)) {
            if (!disallowedKeys.includes(key) && value !== undefined) {
                user[key] = value;
            }
        }

        await user.save();

        const updateUser = await User.findById(user._id).select('-password')

        res.status(200).json({
            success: true,
            message: 'User data updated successfully',
            data: updateUser,
        })
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Server Error',
            error: error.message,
        });
    }
}

const getAllUsers = async (req, res) => {
    try {
        const users = await User.find().select('-password').sort({ createdAt: -1 })

        res.status(200).json({
            success: true,
            count: users.length,
            data: users,
        })
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Server Error",
            error: error.message,
        })
    }
}

module.exports = {
    updateProfile,
    getAllUsers,
    getUserById,
    updateUserById,
    deleteUserById,
};