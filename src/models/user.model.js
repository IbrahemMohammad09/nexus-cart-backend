// Import Mongoose to define the user schema.
const mongoose = require("mongoose");
// Import bcrypt to hash passwords securely.
const bcrypt = require("bcryptjs");

// Define the main user schema.
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [6, "Password must be at least 6 characters"],
    },
    role: {
      type: String,
      // Restrict users to the supported roles.
      enum: ["customer", "vendor", "admin", "delivery"],
      default: "customer",
    },
    language: {
      type: String,
      // Allow only English and German.
      enum: ["en", "de"],
      default: "en",
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
  },
  {
    // Automatically add createdAt and updatedAt fields.
    timestamps: true,
  },
);

// Hash the password before saving the user.
userSchema.pre("save", async function () {
  // Skip hashing if the password has not been modified.
  if (!this.isModified("password")) return;

  try {
    // Generate a salt with 10 rounds.
    const salt = await bcrypt.genSalt(10);
    // Hash the password using the generated salt.
    this.password = await bcrypt.hash(this.password, salt);

  } catch (error) {
    // Pass the error to Mongoose.
    throw(error);
  }
});

// Create the User model from the schema.
const User = mongoose.model("User", userSchema);

// Export the User model.
module.exports = User;