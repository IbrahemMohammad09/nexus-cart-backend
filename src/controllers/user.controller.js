const User = require("../models/user.model")
const mongoose = require('mongoose');

// Check if an ID is a valid MongoDB ObjectId.
const isValidObjectId = (id) => mongoose.isValidObjectId(id);

// Get a user by ID.
const getUserById = async (req, res) => {
    try {
        const { id } = req.params;

        // Validate user ID.
        if (!isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID format"
            });
        }

        // Find the user without the password field.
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
        // Handle server errors.
        res.status(500).json({
            success: false,
            message: "Server Error",
            error: error.message
        })
    }
}

// Update a user by ID.
const updateUserById = async (req, res) => {
    try {
        const { id } = req.params;

        // Validate user ID.
        if (!isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid User Id format"
            });
        }

        // Find the user.
        const user = await User.findById(id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not Found"
            });
        }

        const { name, email, password, role, language, ...extraFields } = req.body

        // Update the user's name.
        if (name !== undefined) {
            user.name = name;
        }

        // Check if the email is already in use.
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

        // Validate and update the user's role.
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

        // Validate and update the user's language.
        if (language !== undefined) {
            if (!['en', 'de'].includes(language)) {
                return res.status(400).json({
                    success: false,
                    message: "Language must be either 'en' or 'de'",
                })
            }
            user.language = language
        }

        // Validate and update the password.
        if (password !== undefined) {
            if (password < 6) {
                return res.status(400).json({
                    success: false,
                    message: 'password must be at least 6 characters'
                })
            }
            user.password = password
        }

        // Update additional fields except protected fields.
        const disallowedKeys = ['_id', 'createdAt', 'updatedAt', '__v'];
        for (const [key, value] of Object.entries(extraFields)) {
            if (!disallowedKeys.includes(key) && value !== undefined) {
                user[key] = value;
            }
        }

        await user.save();

        // Get the updated user without the password.
        const updatedUser = await User.findById(user._id).select('-password');

        res.status(200).json({
            success: true,
            message: 'User updated successfully',
            data: updatedUser,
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

// Delete a user by ID.
const deleteUserById = async (req, res) => {
    try {
        const { id } = req.params

        // Validate user ID.
        if (!isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid user ID format'
            })
        }

        // Prevent admins from deleting their own account.
        if (req.user._id.toString() === id) {
            return res.status(400).json({
                success: false,
                message: 'Admin con not delete their own account'
            })
        }

        // Delete the user without returning the password.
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
        // Handle server errors.
        res.status(500).json({
            success: false,
            message: 'Server Error',
            error: error.message
        })
    }
}

// Update the current user's profile.
const updateProfile = async (req, res) => {
    try {
        // Find the currently logged-in user.
        const user = await User.findById(req.user._id);

        if (!user) {
            return res.status(400).json({
                success: false,
                message: 'User not Found'
            })
        }

        const { name, email, password, language, role, ...extraFields } = req.body;

        // Update the user's name.
        if (name !== undefined) {
            user.name = name;
        }

        // Check if the new email is already in use.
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

        // Validate and update the user's language.
        if (language !== undefined) {
            if (!['en', 'de'].includes(language)) {
                return res.status(400).json({
                    success: false,
                    message: "Language must be either 'en' or 'de'",
                })
            }
            user.language = language;
        }

        // Validate and update the password.
        if (password !== undefined) {
            if (password.length < 6) {
                return res.status(400).json({
                    success: false,
                    message: 'Password must be at least 6 characters',
                })
            }
            user.password = password;
        }

        // Only admins can change user roles.
        if (role !== undefined) {
            if (req.user.role !== 'admin') {
                return res.status(403).json({
                    success: false,
                    message: 'Only admin can change user role',
                })
            }
            user.role = role
        }

        // Update additional fields except protected fields.
        const disallowedKeys = ['_id', 'createdAt', 'updatedAt', '__v'];
        for (const [key, value] of Object.entries(extraFields)) {
            if (!disallowedKeys.includes(key) && value !== undefined) {
                user[key] = value;
            }
        }

        await user.save();

        // Get the updated user without the password.
        const updateUser = await User.findById(user._id).select('-password')

        res.status(200).json({
            success: true,
            message: 'User data updated successfully',
            data: updateUser,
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

// Get all users without their passwords.
const getAllUsers = async (req, res) => {
    try {
        const users = await User.find().select('-password').sort({ createdAt: -1 })

        res.status(200).json({
            success: true,
            count: users.length,
            data: users,
        })
    } catch (error) {
        // Handle server errors.
        res.status(500).json({
            success: false,
            message: "Server Error",
            error: error.message,
        })
    }
}

// Export user controllers.
module.exports = {
    updateProfile,
    getAllUsers,
    getUserById,
    updateUserById,
    deleteUserById,
};