import {
	DEFAULT_ROW_LIMIT,
	MAX_ROW_LIMIT,
	PracticeQuestionServiceError,
	createPracticeQuestionService,
} from "../services/practice_question.service.js";

const parseCount = (value) => {
	if (value === undefined || value === "") return undefined;
	if (!/^\d+$/.test(String(value))) return Number.NaN;
	return Number(value);
};

const paginationFor = (query = {}) => {
	const limit = parseCount(query.limit);
	const offset = parseCount(query.offset);
	if (Number.isNaN(limit) || Number.isNaN(offset)) return null;

	const resolvedLimit = limit ?? DEFAULT_ROW_LIMIT;
	if (resolvedLimit < 1 || resolvedLimit > MAX_ROW_LIMIT) return null;

	return { limit: resolvedLimit, offset: offset ?? 0 };
};

export const createPracticeQuestionController = ({
	practiceQuestionService,
} = {}) => {
	const service =
		practiceQuestionService ?? createPracticeQuestionService();

	const failedRequest = (res, error) => {
		if (error instanceof PracticeQuestionServiceError)
			return res
				.status(error.status)
				.json({ message: error.message, ...error.details });
		return res
			.status(500)
			.json({ message: "Unable to process the practice question request" });
	};

	const fetchTables = async (req, res) => {
		try {
			return res.status(200).json(await service.fetchTables(req.params.dbname));
		} catch (error) {
			return failedRequest(res, error);
		}
	};

	const tableRowFetch = async (req, res) => {
		const pagination = paginationFor(req.query);
		if (!pagination)
			return res.status(400).json({
				message: `limit must be an integer between 1 and ${MAX_ROW_LIMIT} and offset must be a non-negative integer`,
			});

		try {
			return res.status(200).json(
				await service.fetchTableRows(req.params.dbname, {
					table: req.query?.table,
					...pagination,
				}),
			);
		} catch (error) {
			return failedRequest(res, error);
		}
	};

	return { fetchTables, tableRowFetch };
};

export const { fetchTables, tableRowFetch } = createPracticeQuestionController();
