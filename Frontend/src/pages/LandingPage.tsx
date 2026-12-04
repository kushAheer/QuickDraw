import { ThemeToggle } from "../theme/ThemeContext";
import "../styles/landing.css";

type LandingPageProps = {
	onGetStarted: () => void;
	onSignIn: () => void;
};

const stats = [
	{ value: "200+", label: "SQL challenges" },
	{ value: "12", label: "practice datasets" },
	{ value: "4.9/5", label: "learner rating" },
	{ value: "15 min", label: "average session" },
];

const features = [
	{
		icon: "▤",
		tone: "lime",
		title: "Real datasets, not toy tables",
		copy: "Practice on hospital, e-commerce, company and university schemas. Every table has relationships worth exploring.",
	},
	{
		icon: "✓",
		tone: "violet",
		title: "Feedback that teaches",
		copy: "Compare your output with the expected result row by row, then get hints that explain the query — not just the error.",
	},
	{
		icon: "⌁",
		tone: "amber",
		title: "Progress that sticks",
		copy: "Streaks, XP and difficulty tiers keep you moving from first SELECT to window functions without losing momentum.",
	},
];

const steps = [
	{
		number: "01",
		title: "Pick a challenge",
		copy: "Filter by topic and difficulty, from simple filters to window functions and CTEs.",
	},
	{
		number: "02",
		title: "Write your query",
		copy: "Run real SQL against a practice database right in the browser editor.",
	},
	{
		number: "03",
		title: "Compare and learn",
		copy: "Check your result, read the explanation, and keep your streak alive.",
	},
];

const topics = [
	"SELECT & filtering",
	"Joins",
	"Aggregation",
	"GROUP BY & HAVING",
	"Subqueries",
	"CTEs",
	"Window functions",
	"Set operations",
];

const quotes = [
	{
		quote:
			"I stopped watching SQL tutorials and started writing queries. Two weeks in, joins finally made sense.",
		name: "Priya N.",
		role: "Data analyst, career switcher",
		initials: "PN",
		tone: "violet",
	},
	{
		quote:
			"QuickDraw is the first practice tool that feels like real work. The datasets make every answer verify itself.",
		name: "Marcus L.",
		role: "Backend developer",
		initials: "ML",
		tone: "teal",
	},
	{
		quote:
			"I assign the challenges as warm-ups before labs. Students come to class with actual query mileage.",
		name: "Dr. Ana R.",
		role: "Database instructor",
		initials: "AR",
		tone: "amber",
	},
];

export function LandingPage({ onGetStarted, onSignIn }: LandingPageProps) {
	return (
		<div className="landing-page">
			<header className="landing-nav">
				<div className="landing-wrap landing-nav-inner">
					<a className="landing-logo" href="#top" aria-label="QuickDraw home">
						<i aria-hidden="true">↗</i> quickdraw
					</a>
					<nav className="landing-links" aria-label="Landing navigation">
						<a href="#features">Why QuickDraw</a>
						<a href="#how-it-works">How it works</a>
						<a href="#topics">Topics</a>
						<a href="#stories">Stories</a>
					</nav>
					<div className="landing-nav-actions">
						<ThemeToggle />
						<button type="button" className="landing-link-button" onClick={onSignIn}>
							Log in
						</button>
						<button type="button" className="landing-button small" onClick={onGetStarted}>
							Start practicing <span aria-hidden="true">→</span>
						</button>
					</div>
				</div>
			</header>

			<main id="top">
				<section className="landing-hero">
					<div className="landing-wrap landing-hero-inner">
						<div className="landing-hero-copy">
							<p className="landing-badge">
								<span aria-hidden="true" /> SQL practice, reimagined
							</p>
							<h1>
								Stop memorizing SQL.
								<br />
								Start <span className="landing-accent">writing it.</span>
							</h1>
							<p className="landing-lead">
								QuickDraw turns real datasets into bite-sized SQL challenges. Write
								queries, run them instantly, and see exactly why your answer works.
							</p>
							<div className="landing-actions">
								<button type="button" className="landing-button" onClick={onGetStarted}>
									Start practicing free <span aria-hidden="true">→</span>
								</button>
								<button
									type="button"
									className="landing-button ghost dark-ghost"
									onClick={onSignIn}
								>
									I already have an account
								</button>
							</div>
							<ul className="landing-meta">
								<li>Free to start</li>
								<li>No credit card</li>
								<li>Beginner to advanced</li>
							</ul>
						</div>

						<div className="landing-editor" aria-hidden="true">
							<div className="landing-editor-bar">
								<span className="dot dot-red" />
								<span className="dot dot-amber" />
								<span className="dot dot-green" />
								<span className="landing-editor-file">revenue.sql</span>
								<span className="landing-editor-run">▶ Run</span>
							</div>
							<pre className="landing-code">
								<div>
									<b>SELECT</b> c.name, <em>SUM</em>(o.total) <b>AS</b> revenue
								</div>
								<div>
									<b>FROM</b> customers c
								</div>
								<div>
									<b>JOIN</b> orders o <b>ON</b> o.customer_id = c.id
								</div>
								<div>
									<b>WHERE</b> o.status = <i>'paid'</i>
								</div>
								<div>
									<b>GROUP BY</b> c.name
								</div>
								<div>
									<b>ORDER BY</b> revenue <b>DESC</b>
								</div>
								<div>
									<b>LIMIT</b> <i>3</i>;
								</div>
							</pre>
							<div className="landing-result">
								<div className="landing-result-head">
									<span>name</span>
									<span>revenue</span>
								</div>
								<div className="landing-result-row">
									<span>Northwind Traders</span>
									<span>48,200</span>
								</div>
								<div className="landing-result-row">
									<span>Blue Harbor Co.</span>
									<span>37,940</span>
								</div>
								<div className="landing-result-row">
									<span>Atlas Supply</span>
									<span>29,315</span>
								</div>
								<div className="landing-result-foot">
									<span className="landing-ok">✓ Output matches</span>
									<span>42 ms</span>
								</div>
							</div>
						</div>
					</div>
				</section>

				<section className="landing-stats" aria-label="QuickDraw in numbers">
					<div className="landing-wrap landing-stats-inner">
						{stats.map((stat) => (
							<div className="landing-stat" key={stat.label}>
								<b>{stat.value}</b>
								<span>{stat.label}</span>
							</div>
						))}
					</div>
				</section>

				<section className="landing-section" id="features">
					<div className="landing-wrap">
						<div className="landing-section-head">
							<p className="landing-eyebrow">Why QuickDraw</p>
							<h2>Practice that feels like the job.</h2>
							<p>
								No slideshows, no copy-paste answers. Just a database, a question,
								and the query you write to answer it.
							</p>
						</div>
						<div className="landing-feature-grid">
							{features.map((feature) => (
								<article className="landing-feature" key={feature.title}>
									<span className={`landing-feature-icon ${feature.tone}`}>
										{feature.icon}
									</span>
									<h3>{feature.title}</h3>
									<p>{feature.copy}</p>
								</article>
							))}
						</div>
					</div>
				</section>

				<section className="landing-section alt" id="how-it-works">
					<div className="landing-wrap">
						<div className="landing-section-head">
							<p className="landing-eyebrow">How it works</p>
							<h2>Three steps, every session.</h2>
							<p>
								A tight loop of read, write, and verify — the fastest way to make
								SQL stick.
							</p>
						</div>
						<div className="landing-steps">
							{steps.map((step) => (
								<article className="landing-step" key={step.number}>
									<span className="landing-step-number">{step.number}</span>
									<h3>{step.title}</h3>
									<p>{step.copy}</p>
								</article>
							))}
						</div>
					</div>
				</section>

				<section className="landing-section" id="topics">
					<div className="landing-wrap">
						<div className="landing-section-head">
							<p className="landing-eyebrow">Topics</p>
							<h2>Cover the whole SQL toolkit.</h2>
							<p>
								Every topic starts easy and builds toward the queries you meet in
								interviews and on the job.
							</p>
						</div>
						<div className="landing-topics">
							{topics.map((topic) => (
								<span className="landing-chip" key={topic}>
									{topic}
								</span>
							))}
						</div>
					</div>
				</section>

				<section className="landing-section alt" id="stories">
					<div className="landing-wrap">
						<div className="landing-section-head">
							<p className="landing-eyebrow">Stories</p>
							<h2>Learners who stopped guessing.</h2>
						</div>
						<div className="landing-quotes">
							{quotes.map((quote) => (
								<article className="landing-quote" key={quote.name}>
									<p className="landing-stars" aria-label="5 out of 5">
										★★★★★
									</p>
									<p>“{quote.quote}”</p>
									<footer>
										<span className={`landing-avatar ${quote.tone}`}>
											{quote.initials}
										</span>
										<div>
											<b>{quote.name}</b>
											<small>{quote.role}</small>
										</div>
									</footer>
								</article>
							))}
						</div>
					</div>
				</section>

				<section className="landing-cta">
					<div className="landing-wrap">
						<div className="landing-cta-card">
							<div>
								<h2>Your next query is waiting.</h2>
								<p>
									Join thousands of learners sharpening their SQL one challenge at
									a time.
								</p>
							</div>
							<div className="landing-cta-actions">
								<button type="button" className="landing-button" onClick={onGetStarted}>
									Create free account <span aria-hidden="true">→</span>
								</button>
								<button
									type="button"
									className="landing-button dark-ghost"
									onClick={onSignIn}
								>
									Log in
								</button>
							</div>
						</div>
					</div>
				</section>
			</main>

			<footer className="landing-footer">
				<div className="landing-wrap">
					<div className="landing-footer-grid">
						<div className="landing-footer-brand">
							<a className="landing-logo" href="#top">
								<i aria-hidden="true">↗</i> quickdraw
							</a>
							<p>
								Hands-on SQL practice on real datasets. Built for learners,
								developers and instructors.
							</p>
						</div>
						<div className="landing-footer-col">
							<h4>Product</h4>
							<a href="#features">Why QuickDraw</a>
							<a href="#how-it-works">How it works</a>
							<a href="#topics">Topics</a>
						</div>
						<div className="landing-footer-col">
							<h4>Practice</h4>
							<a href="#topics">Daily challenge</a>
							<a href="#topics">Difficulty tiers</a>
							<a href="#stories">Learner stories</a>
						</div>
						<div className="landing-footer-col">
							<h4>Account</h4>
							<button type="button" onClick={onSignIn}>
								Log in
							</button>
							<button type="button" onClick={onGetStarted}>
								Create account
							</button>
						</div>
					</div>
					<div className="landing-footer-bottom">
						<span>© {new Date().getFullYear()} QuickDraw. Practice SQL, not syntax trivia.</span>
						<span>Made for people who learn by doing.</span>
					</div>
				</div>
			</footer>
		</div>
	);
}
