let prismaClient;

export const getPrismaClient = async () => {
	if (!prismaClient) ({ default: prismaClient } = await import("../config/db.js"));
	return prismaClient;
};
