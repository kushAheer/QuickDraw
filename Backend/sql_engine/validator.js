const stripComments = (sql) =>
	sql.replace(/--.*$/gm, " ").replace(/\/\*[\s\S]*?\*\//g, " ");

const stripLiterals = (sql) =>
	sql
		.replace(/'(?:''|[^'])*'/g, " ")
		.replace(/"(?:""|[^"])*"/g, " ")
		.replace(/\$\$[\s\S]*?\$\$/g, " ");

export class QueryValidationError extends Error {
	constructor(message) {
		super(message);
		this.name = "QueryValidationError";
	}
}

export const validateQuery = (query, params = []) => {
	if (typeof query !== "string" || query.trim() === "") {
		throw new QueryValidationError("Invalid SQL query");
	}

	if (!Array.isArray(params)) {
		throw new QueryValidationError("SQL parameters must be an array");
	}

	const sql = query.trim();
	const cleaned = stripLiterals(stripComments(sql)).trim();

	if (!cleaned) {
		throw new QueryValidationError("SQL query cannot be empty");
	}

	// Allow exactly one statement, permitting a trailing semicolon.
	const statements = cleaned.replace(/;\s*$/, "").split(";");

	if (statements.length !== 1) {
		throw new QueryValidationError("Multiple SQL statements are not allowed");
	}

	if (!/^(SELECT|WITH)\b/i.test(cleaned)) {
		throw new QueryValidationError("Only SELECT queries are allowed");
	}

	const forbidden =
		/\b(INSERT|UPDATE|DELETE|MERGE|CREATE|ALTER|DROP|TRUNCATE|GRANT|REVOKE|CALL|COPY|VACUUM|REFRESH|EXECUTE|SET|RESET|SHOW|LOCK|DECLARE|DO)\b/i;

	if (forbidden.test(cleaned)) {
		throw new QueryValidationError(
			"Data modification and administrative SQL is not allowed",
		);
	}

	if (/\bSELECT\b[\s\S]*\bINTO\b/i.test(cleaned) || /\bFOR\s+(UPDATE|SHARE|NO\s+KEY\s+UPDATE|KEY\s+SHARE)\b/i.test(cleaned)) {
		throw new QueryValidationError("Queries that lock or create tables are not allowed");
	}

	// With queries must not contain a data-modifying CTE.
	if (/^WITH\b/i.test(cleaned)) {
		const dataModifyingCte =
			/\bWITH\b[\s\S]*\b(DELETE|INSERT|UPDATE)\b[\s\S]*\b(SELECT|FROM)\b/i;

		if (dataModifyingCte.test(cleaned)) {
			throw new QueryValidationError("Data-modifying CTEs are not allowed");
		}
	}

	const placeholders = [...sql.matchAll(/\$(\d+)/g)].map((match) =>
		Number(match[1]),
	);

	if (placeholders.length > 0) {
		const highestPlaceholder = Math.max(...placeholders);

		if (params.length !== highestPlaceholder || new Set(placeholders).size !== highestPlaceholder) {
			throw new QueryValidationError(
				`Expected ${highestPlaceholder} parameters, received ${params.length}`,
			);
		}
	} else if (params.length > 0) {
		throw new QueryValidationError("SQL parameters were provided but the query has no placeholders");
	}

	return sql;
};

export default validateQuery;
