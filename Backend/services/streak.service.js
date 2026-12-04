import { getPrismaClient } from "../utils/prisma.utils.js";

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

export const createStreakService = ({
	prismaClient,
	clock = () => new Date(),
	timeZone = process.env.DAILY_CHALLENGE_TIME_ZONE ?? "Asia/Kolkata",
} = {}) => {
	const getDb = async () => prismaClient ?? (await getPrismaClient());

	const getOverview = async (userId) => {
		const db = await getDb();
		const user = await db.User.findUnique({
			where: { user_id: userId },
			select: {
				current_streak: true,
				longest_streak: true,
				last_streak_date: true,
			},
		});
		if (!user) return null;

		const todayKey = dateKeyInTimeZone(clock(), timeZone);
		const dateKeys = [todayKey];
		for (let index = 0; index < 6; index += 1) {
			dateKeys.unshift(previousDateKey(dateKeys[0]));
		}
		const history = await db.user_streak_history.findMany({
			where: {
				user_id: userId,
				activity_date: {
					gte: dateOnlyValue(dateKeys[0]),
					lte: dateOnlyValue(todayKey),
				},
			},
			select: {
				activity_date: true,
				problem_solved: true,
				streak_earned: true,
			},
			orderBy: { activity_date: "asc" },
		});
		const historyByDate = new Map(
			history.map((entry) => [
				entry.activity_date.toISOString().slice(0, 10),
				entry,
			]),
		);
		const challenge = await db.daily_challenges.findUnique({
			where: { slug: `daily-${todayKey}-user-${userId}` },
			select: { id: true, title: true, end_date: true },
		});
		let dailyChallenge = null;
		if (challenge) {
			const assignment = await db.challenge_questions.findFirst({
				where: { challenge_id: challenge.id },
				orderBy: { position: "asc" },
				select: { question_id: true },
			});
			if (assignment) {
				const question = await db.Questions.findUnique({
					where: { id: assignment.question_id },
					select: {
						id: true,
						slug: true,
						title: true,
						difficulty: true,
						description: true,
					},
				});
				if (question) {
					dailyChallenge = {
						id: challenge.id,
						title: challenge.title,
						questionId: question.id,
						questionSlug: question.slug,
						questionTitle: question.title,
						difficulty: question.difficulty,
						description: question.description,
						endDate: challenge.end_date,
					};
				}
			}
		}

		return {
			currentStreak: user.current_streak,
			longestStreak: user.longest_streak,
			lastStreakDate: user.last_streak_date,
			dailyChallenge,
			days: dateKeys.map((date) => {
				const entry = historyByDate.get(date);
				return {
					date,
					isToday: date === todayKey,
					problemSolved: entry?.problem_solved ?? false,
					streakEarned: entry?.streak_earned ?? false,
				};
			}),
		};
	};

	return { getOverview };
};

export const { getOverview } = createStreakService();
