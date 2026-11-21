import { practiceDatabasePool } from "./connection_manager.js";


// Executes a SQL query on the specified (Practice) database and returns the result.
const executeQuery = async (databaseName, query, params = []) => {
    const pool = practiceDatabasePool[databaseName];
    
    if (!pool) {
        throw new Error(`Database pool for ${databaseName} not found.`);
    }

    const result = await pool.query({
        text: query,
        values: params,
        query_timeout: 5000, // Set a timeout of 5 seconds
    });

    return {
        columns: result.fields.map(field => field.name),
        rows: result.rows,
        rowCount: result.rowCount,
    }
}

export default executeQuery;