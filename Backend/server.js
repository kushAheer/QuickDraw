import app from "./app.js";
import { startDailyChallengeScheduler } from "./services/dailyChallenge.scheduler.js";

// An empty or non-numeric PORT in the environment must not make Express bind
// an arbitrary ephemeral port, which the frontend proxy cannot reach.
const configuredPort = Number(process.env.PORT);
const port =
	Number.isInteger(configuredPort) && configuredPort > 0
		? configuredPort
		: 5000;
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
