import { apiClient } from "../utils/apiClient";

export type PracticeTablesResponse = {
	database: string;
	tables: string[];
};

export type PracticeTableRowsResponse = {
	database: string;
	table: string;
	columns: string[];
	rows: (unknown[] | Record<string, unknown>)[];
	rowCount: number;
	executionTimeMs?: number;
};

export const practiceApi = {
	/** Base tables in the practice database's public schema. */
	fetchTables: (databaseName: string) =>
		apiClient<PracticeTablesResponse>(
			`/api/tables/${encodeURIComponent(databaseName)}`,
		),

	/** First rows of a table, read through the practice database API. */
	fetchTableRows: (
		databaseName: string,
		table: string,
		{ limit = 5, offset = 0 }: { limit?: number; offset?: number } = {},
	) => {
		const query = new URLSearchParams({
			table,
			limit: String(limit),
			offset: String(offset),
		});
		return apiClient<PracticeTableRowsResponse>(
			`/api/table_row/${encodeURIComponent(databaseName)}?${query.toString()}`,
		);
	},
};
