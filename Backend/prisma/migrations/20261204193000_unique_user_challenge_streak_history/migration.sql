CREATE UNIQUE INDEX "user_streak_history_user_id_challenge_id_key"
ON "user_streak_history"("user_id", "challenge_id");
