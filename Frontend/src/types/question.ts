export type Difficulty = "Easy" | "Medium" | "Hard";

export type SchemaColumn = {
	name: string;
	type: string;
	key?: "pk" | "fk";
};

export type SchemaTable = {
	name: string;
	rows?: string;
	columns: SchemaColumn[];
};

export type SolveQuestion = {
	/** Stored question identifier, absent while the built-in sample is shown. */
	id?: number;
	slug?: string;
	number: string;
	topic: string;
	title: string;
	difficulty: Difficulty;
	description: string;
	minutes?: number;
	database: string;
	timeLimit: number;
	tables: SchemaTable[];
	hints: string[];
	starterQuery: string;
	expected: {
		columns: string[];
		rows: (string | number | null)[][];
		note: string;
	};
	/** True while the panel shows the built-in sample instead of a stored question. */
	sample?: boolean;
};

export type PracticeDatabaseId = 1 | 2 | 3 | 4;

export type QuestionDifficulty = "EASY" | "MEDIUM" | "HARD";

export type EvaluationType = "ORDERED" | "UNORDERED";

export type CreateQuestionPayload = {
	practice_database_id: PracticeDatabaseId;
	title: string;
	slug: string;
	description: string;
	difficulty: QuestionDifficulty;
	explanation: string;
	hints: string;
	reference_query: string;
	evaluation_type: EvaluationType;
	expected_columns: string;
	time_limit_ms: number;
	memory_limit_ms: number;
	rating?: number;
};

export type CreatedQuestion = {
	id: number;
	practice_database_id: number;
	title: string;
	slug: string;
};

export type CreateQuestionResponse = {
	message: string;
	question: CreatedQuestion;
};

export type QuestionListItem = {
	id: number;
	title: string;
	slug: string;
	difficulty: QuestionDifficulty;
	rating: number;
	practice_database_id: number;
};

export type QuestionDetail = QuestionListItem & {
	description: string;
	explanation: string;
	hints: string;
	evaluation_type: EvaluationType;
	expected_columns: string;
	time_limit_ms: number;
	memory_limit_ms: number;
};

export type QuestionListResponse = {
	questions: QuestionListItem[];
};

export type QuestionResponse = {
	question: QuestionDetail;
};

export type ExpectedOutputRow =
	| (string | number | null)[]
	| Record<string, string | number | null>;

export type ExpectedOutputResponse = {
	columns: string[];
	/**
	 * First rows produced by the question's reference query. The SQL engine
	 * returns row objects keyed by column name, but arrays are accepted too.
	 */
	rows: ExpectedOutputRow[];
	rowCount: number;
};

export type QueryOutcome = {
	status: string;
	result?: unknown;
	executionTimeMs?: number;
	message?: string;
	error?: string;
	evaluation?: {
		accepted: boolean;
		status?: string;
		reason?: string | null;
	};
};

export type SubmissionStatus =
	| "PENDING"
	| "ACCEPTED"
	| "REJECTED"
	| "WRONG_ANSWER"
	| "TIME_LIMIT_EXCEEDED"
	| "RUNTIME_ERROR"
	| "COMPILE_ERROR";

export type SubmissionItem = {
	id: number;
	user_id: number;
	question_id: number;
	submitted_query: string;
	output: string | null;
	status: string;
	duration: number | null;
	time_taken_ms: number | null;
	memory_used_kb: number | null;
	error_message: string | null;
	submitted_at: string;
};

export type SubmissionListResponse = {
	question: {
		id: number;
		title: string;
		slug: string;
		difficulty: QuestionDifficulty;
	};
	submissions: SubmissionItem[];
};

