const stripComments = (sql) =>
	sql.replace(/--.*$/gm, " ").replace(/\/\*[\s\S]*?\*\//g, " ");

const stripLiterals = (sql) =>
	sql
		.replace(/'(?:''|[^'])*'/g, " ")
		.replace(/"(?:""|[^"])*"/g, " ")
		.replace(/\$\$[\s\S]*?\$\$/g, " ");

export const validateQuery = (query, params = []) => {
	if (typeof query !== "string" || query.trim() === "") {
		throw new Error("Invalid SQL query");
	}

	if (!Array.isArray(params)) {
		throw new Error("SQL parameters must be an array");
	}

	const sql = query.trim();
	const cleaned = stripLiterals(stripComments(sql)).trim();

	if (!cleaned) {
		throw new Error("SQL query cannot be empty");
	}

	// Allow exactly one statement, permitting a trailing semicolon.
	const statements = cleaned.replace(/;\s*$/, "").split(";");

	if (statements.length !== 1) {
		throw new Error("Multiple SQL statements are not allowed");
	}

	if (!/^(SELECT|WITH)\b/i.test(cleaned)) {
		throw new Error("Only SELECT queries are allowed");
	}

	const forbidden =
		/\b(INSERT|UPDATE|DELETE|MERGE|CREATE|ALTER|DROP|TRUNCATE|GRANT|REVOKE|CALL|COPY|VACUUM|REFRESH|EXECUTE)\b/i;

	if (forbidden.test(cleaned)) {
		throw new Error(
			"Data modification and administrative SQL is not allowed",
		);
	}

	// With queries must not contain a data-modifying CTE.
	if (/^WITH\b/i.test(cleaned)) {
		const dataModifyingCte =
			/\bWITH\b[\s\S]*\b(DELETE|INSERT|UPDATE)\b[\s\S]*\b(SELECT|FROM)\b/i;

		if (dataModifyingCte.test(cleaned)) {
			throw new Error("Data-modifying CTEs are not allowed");
		}
	}

	const placeholders = [...sql.matchAll(/\$(\d+)/g)].map((match) =>
		Number(match[1]),
	);

	if (placeholders.length > 0) {
		const highestPlaceholder = Math.max(...placeholders);

		if (params.length !== highestPlaceholder) {
			throw new Error(
				`Expected ${highestPlaceholder} parameters, received ${params.length}`,
			);
		}
	}

	return sql;
};

export default validateQuery;
