import { Link, NavLink, Outlet } from "react-router-dom";
import { ThemeToggle } from "../../theme/ThemeContext";
import { UserMenu } from "./UserMenu";
import "../../styles/layout.css";

const NAV_ITEMS = [
	{ to: "/dashboard", label: "Dashboard", end: true },
	{ to: "/practice", label: "Practice", end: false },
	{ to: "/solve", label: "Playground", end: false },
	{ to: "/questions/new", label: "Create question", end: false },
];

export function AppLayout() {
	return (
		<div className="app-layout">
			<header className="app-navbar">
				<Link
					className="app-brand"
					to="/dashboard"
					aria-label="QuickDraw dashboard"
				>
					<span aria-hidden="true">↗</span> quickdraw
				</Link>

				<nav className="app-navbar-links" aria-label="Primary navigation">
					{NAV_ITEMS.map((item) => (
						<NavLink
							key={item.to}
							to={item.to}
							end={item.end}
							className={({ isActive }) =>
								isActive ? "active" : undefined
							}
						>
							{item.label}
						</NavLink>
					))}
				</nav>

				<div className="app-navbar-actions">
					<ThemeToggle />
					<UserMenu />
				</div>
			</header>

			<div className="app-layout-main">
				<Outlet />
			</div>
		</div>
	);
}
