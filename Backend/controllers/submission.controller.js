import {
	MAX_PAGE_SIZE,
	SubmissionServiceError,
	createSubmissionService,
} from "../services/submission.service.js";

const parseCount = (value) => {
	if (value === undefined || value === "") return undefined;
	if (!/^\d+$/.test(String(value))) return null;
	return Number(value);
};

const paginationFor = (query = {}) => {
	const limit = parseCount(query.limit);
	const offset = parseCount(query.offset);
	if (limit === null || offset === null) return null;
	if (limit !== undefined && (limit < 1 || limit > MAX_PAGE_SIZE)) return null;
	return { limit, offset: offset ?? 0 };
};

const isPositiveInteger = (value) => Number.isInteger(value) && value > 0;

export const createSubmissionController = ({
	submissionService,
} = {}) => {
	const service = submissionService ?? createSubmissionService();

	const failedRequest = (res, error) => {
		if (error instanceof SubmissionServiceError)
			return res
				.status(error.status)
				.json({ message: error.message, ...error.details });
		return res
			.status(500)
			.json({ message: "Unable to process the submission request" });
	};

	const requireUser = (req, res) => {
		const userId = req.user?.user_id;
		if (!isPositiveInteger(userId)) {
			res.status(401).json({ message: "Authentication is required" });
			return null;
		}
		return userId;
	};

	const submitSolution = async (req, res) => {
		const questionId = Number(req.params.questionId);
		const userId = requireUser(req, res);
		if (!userId) return undefined;

		if (!isPositiveInteger(questionId))
			return res
				.status(400)
				.json({ message: "A valid question id is required" });

		const submittedQuery = req.body?.submitted_query;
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
			if (result.pending)
				return res.status(202).json({
					message: "Submission queued for evaluation",
					status: result.submission.status,
					submission: result.submission,
				});
			return res.status(201).json({
				message: "Submission evaluated",
				status: result.submission.status,
				submission: result.submission,
				outcome: result.outcome,
			});
		} catch (error) {
			return failedRequest(res, error);
		}
	};

	const listSubmissions = async (req, res) => {
		const userId = requireUser(req, res);
		if (!userId) return undefined;

		const pagination = paginationFor(req.query);
		if (!pagination)
			return res.status(400).json({
				message: `limit must be an integer between 1 and ${MAX_PAGE_SIZE} and offset must be a non-negative integer`,
			});

		try {
			const submissions = await service.listUserSubmissions({
				userId,
				...pagination,
			});
			return res.status(200).json({ submissions });
		} catch (error) {
			return failedRequest(res, error);
		}
	};

	const listQuestionSubmissions = async (req, res) => {
		const questionId = Number(req.params.questionId);
		const userId = requireUser(req, res);
		if (!userId) return undefined;

		if (!isPositiveInteger(questionId))
			return res
				.status(400)
				.json({ message: "A valid question id is required" });

		const pagination = paginationFor(req.query);
		if (!pagination)
			return res.status(400).json({
				message: `limit must be an integer between 1 and ${MAX_PAGE_SIZE} and offset must be a non-negative integer`,
			});

		try {
			const result = await service.listQuestionSubmissions({
				userId,
				questionId,
				...pagination,
			});
			return res.status(200).json(result);
		} catch (error) {
			return failedRequest(res, error);
		}
	};

	return { submitSolution, listSubmissions, listQuestionSubmissions };
};

export const { submitSolution, listSubmissions, listQuestionSubmissions } =
	createSubmissionController();
