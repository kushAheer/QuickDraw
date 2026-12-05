import { apiClient } from "../utils/apiClient";
import { PRACTICE_DATABASES } from "../data/practiceSchemas";
import type {
	CreateQuestionPayload,
	CreateQuestionResponse,
	Difficulty,
	ExpectedOutputResponse,
	QuestionDetail,
	QuestionListResponse,
	QuestionResponse,
	SolveQuestion,
	SubmissionListResponse,
	QueryOutcome,
} from "../types/question";

const DIFFICULTY_LABELS: Record<string, Difficulty> = {
	EASY: "Easy",
	MEDIUM: "Medium",
	HARD: "Hard",
};

export function toSolveQuestion(question: QuestionDetail): SolveQuestion {
	const practiceDatabase = PRACTICE_DATABASES[question.practice_database_id];
	const tables = practiceDatabase?.tables ?? [];

	return {
		id: question.id,
		slug: question.slug,
		number: String(question.id).padStart(2, "0"),
		topic: practiceDatabase?.label ?? "Practice",
		title: question.title,
		difficulty: DIFFICULTY_LABELS[question.difficulty] ?? "Easy",
		description: question.description,
		database: practiceDatabase?.name ?? `database_${question.practice_database_id}`,
		timeLimit: question.time_limit_ms,
		tables,
		hints: question.hints
			.split(/\r?\n/)
			.map((hint) => hint.trim())
			.filter(Boolean),
		starterQuery: tables.length ? `SELECT *\nFROM ${tables[0].name}\nLIMIT 10;\n` : "",
		expected: {
			columns: question.expected_columns
				.split(",")
				.map((column) => column.trim())
				.filter(Boolean),
			rows: [],
			note:
				question.evaluation_type === "ORDERED"
					? "Row order matters"
					: "Any row order accepted",
		},
	};
}

export const questionApi = {
	create: (payload: CreateQuestionPayload) =>
		apiClient<CreateQuestionResponse>("/api/questions", {
			method: "POST",
			body: JSON.stringify(payload),
		}),

	list: () => apiClient<QuestionListResponse>("/api/questions"),

	getBySlug: (slug: string) =>
		apiClient<QuestionResponse>(`/api/questions/slug/${encodeURIComponent(slug)}`),

	submit: (questionId: number, submittedQuery: string) =>
		apiClient<{
			submission: { id: number; status: string };
			outcome: QueryOutcome;
		}>(`/api/questions/${questionId}/submissions`, {
			method: "POST",
			body: JSON.stringify({ submitted_query: submittedQuery }),
		}),

	/** Submission history for one stored question, newest first. */
	submissions: (questionId: number) =>
		apiClient<SubmissionListResponse>(`/api/${questionId}`),

	/** First rows of the stored reference query, run against the practice database. */
	expectedOutput: (slug: string) =>
		apiClient<ExpectedOutputResponse>(
			`/api/questions/slug/${encodeURIComponent(slug)}/expected`,
		),

	/** Open one stored question in the solver by its slug. */
	getSolveBySlug: async (slug: string): Promise<SolveQuestion> => {
		const { question } = await questionApi.getBySlug(slug);
		return toSolveQuestion(question);
	},

	/** Newest stored question, or null when none has been created yet. */
	latest: async (): Promise<SolveQuestion | null> => {
		const { questions } = await questionApi.list();
		const newest = questions[0];
		if (!newest) return null;
		const { question } = await questionApi.getBySlug(newest.slug);
		return toSolveQuestion(question);
	},
};
