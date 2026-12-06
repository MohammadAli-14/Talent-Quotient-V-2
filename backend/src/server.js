import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import cors from "cors";
import mongoose from "mongoose";
import { serve } from "inngest/express";
import { clerkMiddleware } from "@clerk/express";

import { ENV, parseAllowedOrigins, validateEnv } from "./lib/env.js";
import { connectDB } from "./lib/db.js";
import { inngest, functions } from "./lib/inngest.js";

import chatRoutes from "./routes/chatRoutes.js";
import sessionRoute from "./routes/sessionRoute.js";
import executeRoutes from "./routes/executeRoutes.js";

validateEnv();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const allowedOrigins = parseAllowedOrigins(ENV.CLIENT_URL);
const allowedOriginRegex = ENV.ALLOWED_ORIGIN_REGEX
  ? new RegExp(ENV.ALLOWED_ORIGIN_REGEX)
  : null;

export const app = express();

app.set("trust proxy", 1);

// Request logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
  next();
});

// Core middleware
app.use(express.json());
app.use(
  cors({
    origin(requestOrigin, callback) {
      if (!requestOrigin) {
        return callback(null, true);
      }

      try {
        const normalizedOrigin = new URL(requestOrigin).origin;
        if (
          allowedOrigins.has(normalizedOrigin) ||
          (allowedOriginRegex && allowedOriginRegex.test(normalizedOrigin))
        ) {
          return callback(null, true);
        }
      } catch {
        // Malformed Origin header is rejected without throwing 500
      }

      return callback(null, false);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// Public health & Inngest webhook routes (mounted before clerkMiddleware)
app.get("/api/health", (req, res) => {
  const isDbConnected = mongoose.connection.readyState === 1;
  res.status(isDbConnected ? 200 : 503).json({
    status: isDbConnected ? "OK" : "DEGRADED",
    db: isDbConnected ? "connected" : "disconnected",
    timestamp: new Date().toISOString(),
    environment: ENV.NODE_ENV,
    routes: ["/api/chat", "/api/sessions", "/api/execute", "/api/inngest"],
  });
});

app.use("/api/inngest", serve({ client: inngest, functions }));

// Dev-only test routes
if (ENV.NODE_ENV !== "production") {
  app.get("/api/test", (req, res) => {
    res.status(200).json({ message: "API is working without auth" });
  });

  app.get("/api/test-protected", (req, res) => {
    res.status(200).json({ message: "Protected route is working" });
  });
}

// Clerk authentication middleware for API routes
app.use(clerkMiddleware());

// Protected API routes
app.use("/api/chat", chatRoutes);
app.use("/api/sessions", sessionRoute);
app.use("/api/execute", executeRoutes);

// API JSON 404 handler
app.use("/api", (req, res) => {
  res.status(404).json({ message: "API route not found" });
});

// Conditional monolithic frontend static serving
const distDir = path.resolve(__dirname, "../../frontend/dist");
const distIndexPath = path.join(distDir, "index.html");

if (
  ENV.NODE_ENV === "production" &&
  ENV.SERVE_FRONTEND === "true" &&
  fs.existsSync(distIndexPath)
) {
  app.use(express.static(distDir));

  app.get("/{*any}", (req, res) => {
    res.sendFile(distIndexPath);
  });
} else {
  app.use((req, res) => {
    res.status(404).json({ message: "Route not found" });
  });
}

// Global 4-arg JSON error handler
app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({ message: "Invalid JSON payload" });
  }

  if (err?.name === "CastError") {
    return res.status(400).json({ message: "Invalid resource ID" });
  }

  if (err?.name === "ValidationError") {
    return res.status(400).json({ message: err.message });
  }

  const statusCode = Number.isInteger(err?.status) ? err.status : 500;
  console.error("Unhandled Express error:", {
    method: req.method,
    path: req.originalUrl,
    statusCode,
    message: err?.message,
  });

  return res.status(statusCode).json({
    message:
      statusCode >= 500 && ENV.NODE_ENV === "production"
        ? "Internal Server Error"
        : err?.message || "Internal Server Error",
  });
});

export const startServer = async () => {
  try {
    await connectDB();
    app.listen(ENV.PORT, () =>
      console.log("Server is running on port:", ENV.PORT)
    );
  } catch (error) {
    console.error("💥 Error starting the server", error);
    process.exit(1);
  }
};

if (process.env.SKIP_SERVER_START !== "true") {
  startServer();
}