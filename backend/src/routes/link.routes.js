import { Router } from "express";
import * as controller from "../controllers/link.controller.js";
import { requireAuth } from "../middlewares/auth.middleware.js";

const router = Router();

router.delete("/:id", requireAuth, controller.remove);

export default router;
