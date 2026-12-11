import express from "express";
import fs from "node:fs";
import path from "node:path";
import cors from "cors";
import helmet from "helmet";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import { rateLimit } from "express-rate-limit";
import userRoutes from "./routes/user.routes.js";
import productRoutes from "./routes/product.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import orderRoutes from "./routes/order.routes.js";
import addressRoutes from "./routes/address.routes.js";
import reviewRoutes from "./routes/review.routes.js";
import { categoryRoutes } from "./routes/category.route.js";
import { categoryController } from "./controllers/category.controller.js";

dotenv.config();

const app = express();

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: "draft-8",
  legacyHeaders: false,
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
});

const passwordLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
});

app.use(helmet());

app.use(
  cors({
    origin: [
      "http://localhost:5173",
      "http://127.0.0.1:5173",
      "http://localhost:5174",
      "http://127.0.0.1:5174",
      "http://localhost:5175",
      "http://127.0.0.1:5175",
    ],
    credentials: true,
  }),
);

app.use(express.json());
app.use(cookieParser());
const uploadsDirectory = path.resolve("uploads");
app.use(
  "/uploads",
  express.static(uploadsDirectory, { maxAge: "7d", immutable: false }),
);
app.use("/uploads", (req, res, next) => {
  const filename = path.basename(req.path);
  if (!filename) return next();

  const candidateDirectories = [
    path.join(uploadsDirectory, "images", filename),
    path.join(uploadsDirectory, "videos", filename),
  ];
  const existingFile = candidateDirectories.find((candidate) =>
    fs.existsSync(candidate),
  );

  if (!existingFile) return next();
  return res.sendFile(existingFile);
});
app.use("/api/v1", apiLimiter);
app.use("/api/v1/users/login", authLimiter);
app.use("/api/v1/users/forgot-password", passwordLimiter);
app.use("/api/v1/users/reset-password", passwordLimiter);

app.get("/api/v1/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "ALTASH Backend is running",
  });
});

app.use("/api/v1/users", userRoutes);
app.use("/api/v1/products", productRoutes);
app.use("/api/v1/admin", adminRoutes);
app.use("/api/v1/orders", orderRoutes);
app.use("/api/v1/addresses", addressRoutes);
app.use("/api/v1/reviews", reviewRoutes);
app.use("/api/v1/categories", categoryRoutes(categoryController));

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

app.use((err, req, res, next) => {
  if (err?.type === "entity.parse.failed") {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON payload",
    });
  }

  if (err?.code === "LIMIT_FILE_SIZE") {
    return res.status(400).json({
      success: false,
      message: "Media file must be 100 MB or smaller",
    });
  }

  if (err?.code === "LIMIT_UNEXPECTED_FILE") {
    return res
      .status(400)
      .json({ success: false, message: "Choose a valid image or video file" });
  }

  const dbUnavailableCodes = [
    "ECONNREFUSED",
    "P1001",
    "P1002",
    "P1008",
    "P1009",
    "P1017",
    "ER_CON_COUNT_ERROR",
    "PROTOCOL_CONNECTION_LOST",
    "ETIMEDOUT",
  ];

  if (dbUnavailableCodes.includes(err?.code)) {
    return res.status(503).json({
      success: false,
      message: "Database unavailable",
    });
  }

  const statusCode = err?.statusCode ?? 500;
  return res.status(statusCode).json({
    success: false,
    message: statusCode === 500 ? "Internal server error" : err.message,
  });
});

export default app;
