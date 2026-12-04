import { generateDailyChallenges } from "./dailyChallenge.service.js";

const MAX_TIMEOUT_MS = 2_147_000_000;

const getLocalParts = (date, timeZone) => {
	const parts = new Intl.DateTimeFormat("en-GB", {
		timeZone,
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
		hour: "2-digit",
		minute: "2-digit",
		second: "2-digit",
		hourCycle: "h23",
	}).formatToParts(date);
	return Object.fromEntries(parts.map(({ type, value }) => [type, Number(value)]));
};

const localTimeToUtc = (dateParts, hour, minute, timeZone) => {
	const desired = Date.UTC(
		dateParts.year,
		dateParts.month - 1,
		dateParts.day,
		hour,
		minute,
	);
	let candidate = desired;

	// Correct the UTC guess until it displays as the requested wall-clock time.
	for (let attempt = 0; attempt < 4; attempt += 1) {
		const local = getLocalParts(new Date(candidate), timeZone);
		const represented = Date.UTC(
			local.year,
			local.month - 1,
			local.day,
			local.hour,
			local.minute,
			local.second,
		);
		const difference = desired - represented;
		candidate += difference;
		if (difference === 0) break;
	}

	return new Date(candidate);
};

const nextRunAt = (now, hour, minute, timeZone) => {
	const today = getLocalParts(now, timeZone);
	let target = localTimeToUtc(today, hour, minute, timeZone);
	if (target <= now) {
		const tomorrow = new Date(Date.UTC(today.year, today.month - 1, today.day + 1));
		const nextDay = {
			year: tomorrow.getUTCFullYear(),
			month: tomorrow.getUTCMonth() + 1,
			day: tomorrow.getUTCDate(),
		};
		target = localTimeToUtc(nextDay, hour, minute, timeZone);
	}
	return target;
};

/** Starts a configurable daily job and returns a function that stops its timer. */
export const startDailyChallengeScheduler = ({
	generate = generateDailyChallenges,
	clock = () => new Date(),
	hour = Number(process.env.DAILY_CHALLENGE_HOUR ?? 0),
	minute = Number(process.env.DAILY_CHALLENGE_MINUTE ?? 0),
	timeZone = process.env.DAILY_CHALLENGE_TIME_ZONE ?? "Asia/Kolkata",
	runOnStart = true,
} = {}) => {
	if (!Number.isInteger(hour) || hour < 0 || hour > 23) {
		throw new Error("DAILY_CHALLENGE_HOUR must be an integer from 0 to 23");
	}
	if (!Number.isInteger(minute) || minute < 0 || minute > 59) {
		throw new Error("DAILY_CHALLENGE_MINUTE must be an integer from 0 to 59");
	}

	let stopped = false;
	let timer;

	const runJob = async (reason) => {
		try {
			const result = await generate();
			console.log(`Daily challenge job (${reason}) completed`, result);
		} catch (error) {
			console.error(`Daily challenge job (${reason}) failed`, error);
		}
	};

	const scheduleNext = () => {
		if (stopped) return;
		const now = clock();
		const runAt = nextRunAt(now, hour, minute, timeZone);
		const delay = Math.max(0, runAt.getTime() - now.getTime());

		timer = setTimeout(async () => {
			await runJob("scheduled");
			scheduleNext();
		}, Math.min(delay, MAX_TIMEOUT_MS));
	};

	const startupTime = clock();
	const scheduledTimeToday = localTimeToUtc(
		getLocalParts(startupTime, timeZone),
		hour,
		minute,
		timeZone,
	);
	if (runOnStart && startupTime >= scheduledTimeToday) {
		void runJob("startup catch-up");
	}
	scheduleNext();

	return () => {
		stopped = true;
		clearTimeout(timer);
	};
};
