import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { authApi } from "../services/authApi";
import type { User } from "../types/auth";
import "../styles/profile.css";

const initialsOf = (user: User) => {
	const source = user.full_name?.trim() || user.username;
	return (
		source
			.split(/\s+/)
			.slice(0, 2)
			.map((part) => part[0])
			.join("")
			.toUpperCase() || "?"
	);
};

export function ProfilePage() {
	const [user, setUser] = useState<User | null>(null);
	const [status, setStatus] = useState<"loading" | "ready" | "error">(
		"loading",
	);
	const [error, setError] = useState("");

	useEffect(() => {
		let active = true;
		authApi
			.getCurrentUser()
			.then(({ user: currentUser }) => {
				if (!active) return;
				setUser(currentUser);
				setStatus("ready");
			})
			.catch((caught) => {
				if (!active) return;
				setStatus("error");
				setError(
					caught instanceof Error
						? caught.message
						: "Could not load your profile.",
				);
			});
		return () => {
			active = false;
		};
	}, []);

	return (
		<main className="profile-main">
			<p className="profile-eyebrow">Your account</p>
			<h1>Profile</h1>

			{status === "loading" && (
				<p className="profile-state" role="status">
					Loading your profile…
				</p>
			)}

			{status === "error" && (
				<section className="profile-state profile-state-error" role="alert">
					<b>Profile unavailable.</b> {error}{" "}
					<Link to="/login">Sign in again</Link>.
				</section>
			)}

			{status === "ready" && user && (
				<section className="profile-card">
					<header className="profile-head">
						<span className="profile-avatar" aria-hidden="true">
							{initialsOf(user)}
						</span>
						<div>
							<h2>{user.full_name || user.username}</h2>
							<p>@{user.username}</p>
						</div>
					</header>

					<dl className="profile-rows">
						<div className="profile-row">
							<dt>Full name</dt>
							<dd>{user.full_name || "—"}</dd>
						</div>
						<div className="profile-row">
							<dt>Username</dt>
							<dd>@{user.username}</dd>
						</div>
						<div className="profile-row">
							<dt>Email</dt>
							<dd>{user.email}</dd>
						</div>
						<div className="profile-row">
							<dt>Mobile number</dt>
							<dd>{user.mobile_number || "—"}</dd>
						</div>
					</dl>
				</section>
			)}
		</main>
	);
}
