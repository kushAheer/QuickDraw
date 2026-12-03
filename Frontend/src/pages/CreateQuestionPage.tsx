import { useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { questionApi } from "../services/questionApi";
import type {
	CreateQuestionPayload,
	CreatedQuestion,
	EvaluationType,
	PracticeDatabaseId,
	QuestionDifficulty,
} from "../types/question";
import "../styles/questionForm.css";

const PRACTICE_DATABASES: {
	id: PracticeDatabaseId;
	name: string;
	tables: string;
}[] = [
	{ id: 1, name: "Hospital", tables: "patients, admissions, doctors" },
	{ id: 2, name: "E-commerce", tables: "customers, orders, products" },
	{ id: 3, name: "Company", tables: "employees, departments, salaries" },
	{ id: 4, name: "University", tables: "students, courses, enrollments" },
];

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

	const handleTitleChange = (value: string) => {
		setTitle(value);
		if (!slugTouched) setSlug(slugify(value));
	};

	const resetForm = () => {
		setCreated(null);
		setError("");
		setTitle("");
		setSlug("");
					setSlugTouched(false);
		setDatabaseId(1);
	};

	const activeDatabase = PRACTICE_DATABASES.find(
		(database) => database.id === databaseId,
	);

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
				["Expected columns", payload.expected_columns],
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
													setDatabaseId(
														Number(event.target.value) as PracticeDatabaseId,
													)
												}
											>
												{PRACTICE_DATABASES.map((database) => (
													<option key={database.id} value={database.id}>
														{database.name} ({database.id})
													</option>
												))}
											</select>
											<em>{activeDatabase?.tables}</em>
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
									<legend>Query &amp; evaluation</legend>
									<label className="qf-field">
										<span>Reference query</span>
										<textarea
											name="reference_query"
											className="qf-code"
											rows={5}
											spellCheck={false}
											placeholder="SELECT * FROM patients WHERE admitted_at >= '2024-01-01' AND admitted_at < '2025-01-01'"
											required
										/>
										<em>Executed against the practice database when you save.</em>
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
											<span>Expected columns</span>
											<input
												name="expected_columns"
												placeholder="id,name,admitted_at"
												required
											/>
											<em>Comma separated, in query order.</em>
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
