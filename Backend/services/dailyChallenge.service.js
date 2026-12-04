import { randomInt } from "node:crypto";
import { getPrismaClient } from "../utils/prisma.utils.js";

const DEFAULT_TIME_ZONE = "Asia/Kolkata";

const dateKeyInTimeZone = (date, timeZone) => {
	const parts = new Intl.DateTimeFormat("en-CA", {
		timeZone,
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
	}).formatToParts(date);
	const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
	return `${values.year}-${values.month}-${values.day}`;
};

const previousDateKey = (dateKey) => {
	const [year, month, day] = dateKey.split("-").map(Number);
	return new Date(Date.UTC(year, month - 1, day - 1)).toISOString().slice(0, 10);
};

const dateOnlyValue = (dateKey) => new Date(`${dateKey}T00:00:00.000Z`);

export const createDailyChallengeService = ({
	prismaClient,
	clock = () => new Date(),
	chooseQuestion = (questions) => questions[randomInt(questions.length)],
	timeZone = process.env.DAILY_CHALLENGE_TIME_ZONE ?? DEFAULT_TIME_ZONE,
} = {}) => {
	const getDb = async () => prismaClient ?? (await getPrismaClient());

	const generateDailyChallenges = async () => {
		const db = await getDb();
		const generatedAt = clock();
		const challengeDate = dateKeyInTimeZone(generatedAt, timeZone);
		const questions = await db.Questions.findMany({
			select: { id: true, time_limit_ms: true },
		});

		if (questions.length === 0) {
			return { challengeDate, created: 0, skipped: 0, failed: 0, reason: "No questions exist" };
		}

		const users = await db.User.findMany({
			where: { is_active: true },
			select: { user_id: true },
		});

		let created = 0;
		let skipped = 0;
		let failed = 0;
		const startDate = generatedAt;
		const endDate = new Date(startDate.getTime() + 24 * 60 * 60 * 1000);
		const yesterdayKey = previousDateKey(challengeDate);

		for (const user of users) {
			try {
				const previousChallenge = await db.daily_challenges.findUnique({
					where: { slug: `daily-${yesterdayKey}-user-${user.user_id}` },
					select: { id: true },
				});

				if (previousChallenge) {
					await db.$transaction(async (tx) => {
					const [history, streakUser] = await Promise.all([
						tx.user_streak_history.findUnique({
							where: {
								user_id_challenge_id: {
									user_id: user.user_id,
									challenge_id: previousChallenge.id,
								},
							},
						}),
						tx.User.findUnique({
							where: { user_id: user.user_id },
							select: { current_streak: true, last_streak_date: true },
						}),
					]);
					if (!streakUser) return;

					const lastStreakDateKey = streakUser.last_streak_date
						? streakUser.last_streak_date.toISOString().slice(0, 10)
						: null;
					const solvedYesterday =
						history?.streak_earned === true ||
						lastStreakDateKey === yesterdayKey;
					const historyData = {
						activity_date: dateOnlyValue(yesterdayKey),
						problem_solved: solvedYesterday,
						streak_earned: solvedYesterday,
					};

					if (!history) {
						await tx.user_streak_history.create({
							data: {
								user_id: user.user_id,
								challenge_id: previousChallenge.id,
								...historyData,
							},
						});
					} else if (!history.streak_earned && solvedYesterday) {
						await tx.user_streak_history.update({
							where: { id: history.id },
							data: historyData,
						});
					}

					// Keep a streak earned today; otherwise a missed prior challenge breaks it.
					if (
						!solvedYesterday &&
						lastStreakDateKey !== challengeDate &&
						streakUser.current_streak !== 0
					) {
						await tx.User.update({
							where: { user_id: user.user_id },
							data: { current_streak: 0 },
						});
					}
					});
				}
			} catch (error) {
				if (error?.code !== "P2002") {
					failed += 1;
					console.error(`Could not reconcile streak for user ${user.user_id}`, error);
					continue;
				}
			}

			// The stable per-user/date slug makes retries and overlapping schedulers safe.
			const slug = `daily-${challengeDate}-user-${user.user_id}`;
			const existing = await db.daily_challenges.findUnique({ where: { slug } });
			if (existing) {
				skipped += 1;
				continue;
			}

			const question = chooseQuestion(questions);
			try {
				await db.$transaction(async (tx) => {
					const challenge = await tx.daily_challenges.create({
						data: {
							user_id: user.user_id,
							title: `Daily SQL Challenge · ${challengeDate}`,
							slug,
							description: "Solve today's SQL question to keep your practice streak going.",
							start_date: startDate,
							end_date: endDate,
							status: "ACTIVE",
						},
					});

					await tx.challenge_questions.create({
						data: {
							challenge_id: challenge.id,
							question_id: question.id,
							position: 1,
							duration: Math.ceil(question.time_limit_ms / 1000),
						},
					});
				});
				created += 1;
			} catch (error) {
				// A concurrent run may have inserted this user's stable slug first.
				if (error?.code === "P2002") skipped += 1;
				else {
					failed += 1;
					console.error(`Could not create daily challenge for user ${user.user_id}`, error);
				}
			}
		}

		return { challengeDate, created, skipped, failed };
	};

	return { generateDailyChallenges };
};

export const { generateDailyChallenges } = createDailyChallengeService();
