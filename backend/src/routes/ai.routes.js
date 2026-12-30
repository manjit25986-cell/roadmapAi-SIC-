import express from "express";
import { generateRoadmapController } from "../controllers/ai.controllers.js";
import { requireAuth, optionalAuth} from "../middlewares/auth.middleware.js";

const router = express.Router();

router.post("/generate-roadmap", requireAuth, generateRoadmapController);

export default router;