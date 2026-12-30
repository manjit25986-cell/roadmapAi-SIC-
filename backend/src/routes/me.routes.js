import { Router } from "express";
import * as controller from "../controllers/me.controller.js";
import { requireAuth } from "../middlewares/auth.middleware.js";

const router = Router();

router.get("/", requireAuth, (_req, res) => res.json({ user: res.locals.user }));
router.get("/roadmaps", requireAuth, controller.listMine);
router.get("/saved", requireAuth, controller.listSaved);

export default router;
