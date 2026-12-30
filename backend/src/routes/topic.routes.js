import { Router } from "express";
import * as controller from "../controllers/topic.controller.js";
import { requireAuth } from "../middlewares/auth.middleware.js";

const router = Router();

router.patch("/:id", requireAuth, controller.update);
router.delete("/:id", requireAuth, controller.remove);
router.put("/:id/progress", requireAuth, controller.setProgress);
router.post("/:id/resources", requireAuth, controller.addResource);

export default router;
