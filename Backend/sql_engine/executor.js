import { getPracticeDatabasePool } from "./connection_manager.js";


// Executes a SQL query on the specified (Practice) database and returns the result.
const DEFAULT_TIMEOUT_MS = 5_000;

const executeQuery = async (
    databaseName,
    query,
    params = [],
    { getPool = getPracticeDatabasePool, timeoutMs = DEFAULT_TIMEOUT_MS } = {},
) => {
    const pool = getPool(databaseName);
    const result = await pool.query({
        text: query,
        values: params,
        query_timeout: timeoutMs,
    });

    return {
        columns: result.fields.map(field => field.name),
        rows: result.rows,
        rowCount: result.rowCount,
    }
}

export default executeQuery;
