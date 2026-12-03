import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import { getPrismaClient } from "../utils/prisma.utils.js";
import {
	ACCESS_TOKEN_COOKIE,
	REFRESH_TOKEN_COOKIE,
	accessTokenPayload,
	authCookieOptions,
	getAuthConfig,
	hashToken,
	isNonEmptyString,
} from "../utils/auth.utils.js";

export const createAuthService = ({
	prismaClient,
	environment = process.env,
	jwtLibrary = jwt,
	bcryptLibrary = bcrypt,
	randomBytes = crypto.randomBytes,
} = {}) => {
	const getDb = async () => prismaClient ?? (await getPrismaClient());
	const getConfig = () => getAuthConfig(environment);

	const createSession = async (res, user, req, parentTokenHash = null) => {
		const config = getConfig();
		const accessToken = jwtLibrary.sign(
			accessTokenPayload(user),
			config.jwtSecret,
			{ expiresIn: config.accessExpiresIn },
		);
		const refreshToken = randomBytes(48).toString("base64url");
		await (
			await getDb()
		).refresh_tokens.create({
			data: {
				user_id: user.user_id,
				token_hash: hashToken(refreshToken),
				parent_token_hash: parentTokenHash,
				ip_address: req.ip ?? "unknown",
				user_agent: req.get?.("user-agent") ?? "unknown",
				expires_at: new Date(Date.now() + config.refreshLifetimeMs),
			},
		});
		res.cookie(
			ACCESS_TOKEN_COOKIE,
			accessToken,
			authCookieOptions(environment, config.accessCookieMaxAge),
		);
		res.cookie(
			REFRESH_TOKEN_COOKIE,
			refreshToken,
			authCookieOptions(environment, config.refreshLifetimeMs),
		);
	};

	const registerUser = async ({
		username,
		password,
		full_name,
		email,
		mobile_number,
	}) =>
		(await getDb()).User.create({
			data: {
				username: username.trim(),
				password_hash: await bcryptLibrary.hash(password, 12),
				full_name: full_name.trim(),
				email: email.trim().toLowerCase(),
				mobile_number: isNonEmptyString(mobile_number)
					? mobile_number.trim()
					: null,
			},
		});

	const authenticateCredentials = async (identifier, password) => {
		const user = await (
			await getDb()
		).User.findFirst({
			where: {
				OR: [
					{ username: identifier.trim() },
					{ email: identifier.trim().toLowerCase() },
				],
			},
		});
		return user &&
			user.is_active &&
			(await bcryptLibrary.compare(password, user.password_hash))
			? user
			: null;
	};

	const rotateRefreshToken = async (refreshToken) => {
		const db = await getDb();
		const tokenHash = hashToken(refreshToken);
		const storedToken = await db.refresh_tokens.findFirst({
			where: {
				token_hash: tokenHash,
				is_revoked: false,
				expires_at: { gt: new Date() },
			},
		});
		if (!storedToken) return null;
		const user = await db.User.findUnique({
			where: { user_id: storedToken.user_id },
		});
		if (!user || !user.is_active) return null;
		await db.refresh_tokens.update({
			where: { id: storedToken.id },
			data: { is_revoked: true, last_used_at: new Date() },
		});
		return { user, parentTokenHash: tokenHash };
	};

	const revokeRefreshToken = async (refreshToken) => {
		if (!refreshToken) return;
		await (
			await getDb()
		).refresh_tokens.updateMany({
			where: { token_hash: hashToken(refreshToken), is_revoked: false },
			data: { is_revoked: true, last_used_at: new Date() },
		});
	};

	return {
		getConfig,
		createSession,
		registerUser,
		authenticateCredentials,
		rotateRefreshToken,
		revokeRefreshToken,
	};
};
