import {
	evaluateSubmission as evaluateWithEngine,
	runQuery,
} from "../sql_engine/index.js";
import { getPrismaClient } from "../utils/prisma.utils.js";
import {
	toPracticeDatabaseName,
	toSubmissionStatus,
} from "./question.service.js";
import {
	SubmissionQueueFullError,
	getSubmissionQueue,
} from "./submission.queue.js";

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;
export const DEFAULT_QUEUE_WAIT_MS = 20_000;

const SUBMISSION_FIELDS = Object.freeze({
	id: true,
	user_id: true,
	question_id: true,
	submitted_query: true,
	output: true,
	status: true,
	duration: true,
	time_taken_ms: true,
	memory_used_kb: true,
	error_message: true,
	submitted_at: true,
});

const LATEST_FIRST = Object.freeze([{ submitted_at: "desc" }, { id: "desc" }]);

export class SubmissionServiceError extends Error {
	constructor(message, { status = 500, details } = {}) {
		super(message);
		this.name = "SubmissionServiceError";
		this.status = status;
		this.details = details;
	}
}

const settleWithin = (promise, timeoutMs) =>
	new Promise((resolve) => {
		const timer = setTimeout(() => resolve(null), timeoutMs);
		promise.then(
			(value) => {
				clearTimeout(timer);
				resolve(value);
			},
			() => {
				clearTimeout(timer);
				resolve(null);
			},
		);
	});

export const createSubmissionService = ({
	prismaClient,
	executeQuery = runQuery,
	evaluateQuery = evaluateWithEngine,
	queue,
	waitForResultMs,
} = {}) => {
	const getDb = async () => prismaClient ?? (await getPrismaClient());

	const resolveQueue = () => {
		if (!queue) queue = getSubmissionQueue();
		return queue;
	};

	const resolveWaitMs = () => {
		if (Number.isInteger(waitForResultMs) && waitForResultMs >= 0)
			return waitForResultMs;
		const configured = Number(process.env.SUBMISSION_QUEUE_WAIT_MS);
		return Number.isInteger(configured) && configured >= 0
			? configured
			: DEFAULT_QUEUE_WAIT_MS;
	};

	const evaluate = async ({ databaseName, question, submittedQuery }) => {
		const expected = await executeQuery({
			databaseName,
			query: question.reference_query,
			timeoutMs: question.time_limit_ms,
		});
		if (expected.status !== "SUCCESS")
			throw new SubmissionServiceError(
				"Question reference query is no longer valid",
				{ status: 422, details: { verification: expected.status } },
			);

		return evaluateQuery({
			databaseName,
			query: submittedQuery,
			expectedResult: expected.result,
			orderMatters: question.evaluation_type !== "UNORDERED",
			timeoutMs: question.time_limit_ms,
		});
	};

	// Runs inside the queue. The submission row already exists with status
	// PENDING so the client can always find it, even if evaluation fails.
	const processSubmission = async ({ submissionId, question, submittedQuery }) => {
		const db = await getDb();
		try {
			const outcome = await evaluate({
				databaseName: toPracticeDatabaseName(question.practice_database_id),
				question,
				submittedQuery,
			});
			const submission = await db.Submissions.update({
				where: { id: submissionId },
				data: {
					status: toSubmissionStatus(outcome),
					output: outcome.result ? JSON.stringify(outcome.result) : null,
					duration: outcome.executionTimeMs ?? null,
					time_taken_ms: outcome.executionTimeMs ?? null,
					error_message: outcome.message ?? null,
				},
				select: SUBMISSION_FIELDS,
			});
			return { submission, outcome };
		} catch (error) {
			const message =
				error?.message ?? "The submission could not be evaluated";
			const submission = await db.Submissions.update({
				where: { id: submissionId },
				data: { status: "RUNTIME_ERROR", error_message: message },
				select: SUBMISSION_FIELDS,
			});
			return { submission, outcome: { status: "RUNTIME_ERROR", message } };
		}
	};

	const submitQuery = async ({ questionId, userId, submittedQuery }) => {
		const db = await getDb();
		const question = await db.Questions.findUnique({
			where: { id: questionId },
		});
		if (!question)
			throw new SubmissionServiceError("Question not found", { status: 404 });

		const databaseName = toPracticeDatabaseName(question.practice_database_id);
		if (!databaseName)
			throw new SubmissionServiceError(
				"Question has an unsupported practice database",
				{ status: 422 },
			);

		const activeQueue = resolveQueue();
		if (!activeQueue.hasCapacity())
			throw new SubmissionServiceError(
				"Too many submissions are waiting to be evaluated. Please retry shortly.",
				{ status: 503 },
			);

		const submission = await db.Submissions.create({
			data: {
				user_id: userId,
				question_id: question.id,
				submitted_query: submittedQuery,
				status: "PENDING",
			},
			select: SUBMISSION_FIELDS,
		});

		const evaluated = activeQueue
			.enqueue(() =>
				processSubmission({
					submissionId: submission.id,
					question,
					submittedQuery,
				}),
			)
			.catch(async (error) => {
				// The queue rejected the job, or persisting the verdict failed.
				const message =
					error instanceof SubmissionQueueFullError
						? "The submission queue is full, so the submission was not evaluated"
						: (error?.message ?? "The submission could not be evaluated");
				const failed = await db.Submissions.update({
					where: { id: submission.id },
					data: { status: "RUNTIME_ERROR", error_message: message },
					select: SUBMISSION_FIELDS,
				}).catch(() => null);
				return {
					submission: failed ?? {
						...submission,
						status: "RUNTIME_ERROR",
						error_message: message,
					},
					outcome: { status: "RUNTIME_ERROR", message },
				};
			});

		// Waiting briefly keeps the endpoint's answer useful for a single
		// learner, while the queue absorbs bursts. A slow verdict stays PENDING
		// and the client can read it back from the list endpoints.
		const result = await settleWithin(evaluated, resolveWaitMs());
		if (!result) return { submission, outcome: null, pending: true };
		return { ...result, pending: false };
	};

	const listUserSubmissions = async ({ userId, limit, offset = 0 } = {}) => {
		const db = await getDb();
		return db.Submissions.findMany({
			where: { user_id: userId },
			select: SUBMISSION_FIELDS,
			orderBy: LATEST_FIRST,
			take: limit ?? DEFAULT_PAGE_SIZE,
			skip: offset,
		});
	};

	const listQuestionSubmissions = async ({
		userId,
		questionId,
		limit,
		offset = 0,
	} = {}) => {
		const db = await getDb();
		const question = await db.Questions.findUnique({
			where: { id: questionId },
			select: { id: true, title: true, slug: true, difficulty: true },
		});
		if (!question)
			throw new SubmissionServiceError("Question not found", { status: 404 });

		const submissions = await db.Submissions.findMany({
			where: { user_id: userId, question_id: questionId },
			select: SUBMISSION_FIELDS,
			orderBy: LATEST_FIRST,
			take: limit ?? DEFAULT_PAGE_SIZE,
			skip: offset,
		});
		return { question, submissions };
	};

	return {
		submitQuery,
		listUserSubmissions,
		listQuestionSubmissions,
	};
};
