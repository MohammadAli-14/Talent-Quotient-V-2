import express from "express";
import { ENV } from "../lib/env.js";
import { protectRoute } from "../middleware/protectRoute.js";
import {
  createSession,
  endSession,
  getActiveSessions,
  getMyRecentSessions,
  getSessionById,
  joinSession,
} from "../controllers/sessionController.js";

const router = express.Router();

// PUBLIC TEST ROUTE (dev-only)
if (ENV.NODE_ENV !== "production") {
  router.get("/test-public", (req, res) => {
    res.status(200).json({
      message: "Public route works",
      timestamp: new Date().toISOString(),
    });
  });
}

// Protected routes
router.post("/", protectRoute, createSession);
router.get("/active", protectRoute, getActiveSessions);
router.get("/my-recent", protectRoute, getMyRecentSessions);

router.get("/:id", protectRoute, getSessionById);
router.post("/:id/join", protectRoute, joinSession);
router.post("/:id/end", protectRoute, endSession);

export default router;