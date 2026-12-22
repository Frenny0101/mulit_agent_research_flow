const express = require("express");
const cors = require("cors");
const authRoutes = require("./routes/authRoutes");
const researchRoutes = require("./routes/researchRoutes");
const { notFound, errorHandler } = require("./middleware/errorMiddleware");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Health check
app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    stack: "MERN (MongoDB + Express + React + Node.js)",
  });
});

// Routes
app.use("/api/auth", authRoutes);
app.use("/api", researchRoutes);

// Error handling
app.use(notFound);
app.use(errorHandler);

module.exports = app;
