import {
	QuestionServiceError,
	SUPPORTED_DIFFICULTIES,
	SUPPORTED_EVALUATION_TYPES,
	createQuestionService,
	toPracticeDatabaseName,
} from "../services/question.service.js";
import { isNonEmptyString } from "../utils/auth.utils.js";

const REQUIRED_QUESTION_FIELDS = Object.freeze([
	"practice_database_id",
	"title",
	"slug",
	"description",
	"difficulty",
	"explanation",
	"hints",
	"reference_query",
	"evaluation_type",
	"time_limit_ms",
	"memory_limit_ms",
]);
const REQUIRED_STRING_FIELDS = Object.freeze([
	"title",
	"slug",
	"description",
	"explanation",
	"hints",
	"reference_query",
]);

const isPositiveInteger = (value) => Number.isInteger(value) && value > 0;
const isMissing = (value) => value === undefined || value === null || value === "";

const normalizeSlug = (slug) => String(slug ?? "").trim().toLowerCase();
const normalizeColumnList = (columns) =>
	Array.isArray(columns) ? columns.map(String).join(",") : columns;

export const createQuestionController = ({
	questionService,
	prismaClient,
} = {}) => {
	const service =
		questionService ?? createQuestionService({ prismaClient });

	const unexpectedError = (res) =>
		res
			.status(500)
			.json({ message: "Unable to process the question request" });

	const failedRequest = (res, error) => {
		if (error instanceof QuestionServiceError)
			return res
				.status(error.status)
				.json({ message: error.message, ...error.details });
		if (error?.code === "P2002")
			return res.status(409).json({
				message: "A question with this slug already exists",
			});
		return unexpectedError(res);
	};

	const createQuestion = async (req, res) => {
		const body = req.body ?? {};
		const missingFields = REQUIRED_QUESTION_FIELDS.filter((field) =>
			isMissing(body[field]),
		);
		if (missingFields.length)
			return res.status(400).json({
				message: "Missing required fields",
				fields: missingFields,
			});
		if (
			!isPositiveInteger(body.practice_database_id) ||
			!toPracticeDatabaseName(body.practice_database_id)
		)
			return res
				.status(400)
				.json({ message: "Unsupported practice_database_id" });
		if (!REQUIRED_STRING_FIELDS.every((field) => isNonEmptyString(body[field])))
			return res.status(400).json({
				message: `${REQUIRED_STRING_FIELDS.join(", ")} must be non-empty strings`,
			});
		if (!SUPPORTED_DIFFICULTIES.includes(body.difficulty))
			return res.status(400).json({
				message: `difficulty must be one of ${SUPPORTED_DIFFICULTIES.join(", ")}`,
			});
		if (!SUPPORTED_EVALUATION_TYPES.includes(body.evaluation_type))
			return res.status(400).json({
				message: `evaluation_type must be one of ${SUPPORTED_EVALUATION_TYPES.join(", ")}`,
			});
		if (
			!isPositiveInteger(body.time_limit_ms) ||
			!isPositiveInteger(body.memory_limit_ms)
		)
			return res.status(400).json({
				message:
					"time_limit_ms and memory_limit_ms must be positive integers",
			});
		if (
			body.rating !== undefined &&
			(!Number.isInteger(body.rating) || body.rating < 0)
		)
			return res
				.status(400)
				.json({ message: "rating must be a non-negative integer" });

		// The service replaces this with the reference query output; it is only
		// kept so older clients that still send the field are accepted.
		const expectedColumns = normalizeColumnList(body.expected_columns);
		if (
			body.expected_columns !== undefined &&
			!isNonEmptyString(expectedColumns)
		)
			return res
				.status(400)
				.json({ message: "expected_columns must not be empty" });

		try {
			const question = await service.createQuestion({
				practice_database_id: body.practice_database_id,
				title: body.title.trim(),
				slug: normalizeSlug(body.slug),
				description: body.description,
				difficulty: body.difficulty,
				explanation: body.explanation,
				hints: body.hints,
				rating: body.rating ?? 0,
				reference_query: body.reference_query,
				evaluation_type: body.evaluation_type,
				expected_columns: expectedColumns,
				time_limit_ms: body.time_limit_ms,
				memory_limit_ms: body.memory_limit_ms,
			});
			return res
				.status(201)
				.json({ message: "Question created successfully", question });
		} catch (error) {
			return failedRequest(res, error);
		}
	};

	const getQuestions = async (_req, res) => {
		try {
			return res.status(200).json({ questions: await service.listQuestions() });
		} catch (error) {
			return failedRequest(res, error);
		}
	};

	const getQuestionBySlug = async (req, res) => {
		try {
			const question = await service.findQuestionBySlug(
				normalizeSlug(req.params.slug),
			);
			if (!question)
				return res.status(404).json({ message: "Question not found" });
			const { reference_query, ...publicQuestion } = question;
			return res.status(200).json({ question: publicQuestion });
		} catch (error) {
			return failedRequest(res, error);
		}
	};

	const getQuestionExpectedOutput = async (req, res) => {
		try {
			const expected = await service.getExpectedOutput(
				normalizeSlug(req.params.slug),
				{ limit: 5 },
			);
			return res.status(200).json(expected);
		} catch (error) {
			return failedRequest(res, error);
		}
	};

	const submitQuestion = async (req, res) => {
		const questionId = Number(req.params.id);
		const userId = req.user?.user_id;
		const submittedQuery = req.body?.submitted_query;

		if (!isPositiveInteger(questionId))
			return res
				.status(400)
				.json({ message: "A valid question id is required" });
		if (!isPositiveInteger(userId))
			return res.status(401).json({ message: "Authentication is required" });
		if (typeof submittedQuery !== "string" || !submittedQuery.trim())
			return res
				.status(400)
				.json({ message: "submitted_query is required" });

		try {
			const result = await service.submitQuery({
				questionId,
				userId,
				submittedQuery: submittedQuery.trim(),
			});
			return res.status(201).json(result);
		} catch (error) {
			return failedRequest(res, error);
		}
	};

	return {
		createQuestion,
		getQuestions,
		getQuestionBySlug,
		getQuestionExpectedOutput,
		submitQuestion,
	};
};

export const {
	createQuestion,
	getQuestions,
	getQuestionBySlug,
	getQuestionExpectedOutput,
	submitQuestion,
} = createQuestionController();
