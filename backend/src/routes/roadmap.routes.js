import { Router } from "express";
import * as controller from "../controllers/roadmap.controller.js";
import { optionalAuth, requireAuth } from "../middlewares/auth.middleware.js";

const router = Router();

router.get("/", controller.listPublic);
router.get("/:slug", optionalAuth, controller.getBySlug);
router.patch("/:id", requireAuth, controller.update);
router.delete("/:id", requireAuth, controller.remove);
router.post("/:id/topics", requireAuth, controller.addTopic);
router.post("/:id/links", requireAuth, controller.addLink);
router.get("/:id/progress", requireAuth, controller.getProgress);
router.put("/:id/save", requireAuth, controller.save);
router.delete("/:id/save", requireAuth, controller.unsave);
router.post("/:id/copy", requireAuth, controller.copy);
router.patch("/:id/schedule", requireAuth, controller.updateSchedule);

export default router;
