import jwt from "jsonwebtoken";
import { ACCESS_TOKEN_COOKIE, getAuthConfig } from "../utils/auth.utils.js";
import { getPrismaClient } from "../utils/prisma.utils.js";

export const createRequireAuthentication =
	({ prismaClient, environment = process.env, jwtLibrary = jwt } = {}) =>
	async (req, res, next) => {
		const { jwtSecret } = getAuthConfig(environment);
		if (!jwtSecret)
			return res
				.status(500)
				.json({ message: "Authentication is not configured" });
		const accessToken = req.cookies?.[ACCESS_TOKEN_COOKIE];
		if (!accessToken)
			return res
				.status(401)
				.json({ message: "Access token is required" });
		try {
			const payload = jwtLibrary.verify(accessToken, jwtSecret);
			const user = await (
				prismaClient ?? (await getPrismaClient())
			).User.findUnique({ where: { user_id: Number(payload.sub) } });
			if (!user || !user.is_active)
				return res
					.status(401)
					.json({ message: "Invalid or inactive user" });
			req.user = user;
			return next();
		} catch {
			return res
				.status(401)
				.json({ message: "Invalid or expired access token" });
		}
	};

export const requireAuthentication = createRequireAuthentication();
