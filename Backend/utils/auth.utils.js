import crypto from "node:crypto";

export const ACCESS_TOKEN_COOKIE = "access_token";
export const REFRESH_TOKEN_COOKIE = "refresh_token";

const DEFAULT_ACCESS_EXPIRES_IN = "15m";
const DEFAULT_REFRESH_EXPIRES_DAYS = 7;
const DEFAULT_ACCESS_COOKIE_MAX_AGE_MS = 15 * 60 * 1000;

export const isNonEmptyString = (value) =>
	typeof value === "string" && value.trim().length > 0;

export const hashToken = (token) =>
	crypto.createHash("sha256").update(token).digest("hex");

export const getAuthConfig = (environment = process.env) => ({
	jwtSecret: environment.JWT_SECRET,
	accessExpiresIn: environment.JWT_EXPIRES_IN ?? DEFAULT_ACCESS_EXPIRES_IN,
	accessCookieMaxAge:
		Number(environment.ACCESS_TOKEN_MAX_AGE_MS) || DEFAULT_ACCESS_COOKIE_MAX_AGE_MS,
	refreshLifetimeMs:
		(Number(environment.REFRESH_TOKEN_EXPIRES_DAYS) > 0
			? Number(environment.REFRESH_TOKEN_EXPIRES_DAYS)
			: DEFAULT_REFRESH_EXPIRES_DAYS) *
		24 * 60 * 60 * 1000,
});

export const authCookieOptions = (environment, maxAge) => ({
	httpOnly: true,
	secure: environment.NODE_ENV === "production",
	sameSite: environment.NODE_ENV === "production" ? "none" : "lax",
	path: "/",
	maxAge,
});

export const accessTokenPayload = (user) => ({ sub: String(user.user_id), username: user.username });

export const toPublicUser = (user) => ({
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
