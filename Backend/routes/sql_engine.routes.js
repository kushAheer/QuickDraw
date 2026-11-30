import { Router } from "express";
import { runQuery } from "../sql_engine/index.js";

const router = Router();

router.post("/execute", async (req, res) => {
    const outcome = await runQuery(req.body);
    const httpStatus = outcome.status === "SUCCESS" ? 200 : outcome.status === "RUNTIME_ERROR" ? 500 : 400;
    res.status(httpStatus).json(outcome);
});

export default router;
