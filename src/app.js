const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");


const authRoutes = require("./routes/auth.routes");
const userRoutes = require("./routes/user.routes");
const productRoutes = require("./routes/product.routes");
const cartRoutes = require("./routes/cart.routes");

const app = express();

//Security & Utility Middlewares
app.use(helmet());
app.use(cors());
app.use(express.json());

// Morgan logger for development environment
if (process.env.NODE_ENV === "development") {
  app.use(morgan("dev"));
}

//Routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/products", productRoutes);
app.use("/api/cart", cartRoutes);

//Test Root Route
// app.get("/", (req, res) => {
//   res.status(200).json({
//     success: true,
//     message:
//       "Welcome to Nexus Cart Backend API (Multi-Vendor & Multi-Language Core)",
//   });
// });

// Handle 404 Undefined Routes
app.use((req, res, next) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`,
  });
});

module.exports = app;
