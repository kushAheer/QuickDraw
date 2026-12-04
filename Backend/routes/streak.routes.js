import { Router } from "express";
import { getMyStreak } from "../controllers/streak.controller.js";
import { requireAuthentication } from "../middleware/auth.middleware.js";

const router = Router();

router.get("/me", requireAuthentication, getMyStreak);

export default router;
