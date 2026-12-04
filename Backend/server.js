import app from "./app.js";
import { startDailyChallengeScheduler } from "./services/dailyChallenge.scheduler.js";

const port = Number(process.env.PORT ?? 5000);
const stopDailyChallengeScheduler = startDailyChallengeScheduler();

const server = app.listen(port, () => {
    console.log(`QuickDraw API listening on port ${port}`);
});

const shutdown = (signal) => {
	stopDailyChallengeScheduler();
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 10_000).unref();
    console.log(`${signal} received; shutting down`);
};

process.once("SIGINT", () => shutdown("SIGINT"));
process.once("SIGTERM", () => shutdown("SIGTERM"));
