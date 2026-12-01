const User = require("../models/user.model")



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
};