import { Router } from "express";
import {
	createQuestion,
	getQuestionBySlug,
	getQuestionExpectedOutput,
	getQuestions,
	submitQuestion,
} from "../controllers/question.controller.js";
import { requireAuthentication } from "../middleware/auth.middleware.js";

const router = Router();
router.post("/", createQuestion);
router.get("/", getQuestions);
router.get("/slug/:slug", getQuestionBySlug);
router.get("/slug/:slug/expected", getQuestionExpectedOutput);
router.post("/:id/submissions", requireAuthentication, submitQuestion);
export default router;
