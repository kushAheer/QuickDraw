import { Router } from "express";
import {
	fetchTables,
	tableRowFetch,
} from "../controllers/practice_question.controller.js";

const router = Router();

router.get("/tables/:dbname", fetchTables);
router.get("/table_row/:dbname", tableRowFetch);

export default router;
