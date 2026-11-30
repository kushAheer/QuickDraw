import { normalizeResult } from "./result_normalizer.js";

const stableValue = (value) => JSON.stringify(value);

const canonicalRows = (rows, orderMatters) => {
    const values = rows.map(stableValue);
    return orderMatters ? values : values.sort();
};

export const evaluateResult = (actual, expected, { orderMatters = true } = {}) => {
    const normalizedActual = normalizeResult(actual);
    const parsedExpected = typeof expected === "string" ? JSON.parse(expected) : expected;
    const normalizedExpected = normalizeResult(parsedExpected);

    if (stableValue(normalizedActual.columns) !== stableValue(normalizedExpected.columns)) {
        return {
            accepted: false,
            status: "WRONG_ANSWER",
            reason: "Result columns do not match the expected columns",
        };
    }

    if (stableValue(canonicalRows(normalizedActual.rows, orderMatters)) !== stableValue(canonicalRows(normalizedExpected.rows, orderMatters))) {
        return {
            accepted: false,
            status: "WRONG_ANSWER",
            reason: "Result rows do not match the expected output",
        };
    }

    return { accepted: true, status: "ACCEPTED", reason: null };
};

export default evaluateResult;
