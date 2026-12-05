import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { authApi } from "../../services/authApi";
import type { User } from "../../types/auth";

const initialsOf = (user: User | null) => {
	const source = user?.full_name?.trim() || user?.username || "";
	const initials = source
		.split(/\s+/)
		.slice(0, 2)
		.map((part) => part[0])
		.join("")
		.toUpperCase();
	return initials || null;
};

// The signed-in account control: the same avatar menu with the profile link
// and log out action appears on every page of the app shell.
export function UserMenu() {
	const navigate = useNavigate();
	const { pathname } = useLocation();
	const [user, setUser] = useState<User | null>(null);
	// The path is stored with the open flag so a menu that outlives its route
	// (the profile link) closes without an extra render pass.
	const [menu, setMenu] = useState({ open: false, path: pathname });
	const [isLoggingOut, setIsLoggingOut] = useState(false);
	const [error, setError] = useState("");
	const menuRef = useRef<HTMLDivElement>(null);
	const initials = initialsOf(user);
	const isMenuOpen = menu.open && menu.path === pathname;

	const setMenuOpen = (open: boolean) => {
		setError("");
		setMenu({ open, path: pathname });
	};

	useEffect(() => {
		let active = true;
		authApi
			.getCurrentUser()
			.then(({ user: currentUser }) => {
				if (active) setUser(currentUser);
			})
			.catch(() => undefined);
		return () => {
			active = false;
		};
	}, []);

	// Close on outside click and Escape, like a native menu.
	useEffect(() => {
		if (!isMenuOpen) return;
		const handlePointerDown = (event: MouseEvent) => {
			if (!menuRef.current?.contains(event.target as Node)) {
				setMenuOpen(false);
			}
		};
		const handleKeyDown = (event: KeyboardEvent) => {
			if (event.key === "Escape") setMenuOpen(false);
		};
		document.addEventListener("mousedown", handlePointerDown);
		document.addEventListener("keydown", handleKeyDown);
		return () => {
			document.removeEventListener("mousedown", handlePointerDown);
			document.removeEventListener("keydown", handleKeyDown);
		};
	});

	// The API clears the access and refresh cookies; only leave the app once
	// that succeeded, otherwise the login page would bounce back here.
	const handleLogout = async () => {
		if (isLoggingOut) return;
		setIsLoggingOut(true);
		setError("");
		try {
			await authApi.logout();
			setMenuOpen(false);
			navigate("/login", { replace: true });
		} catch (caught) {
			setError(
				caught instanceof Error
					? caught.message
					: "Could not log out. Please try again.",
			);
		} finally {
			setIsLoggingOut(false);
		}
	};

	return (
		<div className="app-user-menu" ref={menuRef}>
			<button
				type="button"
				className="app-user"
				aria-haspopup="menu"
				aria-expanded={isMenuOpen}
				aria-label="Open account menu"
				onClick={() => setMenuOpen(!isMenuOpen)}
			>
				<span className="app-user-avatar" aria-hidden="true">
					{initials ?? (
						<svg viewBox="0 0 24 24" fill="none">
							<circle cx="12" cy="8" r="4" />
							<path d="M4.5 20a7.5 7.5 0 0 1 15 0" />
						</svg>
					)}
				</span>
				<i aria-hidden="true">⌄</i>
			</button>

			{isMenuOpen && (
				<div className="app-user-dropdown" role="menu">
					<div className="app-user-identity">
						<span className="app-user-avatar large" aria-hidden="true">
							{initials ?? "?"}
						</span>
						<div>
							<strong>
								{user?.full_name || user?.username || "Your account"}
							</strong>
							<small>{user ? `@${user.username}` : "Not signed in"}</small>
						</div>
					</div>
					<Link className="app-user-item" role="menuitem" to="/profile">
						Profile
					</Link>
					<button
						type="button"
						className="app-user-item danger"
						role="menuitem"
						onClick={handleLogout}
						disabled={isLoggingOut}
					>
						{isLoggingOut ? "Signing out…" : "Log out"}
					</button>
					{error && (
						<p className="app-user-error" role="alert">
							{error}
						</p>
					)}
				</div>
			)}
		</div>
	);
}
