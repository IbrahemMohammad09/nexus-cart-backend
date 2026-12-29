// Import Express and required middleware packages.
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");

// Import application route files.
const authRoutes = require("./routes/auth.routes");
const userRoutes = require("./routes/user.routes");
const productRoutes = require("./routes/product.routes");
const cartRoutes = require("./routes/cart.routes");

// Create the Express application.
const app = express();

// Security & Utility Middlewares
// Set security-related HTTP headers.
app.use(helmet());
// Enable Cross-Origin Resource Sharing.
app.use(cors());
// Parse incoming JSON request bodies.
app.use(express.json());

// Morgan logger for development environment
// Log HTTP requests only in development mode.
if (process.env.NODE_ENV === "development") {
  app.use(morgan("dev"));
}

// Routes
// Mount authentication routes.
app.use("/api/auth", authRoutes);
// Mount user management routes.
app.use("/api/users", userRoutes);
// Mount product management routes.
app.use("/api/products", productRoutes);
// Mount shopping cart routes.
app.use("/api/cart", cartRoutes);

// Test Root Route
// app.get("/", (req, res) => {
//   res.status(200).json({
//     success: true,
//     message:
//       "Welcome to Nexus Cart Backend API (Multi-Vendor & Multi-Language Core)",
//   });
// });

// Handle 404 Undefined Routes
// Return a 404 response when no matching route is found.
app.use((req, res, next) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`,
  });
});

// Export the Express application.
module.exports = app;