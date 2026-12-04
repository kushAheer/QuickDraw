import {
	normalizeDatabaseName,
	supportedPracticeDatabases,
} from "../sql_engine/connection_manager.js";
import { runQuery } from "../sql_engine/index.js";

export const DEFAULT_ROW_LIMIT = 50;
export const MAX_ROW_LIMIT = 200;

const SCHEMA_READ_TIMEOUT_MS = 5_000;

const TABLE_LIST_QUERY = `
	SELECT table_name
	FROM information_schema.tables
	WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
	ORDER BY table_name
`;

// Only plain identifiers are accepted so a table name can never smuggle SQL in.
const TABLE_NAME_PATTERN = /^[A-Za-z_][A-Za-z0-9_$]*$/;

export class PracticeQuestionServiceError extends Error {
	constructor(message, { status = 500, details } = {}) {
		super(message);
		this.name = "PracticeQuestionServiceError";
		this.status = status;
		this.details = details;
	}
}

export const quoteIdentifier = (identifier) =>
	`"${String(identifier).replace(/"/g, '""')}"`;

export const createPracticeQuestionService = ({ executeQuery = runQuery } = {}) => {
	const databaseNameFor = (databaseName) => {
		try {
			return normalizeDatabaseName(databaseName);
		} catch {
			throw new PracticeQuestionServiceError(
				`Unsupported practice database: ${databaseName}`,
				{
					status: 400,
					details: { supported_databases: [...supportedPracticeDatabases] },
				},
			);
		}
	};

	const readSchema = async (databaseName, query, params = []) => {
		const outcome = await executeQuery({
			databaseName,
			query,
			params,
			timeoutMs: SCHEMA_READ_TIMEOUT_MS,
		});
		if (outcome.status !== "SUCCESS")
			throw new PracticeQuestionServiceError(
				"Unable to read the practice database",
				{
					status: 500,
					details: {
						reason: {
							status: outcome.status,
							message: outcome.message,
						},
					},
				},
			);
		return outcome;
	};

	const fetchTables = async (dbname) => {
		const database = databaseNameFor(dbname);
		const outcome = await readSchema(database, TABLE_LIST_QUERY);
		return {
			database,
			tables: outcome.result.rows.map((row) => row.table_name),
		};
	};

	const fetchTableRows = async (
		dbname,
		{ table, limit = DEFAULT_ROW_LIMIT, offset = 0 } = {},
	) => {
		const database = databaseNameFor(dbname);
		const tableName = typeof table === "string" ? table.trim() : "";

		if (!TABLE_NAME_PATTERN.test(tableName))
			throw new PracticeQuestionServiceError(
				"A valid table name is required",
				{ status: 400 },
			);

		// The table is checked against the database catalog before it is queried,
		// so the endpoint can only ever read tables that already exist.
		const { tables } = await fetchTables(database);
		if (!tables.includes(tableName))
			throw new PracticeQuestionServiceError(
				`Table ${tableName} was not found in the ${database} database`,
				{ status: 404 },
			);

		const outcome = await readSchema(
			database,
			`SELECT * FROM "public".${quoteIdentifier(tableName)} LIMIT $1 OFFSET $2`,
			[limit, offset],
		);

		return {
			database,
			table: tableName,
			columns: outcome.result.columns,
			rows: outcome.result.rows,
			rowCount: outcome.result.rowCount,
			executionTimeMs: outcome.executionTimeMs,
		};
	};

	return { fetchTables, fetchTableRows };
};
