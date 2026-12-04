import { apiClient } from "../utils/apiClient";

export type StreakDay = {
	date: string;
	isToday: boolean;
	problemSolved: boolean;
	streakEarned: boolean;
};

export type StreakOverview = {
	currentStreak: number;
	longestStreak: number;
	lastStreakDate: string | null;
	dailyChallenge: {
		id: number;
		title: string;
		questionId: number;
		questionSlug: string;
		questionTitle: string;
		difficulty: string;
		description: string;
		endDate: string;
	} | null;
	days: StreakDay[];
};

export const streakApi = {
	getMine: () => apiClient<{ streak: StreakOverview }>("/api/streaks/me"),
};
