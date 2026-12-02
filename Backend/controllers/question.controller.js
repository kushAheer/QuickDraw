import { evaluateSubmission, runQuery } from "../sql_engine/index.js";

const DATABASE_NAMES = Object.freeze({
	1: "hospital",
	2: "ecommerce",
	3: "company",
	4: "university",
});
const requiredQuestionFields = [
	"practice_database_id",
	"title",
	"slug",
	"description",
	"difficulty",
	"explanation",
	"hints",
	"reference_query",
	"evaluation_type",
	"expected_columns",
	"time_limit_ms",
	"memory_limit_ms",
];
const asPositiveInteger = (value) => Number.isInteger(value) && value > 0;

const databaseNameFor = (question) =>
	DATABASE_NAMES[question.practice_database_id];

const sendUnexpectedError = (res, error) =>
	res.status(500).json({
		message: "Unable to process the question request",
		error: error.message,
	});

let defaultPrismaClient;
const getDefaultPrismaClient = async () => {
	if (!defaultPrismaClient) {
		({ default: defaultPrismaClient } = await import("../config/db.js"));
	}
	return defaultPrismaClient;
};

export const createQuestionController = ({
	prismaClient,
	executeQuery = runQuery,
	evaluateQuery = evaluateSubmission,
} = {}) => {
	const createQuestion = async (req, res) => {
		const body = req.body ?? {};
		const missingFields = requiredQuestionFields.filter(
			(field) => body[field] === undefined || body[field] === "",
		);
		if (missingFields.length)
			return res.status(400).json({
				message: "Missing required fields",
				fields: missingFields,
			});
		if (!databaseNameFor(body))
			return res
				.status(400)
				.json({ message: "Unsupported practice_database_id" });
		if (
			!asPositiveInteger(body.time_limit_ms) ||
			!asPositiveInteger(body.memory_limit_ms)
		)
			return res.status(400).json({
				message:
					"time_limit_ms and memory_limit_ms must be positive integers",
			});

		try {
			const db = prismaClient ?? (await getDefaultPrismaClient());
			// A question cannot be published unless its reference answer works on its practice database.
			const verification = await executeQuery({
				databaseName: databaseNameFor(body),
				query: body.reference_query,
				timeoutMs: body.time_limit_ms,
			});
			if (verification.status !== "SUCCESS")
				return res.status(400).json({
					message: "reference_query could not be verified",
					verification: {
						status: verification.status,
						message: verification.message,
					},
				});

			const question = await db.Questions.create({
				data: {
					practice_database_id: body.practice_database_id,
					title: body.title.trim(),
					slug: body.slug.trim().toLowerCase(),
					description: body.description,
					difficulty: body.difficulty,
					explanation: body.explanation,
					hints: body.hints,
					rating: body.rating ?? 0,
					reference_query: body.reference_query,
					evaluation_type: body.evaluation_type,
					expected_columns: body.expected_columns,
					time_limit_ms: body.time_limit_ms,
					memory_limit_ms: body.memory_limit_ms,
				},
			});
			return res
				.status(201)
				.json({ message: "Question created successfully", question });
		} catch (error) {
			if (error?.code === "P2002")
				return res.status(409).json({
					message: "A question with this slug already exists",
				});
			return sendUnexpectedError(res, error);
		}
	};

	const getQuestions = async (_req, res) => {
		try {
			const db = prismaClient ?? (await getDefaultPrismaClient());
			const questions = await db.Questions.findMany({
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
			return res.status(200).json({ questions });
		} catch (error) {
			return sendUnexpectedError(res, error);
		}
	};

	const getQuestionBySlug = async (req, res) => {
		try {
			const db = prismaClient ?? (await getDefaultPrismaClient());
			const question = await db.Questions.findUnique({
				where: { slug: req.params.slug },
			});
			if (!question)
				return res.status(404).json({ message: "Question not found" });
			const { reference_query, ...publicQuestion } = question;
			return res.status(200).json({ question: publicQuestion });
		} catch (error) {
			return sendUnexpectedError(res, error);
		}
	};

	const submitQuestion = async (req, res) => {
		const questionId = Number(req.params.id);
		const { user_id, submitted_query } = req.body ?? {};
		if (
			!asPositiveInteger(questionId) ||
			!asPositiveInteger(user_id) ||
			typeof submitted_query !== "string" ||
			!submitted_query.trim()
		)
			return res
				.status(400)
				.json({ message: "user_id and submitted_query are required" });

		try {
			const db = prismaClient ?? (await getDefaultPrismaClient());
			const question = await db.Questions.findUnique({
				where: { id: questionId },
			});
			if (!question)
				return res.status(404).json({ message: "Question not found" });
			const databaseName = databaseNameFor(question);
			if (!databaseName)
				return res.status(422).json({
					message: "Question has an unsupported practice database",
				});

			const expected = await executeQuery({
				databaseName,
				query: question.reference_query,
				timeoutMs: question.time_limit_ms,
			});
			if (expected.status !== "SUCCESS")
				return res.status(422).json({
					message: "Question reference query is no longer valid",
					verification: expected.status,
				});

			const outcome = await evaluateQuery({
				databaseName,
				query: submitted_query,
				expectedResult: expected.result,
				orderMatters: question.evaluation_type !== "UNORDERED",
				timeoutMs: question.time_limit_ms,
			});
			const accepted =
				outcome.status === "SUCCESS" &&
				outcome.evaluation?.accepted === true;
			const status = accepted
				? "ACCEPTED"
				: outcome.status === "SUCCESS"
					? "WRONG_ANSWER"
					: outcome.status;
			const submission = await db.Submissions.create({
				data: {
					user_id,
					question_id: question.id,
					submitted_query,
					output: outcome.result
						? JSON.stringify(outcome.result)
						: null,
					status,
					duration: outcome.executionTimeMs ?? null,
					time_taken_ms: outcome.executionTimeMs ?? null,
					memory_used_kb: null,
					error_message: outcome.message ?? null,
				},
			});
			return res.status(201).json({ submission, outcome });
		} catch (error) {
			return sendUnexpectedError(res, error);
		}
	};

	return { createQuestion, getQuestions, getQuestionBySlug, submitQuestion };
};

export const {
	createQuestion,
	getQuestions,
	getQuestionBySlug,
	submitQuestion,
} = createQuestionController();
