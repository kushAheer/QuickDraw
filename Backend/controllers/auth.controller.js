import { createAuthService } from "../services/auth.service.js";
import {
	ACCESS_TOKEN_COOKIE,
	REFRESH_TOKEN_COOKIE,
	authCookieOptions,
	isNonEmptyString,
	toPublicUser,
} from "../utils/auth.utils.js";

export const createAuthController = ({
	authService,
	prismaClient,
	environment = process.env,
} = {}) => {

	const service = authService ?? createAuthService({ prismaClient, environment });

	const configurationError = (res) => res.status(500).json({ message: "Authentication is not configured" });

	const unexpectedError = (res) => res.status(500).json({ message: "Unable to process authentication request" });

	const configured = () => Boolean(service.getConfig().jwtSecret);

	const register = async (req, res) => {
		if (!configured()) return configurationError(res);

		const { username, password, full_name, email, mobile_number } =	req.body ?? {};

		if (![username, password, full_name, email].every(isNonEmptyString)) {
			return res.status(400).json({
				message:
					"username, password, full_name, and email are required",
			});
		}

		if (password.length < 8)
			return res
				.status(400)
				.json({ message: "password must be at least 8 characters" });
		try {
			const user = await service.registerUser({
				username,
				password,
				full_name,
				email,
				mobile_number,
			});
			await service.createSession(res, user, req);

			return res.status(201).json({
				message: "Registration successful",
				user: toPublicUser(user),
			});
		} catch (error) {
			if (error?.code === "P2002")
				return res.status(409).json({
					message:
						"Username, email, or mobile number is already in use",
				});
			return unexpectedError(res);
		}
	};

	const login = async (req, res) => {

		if (!configured()) return configurationError(res);

		const { identifier, password } = req.body ?? {};

		if (!isNonEmptyString(identifier) || !isNonEmptyString(password))
			return res
				.status(400)
				.json({ message: "identifier and password are required" });
		try {
			const user = await service.authenticateCredentials(
				identifier,
				password,
			);
			if (!user)
				return res.status(401).json({ message: "Invalid credentials" });

			await service.createSession(res, user, req);

			return res.status(200).json({
				message: "Login successful",
				user: toPublicUser(user),
			});
		} catch {
			return unexpectedError(res);
		}
	};

	const refresh = async (req, res) => {

		if (!configured()) return configurationError(res);

		const refreshToken = req.cookies?.[REFRESH_TOKEN_COOKIE];

		if (!refreshToken)
			return res
				.status(401)
				.json({ message: "Refresh token is required" });
		try {
			const session = await service.rotateRefreshToken(refreshToken);

			if (!session)
				return res
					.status(401)
					.json({ message: "Invalid or expired refresh token" });
			await service.createSession(
				res,
				session.user,
				req,
				session.parentTokenHash,
			);
			return res.status(200).json({
				message: "Session refreshed",
				user: toPublicUser(session.user),
			});
		} catch {
			return unexpectedError(res);
		}
	};

	const logout = async (req, res) => {
		try {
			await service.revokeRefreshToken(
				req.cookies?.[REFRESH_TOKEN_COOKIE],
			);
		} catch {
			return unexpectedError(res);
		}
		res.clearCookie(ACCESS_TOKEN_COOKIE, authCookieOptions(environment));
		res.clearCookie(REFRESH_TOKEN_COOKIE, authCookieOptions(environment));
		return res.status(200).json({ message: "Logged out successfully" });
	};

	const me = (req, res) =>
		res.status(200).json({ user: toPublicUser(req.user) });
	return { register, login, refresh, logout, me };
};

export const { register, login, refresh, logout, me } = createAuthController();
