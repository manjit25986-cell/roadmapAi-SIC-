import { Router } from "express";
import aiRoutes from "./ai.routes.js";
import roadmapRoutes from "./roadmap.routes.js";
import meRoutes from "./me.routes.js";
import topicRoutes from "./topic.routes.js";
import linkRoutes from "./link.routes.js";
import resourceRoutes from "./resource.routes.js";

const router = Router();

router.use("/ai", aiRoutes);
router.use("/roadmaps", roadmapRoutes);
router.use("/me", meRoutes);
router.use("/topics", topicRoutes);
router.use("/links", linkRoutes);
router.use("/resources", resourceRoutes);

export default router;
