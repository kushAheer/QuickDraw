import { createStreakService } from "../services/streak.service.js";

export const createStreakController = ({ streakService, prismaClient } = {}) => {
	const service = streakService ?? createStreakService({ prismaClient });

	const getMyStreak = async (req, res) => {
		const userId = req.user?.user_id;
		if (!Number.isInteger(userId) || userId < 1) {
			return res.status(401).json({ message: "Authentication is required" });
		}

		try {
			const streak = await service.getOverview(userId);
			if (!streak) return res.status(404).json({ message: "User not found" });
			return res.status(200).json({ streak });
		} catch {
			return res.status(500).json({ message: "Unable to load streak history" });
		}
	};

	return { getMyStreak };
};

export const { getMyStreak } = createStreakController();
