import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { PRACTICE_DATABASES } from "../data/practiceSchemas";
import { questionApi } from "../services/questionApi";
import type { QuestionListItem } from "../types/question";
import { ThemeToggle } from "../theme/ThemeContext";
import "../styles/practice.css";

const DIFFICULTY_LABELS: Record<string, string> = {
	EASY: "Easy",
	MEDIUM: "Medium",
	HARD: "Hard",
};

const DIFFICULTY_FILTERS = ["All", "EASY", "MEDIUM", "HARD"] as const;
type DifficultyFilter = (typeof DIFFICULTY_FILTERS)[number];

export function PracticePage() {
	const navigate = useNavigate();
	const [questions, setQuestions] = useState<QuestionListItem[]>([]);
	const [status, setStatus] = useState<"loading" | "ready" | "error">(
		"loading",
	);
	const [error, setError] = useState("");
	const [search, setSearch] = useState("");
	const [difficulty, setDifficulty] = useState<DifficultyFilter>("All");

	useEffect(() => {
		let active = true;
		questionApi
			.list()
			.then((response) => {
				if (!active) return;
				setQuestions(response.questions);
				setStatus("ready");
			})
			.catch((caught) => {
				if (!active) return;
				setStatus("error");
				setError(
					caught instanceof Error
						? caught.message
						: "Could not load the question bank.",
				);
			});
		return () => {
			active = false;
		};
	}, []);

	const visibleQuestions = useMemo(() => {
		const term = search.trim().toLowerCase();
		return questions.filter((question) => {
			const matchesDifficulty =
				difficulty === "All" || question.difficulty === difficulty;
			const matchesSearch =
				!term || question.title.toLowerCase().includes(term);
			return matchesDifficulty && matchesSearch;
		});
	}, [questions, search, difficulty]);

	const openQuestion = (slug: string) => navigate(`/solve/${slug}`);

	return (
		<div className="practice-page">
			<header className="practice-header">
				<Link className="practice-logo" to="/dashboard">
					<span>↗</span> quickdraw
				</Link>
				<nav className="practice-nav" aria-label="Practice navigation">
					<Link to="/dashboard">Dashboard</Link>
					<Link className="active" to="/practice">
						Practice
					</Link>
					<Link to="/questions/new">Create question</Link>
				</nav>
				<ThemeToggle />
			</header>

			<main className="practice-main">
				<section className="practice-intro">
					<div>
						<p className="practice-eyebrow">Question bank</p>
						<h1>Practice questions</h1>
						<p className="practice-subtitle">
							Pick any question to open it in the SQL editor and start
							writing queries against real practice databases.
						</p>
					</div>
					<span className="practice-count">
						{status === "ready"
							? `${visibleQuestions.length} ${
									visibleQuestions.length === 1
										? "question"
										: "questions"
								}`
							: " "}
					</span>
				</section>

				<div className="practice-toolbar">
					<label className="practice-search">
						<span aria-hidden="true">⌕</span>
						<input
							value={search}
							onChange={(event) => setSearch(event.target.value)}
							placeholder="Search questions"
							aria-label="Search questions"
						/>
					</label>
					<div
						className="practice-filters"
						role="group"
						aria-label="Filter by difficulty"
					>
						{DIFFICULTY_FILTERS.map((filter) => (
							<button
								key={filter}
								type="button"
								className={difficulty === filter ? "active" : ""}
								onClick={() => setDifficulty(filter)}
							>
								{filter === "All"
									? "All"
									: DIFFICULTY_LABELS[filter]}
							</button>
						))}
					</div>
				</div>

				{status === "loading" && (
					<p className="practice-state" role="status">
						Loading questions…
					</p>
				)}

				{status === "error" && (
					<p className="practice-state practice-state-error" role="alert">
						<b>Questions unavailable.</b> {error}
					</p>
				)}

				{status === "ready" && questions.length === 0 && (
					<p className="practice-state">
						No questions have been created yet.{" "}
						<Link to="/questions/new">Create the first one</Link>.
					</p>
				)}

				{status === "ready" && questions.length > 0 && (
					<ul className="practice-list">
						{visibleQuestions.map((question, index) => {
							const database =
								PRACTICE_DATABASES[question.practice_database_id];
							return (
								<li key={question.id}>
									<button
										type="button"
										className="practice-row"
										onClick={() => openQuestion(question.slug)}
									>
										<span className="practice-number">
											{String(index + 1).padStart(2, "0")}
										</span>
										<span className="practice-row-main">
											<strong>{question.title}</strong>
											<span className="practice-row-meta">
												{database?.label ?? "Practice"}
												{question.rating > 0 &&
													` · ★ ${question.rating}`}
											</span>
										</span>
										<span
											className={`practice-pill ${question.difficulty.toLowerCase()}`}
										>
											{DIFFICULTY_LABELS[question.difficulty] ??
												question.difficulty}
										</span>
										<span className="practice-open">
											Solve <i aria-hidden="true">→</i>
										</span>
									</button>
								</li>
							);
						})}
					</ul>
				)}

				{status === "ready" &&
					questions.length > 0 &&
					visibleQuestions.length === 0 && (
						<p className="practice-state">
							No questions match those filters.
						</p>
					)}
			</main>
		</div>
	);
}
