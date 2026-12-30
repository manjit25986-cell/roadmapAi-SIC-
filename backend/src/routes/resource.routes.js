import { Router } from "express";
import * as controller from "../controllers/resource.controller.js";
import { requireAuth } from "../middlewares/auth.middleware.js";

const router = Router();

router.patch("/:id", requireAuth, controller.update);
router.delete("/:id", requireAuth, controller.remove);

export default router;
