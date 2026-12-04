import {
	evaluateSubmission as evaluateWithEngine,
	runQuery,
} from "../sql_engine/index.js";
import { getPrismaClient } from "../utils/prisma.utils.js";

export const PRACTICE_DATABASE_NAMES = Object.freeze({
	1: "hospital",
	2: "ecommerce",
	3: "company",
	4: "university",
});

export const SUPPORTED_DIFFICULTIES = Object.freeze(["EASY", "MEDIUM", "HARD"]);
export const SUPPORTED_EVALUATION_TYPES = Object.freeze(["ORDERED", "UNORDERED"]);

export const toPracticeDatabaseName = (practiceDatabaseId) =>
	PRACTICE_DATABASE_NAMES[practiceDatabaseId] ?? null;

const getStreakTimeZone = () =>
	process.env.DAILY_CHALLENGE_TIME_ZONE ?? "Asia/Kolkata";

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
	const previous = new Date(Date.UTC(year, month - 1, day - 1));
	return previous.toISOString().slice(0, 10);
};

// Store date-only activity days as UTC midnight, regardless of the user's timezone.
const dateOnlyValue = (dateKey) => new Date(`${dateKey}T00:00:00.000Z`);

// The SQL engine reports finer grained statuses than the SubmissionStatus enum
// accepts, so every outcome has to be mapped onto a value the schema allows.
const SUBMISSION_STATUSES = Object.freeze({
	TIME_LIMIT_EXCEEDED: "TIME_LIMIT_EXCEEDED",
	RUNTIME_ERROR: "RUNTIME_ERROR",
	SYNTAX_ERROR: "COMPILE_ERROR",
	VALIDATION_ERROR: "COMPILE_ERROR",
});

export const toSubmissionStatus = ({ status, evaluation } = {}) => {
	if (status === "SUCCESS")
		return evaluation?.accepted === true ? "ACCEPTED" : "WRONG_ANSWER";
	return SUBMISSION_STATUSES[status] ?? "RUNTIME_ERROR";
};

export class QuestionServiceError extends Error {
	constructor(message, { status = 500, details } = {}) {
		super(message);
		this.name = "QuestionServiceError";
		this.status = status;
		this.details = details;
	}
}

export const createQuestionService = ({
	prismaClient,
	executeQuery = runQuery,
	evaluateQuery = evaluateWithEngine,
} = {}) => {
	const getDb = async () => prismaClient ?? (await getPrismaClient());

	const databaseNameFor = (practiceDatabaseId) => {
		const databaseName = toPracticeDatabaseName(practiceDatabaseId);
		if (!databaseName)
			throw new QuestionServiceError("Unsupported practice_database_id", {
				status: 400,
			});
		return databaseName;
	};

	const verifyReferenceQuery = async ({
		practice_database_id,
		reference_query,
		time_limit_ms,
	}) => {
		const verification = await executeQuery({
			databaseName: databaseNameFor(practice_database_id),
			query: reference_query,
			timeoutMs: time_limit_ms,
		});
		if (verification.status !== "SUCCESS")
			throw new QuestionServiceError("reference_query could not be verified", {
				status: 400,
				details: {
					verification: {
						status: verification.status,
						message: verification.message,
					},
				},
			});
		return verification;
	};

	const createQuestion = async (questionData) => {
		// A question cannot be published unless its reference answer works on its practice database.
		const verification = await verifyReferenceQuery(questionData);
		const referenceColumns = verification.result?.columns;
		if (!Array.isArray(referenceColumns) || referenceColumns.length === 0)
			throw new QuestionServiceError(
				"reference_query did not return any columns",
				{ status: 400 },
			);

		// The expected columns are whatever the reference query returns, so a
		// client-supplied list can never drift from the stored answer.
		return (await getDb()).Questions.create({
			data: {
				...questionData,
				expected_columns: referenceColumns.map(String).join(","),
			},
		});
	};

	const listQuestions = async () =>
		(await getDb()).Questions.findMany({
			select: {
				id: true,
				title: true,
				slug: true,
				difficulty: true,
				rating: true,
				practice_database_id: true,
			},
			orderBy: { createdAt: "desc" },
		});

	const findQuestionBySlug = async (slug) =>
		(await getDb()).Questions.findUnique({ where: { slug } });

	const findQuestionById = async (questionId) =>
		(await getDb()).Questions.findUnique({ where: { id: questionId } });

	// Runs the stored answer so the learner can see what a correct output looks
	// like. Only a preview is returned; the reference query stays server-side.
	const getExpectedOutput = async (slug, { limit = 5 } = {}) => {
		const question = await findQuestionBySlug(slug);
		if (!question)
			throw new QuestionServiceError("Question not found", { status: 404 });

		const databaseName = toPracticeDatabaseName(question.practice_database_id);
		if (!databaseName)
			throw new QuestionServiceError(
				"Question has an unsupported practice database",
				{ status: 422 },
			);

		const expected = await executeQuery({
			databaseName,
			query: question.reference_query,
			timeoutMs: question.time_limit_ms,
		});
		if (expected.status !== "SUCCESS")
			throw new QuestionServiceError(
				"Question reference query is no longer valid",
				{ status: 422, details: { verification: expected.status } },
			);

		const result = expected.result ?? {};
		const rows = Array.isArray(result.rows) ? result.rows : [];
		return {
			columns: Array.isArray(result.columns)
				? result.columns.map(String)
				: [],
			rows: rows.slice(0, limit),
			rowCount: rows.length,
		};
	};

	const submitQuery = async ({ questionId, userId, submittedQuery }) => {
		const db = await getDb();
		const question = await findQuestionById(questionId);
		if (!question)
			throw new QuestionServiceError("Question not found", { status: 404 });

		const databaseName = toPracticeDatabaseName(question.practice_database_id);
		if (!databaseName)
			throw new QuestionServiceError(
				"Question has an unsupported practice database",
				{ status: 422 },
			);

		const expected = await executeQuery({
			databaseName,
			query: question.reference_query,
			timeoutMs: question.time_limit_ms,
		});
		if (expected.status !== "SUCCESS")
			throw new QuestionServiceError(
				"Question reference query is no longer valid",
				{ status: 422, details: { verification: expected.status } },
			);

		const outcome = await evaluateQuery({
			databaseName,
			query: submittedQuery,
			expectedResult: expected.result,
			orderMatters: question.evaluation_type !== "UNORDERED",
			timeoutMs: question.time_limit_ms,
		});

		const submittedAt = new Date();
		const timeZone = getStreakTimeZone();
		const activityDateKey = dateKeyInTimeZone(submittedAt, timeZone);
		const activeChallenge = db.daily_challenges?.findFirst
			? await db.daily_challenges.findFirst({
					where: {
						user_id: userId,
						start_date: { lte: submittedAt },
						end_date: { gt: submittedAt },
					},
					orderBy: { start_date: "desc" },
					select: { id: true },
				})
			: null;
		const dailyChallengeQuestion = activeChallenge
			? await db.challenge_questions?.findFirst?.({
					where: {
						challenge_id: activeChallenge.id,
						question_id: question.id,
					},
					select: { id: true },
				})
			: null;
		const acceptedDailyChallengeQuestion =
			Boolean(dailyChallengeQuestion) &&
			outcome.status === "SUCCESS" &&
			outcome.evaluation?.accepted === true;

		const persistSubmission = async (tx) => {
			if (acceptedDailyChallengeQuestion) {
				const activityDate = dateOnlyValue(activityDateKey);
				const history = await tx.user_streak_history.findUnique({
					where: {
						user_id_challenge_id: {
							user_id: userId,
							challenge_id: activeChallenge.id,
						},
					},
				});

				const user = await tx.User.findUnique({
					where: { user_id: userId },
					select: {
						current_streak: true,
						longest_streak: true,
						last_streak_date: true,
					},
				});
				if (!user) throw new Error("User not found while updating streak");

				if (!history?.streak_earned) {
					const lastStreakDateKey = user.last_streak_date
						? user.last_streak_date.toISOString().slice(0, 10)
						: null;
					const yesterdayKey = previousDateKey(activityDateKey);
					const nextStreak =
						lastStreakDateKey === activityDateKey
							? user.current_streak
							: lastStreakDateKey === yesterdayKey
								? user.current_streak + 1
								: 1;

					await tx.user_streak_history.upsert({
						where: {
							user_id_challenge_id: {
								user_id: userId,
								challenge_id: activeChallenge.id,
							},
						},
						create: {
							user_id: userId,
							challenge_id: activeChallenge.id,
							activity_date: activityDate,
							problem_solved: true,
							streak_earned: true,
						},
						update: {
							activity_date: activityDate,
							problem_solved: true,
							streak_earned: true,
						},
					});

					await tx.User.update({
						where: { user_id: userId },
						data: {
							current_streak: nextStreak,
							longest_streak: Math.max(user.longest_streak, nextStreak),
							last_streak_date: activityDate,
						},
					});
				}
			}

			return tx.Submissions.create({
				data: {
					user_id: userId,
					question_id: question.id,
					submitted_query: submittedQuery,
					output: outcome.result ? JSON.stringify(outcome.result) : null,
					status: toSubmissionStatus(outcome),
					duration: outcome.executionTimeMs ?? null,
					time_taken_ms: outcome.executionTimeMs ?? null,
					memory_used_kb: null,
					error_message: outcome.message ?? null,
				},
			});
		};
		const submission = db.$transaction
			? await db.$transaction(persistSubmission)
			: await persistSubmission(db);

		return { submission, outcome };
	};

	return {
		createQuestion,
		listQuestions,
		findQuestionBySlug,
		findQuestionById,
		getExpectedOutput,
		submitQuery,
		verifyReferenceQuery,
	};
};
