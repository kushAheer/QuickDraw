import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const ACCESS_TOKEN_COOKIE = "access_token";
const REFRESH_TOKEN_COOKIE = "refresh_token";
const DEFAULT_ACCESS_EXPIRES_IN = "15m";
const DEFAULT_REFRESH_EXPIRES_DAYS = 7;

const publicUser = (user) => ({
	user_id: user.user_id,
	username: user.username,
	full_name: user.full_name,
	email: user.email,
	mobile_number: user.mobile_number,
	bio: user.bio,
	profile_image_url: user.profile_image_url,
	current_streak: user.current_streak,
	longest_streak: user.longest_streak,
	rating: user.rating,
	highest_rating: user.highest_rating,
	createdAt: user.createdAt,
});

const hashToken = (token) =>
	crypto.createHash("sha256").update(token).digest("hex");

const refreshLifetimeMs = (environment) => {
	const days = Number(environment.REFRESH_TOKEN_EXPIRES_DAYS);
	return (
		(Number.isFinite(days) && days > 0
			? days
			: DEFAULT_REFRESH_EXPIRES_DAYS) *
		24 *
		60 *
		60 *
		1000
	);
};

const cookieOptions = (environment, maxAge) => ({
	httpOnly: true,
	secure: environment.NODE_ENV === "production",
	sameSite: environment.NODE_ENV === "production" ? "none" : "lax",
	path: "/",
	maxAge,
});

const tokenPayload = (user) => ({
	sub: String(user.user_id),
	username: user.username,
});

const requiredString = (value) =>
	typeof value === "string" && value.trim().length > 0;

let defaultPrismaClient;
const getDefaultPrismaClient = async () => {
	if (!defaultPrismaClient) {
		({ default: defaultPrismaClient } = await import("../config/db.js"));
	}
	return defaultPrismaClient;
};

export const createAuthController = ({
	prismaClient,
	environment = process.env,
	jwtLibrary = jwt,
	bcryptLibrary = bcrypt,
	randomBytes = crypto.randomBytes,
} = {}) => {
	const jwtSecret = environment.JWT_SECRET;
	const accessExpiresIn =
		environment.JWT_EXPIRES_IN ?? DEFAULT_ACCESS_EXPIRES_IN;
	const accessCookieMaxAge =
		Number(environment.ACCESS_TOKEN_MAX_AGE_MS) || 15 * 60 * 1000;

	const sendConfigurationError = (res) =>
		res.status(500).json({ message: "Authentication is not configured" });
	const sendUnexpectedError = (res) =>
		res
			.status(500)
			.json({ message: "Unable to process authentication request" });
	const getDb = async () => prismaClient ?? (await getDefaultPrismaClient());

	const issueSession = async (res, user, req, parentTokenHash = null) => {
		const accessToken = jwtLibrary.sign(tokenPayload(user), jwtSecret, {
			expiresIn: accessExpiresIn,
		});
		const refreshToken = randomBytes(48).toString("base64url");
		const expiresAt = new Date(Date.now() + refreshLifetimeMs(environment));
		const db = await getDb();
		await db.refresh_tokens.create({
			data: {
				user_id: user.user_id,
				token_hash: hashToken(refreshToken),
				parent_token_hash: parentTokenHash,
				ip_address: req.ip ?? "unknown",
				user_agent: req.get?.("user-agent") ?? "unknown",
				expires_at: expiresAt,
			},
		});
		res.cookie(
			ACCESS_TOKEN_COOKIE,
			accessToken,
			cookieOptions(environment, accessCookieMaxAge),
		);
		res.cookie(
			REFRESH_TOKEN_COOKIE,
			refreshToken,
			cookieOptions(environment, refreshLifetimeMs(environment)),
		);
	};

	const register = async (req, res) => {
		if (!jwtSecret) return sendConfigurationError(res);
		const { username, password, full_name, email, mobile_number } =
			req.body ?? {};
		if (![username, password, full_name, email].every(requiredString)) {
			return res.status(400).json({
				message:
					"username, password, full_name, and email are required",
			});
		}
		if (password.length < 8) {
			return res
				.status(400)
				.json({ message: "password must be at least 8 characters" });
		}

		try {
			const db = await getDb();
			const user = await db.User.create({
				data: {
					username: username.trim(),
					password_hash: await bcryptLibrary.hash(password, 12),
					full_name: full_name.trim(),
					email: email.trim().toLowerCase(),
					mobile_number: requiredString(mobile_number)
						? mobile_number.trim()
						: null,
				},
			});
			await issueSession(res, user, req);
			return res.status(201).json({
				message: "Registration successful",
				user: publicUser(user),
			});
		} catch (error) {
			if (error?.code === "P2002") {
				return res.status(409).json({
					message:
						"Username, email, or mobile number is already in use",
				});
			}
			return sendUnexpectedError(res);
		}
	};

	const login = async (req, res) => {
		if (!jwtSecret) return sendConfigurationError(res);
		const { identifier, password } = req.body ?? {};
		if (!requiredString(identifier) || !requiredString(password)) {
			return res
				.status(400)
				.json({ message: "identifier and password are required" });
		}

		try {
			const db = await getDb();
			const user = await db.User.findFirst({
				where: {
					OR: [
						{ username: identifier.trim() },
						{ email: identifier.trim().toLowerCase() },
					],
				},
			});
			if (
				!user ||
				!user.is_active ||
				!(await bcryptLibrary.compare(password, user.password_hash))
			) {
				return res.status(401).json({ message: "Invalid credentials" });
			}
			await issueSession(res, user, req);
			return res
				.status(200)
				.json({ message: "Login successful", user: publicUser(user) });
		} catch {
			return sendUnexpectedError(res);
		}
	};

	const refresh = async (req, res) => {
		if (!jwtSecret) return sendConfigurationError(res);
		const refreshToken = req.cookies?.[REFRESH_TOKEN_COOKIE];
		if (!refreshToken)
			return res
				.status(401)
				.json({ message: "Refresh token is required" });
		const tokenHash = hashToken(refreshToken);

		try {
			const db = await getDb();
			const storedToken = await db.refresh_tokens.findFirst({
				where: {
					token_hash: tokenHash,
					is_revoked: false,
					expires_at: { gt: new Date() },
				},
			});
			if (!storedToken)
				return res
					.status(401)
					.json({ message: "Invalid or expired refresh token" });
			const user = await db.User.findUnique({
				where: { user_id: storedToken.user_id },
			});
			if (!user || !user.is_active)
				return res
					.status(401)
					.json({ message: "Invalid or inactive user" });

			await db.refresh_tokens.update({
				where: { id: storedToken.id },
				data: { is_revoked: true, last_used_at: new Date() },
			});
			await issueSession(res, user, req, tokenHash);
			return res
				.status(200)
				.json({ message: "Session refreshed", user: publicUser(user) });
		} catch {
			return sendUnexpectedError(res);
		}
	};

	const logout = async (req, res) => {
		const refreshToken = req.cookies?.[REFRESH_TOKEN_COOKIE];
		try {
			if (refreshToken) {
				const db = await getDb();
				await db.refresh_tokens.updateMany({
					where: {
						token_hash: hashToken(refreshToken),
						is_revoked: false,
					},
					data: { is_revoked: true, last_used_at: new Date() },
				});
			}
		} catch {
			return sendUnexpectedError(res);
		}
		res.clearCookie(ACCESS_TOKEN_COOKIE, cookieOptions(environment));
		res.clearCookie(REFRESH_TOKEN_COOKIE, cookieOptions(environment));
		return res.status(200).json({ message: "Logged out successfully" });
	};

	const me = async (req, res) => {
		if (!jwtSecret) return sendConfigurationError(res);
		const accessToken = req.cookies?.[ACCESS_TOKEN_COOKIE];
		if (!accessToken)
			return res
				.status(401)
				.json({ message: "Access token is required" });
		try {
			const payload = jwtLibrary.verify(accessToken, jwtSecret);
			const db = await getDb();
			const user = await db.User.findUnique({
				where: { user_id: Number(payload.sub) },
			});
			if (!user || !user.is_active)
				return res
					.status(401)
					.json({ message: "Invalid or inactive user" });
			return res.status(200).json({ user: publicUser(user) });
		} catch {
			return res
				.status(401)
				.json({ message: "Invalid or expired access token" });
		}
	};

	return { register, login, refresh, logout, me };
};

export const { register, login, refresh, logout, me } = createAuthController();
