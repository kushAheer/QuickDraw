import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { SqlEditor } from "../components/editor/SqlEditor";
import { questionApi } from "../services/questionApi";
import { sqlApi } from "../services/sqlApi";
import type { QueryOutcome, SolveQuestion } from "../types/question";
import "../styles/solve.css";

type Theme = "dark" | "light";
type RunState = "idle" | "running" | "success" | "error";
type ResultTable = { columns: string[]; rows: unknown[][] };

const THEME_STORAGE_KEY = "quickdraw-theme";

const sampleQuestion: SolveQuestion = {
	number: "04",
	topic: "Joins",
	title: "Sellers with a broad catalogue",
	difficulty: "Easy",
	description:
		"Find the sellers whose catalogue holds more than five active products. Return the seller name, their city and how many active products they list, with the biggest catalogues first.",
	minutes: 10,
	database: "ecommerce",
	timeLimit: 1000,
	tables: [
		{
			name: "sellers",
			rows: "240 rows",
			columns: [
				{ name: "id", type: "int", key: "pk" },
				{ name: "name", type: "text" },
				{ name: "city", type: "text" },
				{ name: "rating", type: "numeric" },
				{ name: "joined_at", type: "date" },
			],
		},
		{
			name: "products",
			rows: "3.6k rows",
			columns: [
				{ name: "id", type: "int", key: "pk" },
				{ name: "seller_id", type: "int", key: "fk" },
				{ name: "brand_id", type: "int", key: "fk" },
				{ name: "name", type: "text" },
				{ name: "base_price", type: "numeric" },
				{ name: "is_active", type: "bool" },
			],
		},
	],
	hints: [
		"Sellers and products live in separate tables. Join them on products.seller_id = sellers.id.",
		"Only active listings count, so filter with WHERE p.is_active = TRUE before you aggregate.",
		"Group per seller, keep the groups that pass HAVING COUNT(p.id) > 5, then order by that count.",
	],
	starterQuery:
		"SELECT s.name, s.city, COUNT(p.id) AS active_products\nFROM sellers s\nJOIN products p ON p.seller_id = s.id\nWHERE p.is_active = TRUE\nGROUP BY s.id, s.name, s.city\nHAVING COUNT(p.id) > 5\nORDER BY active_products DESC;\n",
	expected: {
		columns: ["name", "city", "active_products"],
		rows: [
			["Kavya Home Store", "Jaipur", "19"],
			["Nova Sports", "Pune", "14"],
			["Meridian Electronics", "Bengaluru", "11"],
		],
		note: "Sorted by active_products, highest first",
	},
	sample: true,
};

const readTheme = (): Theme =>
	window.localStorage.getItem(THEME_STORAGE_KEY) === "light"
		? "light"
		: "dark";

const formatCell = (value: unknown) => {
	if (value === null || value === undefined) return "NULL";
	if (typeof value === "object") return JSON.stringify(value);
	return String(value);
};

function toTable(result: unknown): ResultTable {
	if (Array.isArray(result)) {
		const first = result[0];
		if (first && typeof first === "object" && !Array.isArray(first)) {
			const columns = Object.keys(first as Record<string, unknown>);
			return {
				columns,
				rows: result.map((row) =>
					columns.map(
						(column) => (row as Record<string, unknown>)[column],
					),
				),
			};
		}
		return { columns: ["result"], rows: result.map((row) => [row]) };
	}
	if (result && typeof result === "object") {
		const { columns, rows } = result as {
			columns?: unknown;
			rows?: unknown;
		};
		if (Array.isArray(columns) && Array.isArray(rows)) {
			const names = columns.map(String);
			return {
				columns: names,
				rows: rows.map((row) =>
					Array.isArray(row)
						? row
						: names.map(
								(name) =>
									(row as Record<string, unknown> | null)?.[
										name
									],
							),
				),
			};
		}
	}
	return { columns: [], rows: [] };
}

export function SolvePage() {
	const navigate = useNavigate();
	const exit = () => navigate("/dashboard");
	const [question, setQuestion] = useState<SolveQuestion>(sampleQuestion);
	const [loadingQuestion, setLoadingQuestion] = useState(true);
	const queryEdited = useRef(false);
	const [theme, setTheme] = useState<Theme>(readTheme);
	const [query, setQuery] = useState(question.starterQuery);
	const [runState, setRunState] = useState<RunState>("idle");
	const [result, setResult] = useState<ResultTable>({
		columns: [],
		rows: [],
	});
	const [message, setMessage] = useState("");
	const [elapsed, setElapsed] = useState<number | null>(null);
	const [revealedHints, setRevealedHints] = useState<number[]>([]);

	useEffect(() => {
		window.localStorage.setItem(THEME_STORAGE_KEY, theme);
	}, [theme]);

	useEffect(() => {
		let active = true;
		questionApi
			.latest()
			.then((stored) => {
				if (!active || !stored) return;
				setQuestion(stored);
				if (!queryEdited.current) setQuery(stored.starterQuery);
			})
			.catch(() => {
				// No stored question, or the API is unreachable: keep the sample.
			})
			.finally(() => {
				if (active) setLoadingQuestion(false);
			});
		return () => {
			active = false;
		};
	}, []);

	const runQuery = async () => {
		if (runState === "running") return;
		if (!query.trim()) {
			setRunState("error");
			setResult({ columns: [], rows: [] });
			setElapsed(null);
			setMessage("Write a query before running it.");
			return;
		}
		setRunState("running");
		setMessage("");
		try {
			const outcome: QueryOutcome = await sqlApi.execute(
				question.database,
				query.trim(),
			);
			if (outcome.status !== "SUCCESS") {
				setRunState("error");
				setResult({ columns: [], rows: [] });
				setElapsed(outcome.executionTimeMs ?? null);
				setMessage(
					outcome.message ||
						outcome.error ||
						"The database rejected this query.",
				);
				return;
			}
			setResult(toTable(outcome.result));
			setElapsed(outcome.executionTimeMs ?? null);
			setRunState("success");
		} catch (caught) {
			setRunState("error");
			setResult({ columns: [], rows: [] });
			setElapsed(null);
			setMessage(
				caught instanceof Error
					? caught.message
					: "Could not run this query. Please try again.",
			);
		}
	};

	const resetQuery = () => {
		setQuery(question.starterQuery);
		setRunState("idle");
		setResult({ columns: [], rows: [] });
		setMessage("");
		setElapsed(null);
	};

	const toggleHint = (index: number) =>
		setRevealedHints((hints) =>
			hints.includes(index)
				? hints.filter((hint) => hint !== index)
				: [...hints, index],
		);

	const runLabel =
		runState === "running"
			? "Running"
			: runState === "success"
				? "Succeeded"
				: runState === "error"
					? "Failed"
					: "Not run";

	return (
		<div className="solve-page" data-theme={theme}>
			<header className="solve-header">
				<div className="solve-header-main">
					<button
						type="button"
						className="solve-back"
						onClick={exit}
						aria-label="Back to dashboard"
					>
						←
					</button>
					<a
						className="solve-logo"
						href="#top"
						onClick={(event) => {
							event.preventDefault();
							exit();
						}}
					>
						<i aria-hidden="true">↗</i> quickdraw
					</a>
					<span className="solve-divider" aria-hidden="true" />
					<p className="solve-crumb">
						<span>Practice</span> / {question.topic} /{" "}
						<b>{question.title}</b>
					</p>
				</div>
				<div className="solve-header-actions">
					<span className="solve-streak">♨ 7 day streak</span>
					<button
						type="button"
						className="theme-toggle"
						onClick={() =>
							setTheme(theme === "dark" ? "light" : "dark")
						}
						aria-pressed={theme === "light"}
						aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
					>
						<span aria-hidden="true">
							{theme === "dark" ? "☀" : "☾"}
						</span>
						{theme === "dark" ? "Light" : "Dark"}
					</button>
					<span className="solve-avatar" aria-hidden="true">
						AS
					</span>
				</div>
			</header>

			<main className="solve-layout">
				<section
					className="question-panel"
					aria-labelledby="question-title"
					aria-busy={loadingQuestion}
				>
					<div className="question-meta">
						<span className="question-number">
							{question.number}
						</span>
						{question.sample && (
							<span
								className="sample-chip"
								title="No question has been created yet, so this sample is shown"
							>
								Sample
							</span>
						)}
						<span
							className={`solve-pill ${question.difficulty.toLowerCase()}`}
						>
							{question.difficulty}
						</span>
						<span className="question-topic">{question.topic}</span>
						{question.minutes !== undefined && (
							<span className="question-time">
								◷ {question.minutes} min
							</span>
						)}
					</div>
					<h1 id="question-title">{question.title}</h1>
					<p className="question-description">
						{question.description}
					</p>

					<div className="question-block">
						<div className="block-heading">
							<h2>
								Tables in <code>{question.database}</code>
							</h2>
							<span>Read-only</span>
						</div>
						<div className="schema-grid">
							{question.tables.length === 0 && (
								<p className="schema-empty">
									No table reference is available for this
									database yet.
								</p>
							)}
							{question.tables.map((table) => (
								<article
									className="schema-table"
									key={table.name}
								>
									<header>
										<b>{table.name}</b>
										{table.rows && <span>{table.rows}</span>}
									</header>
									<ul>
										{table.columns.map((column) => (
											<li key={column.name}>
												<code>{column.name}</code>
												<span>{column.type}</span>
												{column.key && (
													<em className={column.key}>
														{column.key}
													</em>
												)}
											</li>
										))}
									</ul>
								</article>
							))}
						</div>
					</div>

					<div className="question-block">
						<div className="block-heading">
							<h2>Expected output</h2>
							<span>{question.expected.note}</span>
						</div>
						<div className="table-scroll">
							<table className="data-table expected-table">
								<thead>
									<tr>
										{question.expected.columns.map(
											(column) => (
												<th key={column}>{column}</th>
											),
										)}
									</tr>
								</thead>
								<tbody>
									{question.expected.rows.map(
										(row, rowIndex) => (
											<tr key={rowIndex}>
												{row.map((cell, cellIndex) => (
													<td key={cellIndex}>
														{cell}
													</td>
												))}
											</tr>
										),
									)}
								</tbody>
							</table>
						</div>
					</div>

					<div className="question-block">
						<div className="block-heading">
							<h2>Hints</h2>
							<span>
								{revealedHints.length} of {question.hints.length}{" "}
								revealed
							</span>
						</div>
						<div className="hint-list">
							{question.hints.map((hint, index) => {
								const isOpen = revealedHints.includes(index);
								return (
									<article
										className={
											isOpen ? "hint open" : "hint"
										}
										key={hint}
									>
										<button
											type="button"
											onClick={() => toggleHint(index)}
											aria-expanded={isOpen}
										>
											<span>Hint {index + 1}</span>
											<em>
												{isOpen ? "Hide" : "Reveal"}
											</em>
										</button>
										{isOpen && <p>{hint}</p>}
									</article>
								);
							})}
						</div>
					</div>
				</section>

				<section className="workspace" aria-label="Query workspace">
					<div className="editor-card">
						<div className="editor-toolbar">
							<span className="editor-tab">query.sql</span>
							<span className="editor-db">
								PostgreSQL · {question.database}
							</span>
							<button
								type="button"
								className="ghost-button"
								onClick={resetQuery}
							>
								Reset
							</button>
						</div>
						<SqlEditor
							value={query}
							onChange={(value) => {
								queryEdited.current = true;
								setQuery(value);
							}}
							onRun={runQuery}
						/>
						<div className="editor-actions">
							<span className="editor-shortcut">
								<kbd>⌘</kbd>
								<kbd>↵</kbd> to run
							</span>
							<span className="editor-limit">
								◷ {question.timeLimit} ms limit
							</span>
							<button
								type="button"
								className="run-button"
								onClick={runQuery}
								disabled={runState === "running"}
							>
								<span aria-hidden="true">▶</span>
								{runState === "running" ? "Running…" : "Run"}
							</button>
						</div>
					</div>

					<div className="result-card" aria-live="polite">
						<div className="result-header">
							<div className="result-heading">
								<h2>Result</h2>
								<span className={`run-badge ${runState}`}>
									{runLabel}
								</span>
							</div>
							<span className="result-meta">
								{runState === "success"
									? `${result.rows.length} ${result.rows.length === 1 ? "row" : "rows"}${
											elapsed === null
												? ""
												: ` · ${elapsed} ms`
										}`
									: runState === "running"
										? "Executing…"
										: `Limit ${question.timeLimit} ms`}
							</span>
						</div>

						<div className="result-body">
							{runState === "idle" && (
								<div className="result-empty">
									<span aria-hidden="true">▤</span>
									<p>
										Run your query to see the rows it
										returns.
									</p>
								</div>
							)}

							{runState === "running" && (
								<div className="result-empty" role="status">
									<span
										className="spinner"
										aria-hidden="true"
									/>
									<p>Running against {question.database}…</p>
								</div>
							)}

							{runState === "error" && (
								<div className="result-error" role="alert">
									<span aria-hidden="true">!</span>
									<div>
										<b>Query failed</b>
										<p>{message}</p>
									</div>
								</div>
							)}

							{runState === "success" &&
								(result.rows.length === 0 ? (
									<div className="result-empty">
										<span aria-hidden="true">✓</span>
										<p>
											Query succeeded but returned no
											rows.
										</p>
									</div>
								) : (
									<div className="table-scroll">
										<table className="data-table">
											<thead>
												<tr>
													{result.columns.map(
														(column) => (
															<th key={column}>
																{column}
															</th>
														),
													)}
												</tr>
											</thead>
											<tbody>
												{result.rows.map(
													(row, rowIndex) => (
														<tr key={rowIndex}>
															{row.map(
																(
																	cell,
																	cellIndex,
																) => (
																	<td
																		key={
																			cellIndex
																		}
																		className={
																			cell ===
																				null ||
																			cell ===
																				undefined
																				? "null-cell"
																				: undefined
																		}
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
					</div>
				</section>
			</main>
		</div>
	);
}
