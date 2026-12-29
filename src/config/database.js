const mongoose = require("mongoose");

// Connect to MongoDB.
const connectDB = async () => {
  try {
    // Establish database connection.
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    // Handle connection errors.
    console.log(`Error: ${error.message}`);
    process.exit(1);
  }
};

// Export the connection function.
module.exports = connectDB;