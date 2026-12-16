const express = require("express");
const dotenv = require("dotenv");
const path = require("path");
const mongoose = require("mongoose");
const cors = require("cors");
const connectDB = require("./config/db");
const authRoutes = require("./routes/authroutes");
const recipeRoutes = require("./routes/recipeRoutes");
const adminRoutes = require("./routes/adminRoutes");
const aiRoutes = require("./routes/aiRoutes");

dotenv.config({ path: path.join(__dirname, ".env") });

const app = express();
const allowedOrigins = (
  process.env.CORS_ORIGIN ||
  "http://localhost:3000,https://hungry-hub-two.vercel.app"
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: "1mb" }));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
app.use("/api/auth", authRoutes);
app.use("/api/recipes", recipeRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/ai", aiRoutes);
app.get("/health", (req, res) => {
  const isDatabaseConnected = mongoose.connection.readyState === 1;
  res.status(isDatabaseConnected ? 200 : 503).json({
    status: isDatabaseConnected ? "ok" : "unavailable",
  });
});
app.get("/", (req, res) => {
  res.send("API is running");
});
app.use((req, res) => {
  res.status(404).json({ message: "Not found" });
});
app.use((error, req, res, next) => {
  console.error(error);
  if (res.headersSent) return next(error);

  const status = error.code === "LIMIT_FILE_SIZE"
    ? 413
    : error.status || error.statusCode || 500;
  res.status(status).json({
    message: status >= 500 ? "Server error" : error.message,
  });
});

const startServer = async () => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET must be set before starting the server");
  }

  await connectDB();
  const port = Number(process.env.PORT) || 5000;
  return app.listen(port, () => {
    console.log(`Server listening on port ${port}`);
  });
};

if (require.main === module) {
  startServer().catch((error) => {
    console.error("Failed to start server:", error.message);
    process.exitCode = 1;
  });
}

module.exports = { app, startServer };
