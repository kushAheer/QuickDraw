import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { AuthBrand } from "../components/auth/AuthBrand";
import { FormField } from "../components/auth/FormField";
import { authApi } from "../services/authApi";
import type { AuthMode, User } from "../types/auth";
import { ThemeToggle } from "../theme/ThemeContext";
import "../styles/auth.css";

export function AuthPage() {
	const navigate = useNavigate();
	const { pathname } = useLocation();
	const mode: AuthMode = pathname.startsWith("/register")
		? "register"
		: "login";
	const [user, setUser] = useState<User | null>(null);
	const [isCheckingSession, setIsCheckingSession] = useState(true);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [error, setError] = useState("");

	useEffect(() => {
		authApi
			.getCurrentUser()
			.then(({ user: currentUser }) => setUser(currentUser))
			.catch(() => undefined)
			.finally(() => setIsCheckingSession(false));
	}, []);

	const switchMode = (nextMode: AuthMode) => {
		setError("");
		navigate(nextMode === "login" ? "/login" : "/register", { replace: true });
	};
	const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		const form = new FormData(event.currentTarget);
		const password = String(form.get("password") || "");
		if (mode === "register" && password.length < 8) {
			setError("Your password must contain at least 8 characters.");
			return;
		}
		setIsSubmitting(true);
		setError("");
		try {
			const result =
				mode === "login"
					? await authApi.login({
							identifier: String(form.get("identifier") || ""),
							password,
						})
					: await authApi.register({
							full_name: String(form.get("full_name") || ""),
							username: String(form.get("username") || ""),
							email: String(form.get("email") || ""),
							mobile_number:
								String(form.get("mobile_number") || "") ||
								undefined,
							password,
						});
			navigate("/dashboard", {
				state: { name: result.user.full_name || result.user.username },
				replace: true,
			});
		} catch (caught) {
			setError(
				caught instanceof Error
					? caught.message
					: "Unable to continue. Please try again.",
			);
		} finally {
			setIsSubmitting(false);
		}
	};
	if (isCheckingSession)
		return (
			<main className="page-loading" aria-live="polite">
				Loading QuickDraw…
			</main>
		);
	if (user)
		return (
			<Navigate
				to="/dashboard"
				state={{ name: user.full_name || user.username }}
				replace
			/>
		);

	const isLogin = mode === "login";
	return (
		<main className="page-shell">
			<ThemeToggle className="auth-theme-toggle" />
			<section className="brand-panel">
				<AuthBrand />
			</section>
			<section className="form-panel">
				<div className="auth-card">
					<div
						className="mode-switch"
						aria-label="Authentication type"
					>
						<button
							type="button"
							className={isLogin ? "active" : ""}
							onClick={() => switchMode("login")}
						>
							Sign in
						</button>
						<button
							type="button"
							className={!isLogin ? "active" : ""}
							onClick={() => switchMode("register")}
						>
							Create account
						</button>
					</div>
					<div className="form-heading">
						<span className="eyebrow">
							{isLogin ? "Welcome back" : "Start solving"}
						</span>
						<h1>
							{isLogin
								? "Sign in to QuickDraw"
								: "Create your account"}
						</h1>
						<p>
							{isLogin
								? "Pick up exactly where you left off."
								: "Join QuickDraw and put your SQL knowledge to the test."}
						</p>
					</div>
					<form onSubmit={handleSubmit} noValidate>
						{!isLogin && (
							<div className="two-columns">
								<FormField
									label="Full name"
									name="full_name"
									autoComplete="name"
									required
								/>
								<FormField
									label="Username"
									name="username"
									autoComplete="username"
									required
								/>
							</div>
						)}
						{isLogin ? (
							<FormField
								label="Email or username"
								name="identifier"
								autoComplete="username"
								required
							/>
						) : (
							<>
								<FormField
									label="Email address"
									name="email"
									type="email"
									autoComplete="email"
									required
								/>
								<FormField
									label="Mobile number"
									name="mobile_number"
									type="tel"
									autoComplete="tel"
									hint="Optional"
								/>
							</>
						)}
						<FormField
							label="Password"
							name="password"
							type="password"
							autoComplete={
								isLogin ? "current-password" : "new-password"
							}
							hint={isLogin ? undefined : "At least 8 characters"}
							required
							minLength={isLogin ? undefined : 8}
						/>
						{error && (
							<p className="error-message" role="alert">
								{error}
							</p>
						)}
						<button
							className="primary-button"
							type="submit"
							disabled={isSubmitting}
						>
							{isSubmitting
								? "Please wait…"
								: isLogin
									? "Sign in"
									: "Create account"}
							{!isSubmitting && <span aria-hidden="true">→</span>}
						</button>
					</form>
					<p className="switch-copy">
						{isLogin
							? "New to QuickDraw?"
							: "Already have an account?"}{" "}
						<button
							type="button"
							onClick={() =>
								switchMode(isLogin ? "register" : "login")
							}
						>
							{isLogin ? "Create one" : "Sign in"}
						</button>
					</p>
				</div>
			</section>
		</main>
	);
}
