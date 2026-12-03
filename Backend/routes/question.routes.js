import { Router } from "express";
import { createQuestion, getQuestionBySlug, getQuestions, submitQuestion } from "../controllers/question.controller.js";
import { requireAuthentication } from "../middleware/auth.middleware.js";

const router = Router();
router.post("/", createQuestion);
router.get("/", getQuestions);
router.get("/slug/:slug", getQuestionBySlug);
router.post("/:id/submissions", submitQuestion);
export default router;
