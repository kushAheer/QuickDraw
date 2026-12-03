export function AuthBrand() {
	return (
		<div className="brand-content">
			<a className="logo" href="/" aria-label="QuickDraw home">
				<i aria-hidden="true">↗</i> quickdraw
			</a>
			<div className="brand-copy">
				<p className="brand-kicker">SQL practice, reimagined</p>
				<h2>
					Learn faster.
					<br />
					<span>Query smarter.</span>
				</h2>
				<p className="brand-description">
					Build confidence with hands-on SQL challenges crafted to
					feel like real work.
				</p>
			</div>
			<div className="query-card" aria-hidden="true">
				<div>
					<b>SELECT</b> <span>confidence</span>
				</div>
				<div>
					<b>FROM</b> <span>practice</span>
				</div>
				<div>
					<b>WHERE</b> <span>curiosity = true;</span>
				</div>
			</div>
		</div>
	);
}
