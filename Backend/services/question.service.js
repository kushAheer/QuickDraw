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

		const submission = await db.Submissions.create({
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
