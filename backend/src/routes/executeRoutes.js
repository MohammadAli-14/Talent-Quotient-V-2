import express from "express";
import { protectRoute } from "../middleware/protectRoute.js";
import { runCode } from "../controllers/executeController.js";

const router = express.Router();

router.post("/", protectRoute, runCode);

export default router;
