import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { authApi } from "../services/authApi";
import { streakApi } from "../services/streakApi";
import type { StreakOverview } from "../services/streakApi";
import { ThemeToggle } from "../theme/ThemeContext";
import "../styles/home.css";

type Challenge = {
	id: number;
	title: string;
	description: string;
	difficulty: "Easy" | "Medium" | "Hard";
	topic: string;
	minutes: number;
};

const challenges: Challenge[] = [
	{
		id: 1,
		title: "Returning customers",
		description: "Find customers who placed more than one order.",
		difficulty: "Easy",
		topic: "Joins",
		minutes: 8,
	},
	{
		id: 2,
		title: "Monthly revenue report",
		description: "Roll up paid orders by month and compare growth.",
		difficulty: "Medium",
		topic: "Aggregation",
		minutes: 15,
	},
	{
		id: 3,
		title: "Top earners by team",
		description: "Rank each employee inside their department.",
		difficulty: "Hard",
		topic: "Window functions",
		minutes: 22,
	},
];

type HomePageProps = { name?: string };

export function HomePage({ name = "Alex Smith" }: HomePageProps) {
	const navigate = useNavigate();
	const [search, setSearch] = useState("");
	const [activeTab, setActiveTab] = useState("Overview");
	const [notice, setNotice] = useState("");
	const [isLoggingOut, setIsLoggingOut] = useState(false);
	const [streak, setStreak] = useState<StreakOverview | null>(null);

	useEffect(() => {
		let isMounted = true;
		streakApi
			.getMine()
			.then(({ streak: overview }) => {
				if (isMounted) setStreak(overview);
			})
			.catch((caught) => {
				if (isMounted) {
					setNotice(
						caught instanceof Error
							? caught.message
							: "Could not load your streak history.",
					);
				}
			});
		return () => {
			isMounted = false;
		};
	}, []);

	const filteredChallenges = useMemo(
		() =>
			challenges.filter((challenge) =>
				`${challenge.title} ${challenge.topic}`
					.toLowerCase()
					.includes(search.toLowerCase()),
			),
		[search],
	);

	const beginChallenge = (title: string) =>
		setNotice(`${title} is ready for you.`);

	// The API clears the access and refresh cookies; only leave the dashboard
	// once that succeeded, otherwise the login page would bounce back here.
	const handleLogout = async () => {
		if (isLoggingOut) return;
		setIsLoggingOut(true);
		try {
			await authApi.logout();
			navigate("/login", { replace: true });
		} catch (caught) {
			setNotice(
				caught instanceof Error
					? caught.message
					: "Could not log out. Please try again.",
			);
		} finally {
			setIsLoggingOut(false);
		}
	};
	const firstName = name.trim().split(/\s+/)[0] || "there";
	const initials = name
		.trim()
		.split(/\s+/)
		.slice(0, 2)
		.map((part) => part[0])
		.join("")
		.toUpperCase();

	return (
		<div className="home-page">
			<header className="home-header">
				<a className="home-logo" href="#top" aria-label="QuickDraw home">
					<span>↗</span> quickdraw
				</a>
				<nav className="home-nav" aria-label="Primary navigation">
					{["Overview", "Practice", "Leaderboard"].map((item) => (
						<button
							key={item}
							className={activeTab === item ? "active" : ""}
							onClick={() =>
								item === "Practice"
									? navigate("/practice")
									: setActiveTab(item)
							}
						>
							{item}
						</button>
					))}
				</nav>
				<div className="header-actions">
					<ThemeToggle />
					<button className="bell-button" aria-label="Notifications">♧</button>
					<button className="profile-button" aria-label="Open profile">
						<span>{initials}</span>
						<div><strong>{name}</strong><small>SQL Explorer</small></div>
						<i>⌄</i>
					</button>
					<button
						type="button"
						className="logout-button"
						onClick={handleLogout}
						disabled={isLoggingOut}
					>
						{isLoggingOut ? "Signing out…" : "Log out"}
					</button>
				</div>
			</header>

			<main id="top" className="home-main">
				<section className="welcome-row">
					<div>
						<p className="home-eyebrow">Tuesday, December 3</p>
						<h1>Good morning, {firstName} <span>✦</span></h1>
						<p className="welcome-text">Small queries, big progress. Keep your streak alive today.</p>
					</div>
					<button
						className="daily-button"
						disabled={!streak?.dailyChallenge}
						onClick={() => {
							if (streak?.dailyChallenge) {
								navigate(`/solve/${encodeURIComponent(streak.dailyChallenge.questionSlug)}`);
							}
						}}
					>
						<span>✦</span>
						<div>
							<b>Daily challenge</b>
							<small>{streak?.dailyChallenge?.questionTitle ?? "Loading today’s question…"}</small>
						</div>
						<i>→</i>
					</button>
				</section>

				<section className="stats-grid" aria-label="Your progress">
					<div className="stat-card"><span className="stat-icon lime">✓</span><div><b>24</b><small>Problems solved</small></div><em>+6 this week</em></div>
					<div className="stat-card"><span className="stat-icon amber">ϟ</span><div><b>{streak ? `${streak.currentStreak} days` : "—"}</b><small>Current streak</small></div><em>{streak ? `Best: ${streak.longestStreak} days` : "Loading"}</em></div>
					<div className="stat-card"><span className="stat-icon violet">⌁</span><div><b>1,240</b><small>Total XP</small></div><em>Level 4</em></div>
				</section>

				<section className="dashboard-grid">
					<div className="continue-card">
						<div className="section-title"><div><p className="home-eyebrow">Pick up where you left off</p><h2>Continue learning</h2></div><button onClick={() => setActiveTab("Practice")}>View all <span>→</span></button></div>
						<div className="lesson-card">
							<div className="lesson-symbol">▣</div>
							<div className="lesson-info"><div className="lesson-meta"><span className="pill medium">Medium</span><span>Aggregation · 15 min</span></div><h3>Analyze product performance</h3><p>Use GROUP BY and HAVING to uncover the products driving revenue.</p><div className="progress-line"><span /></div><small>Step 3 of 5 · 60% complete</small></div>
							<button className="round-arrow" onClick={() => beginChallenge("Analyze product performance")} aria-label="Continue lesson">→</button>
						</div>
					</div>

					<aside className="streak-card">
						<div className="streak-heading"><span>♨</span><div><p className="home-eyebrow">Your streak</p><h2>{streak ? `${streak.currentStreak} day run` : "Loading…"}</h2></div></div>
						<div className="bar-chart" aria-label="Streak activity for the last seven days">
							{streak?.days.map((day) => {
								const label = new Intl.DateTimeFormat(undefined, {
									weekday: "short",
									timeZone: "UTC",
								}).format(new Date(`${day.date}T00:00:00.000Z`));
								const height = day.streakEarned ? 100 : day.problemSolved ? 55 : 12;
								return (
									<div className="bar-item" key={day.date} title={day.streakEarned ? "Daily challenge completed" : "No streak earned"}>
										<div className={`bar${day.isToday ? " today" : ""}`} style={{ height: `${height}%` }} />
										<small>{label}</small>
									</div>
								);
							})}
						</div>
						<p>{streak ? `Personal best: ${streak.longestStreak} days. Complete today’s challenge to keep your streak going.` : "Loading your daily activity…"}</p>
					</aside>
				</section>

				<section className="challenge-section">
					<div className="section-title"><div><p className="home-eyebrow">Made for your next step</p><h2>Recommended challenges</h2></div><label className="search-box"><span>⌕</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search challenges" /></label></div>
					<div className="challenge-grid">
						{filteredChallenges.map((challenge) => <article className="challenge-card" key={challenge.id}><div className="challenge-top"><span className={`challenge-number number-${challenge.id}`}>0{challenge.id}</span><span className={`pill ${challenge.difficulty.toLowerCase()}`}>{challenge.difficulty}</span></div><p className="challenge-topic">{challenge.topic}</p><h3>{challenge.title}</h3><p>{challenge.description}</p><footer><span>◷ {challenge.minutes} min</span><button onClick={() => beginChallenge(challenge.title)}>Start <i>→</i></button></footer></article>)}
						{filteredChallenges.length === 0 && <p className="empty-state">No challenges match that search.</p>}
					</div>
				</section>
				{notice && <div className="toast" role="status">{notice}<button onClick={() => setNotice("")} aria-label="Dismiss">×</button></div>}
			</main>
		</div>
	);
}
