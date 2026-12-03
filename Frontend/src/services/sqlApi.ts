import { apiClient } from "../utils/apiClient";
import type { QueryOutcome } from "../types/question";

export const sqlApi = {
	execute: (databaseName: string, query: string) =>
		apiClient<QueryOutcome>("/api/sql/execute", {
			method: "POST",
			body: JSON.stringify({ databaseName, query }),
		}),
};
