import { Router } from "express";
import {
	listQuestionSubmissions,
	listSubmissions,
	submitSolution,
} from "../controllers/submission.controller.js";
import { requireAuthentication } from "../middleware/auth.middleware.js";

const router = Router();

router.post("/:questionId/submission", requireAuthentication, submitSolution);
// Registered before "/:questionId" so the literal path wins over the id route.
router.get("/submissions", requireAuthentication, listSubmissions);
router.get("/:questionId", requireAuthentication, listQuestionSubmissions);

export default router;
