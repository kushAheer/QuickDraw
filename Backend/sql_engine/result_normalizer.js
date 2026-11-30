const normalizeValue = (value) => {
    if (value === null || value === undefined) return value ?? null;
    if (value instanceof Date) return value.toISOString();
    if (Buffer.isBuffer(value)) return value.toString("base64");
    if (typeof value === "bigint") return value.toString();
    if (Array.isArray(value)) return value.map(normalizeValue);
    if (typeof value === "object") {
        return Object.fromEntries(
            Object.entries(value).map(([key, nestedValue]) => [key, normalizeValue(nestedValue)]),
        );
    }
    return value;
};

export const normalizeResult = (result) => {
    if (!result || !Array.isArray(result.columns) || !Array.isArray(result.rows)) {
        throw new Error("Invalid query result");
    }

    return {
        columns: result.columns.map(String),
        rows: result.rows.map((row) =>
            Array.isArray(row)
                ? row.map(normalizeValue)
                : Object.fromEntries(
                    result.columns.map((column) => [column, normalizeValue(row[column])]),
                ),
        ),
        rowCount: result.rows.length,
    };
};

export default normalizeResult;
