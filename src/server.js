// Import dotenv to load environment variables.
const dotenv = require("dotenv");
// Load variables from the .env file.
dotenv.config();

// Import the Express application.
const app = require("./app");
// Import the database connection function.
const connectDB = require("./config/database");

// Set the server port from environment variables or use 5000.
const PORT = process.env.PORT || 5000;

// Connect to Database
// Start the server only after a successful database connection.
connectDB().then(() => {
  app.listen(PORT, () => {
    // Confirm that the server is running.
    console.log(`Server running on port ${PORT}`);
  });
});