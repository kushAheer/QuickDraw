import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { PRACTICE_DATABASES } from "../data/practiceSchemas";
import { practiceApi } from "../services/practiceApi";
import { questionApi } from "../services/questionApi";
import { sqlApi } from "../services/sqlApi";
import type {
	CreateQuestionPayload,
	CreatedQuestion,
	EvaluationType,
	PracticeDatabaseId,
	QuestionDifficulty,
	SchemaTable,
} from "../types/question";
import { ThemeToggle } from "../theme/ThemeContext";
import "../styles/questionForm.css";

const DATABASE_IDS: PracticeDatabaseId[] = [1, 2, 3, 4];

type ColumnsResult = {
	database: string;
	query: string;
	columns: string[];
	message: string;
};

type PreviewState = {
	/** Table the rows belong to, so a stale response is never shown. */
	table: string;
	status: "idle" | "loading" | "ready" | "error";
	columns: string[];
	rows: unknown[][];
	message: string;
};

const EMPTY_PREVIEW: PreviewState = {
	table: "",
	status: "idle",
	columns: [],
	rows: [],
	message: "",
};

type TablesState = {
	database: string;
	status: "loading" | "ready" | "error";
	names: string[];
	message: string;
};

const EMPTY_TABLES: TablesState = {
	database: "",
	status: "loading",
	names: [],
	message: "",
};

const formatCell = (value: unknown) => {
	if (value === null || value === undefined) return "NULL";
	if (typeof value === "object") return JSON.stringify(value);
	return String(value);
};

function toRows(result: unknown): { columns: string[]; rows: unknown[][] } {
	const normalised = result as { columns?: unknown; rows?: unknown } | null;
	if (
		!normalised ||
		!Array.isArray(normalised.columns) ||
		!Array.isArray(normalised.rows)
	) {
		return { columns: [], rows: [] };
	}
	const columns = normalised.columns.map(String);
	return {
		columns,
		rows: normalised.rows.map((row) =>
			Array.isArray(row)
				? row
				: columns.map(
						(column) =>
							(row as Record<string, unknown> | null)?.[column],
					),
		),
	};
}

const DIFFICULTIES: QuestionDifficulty[] = ["EASY", "MEDIUM", "HARD"];
const EVALUATION_TYPES: { value: EvaluationType; label: string }[] = [
	{ value: "ORDERED", label: "Ordered — row order must match" },
	{ value: "UNORDERED", label: "Unordered — row order is ignored" },
];

const slugify = (value: string) =>
	value
		.toLowerCase()
		.trim()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-+|-+$/g, "")
		.slice(0, 80);

export function CreateQuestionPage() {
	const [databaseId, setDatabaseId] = useState<PracticeDatabaseId>(1);
	const [title, setTitle] = useState("");
	const [slug, setSlug] = useState("");
	const [slugTouched, setSlugTouched] = useState(false);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [error, setError] = useState("");
	const [created, setCreated] = useState<CreatedQuestion | null>(null);
	const practiceDatabase = PRACTICE_DATABASES[databaseId];
	const [tablesState, setTablesState] = useState<TablesState>(EMPTY_TABLES);
	const [liveColumns, setLiveColumns] = useState<Record<string, string[]>>(
		{},
	);
	const [selectedTableName, setSelectedTableName] = useState("");
	// Table names come from the practice database API; the local catalogue only
	// adds column types and keys the API does not return.
	const tablesLoaded =
		tablesState.database === practiceDatabase.name &&
		tablesState.status === "ready";
	const tables: SchemaTable[] = tablesLoaded
		? tablesState.names.map((name) => {
				const known = practiceDatabase.tables.find(
					(candidate) => candidate.name === name,
				);
				if (known) return known;
				return {
					name,
					columns: (liveColumns[name] ?? []).map((column) => ({
						name: column,
						type: "",
					})),
				};
			})
		: [];
	const schemaStatus =
		tablesState.database !== practiceDatabase.name ||
		tablesState.status === "loading"
			? "loading tables…"
			: tablesState.status === "error"
				? "schema unavailable"
				: `${tables.length} tables`;
	const [preview, setPreview] = useState<PreviewState>(EMPTY_PREVIEW);
	const [referenceQuery, setReferenceQuery] = useState("");
	const [columnsResult, setColumnsResult] = useState<ColumnsResult | null>(
		null,
	);
	const [columnsLoading, setColumnsLoading] = useState(false);
	const columnsRequest = useRef(0);
	// Only trust a result that was produced for this database and this query.
	const activeColumns =
		columnsResult &&
		columnsResult.database === practiceDatabase.name &&
		columnsResult.query === referenceQuery.trim()
			? columnsResult
			: null;
	const expectedColumns = activeColumns?.columns ?? [];
	// Switching database keeps the old table name in state; only honour it when
	// the new database actually has that table.
	const selectedTable = tables.some(
		(table) => table.name === selectedTableName,
	)
		? selectedTableName
		: (tables[0]?.name ?? "");
	const visiblePreview: PreviewState =
		preview.table === selectedTable
			? preview
			: {
					...EMPTY_PREVIEW,
					table: selectedTable,
					status: selectedTable ? "loading" : "idle",
				};

	// Switching database invalidates the table list, the preview and the
	// catalogue metadata loaded for the previous database.
	const changeDatabase = (nextId: PracticeDatabaseId) => {
		setDatabaseId(nextId);
		setTablesState({
			database: PRACTICE_DATABASES[nextId].name,
			status: "loading",
			names: [],
			message: "",
		});
		setLiveColumns({});
		setSelectedTableName("");
	};

	const handleTitleChange = (value: string) => {
		setTitle(value);
		if (!slugTouched) setSlug(slugify(value));
	};

	// Load the selected database's tables from the practice database API.
	useEffect(() => {
		const database = PRACTICE_DATABASES[databaseId].name;
		let active = true;

		practiceApi
			.fetchTables(database)
			.then((response) => {
				if (!active) return;
				setTablesState({
					database,
					status: "ready",
					names: response.tables,
					message: "",
				});
				setSelectedTableName(response.tables[0] ?? "");
			})
			.catch((caught) => {
				if (!active) return;
				setTablesState({
					database,
					status: "error",
					names: [],
					message:
						caught instanceof Error
							? caught.message
							: "Could not read the practice database.",
				});
			});

		return () => {
			active = false;
		};
	}, [databaseId]);

	// Load the first 5 rows of the highlighted table. The row's `table` key lets
	// the render ignore responses for other tables.
	useEffect(() => {
		if (!selectedTable) return;

		let active = true;
		practiceApi
			.fetchTableRows(practiceDatabase.name, selectedTable, { limit: 5 })
			.then((response) => {
				if (!active) return;
				const columns = response.columns.map(String);
				const rows = response.rows.map((row) =>
					Array.isArray(row)
						? row
						: columns.map(
								(column) =>
									(row as Record<string, unknown> | null)?.[
										column
									],
							),
				);
				setLiveColumns((current) => ({
					...current,
					[selectedTable]: columns,
				}));
				setPreview({
					table: selectedTable,
					status: "ready",
					columns,
					rows,
					message: "",
				});
			})
			.catch((caught) => {
				if (!active) return;
				setPreview({
					table: selectedTable,
					status: "error",
					columns: [],
					rows: [],
					message:
						caught instanceof Error
							? caught.message
							: "Could not reach the practice database.",
				});
			});

		return () => {
			active = false;
		};
	}, [practiceDatabase.name, selectedTable]);

	// The stored expected columns are the reference query's output columns, so
	// read them from the query instead of asking the author to type them.
	const readExpectedColumns = async (query: string) => {
		columnsRequest.current += 1;
		const request = columnsRequest.current;
		const trimmed = query.trim();

		if (!trimmed) {
			setColumnsResult(null);
			setColumnsLoading(false);
			return;
		}

		setColumnsLoading(true);
		try {
			const outcome = await sqlApi.execute(practiceDatabase.name, trimmed);
			if (columnsRequest.current !== request) return;
			setColumnsLoading(false);

			if (outcome.status !== "SUCCESS") {
				setColumnsResult({
					database: practiceDatabase.name,
					query: trimmed,
					columns: [],
					message:
						outcome.message ||
						outcome.error ||
						"The reference query did not run.",
				});
				return;
			}

			setColumnsResult({
				database: practiceDatabase.name,
				query: trimmed,
				columns: toRows(outcome.result).columns,
				message: "",
			});
		} catch (caught) {
			if (columnsRequest.current !== request) return;
			setColumnsLoading(false);
			setColumnsResult({
				database: practiceDatabase.name,
				query: trimmed,
				columns: [],
				message:
					caught instanceof Error
						? caught.message
						: "Could not read the reference query output.",
			});
		}
	};

	const resetForm = () => {
		setCreated(null);
		setError("");
		setTitle("");
		setSlug("");
					setSlugTouched(false);
		changeDatabase(1);
		setReferenceQuery("");
		setColumnsResult(null);
		setColumnsLoading(false);
	};

	const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		const form = new FormData(event.currentTarget);
		const read = (name: string) => String(form.get(name) ?? "").trim();

		const payload: CreateQuestionPayload = {
			practice_database_id: Number(
				read("practice_database_id"),
			) as PracticeDatabaseId,
			title: read("title"),
			slug: read("slug") || slugify(read("title")),
			description: read("description"),
			difficulty: read("difficulty") as QuestionDifficulty,
			explanation: read("explanation"),
			hints: read("hints"),
			reference_query: read("reference_query"),
			evaluation_type: read("evaluation_type") as EvaluationType,
			expected_columns: read("expected_columns"),
			time_limit_ms: Number(read("time_limit_ms")),
			memory_limit_ms: Number(read("memory_limit_ms")),
			rating: Number(read("rating") || 0),
		};

		const missing = (
			[
				["Title", payload.title],
				["Slug", payload.slug],
				["Description", payload.description],
				["Explanation", payload.explanation],
				["Hints", payload.hints],
				["Reference query", payload.reference_query],
			] as const
		)
			.filter(([, value]) => !value)
			.map(([label]) => label);

		if (missing.length) {
			setError(`Please complete: ${missing.join(", ")}.`);
			return;
		}
		if (!Number.isInteger(payload.time_limit_ms) || payload.time_limit_ms <= 0) {
			setError("Time limit must be a positive whole number of milliseconds.");
			return;
		}
		if (
			!Number.isInteger(payload.memory_limit_ms) ||
			payload.memory_limit_ms <= 0
		) {
			setError("Memory limit must be a positive whole number of kilobytes.");
			return;
		}
		if (!Number.isInteger(payload.rating) || (payload.rating ?? 0) < 0) {
			setError("Rating must be zero or a positive whole number.");
			return;
		}

		setIsSubmitting(true);
		setError("");
		try {
			const result = await questionApi.create(payload);
			setCreated(result.question);
			window.scrollTo({ top: 0, behavior: "smooth" });
		} catch (caught) {
			setError(
				caught instanceof Error
					? caught.message
					: "Unable to create the question. Please try again.",
			);
		} finally {
			setIsSubmitting(false);
		}
	};

	return (
		<div className="qf-page">
			<header className="qf-header">
				<Link className="qf-logo" to="/dashboard">
					<span>↗</span> quickdraw
				</Link>
				<nav className="qf-header-nav" aria-label="Question form navigation">
					<Link to="/dashboard">Dashboard</Link>
					<Link to="/solve">Playground</Link>
				</nav>
				<span className="qf-header-tag">Question builder</span>
				<ThemeToggle />
			</header>

			<main className="qf-main">
				<div className="qf-intro">
					<p className="qf-eyebrow">Add to the bank</p>
					<h1>Create a SQL question</h1>
					<p>
						Describe the problem, attach a reference query, and QuickDraw will
						run it against the selected practice database before storing the
						question.
					</p>
				</div>

				<div className="qf-layout">
					<section className="qf-card">
						{created ? (
							<div className="qf-success">
								<span className="qf-success-icon">✓</span>
								<div>
									<h2>Question created</h2>
									<p>
										“{created.title}” is now in the bank with id{" "}
										<strong>#{created.id}</strong>.
									</p>
									<code>/{created.slug}</code>
									<div className="qf-success-actions">
										<button
											type="button"
											className="qf-button qf-button-primary"
											onClick={resetForm}
										>
											Create another
										</button>
										<Link className="qf-button qf-button-ghost" to="/dashboard">
											Back to dashboard
										</Link>
									</div>
								</div>
							</div>
						) : (
							<form className="qf-form" onSubmit={handleSubmit} noValidate>
								<fieldset className="qf-fieldset">
									<legend>Basics</legend>
									<div className="qf-row">
										<label className="qf-field">
											<span>Practice database</span>
											<select
												name="practice_database_id"
												value={databaseId}
												onChange={(event) =>
													changeDatabase(
														Number(event.target.value) as PracticeDatabaseId,
													)
												}
											>
												{DATABASE_IDS.map((id) => (
													<option key={id} value={id}>
														{PRACTICE_DATABASES[id].label} ({id})
													</option>
												))}
											</select>
											<em>
												{practiceDatabase.name} · {schemaStatus} · read-only
											</em>
										</label>
										<label className="qf-field">
											<span>Difficulty</span>
											<select name="difficulty" defaultValue="EASY">
												{DIFFICULTIES.map((difficulty) => (
													<option key={difficulty} value={difficulty}>
														{difficulty.charAt(0) +
															difficulty.slice(1).toLowerCase()}
													</option>
												))}
											</select>
										</label>
									</div>

									<label className="qf-field">
										<span>Title</span>
										<input
											name="title"
											value={title}
											onChange={(event) => handleTitleChange(event.target.value)}
											placeholder="Patients admitted in 2024"
											required
										/>
									</label>

									<label className="qf-field">
										<span>
											Slug <em>URL identifier</em>
										</span>
										<input
											name="slug"
											value={slug}
											onChange={(event) => {
												setSlug(event.target.value);
												setSlugTouched(true);
											}}
											placeholder="patients-admitted-in-2024"
											required
										/>
									</label>

									<label className="qf-field">
										<span>Description</span>
										<textarea
											name="description"
											rows={3}
											placeholder="Return every patient admitted during 2024."
											required
										/>
									</label>
								</fieldset>

								<fieldset className="qf-fieldset">
									<legend>Database schema</legend>
									<p className="qf-schema-note">
										Read-only reference for <code>{practiceDatabase.name}</code>,
										loaded live from the practice database API.
										{tables.length > 0 &&
											" Pick a table to preview its first five rows."}
									</p>

									{tablesState.database !== practiceDatabase.name ||
									tablesState.status === "loading" ? (
										<p className="qf-schema-empty">
											Loading tables from {practiceDatabase.name}…
										</p>
									) : tablesState.status === "error" ? (
										<p className="qf-preview-message" role="status">
											<b>Schema unavailable.</b> {tablesState.message}
										</p>
									) : tables.length === 0 ? (
										<p className="qf-schema-empty">
											The {practiceDatabase.label} practice database has no
											tables yet.
										</p>
									) : (
										<>
											<div className="qf-schema-grid">
												{tables.map((table) => (
													<button
														type="button"
														key={table.name}
														className="qf-schema-table"
														aria-pressed={
															selectedTable === table.name
														}
														onClick={() =>
															setSelectedTableName(table.name)
														}
													>
														<header>
															<b>{table.name}</b>
															{table.columns.length > 0 && (
																<span>{table.columns.length} cols</span>
															)}
														</header>
														<ul>
															{table.columns.map((column) => (
																<li key={column.name}>
																	<code>{column.name}</code>
																	{column.type && (
																		<span>{column.type}</span>
																	)}
																	{column.key && (
																		<em
																			className={
																				column.key
																			}
																		>
																			{column.key}
																		</em>
																	)}
																</li>
															))}
														</ul>
													</button>
												))}
											</div>

											<div className="qf-preview">
												<div className="qf-preview-head">
													<h3>
														First 5 rows{" "}
														<code>{selectedTable}</code>
													</h3>
													<span>
														{visiblePreview.status === "loading" &&
															"Loading…"}
														{visiblePreview.status === "ready" &&
															`${visiblePreview.rows.length} ${
																visiblePreview.rows.length === 1
																	? "row"
																	: "rows"
															}`}
													</span>
												</div>

												{visiblePreview.status === "error" && (
													<p
														className="qf-preview-message"
														role="status"
													>
														<b>Rows unavailable.</b>{" "}
														{visiblePreview.message} — check that{" "}
														{practiceDatabase.name} is a seeded practice
														database.
													</p>
												)}

												{visiblePreview.status === "loading" && (
													<p className="qf-schema-empty">
														Loading rows from{" "}
														{practiceDatabase.name}…
													</p>
												)}

												{visiblePreview.status === "ready" &&
													(visiblePreview.rows.length === 0 ? (
														<p className="qf-schema-empty">
															This table has no rows yet.
														</p>
													) : (
														<div className="qf-preview-scroll">
															<table>
																<thead>
																	<tr>
																		{visiblePreview.columns.map(
																			(column) => (
																				<th key={column}>
																					{column}
																				</th>
																			),
																		)}
																	</tr>
																</thead>
																<tbody>
																	{visiblePreview.rows.map(
																		(row, rowIndex) => (
																			<tr key={rowIndex}>
																				{row.map(
																					(cell, cellIndex) => (
																						<td
																							key={
																								cellIndex
																							}
																							title={formatCell(
																								cell,
																							)}
																						>
																							{formatCell(
																								cell,
																							)}
																						</td>
																					),
																				)}
																			</tr>
																		),
																	)}
																</tbody>
															</table>
														</div>
													))}
											</div>
										</>
									)}
								</fieldset>

								<fieldset className="qf-fieldset">
									<legend>Query &amp; evaluation</legend>
									<label className="qf-field">
										<span>Reference query</span>
										<textarea
											name="reference_query"
											className="qf-code"
											rows={5}
											spellCheck={false}
											value={referenceQuery}
											onChange={(event) =>
												setReferenceQuery(event.target.value)
											}
											onBlur={(event) =>
												readExpectedColumns(event.target.value)
											}
											placeholder="SELECT * FROM patients WHERE admitted_at >= '2024-01-01' AND admitted_at < '2025-01-01'"
											required
										/>
										<em>
											Executed when you leave this field and again when you
											save.
										</em>
									</label>

									<div className="qf-row">
										<label className="qf-field">
											<span>Evaluation type</span>
											<select name="evaluation_type" defaultValue="ORDERED">
												{EVALUATION_TYPES.map((type) => (
													<option key={type.value} value={type.value}>
														{type.label}
													</option>
												))}
											</select>
										</label>
										<label className="qf-field">
											<span>
												Expected columns <em>From the query output</em>
											</span>
											<input
												name="expected_columns"
												value={expectedColumns.join(", ")}
												placeholder="Shown after the reference query runs"
												readOnly
											/>
											<em
												className={
													activeColumns &&
													activeColumns.columns.length === 0
														? "qf-field-error"
														: undefined
												}
											>
												{columnsLoading &&
													"Reading the reference query…"}
												{!columnsLoading &&
													activeColumns &&
													(activeColumns.columns.length
														? `${activeColumns.columns.length} ${
																activeColumns.columns.length === 1
																	? "column"
																	: "columns"
															} from the reference query output.`
														: activeColumns.message)}
												{!columnsLoading &&
													!activeColumns &&
													"Captured from the reference query when you leave its field."}
											</em>
										</label>
									</div>

									<div className="qf-row qf-row-three">
										<label className="qf-field">
											<span>Time limit (ms)</span>
											<input
												name="time_limit_ms"
												type="number"
												min={1}
												step={1}
												defaultValue={1000}
												required
											/>
										</label>
										<label className="qf-field">
											<span>Memory limit (KB)</span>
											<input
												name="memory_limit_ms"
												type="number"
												min={1}
												step={1}
												defaultValue={65536}
												required
											/>
										</label>
										<label className="qf-field">
											<span>
												Rating <em>Optional</em>
											</span>
											<input
												name="rating"
												type="number"
												min={0}
												step={1}
												defaultValue={0}
											/>
										</label>
									</div>
								</fieldset>

								<fieldset className="qf-fieldset">
									<legend>Learner support</legend>
									<label className="qf-field">
										<span>Explanation</span>
										<textarea
											name="explanation"
											rows={3}
											placeholder="Filter the admissions by their admission date."
											required
										/>
									</label>

									<label className="qf-field">
										<span>Hints</span>
										<textarea
											name="hints"
											rows={2}
											placeholder="Use a date range in the WHERE clause."
											required
										/>
									</label>
								</fieldset>

								{error && (
									<p className="qf-message qf-message-error" role="alert">
										{error}
									</p>
								)}

								<div className="qf-form-actions">
									<Link className="qf-button qf-button-ghost" to="/dashboard">
										Cancel
									</Link>
									<button
										className="qf-button qf-button-primary"
										type="submit"
										disabled={isSubmitting}
									>
										{isSubmitting ? "Creating…" : "Create question"}
										{!isSubmitting && <span aria-hidden="true">→</span>}
									</button>
								</div>
							</form>
						)}
					</section>

					<aside className="qf-aside">
						<div className="qf-tip">
							<h2>Before you save</h2>
							<ul>
								<li>The reference query must run without errors.</li>
								<li>Expected columns should match the reference output.</li>
								<li>Slugs are unique — a duplicate returns a 409.</li>
								<li>You must be signed in to create a question.</li>
							</ul>
						</div>
						<div className="qf-tip qf-tip-muted">
							<h2>Endpoint</h2>
							<code>POST /api/questions</code>
							<p>Stored in the project database and listed newest first.</p>
						</div>
					</aside>
				</div>
			</main>
		</div>
	);
}
