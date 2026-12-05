import dotenv from "dotenv";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import sqlEngineRoutes from "./routes/sql_engine.routes.js";
import questionRoutes from "./routes/question.routes.js";
import practiceQuestionRoutes from "./routes/practice_question.routes.js";
import authRoutes from "./routes/auth.routes.js";
import streakRoutes from "./routes/streak.routes.js";
import submissionRoutes from "./routes/submission.routes.js";

dotenv.config();

const app = express();

app.use(
	cors({
		origin: process.env.CLIENT_URL ?? "http://localhost:5173",
		credentials: true,
	}),
);
app.use(express.json());
app.use(cookieParser());
app.use("/api/auth", authRoutes);
app.use("/api/streaks", streakRoutes);
app.use("/api/sql", sqlEngineRoutes);
app.use("/api/questions", questionRoutes);
app.use("/api", practiceQuestionRoutes);
// Mounted last: its "/:questionId" route must not shadow the specific routers above.
app.use("/api", submissionRoutes);

app.get("/", async (req, res) => {
	res.send("Hello World!");
});

export default app;
